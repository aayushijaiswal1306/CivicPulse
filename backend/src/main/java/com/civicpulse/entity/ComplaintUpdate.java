package com.civicpulse.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "complaint_updates")
public class ComplaintUpdate {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "complaint_id", nullable = false)
    private Long complaintId;

    @Column(name = "field_officer_id", nullable = false)
    private Long fieldOfficerId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ComplaintStatus status;

    @Column(length = 1000)
    private String note;

    private String contractor;
    private String supervisor;

    @Column(length = 1000)
    private String materials;

    @Column(name = "dispatch_time")
    private Instant dispatchTime;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getComplaintId() { return complaintId; }
    public void setComplaintId(Long complaintId) { this.complaintId = complaintId; }
    public Long getFieldOfficerId() { return fieldOfficerId; }
    public void setFieldOfficerId(Long fieldOfficerId) { this.fieldOfficerId = fieldOfficerId; }
    public ComplaintStatus getStatus() { return status; }
    public void setStatus(ComplaintStatus status) { this.status = status; }
    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
    public String getContractor() { return contractor; }
    public void setContractor(String contractor) { this.contractor = contractor; }
    public String getSupervisor() { return supervisor; }
    public void setSupervisor(String supervisor) { this.supervisor = supervisor; }
    public String getMaterials() { return materials; }
    public void setMaterials(String materials) { this.materials = materials; }
    public Instant getDispatchTime() { return dispatchTime; }
    public void setDispatchTime(Instant dispatchTime) { this.dispatchTime = dispatchTime; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
