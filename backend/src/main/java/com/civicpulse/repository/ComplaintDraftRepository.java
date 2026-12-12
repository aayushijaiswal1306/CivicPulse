package com.civicpulse.repository;

import com.civicpulse.entity.ComplaintDraft;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface ComplaintDraftRepository extends JpaRepository<ComplaintDraft, Long> {
    List<ComplaintDraft> findByUserIdOrderByUpdatedAtDesc(Long userId);
    Optional<ComplaintDraft> findByUserIdAndLocalUuid(Long userId, String localUuid);
}
