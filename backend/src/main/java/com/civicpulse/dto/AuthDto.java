package com.civicpulse.dto;

import com.civicpulse.entity.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class AuthDto {

    public record RegisterRequest(
            @NotBlank String name,
            @NotBlank @Email String email,
            String phone,
            @NotBlank @Size(min = 6) String password,
            String ward
    ) {}

    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password
    ) {}

    public record AuthResponse(
            String token,
            UserSummary user
    ) {}

    public record UserSummary(
            Long id,
            String name,
            String email,
            String phone,
            Role role,
            String ward
    ) {}

    public record UpdateProfileRequest(
            @NotBlank String name,
            String phone,
            String ward
    ) {}
}
