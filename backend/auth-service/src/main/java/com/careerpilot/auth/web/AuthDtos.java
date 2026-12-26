package com.careerpilot.auth.web;

import com.careerpilot.auth.user.User;
import jakarta.validation.constraints.*;

/** Request / response bodies (Java records = immutable DTOs). */
public final class AuthDtos {

    private AuthDtos() {}

    public record RegisterRequest(
            @NotBlank @Size(max = 100) String fullName,
            @NotBlank @Email String email,
            @NotBlank @Size(min = 6, max = 100) String password) {}

    public record LoginRequest(@NotBlank @Email String email, @NotBlank String password) {}

    public record UpdateProfileRequest(
            @NotBlank @Size(max = 100) String fullName,
            @Size(max = 100) String targetRole,
            @Min(1) @Max(100) int weeklyGoal) {}

    public record UserResponse(Long id, String fullName, String email, String targetRole, int weeklyGoal) {
        public static UserResponse from(User u) {
            return new UserResponse(u.getId(), u.getFullName(), u.getEmail(), u.getTargetRole(), u.getWeeklyGoal());
        }
    }

    public record AuthResponse(String token, UserResponse user) {}
}
