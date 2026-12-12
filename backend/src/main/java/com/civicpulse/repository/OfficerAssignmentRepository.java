package com.civicpulse.repository;

import com.civicpulse.entity.OfficerAssignment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface OfficerAssignmentRepository extends JpaRepository<OfficerAssignment, Long> {
    List<OfficerAssignment> findByComplaintIdOrderByAssignedAtDesc(Long complaintId);
}
