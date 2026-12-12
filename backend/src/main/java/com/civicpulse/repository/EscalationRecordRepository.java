package com.civicpulse.repository;

import com.civicpulse.entity.EscalationRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface EscalationRecordRepository extends JpaRepository<EscalationRecord, Long> {
    List<EscalationRecord> findAllByOrderByEscalatedAtDesc();
    List<EscalationRecord> findByComplaintIdOrderByEscalatedAtDesc(Long complaintId);
    boolean existsByComplaintIdAndEscalationTier(Long complaintId, int escalationTier);
}
