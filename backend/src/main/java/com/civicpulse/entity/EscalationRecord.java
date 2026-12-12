package com.civicpulse.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "escalation_records")
public class EscalationRecord {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "complaint_id", nullable = false)
    private Long complaintId;

    @Column(name = "escalated_at", nullable = false)
    private Instant escalatedAt = Instant.now();

    @Column(nullable = false, length = 1000)
    private String reason;

    @Column(name = "escalation_tier", nullable = false)
    private int escalationTier; // 1 = AEE, 2 = EE, 3 = Chief Municipal Commissioner

    @Column(name = "escalated_to", nullable = false)
    private String escalatedTo;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getComplaintId() { return complaintId; }
    public void setComplaintId(Long complaintId) { this.complaintId = complaintId; }
    public Instant getEscalatedAt() { return escalatedAt; }
    public void setEscalatedAt(Instant escalatedAt) { this.escalatedAt = escalatedAt; }
    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }
    public int getEscalationTier() { return escalationTier; }
    public void setEscalationTier(int escalationTier) { this.escalationTier = escalationTier; }
    public String getEscalatedTo() { return escalatedTo; }
    public void setEscalatedTo(String escalatedTo) { this.escalatedTo = escalatedTo; }
}
