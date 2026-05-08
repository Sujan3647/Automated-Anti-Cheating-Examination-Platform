package com.examguard.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class ClassJoinRequest {
    @NotBlank(message = "Class join code is required")
    private String classJoinCode;

    @NotBlank(message = "Student ID is required")
    private String studentId;

    @NotBlank(message = "Password is required")
    private String password;

    private String name; // optional display name
}
