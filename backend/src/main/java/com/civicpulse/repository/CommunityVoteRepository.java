package com.civicpulse.repository;

import com.civicpulse.entity.CommunityVote;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface CommunityVoteRepository extends JpaRepository<CommunityVote, Long> {
    long countByComplaintId(Long complaintId);
    boolean existsByComplaintIdAndUserId(Long complaintId, Long userId);
    Optional<CommunityVote> findByComplaintIdAndUserId(Long complaintId, Long userId);
}
