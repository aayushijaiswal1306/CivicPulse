package com.civicpulse.repository;

import com.civicpulse.entity.VerificationRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface VerificationRecordRepository extends JpaRepository<VerificationRecord, Long> {
    List<VerificationRecord> findByComplaintIdOrderByCreatedAtDesc(Long complaintId);
}
