package com.civicpulse.dto;

import com.civicpulse.entity.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;
import java.util.List;

public class ComplaintDto {

    public record CreateComplaintRequest(
            @NotBlank String title,
            @NotBlank String description,
            @NotBlank String category,
            Double lat,
            Double lng,
            @NotBlank String address,
            @NotBlank String area,
            String localUuid
    ) {}

    public record AssignRequest(
            @NotNull Long fieldOfficerId,
            @NotBlank String department,
            @NotNull Priority priority,
            int slaDays,
            String instructions
    ) {}

    public record OfficerDecisionRequest(
            boolean accepted,
            String reason
    ) {}

    public record OfficerProgressRequest(
            @NotBlank String stage, // ON_THE_WAY | ARRIVED | WORK_STARTED
            String remarks
    ) {}

    public record AdminVerifyWorkRequest(
            boolean approved,
            String reason
    ) {}

    public record MobilizeRequest(
            String note
    ) {}

    public record ResolveRequest(
            @NotBlank String contractor,
            @NotBlank String supervisor,
            @NotBlank String materials,
            String note
    ) {}

    public record VerifyRequest(
            @NotBlank String result, // fixed | not_fixed
            String comment
    ) {}

    public record RejectRequest(
            @NotBlank String reason
    ) {}

    public record DraftSyncRequest(
            @NotBlank String localUuid,
            @NotBlank String payload
    ) {}

    public record ComplaintView(
            Long id,
            String code,
            String title,
            String description,
            String category,
            ComplaintStatus status,
            Priority priority,
            Double lat,
            Double lng,
            String address,
            String area,
            Long citizenId,
            String citizenName,
            String citizenPhone,
            Long officerId,
            String officerName,
            String department,
            Instant deadline,
            Instant closedAt,
            String localUuid,
            String rejectionReason,
            String instructions,
            Boolean officerAccepted,
            String officerStage,
            boolean reportedByOfficer,
            Instant createdAt,
            Instant updatedAt,
            long voteCount,
            boolean votedByMe,
            List<ComplaintImage> images,
            List<ComplaintUpdate> updates,
            List<VerificationRecord> verifications,
            List<EscalationRecord> escalations
    ) {}
}
