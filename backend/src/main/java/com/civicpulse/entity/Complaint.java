package com.civicpulse.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "complaints")
public class Complaint {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 20)
    private String code;

    @Column(nullable = false)
    private String title;

    @Column(nullable = false, length = 2000)
    private String description;

    @Column(nullable = false)
    private String category;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ComplaintStatus status = ComplaintStatus.SUBMITTED;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Priority priority = Priority.MEDIUM;

    private Double lat;
    private Double lng;

    @Column(nullable = false)
    private String address;

    @Column(name = "area", nullable = false)
    private String area;

    @Column(name = "citizen_id", nullable = false)
    private Long citizenId;

    @Column(name = "officer_id")
    private Long officerId;

    private String department;

    private Instant deadline;

    @Column(name = "closed_at")
    private Instant closedAt;

    @Column(name = "local_uuid", unique = true)
    private String localUuid;

    @Column(name = "rejection_reason", length = 1000)
    private String rejectionReason;

    @Column(length = 1000)
    private String instructions;

    @Column(name = "officer_accepted")
    private Boolean officerAccepted;

    @Column(name = "officer_stage")
    private String officerStage;

    @Column(name = "reported_by_officer")
    private boolean reportedByOfficer = false;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @PreUpdate
    public void preUpdate() {
        this.updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public ComplaintStatus getStatus() { return status; }
    public void setStatus(ComplaintStatus status) { this.status = status; }
    public Priority getPriority() { return priority; }
    public void setPriority(Priority priority) { this.priority = priority; }
    public Double getLat() { return lat; }
    public void setLat(Double lat) { this.lat = lat; }
    public Double getLng() { return lng; }
    public void setLng(Double lng) { this.lng = lng; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public String getArea() { return area; }
    public void setArea(String area) { this.area = area; }
    public Long getCitizenId() { return citizenId; }
    public void setCitizenId(Long citizenId) { this.citizenId = citizenId; }
    public Long getOfficerId() { return officerId; }
    public void setOfficerId(Long officerId) { this.officerId = officerId; }
    public String getDepartment() { return department; }
    public void setDepartment(String department) { this.department = department; }
    public Instant getDeadline() { return deadline; }
    public void setDeadline(Instant deadline) { this.deadline = deadline; }
    public Instant getClosedAt() { return closedAt; }
    public void setClosedAt(Instant closedAt) { this.closedAt = closedAt; }
    public String getLocalUuid() { return localUuid; }
    public void setLocalUuid(String localUuid) { this.localUuid = localUuid; }
    public String getRejectionReason() { return rejectionReason; }
    public void setRejectionReason(String rejectionReason) { this.rejectionReason = rejectionReason; }
    public String getInstructions() { return instructions; }
    public void setInstructions(String instructions) { this.instructions = instructions; }
    public Boolean getOfficerAccepted() { return officerAccepted; }
    public void setOfficerAccepted(Boolean officerAccepted) { this.officerAccepted = officerAccepted; }
    public String getOfficerStage() { return officerStage; }
    public void setOfficerStage(String officerStage) { this.officerStage = officerStage; }
    public boolean isReportedByOfficer() { return reportedByOfficer; }
    public void setReportedByOfficer(boolean reportedByOfficer) { this.reportedByOfficer = reportedByOfficer; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
