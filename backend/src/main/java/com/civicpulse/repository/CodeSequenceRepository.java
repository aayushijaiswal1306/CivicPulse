package com.civicpulse.repository;

import com.civicpulse.entity.CodeSequence;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CodeSequenceRepository extends JpaRepository<CodeSequence, String> {
}
