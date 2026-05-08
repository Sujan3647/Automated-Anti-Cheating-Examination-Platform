package com.examguard.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "users")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String password;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    @Column(name = "enabled")
    @Builder.Default
    private boolean enabled = true;

    @Column(name = "enrollment_no")
    private String enrollmentNo;

    private String department;

    private Integer semester;

    // Google OAuth fields
    @Column(name = "google_id")
    private String googleId;

    @Enumerated(EnumType.STRING)
    @Column(name = "auth_provider")
    @Builder.Default
    private AuthProvider authProvider = AuthProvider.LOCAL;

    // Invite token for student onboarding
    @Column(name = "invite_token", unique = true)
    private String inviteToken;

    @Column(name = "invite_accepted")
    @Builder.Default
    private boolean inviteAccepted = false;

    // Which faculty created this student
    @Column(name = "created_by_faculty_id")
    private Long createdByFacultyId;

    // Class join code — faculty shares this link, anyone can self-register as a student
    @Column(name = "class_join_code", unique = true)
    private String classJoinCode;

    // Whether the class join link is currently accepting new students
    @Column(name = "class_join_enabled", nullable = false, columnDefinition = "boolean default true")
    @Builder.Default
    private Boolean classJoinEnabled = true;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }

    public enum Role {
        FACULTY, STUDENT
    }

    public enum AuthProvider {
        LOCAL, GOOGLE
    }
}
