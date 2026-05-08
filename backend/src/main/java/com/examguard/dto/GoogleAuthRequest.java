package com.examguard.dto;

import lombok.Data;

@Data
public class GoogleAuthRequest {
    // Used when the frontend sends a raw Google credential token (ID token)
    private String credential;

    // Used when the frontend sends already-decoded fields (e.g. after Clerk resolves them)
    private String googleId;
    private String email;
    private String name;
}
