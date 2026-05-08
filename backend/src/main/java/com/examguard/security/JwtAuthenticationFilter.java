package com.examguard.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final ClerkTokenValidator clerkTokenValidator;
    private final JwtTokenProvider jwtTokenProvider;
    private final CustomUserDetailsService userDetailsService;

    @Value("${app.clerk.secret-key}")
    private String clerkSecretKey;

    private final RestTemplate restTemplate = new RestTemplate();

    // Cache clerkUserId -> email so we only call Clerk API once per user per server run
    private final Map<String, String> clerkEmailCache = new ConcurrentHashMap<>();

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain)
            throws ServletException, IOException {

        try {
            String jwt = getJwtFromRequest(request);

            if (StringUtils.hasText(jwt)) {
                String email = null;

                // 1. Try our own app-issued JWT first (students after invite accept)
                if (jwtTokenProvider.validateToken(jwt)) {
                    email = jwtTokenProvider.getEmailFromToken(jwt);
                    logger.debug("App JWT resolved email: " + email);
                } else {
                    // 2. Clerk JWT
                    io.jsonwebtoken.Claims claims;
                    try {
                        claims = clerkTokenValidator.validateToken(jwt);
                    } catch (Exception e) {
                        logger.error("Clerk token validation failed: " + e.getMessage());
                        filterChain.doFilter(request, response);
                        return;
                    }

                    String clerkUserId = claims.getSubject();
                    logger.debug("Clerk token sub: " + clerkUserId);

                    // Try email claim first (set in Clerk dashboard session token)
                    email = (String) claims.get("email");

                    if (email == null) {
                        // Try cache first
                        email = clerkEmailCache.get(clerkUserId);

                        if (email == null) {
                            // Fetch from Clerk REST API
                            email = fetchEmailFromClerk(clerkUserId);

                            if (email != null) {
                                clerkEmailCache.put(clerkUserId, email);
                                logger.info("Fetched and cached email from Clerk: " + email);
                            } else {
                                // Last resort: use clerkUserId as a synthetic identifier
                                // so the user can still be created/found in our DB
                                email = clerkUserId + "@clerk.examguard.local";
                                clerkEmailCache.put(clerkUserId, email);
                                logger.warn("Clerk API returned no email for " + clerkUserId
                                        + " — using synthetic email: " + email);
                            }
                        }
                    }
                }

                if (email != null) {
                    UserDetails userDetails = userDetailsService.loadUserByUsername(email);
                    setAuthentication(userDetails, request);
                    logger.debug("Authenticated user: " + email);
                }
            }
        } catch (Exception ex) {
            logger.error("Authentication error: " + ex.getMessage(), ex);
        }

        filterChain.doFilter(request, response);
    }

    @SuppressWarnings("unchecked")
    private String fetchEmailFromClerk(String clerkUserId) {
        try {
            logger.info("Calling Clerk API for user: " + clerkUserId);
            String url = "https://api.clerk.com/v1/users/" + clerkUserId;

            HttpHeaders headers = new HttpHeaders();
            headers.set("Authorization", "Bearer " + clerkSecretKey);

            ResponseEntity<Map> response = restTemplate.exchange(
                    url, HttpMethod.GET, new HttpEntity<>(headers), Map.class);

            Map<String, Object> body = response.getBody();
            if (body == null) {
                logger.warn("Clerk API returned null body for user: " + clerkUserId);
                return null;
            }

            // Try primary email address
            String primaryId = (String) body.get("primary_email_address_id");
            List<Map<String, Object>> emailAddresses =
                    (List<Map<String, Object>>) body.get("email_addresses");

            if (emailAddresses != null && primaryId != null) {
                for (Map<String, Object> entry : emailAddresses) {
                    if (primaryId.equals(entry.get("id"))) {
                        return (String) entry.get("email_address");
                    }
                }
            }

            logger.warn("No email found in Clerk API response for user: " + clerkUserId
                    + " | primaryId=" + primaryId
                    + " | emailAddresses=" + (emailAddresses != null ? emailAddresses.size() : "null"));
        } catch (Exception e) {
            logger.error("Clerk API call failed for user " + clerkUserId + ": " + e.getMessage());
        }
        return null;
    }

    private void setAuthentication(UserDetails userDetails, HttpServletRequest request) {
        UsernamePasswordAuthenticationToken authentication =
                new UsernamePasswordAuthenticationToken(
                        userDetails, null, userDetails.getAuthorities());
        authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
        SecurityContextHolder.getContext().setAuthentication(authentication);
    }

    private String getJwtFromRequest(HttpServletRequest request) {
        String bearerToken = request.getHeader("Authorization");
        if (StringUtils.hasText(bearerToken) && bearerToken.startsWith("Bearer ")) {
            return bearerToken.substring(7);
        }
        return null;
    }
}
