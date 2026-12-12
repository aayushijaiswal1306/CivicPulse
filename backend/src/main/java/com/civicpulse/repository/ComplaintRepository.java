package com.civicpulse.repository;

import com.civicpulse.entity.Complaint;
import com.civicpulse.entity.ComplaintStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface ComplaintRepository extends JpaRepository<Complaint, Long> {
    Optional<Complaint> findByCode(String code);
    Optional<Complaint> findByLocalUuid(String localUuid);
    List<Complaint> findByCitizenIdOrderByCreatedAtDesc(Long citizenId);
    List<Complaint> findByOfficerIdOrderByCreatedAtDesc(Long officerId);
    List<Complaint> findByStatusOrderByCreatedAtDesc(ComplaintStatus status);
    List<Complaint> findByOfficerIdIsNullOrderByCreatedAtDesc();
    List<Complaint> findByDeadlineBeforeAndStatusNotIn(Instant now, List<ComplaintStatus> excluded);
    List<Complaint> findAllByOrderByCreatedAtDesc();
}
