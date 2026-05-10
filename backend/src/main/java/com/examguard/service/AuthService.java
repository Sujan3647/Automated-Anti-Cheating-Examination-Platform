package com.examguard.service;

import com.examguard.dto.*;
import com.examguard.entity.User;
import com.examguard.repository.UserRepository;
import com.examguard.security.CustomUserDetails;
import com.examguard.security.JwtTokenProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.Map;
import java.util.HashMap;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtTokenProvider tokenProvider;

    /**
     * Google OAuth login for FACULTY only.
     * Verifies the Google ID token, creates user if first-time, returns JWT.
     */
    public AuthResponse googleLogin(String googleId, String email, String name) {
        // Check if user exists with this googleId
        User user = userRepository.findByGoogleId(googleId).orElse(null);

        if (user == null) {
            // Check if email is already registered
            user = userRepository.findByEmail(email).orElse(null);

            if (user != null) {
                // Link Google ID to existing faculty account
                if (user.getRole() != User.Role.FACULTY) {
                    throw new RuntimeException("This email is registered as a student. Faculty must use Google login.");
                }
                user.setGoogleId(googleId);
                user.setAuthProvider(User.AuthProvider.GOOGLE);
                userRepository.save(user);
            } else {
                // Create new faculty user
                user = User.builder()
                        .name(name)
                        .email(email)
                        .password(passwordEncoder.encode(UUID.randomUUID().toString()))
                        .role(User.Role.FACULTY)
                        .googleId(googleId)
                        .authProvider(User.AuthProvider.GOOGLE)
                        .enabled(true)
                        .build();
                userRepository.save(user);
            }
        }

        // Ensure user is faculty
        if (user.getRole() != User.Role.FACULTY) {
            throw new RuntimeException("Google login is only available for faculty members.");
        }

        String token = tokenProvider.generateTokenFromEmail(
                user.getEmail(), user.getId(), user.getRole().name());

        return AuthResponse.builder()
                .token(token)
                .type("Bearer")
                .id(user.getId())
                .name(user.getName())
                .email(user.getEmail())
                .role(user.getRole().name())
                .build();
    }

    /**
     * Student login with email + password.
     */
    public AuthResponse login(LoginRequest request) {
        // Only allow LOCAL auth students to login with password
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new RuntimeException("Invalid email or password"));

        if (user.getRole() != User.Role.STUDENT) {
            throw new RuntimeException("Faculty members must login with Google.");
        }

        if (!user.isInviteAccepted()) {
            throw new RuntimeException("Please accept your invite and set your password first.");
        }

        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        request.getEmail(), request.getPassword()));

        SecurityContextHolder.getContext().setAuthentication(authentication);
        String token = tokenProvider.generateToken(authentication);

        CustomUserDetails userDetails = (CustomUserDetails) authentication.getPrincipal();

        return AuthResponse.builder()
                .token(token)
                .type("Bearer")
                .id(userDetails.getId())
                .name(userDetails.getName())
                .email(userDetails.getEmail())
                .role(userDetails.getRole())
                .build();
    }

    /**
     * Faculty creates a student account and generates an invite token.
     */
    public Map<String, Object> createStudent(CreateStudentRequest request, User faculty) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new RuntimeException("Email is already registered");
        }

        String inviteToken = UUID.randomUUID().toString();
        String tempPassword = UUID.randomUUID().toString();

        User student = User.builder()
                .name(request.getName())
                .email(request.getEmail())
                .password(passwordEncoder.encode(tempPassword))
                .role(User.Role.STUDENT)
                .enrollmentNo(request.getEnrollmentNo())
                .department(request.getDepartment())
                .semester(request.getSemester())
                .authProvider(User.AuthProvider.LOCAL)
                .inviteToken(inviteToken)
                .inviteAccepted(false)
                .createdByFacultyId(faculty.getId())
                .enabled(true)
                .build();

        userRepository.save(student);

        Map<String, Object> result = new HashMap<>();
        result.put("studentId", student.getId());
        result.put("name", student.getName());
        result.put("email", student.getEmail());
        result.put("inviteToken", inviteToken);
        result.put("enrollmentNo", student.getEnrollmentNo());
        result.put("department", student.getDepartment());
        result.put("semester", student.getSemester());
        result.put("inviteAccepted", false);
        return result;
    }

    /**
     * Get invite details by token (used when student opens invite link).
     */
    public Map<String, Object> getInviteDetails(String token) {
        User student = userRepository.findByInviteToken(token)
                .orElseThrow(() -> new RuntimeException("Invalid or expired invite link"));

        if (student.isInviteAccepted()) {
            throw new RuntimeException("This invite has already been used. Please login instead.");
        }

        Map<String, Object> result = new HashMap<>();
        result.put("name", student.getName());
        result.put("email", student.getEmail());
        result.put("department", student.getDepartment());
        result.put("enrollmentNo", student.getEnrollmentNo());
        return result;
    }

    /**
     * Student accepts invite and sets their password.
     */
    public AuthResponse acceptInvite(SetPasswordRequest request) {
        User student = userRepository.findByInviteToken(request.getToken())
                .orElseThrow(() -> new RuntimeException("Invalid or expired invite link"));

        if (student.isInviteAccepted()) {
            throw new RuntimeException("This invite has already been used. Please login instead.");
        }

        student.setPassword(passwordEncoder.encode(request.getPassword()));
        student.setInviteAccepted(true);
        userRepository.save(student);

        String jwtToken = tokenProvider.generateTokenFromEmail(
                student.getEmail(), student.getId(), student.getRole().name());

        return AuthResponse.builder()
                .token(jwtToken)
                .type("Bearer")
                .id(student.getId())
                .name(student.getName())
                .email(student.getEmail())
                .role(student.getRole().name())
                .build();
    }

    /**
     * Get students created by a faculty member.
     */
    public List<Map<String, Object>> getFacultyStudents(Long facultyId) {
        List<User> students = userRepository.findByCreatedByFacultyId(facultyId);
        return students.stream().map(s -> {
            Map<String, Object> map = new HashMap<>();
            map.put("id", s.getId());
            map.put("name", s.getName());
            map.put("email", s.getEmail());
            map.put("enrollmentNo", s.getEnrollmentNo());
            map.put("department", s.getDepartment());
            map.put("semester", s.getSemester());
            map.put("inviteToken", s.getInviteToken());
            map.put("inviteAccepted", s.isInviteAccepted());
            map.put("createdAt", s.getCreatedAt());
            return map;
        }).collect(Collectors.toList());
    }

    public User getCurrentUser() {
        CustomUserDetails userDetails = (CustomUserDetails) SecurityContextHolder
                .getContext().getAuthentication().getPrincipal();
        return userRepository.findById(userDetails.getId())
                .orElseThrow(() -> new RuntimeException("User not found"));
    }

    /**
     * Generate (or regenerate) a class join code for a faculty member.
     * The code is a short UUID that faculty shares as a link.
     */
    public String generateClassJoinCode(User faculty) {
        String code = UUID.randomUUID().toString().replace("-", "").substring(0, 12);
        faculty.setClassJoinCode(code);
        userRepository.save(faculty);
        return code;
    }

    /**
     * Get the current class join code for a faculty, creating one if absent.
     */
    public String getOrCreateClassJoinCode(User faculty) {
        if (faculty.getClassJoinCode() == null) {
            return generateClassJoinCode(faculty);
        }
        return faculty.getClassJoinCode();
    }

    /**
     * Student self-registers via a faculty class join link.
     * They pick their own studentId (enrollment no) and password.
     */
    public AuthResponse joinClass(ClassJoinRequest request) {
        // Find the faculty who owns this join code
        User faculty = userRepository.findByClassJoinCode(request.getClassJoinCode())
                .orElseThrow(() -> new RuntimeException("Invalid class join link"));

        // Check if faculty has disabled the link
        if (!Boolean.TRUE.equals(faculty.getClassJoinEnabled())) {
            throw new RuntimeException("This class is not currently accepting new students.");
        }

        String syntheticEmail = request.getStudentId().toLowerCase().trim()
                + "@student." + faculty.getId() + ".examguard.local";

        if (userRepository.existsByEmail(syntheticEmail)) {
            throw new RuntimeException("Student ID '" + request.getStudentId() + "' is already taken. Please choose another.");
        }

        String displayName = (request.getName() != null && !request.getName().isBlank())
                ? request.getName().trim()
                : request.getStudentId();

        User student = User.builder()
                .name(displayName)
                .email(syntheticEmail)
                .password(passwordEncoder.encode(request.getPassword()))
                .role(User.Role.STUDENT)
                .enrollmentNo(request.getStudentId().trim())
                .authProvider(User.AuthProvider.LOCAL)
                .inviteAccepted(true)
                .createdByFacultyId(faculty.getId())
                .enabled(true)
                .build();

        userRepository.save(student);

        String token = tokenProvider.generateTokenFromEmail(
                student.getEmail(), student.getId(), student.getRole().name());

        return AuthResponse.builder()
                .token(token)
                .type("Bearer")
                .id(student.getId())
                .name(student.getName())
                .email(student.getEmail())
                .role(student.getRole().name())
                .build();
    }

    /**
     * Student login using studentId + password (for class-join students).
     * Tries enrollmentNo lookup first, then falls back to email.
     */
    public AuthResponse studentLogin(String studentId, String password, Long facultyId) {
        String syntheticEmail = studentId.toLowerCase().trim()
                + "@student." + facultyId + ".examguard.local";

        User user = userRepository.findByEmail(syntheticEmail)
                .orElseThrow(() -> new RuntimeException("Invalid Student ID or password"));

        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(syntheticEmail, password));

        SecurityContextHolder.getContext().setAuthentication(authentication);
        String token = tokenProvider.generateToken(authentication);
        CustomUserDetails userDetails = (CustomUserDetails) authentication.getPrincipal();

        return AuthResponse.builder()
                .token(token)
                .type("Bearer")
                .id(userDetails.getId())
                .name(userDetails.getName())
                .email(userDetails.getEmail())
                .role(userDetails.getRole())
                .build();
    }

    /**
     * Student login by enrollmentNo + password — works across all faculty classes.
     */
    public AuthResponse studentLoginById(String studentId, String password) {
        // Find student by enrollmentNo
        User student = userRepository.findByEnrollmentNo(studentId.trim())
                .orElseThrow(() -> new RuntimeException("Invalid Student ID or password"));

        if (student.getRole() != User.Role.STUDENT) {
            throw new RuntimeException("Invalid Student ID or password");
        }

        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(student.getEmail(), password));

        SecurityContextHolder.getContext().setAuthentication(authentication);
        String token = tokenProvider.generateToken(authentication);
        CustomUserDetails userDetails = (CustomUserDetails) authentication.getPrincipal();

        return AuthResponse.builder()
                .token(token)
                .type("Bearer")
                .id(userDetails.getId())
                .name(userDetails.getName())
                .email(userDetails.getEmail())
                .role(userDetails.getRole())
                .build();
    }

    /**
     * Get total number of students under a faculty.
     */
    public long getStudentCount(Long facultyId) {
        return userRepository.countByCreatedByFacultyId(facultyId);
    }

    /**
     * Returns basic info about the faculty who owns this class join code.
     */
    public Map<String, Object> getClassInfo(String code) {
        User faculty = userRepository.findByClassJoinCode(code)
                .orElseThrow(() -> new RuntimeException("Invalid class join link"));
        Map<String, Object> info = new HashMap<>();
        info.put("facultyName", faculty.getName());
        info.put("facultyId", faculty.getId());
        info.put("classJoinCode", code);
        info.put("joinEnabled", Boolean.TRUE.equals(faculty.getClassJoinEnabled()));
        return info;
    }

    /**
     * Toggle the class join link on/off for a faculty member.
     */
    public boolean toggleClassJoin(User faculty) {
        boolean current = Boolean.TRUE.equals(faculty.getClassJoinEnabled());
        faculty.setClassJoinEnabled(!current);
        userRepository.save(faculty);
        return faculty.getClassJoinEnabled();
    }

    @org.springframework.transaction.annotation.Transactional
    public void clearFacultyStudents(Long facultyId) {
        userRepository.deleteByCreatedByFacultyId(facultyId);
    }
}
