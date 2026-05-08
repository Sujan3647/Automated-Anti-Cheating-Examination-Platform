package com.examguard.controller;

import com.examguard.dto.*;
import com.examguard.entity.User;
import com.examguard.service.AuthService;
import com.examguard.service.ActivityLogService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.HashMap;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final ActivityLogService logService;

    /**
     * Student login with email + password.
     * (Still supported for students with local credentials, though Clerk is preferred)
     */
    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest request) {
        try {
            AuthResponse response = authService.login(request);
            logService.log(
                User.builder().id(response.getId()).build(),
                null, "LOGIN", "Student logged in: " + request.getEmail(), null);
            return ResponseEntity.ok(ApiResponse.success("Login successful", response));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    /**
     * Google / Clerk OAuth login for Faculty.
     * Frontend sends googleId + email + name (resolved from the Clerk session).
     */
    @PostMapping("/google")
    public ResponseEntity<?> googleLogin(@RequestBody GoogleAuthRequest request) {
        try {
            if (request.getGoogleId() == null || request.getEmail() == null) {
                return ResponseEntity.badRequest()
                        .body(ApiResponse.error("googleId and email are required"));
            }
            AuthResponse response = authService.googleLogin(
                    request.getGoogleId(), request.getEmail(), request.getName());
            logService.log(
                    User.builder().id(response.getId()).build(),
                    null, "LOGIN", "Faculty logged in via Google: " + request.getEmail(), null);
            return ResponseEntity.ok(ApiResponse.success("Google login successful", response));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    /**
     * Student login using studentId + password (for class-join students).
     */
    @PostMapping("/student-login")
    public ResponseEntity<?> studentLogin(@RequestBody Map<String, String> body) {
        try {
            String studentId = body.get("studentId");
            String password  = body.get("password");
            if (studentId == null || password == null) {
                return ResponseEntity.badRequest().body(ApiResponse.error("studentId and password are required"));
            }
            AuthResponse response = authService.studentLoginById(studentId, password);
            return ResponseEntity.ok(ApiResponse.success("Login successful", response));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    /**
     * Student self-registers via a faculty class join link.
     */
    @PostMapping("/class/join")
    public ResponseEntity<?> joinClass(@Valid @RequestBody ClassJoinRequest request) {
        try {
            AuthResponse response = authService.joinClass(request);
            return ResponseEntity.ok(ApiResponse.success("Joined class successfully", response));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    /**
     * Validate a class join code (student opens the link — check it's valid before showing form).
     */
    @GetMapping("/class/{code}")
    public ResponseEntity<?> validateClassCode(@PathVariable String code) {
        try {
            Map<String, Object> info = authService.getClassInfo(code);
            return ResponseEntity.ok(ApiResponse.success("Valid class link", info));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    /**
     * Get invite details by token (student opens invite link).
     */
    @GetMapping("/invite/{token}")
    public ResponseEntity<?> getInviteDetails(@PathVariable String token) {
        try {
            Map<String, Object> details = authService.getInviteDetails(token);
            return ResponseEntity.ok(ApiResponse.success("Invite details retrieved", details));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    /**
     * Student accepts invite and sets password.
     */
    @PostMapping("/invite/accept")
    public ResponseEntity<?> acceptInvite(@Valid @RequestBody SetPasswordRequest request) {
        try {
            AuthResponse response = authService.acceptInvite(request);
            logService.log(
                    User.builder().id(response.getId()).build(),
                    null, "LOGIN", "Student accepted invite: " + response.getEmail(), null);
            return ResponseEntity.ok(ApiResponse.success("Account setup complete", response));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @GetMapping("/me")
    public ResponseEntity<?> getCurrentUser() {
        try {
            User user = authService.getCurrentUser();
            // Return a safe subset — never expose the password hash
            java.util.Map<String, Object> safe = new java.util.HashMap<>();
            safe.put("id",         user.getId());
            safe.put("name",       user.getName());
            safe.put("email",      user.getEmail());
            safe.put("role",       user.getRole().name());
            safe.put("department", user.getDepartment());
            safe.put("semester",   user.getSemester());
            safe.put("enrollmentNo", user.getEnrollmentNo());
            return ResponseEntity.ok(ApiResponse.success("User retrieved", safe));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }
}
