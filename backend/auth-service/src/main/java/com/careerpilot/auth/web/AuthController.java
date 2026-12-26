package com.careerpilot.auth.web;

import com.careerpilot.auth.web.AuthDtos.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@Valid @RequestBody RegisterRequest req) {
        return authService.register(req);
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest req) {
        return authService.login(req);
    }

    /** X-User-Id is added by the API Gateway after it validates the JWT. */
    @GetMapping("/me")
    public UserResponse me(@RequestHeader("X-User-Id") Long userId) {
        return authService.me(userId);
    }

    @PutMapping("/me")
    public UserResponse updateMe(@RequestHeader("X-User-Id") Long userId,
                                 @Valid @RequestBody UpdateProfileRequest req) {
        return authService.updateProfile(userId, req);
    }
}
