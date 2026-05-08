package com.examguard.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import java.math.BigInteger;
import java.security.KeyFactory;
import java.security.PublicKey;
import java.security.spec.RSAPublicKeySpec;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class ClerkTokenValidator {

    @Value("${app.clerk.jwks-url}")
    private String jwksUrl;

    private final RestTemplate restTemplate = new RestTemplate();
    private final Map<String, PublicKey> keyCache = new ConcurrentHashMap<>();

    /**
     * Validates the Clerk JWT token and returns the claims.
     */
    @SuppressWarnings("unchecked")
    public Claims validateToken(String token) {
        try {
            String kid = getKidFromToken(token);
            PublicKey publicKey = getPublicKey(kid);

            return Jwts.parser()
                    .verifyWith(publicKey)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();
        } catch (Exception e) {
            throw new RuntimeException("Invalid Clerk token: " + e.getMessage());
        }
    }

    private String getKidFromToken(String token) {
        String[] parts = token.split("\\.");
        String headerJson = new String(Base64.getUrlDecoder().decode(parts[0]));
        if (headerJson.contains("\"kid\":\"")) {
            int start = headerJson.indexOf("\"kid\":\"") + 7;
            int end = headerJson.indexOf("\"", start);
            return headerJson.substring(start, end);
        }
        throw new RuntimeException("Token header missing kid");
    }

    @SuppressWarnings("unchecked")
    private PublicKey getPublicKey(String kid) throws Exception {
        if (keyCache.containsKey(kid)) {
            return keyCache.get(kid);
        }

        // Fetch JWKS from Clerk
        Map<String, Object> jwks = restTemplate.getForObject(jwksUrl, Map.class);
        List<Map<String, Object>> keys = (List<Map<String, Object>>) jwks.get("keys");

        for (Map<String, Object> key : keys) {
            if (kid.equals(key.get("kid"))) {
                // Clerk provides RSA keys via "n" (modulus) and "e" (exponent) in Base64URL encoding
                String nStr = (String) key.get("n");
                String eStr = (String) key.get("e");

                if (nStr == null || eStr == null) {
                    throw new RuntimeException("JWKS key missing 'n' or 'e' fields for kid: " + kid);
                }

                BigInteger modulus = new BigInteger(1, Base64.getUrlDecoder().decode(nStr));
                BigInteger exponent = new BigInteger(1, Base64.getUrlDecoder().decode(eStr));

                RSAPublicKeySpec spec = new RSAPublicKeySpec(modulus, exponent);
                KeyFactory kf = KeyFactory.getInstance("RSA");
                PublicKey pk = kf.generatePublic(spec);
                keyCache.put(kid, pk);
                return pk;
            }
        }

        throw new RuntimeException("Public key not found for kid: " + kid);
    }
}
