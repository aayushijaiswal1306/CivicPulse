package com.civicpulse.repository;

import com.civicpulse.entity.Profile;
import com.civicpulse.entity.Role;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface ProfileRepository extends JpaRepository<Profile, Long> {
    Optional<Profile> findByEmail(String email);
    boolean existsByEmail(String email);
    List<Profile> findByRole(Role role);
}
