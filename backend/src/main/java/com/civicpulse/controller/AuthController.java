package com.civicpulse.controller;

import com.civicpulse.dto.AuthDto.*;
import com.civicpulse.entity.Profile;
import com.civicpulse.entity.Role;
import com.civicpulse.repository.ProfileRepository;
import com.civicpulse.security.JwtService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final ProfileRepository profileRepo;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthController(ProfileRepository profileRepo, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.profileRepo = profileRepo;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @PostMapping("/register")
    public AuthResponse register(@Valid @RequestBody RegisterRequest req) {
        if (profileRepo.existsByEmail(req.email())) {
            throw new IllegalStateException("Email already registered");
        }
        Profile p = new Profile(
                req.name(),
                req.email(),
                req.phone(),
                passwordEncoder.encode(req.password()),
                Role.CITIZEN, // Self-registration ALWAYS creates a CITIZEN
                req.ward() != null ? req.ward() : "Ward 42"
        );
        Profile saved = profileRepo.save(p);
        String token = jwtService.generateToken(saved.getId(), saved.getEmail(), saved.getRole().name());
        return new AuthResponse(token, toSummary(saved));
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest req) {
        Profile p = profileRepo.findByEmail(req.email())
                .orElseThrow(() -> new IllegalArgumentException("Invalid email or password"));
        if (!passwordEncoder.matches(req.password(), p.getPasswordHash())) {
            throw new IllegalArgumentException("Invalid email or password");
        }
        String token = jwtService.generateToken(p.getId(), p.getEmail(), p.getRole().name());
        return new AuthResponse(token, toSummary(p));
    }

    @GetMapping("/me")
    public UserSummary me(@AuthenticationPrincipal Profile profile) {
        if (profile == null) {
            throw new IllegalArgumentException("Not authenticated");
        }
        return toSummary(profile);
    }

    @GetMapping("/officers")
    public List<UserSummary> listFieldOfficers() {
        return profileRepo.findByRole(Role.FIELD_OFFICER).stream()
                .map(this::toSummary)
                .toList();
    }

    @PutMapping("/profile")
    @PreAuthorize("isAuthenticated()")
    public UserSummary updateProfile(
            @Valid @RequestBody UpdateProfileRequest req,
            @AuthenticationPrincipal Profile profile) {
        profile.setName(req.name());
        if (req.phone() != null) profile.setPhone(req.phone());
        if (req.ward() != null) profile.setWard(req.ward());
        return toSummary(profileRepo.save(profile));
    }

    @GetMapping("/users")
    @PreAuthorize("hasRole('MUNICIPAL_OFFICER')")
    public List<UserSummary> listAllUsers() {
        return profileRepo.findAll().stream()
                .map(this::toSummary)
                .toList();
    }

    private UserSummary toSummary(Profile p) {
        return new UserSummary(p.getId(), p.getName(), p.getEmail(), p.getPhone(), p.getRole(), p.getWard());
    }
}
