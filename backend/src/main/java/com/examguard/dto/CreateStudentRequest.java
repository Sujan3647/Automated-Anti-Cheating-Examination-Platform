package com.examguard.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class CreateStudentRequest {
    @NotBlank(message = "Name is required")
    private String name;

    @NotBlank(message = "Email is required")
    @Email(message = "Email must be valid")
    private String email;

    // Optional: faculty can set initial password, or leave blank for invite flow
    private String password;

    // Student-specific fields
    private String enrollmentNo;
    private String department;
    private Integer semester;
}
