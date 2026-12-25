package com.civicpulse.service;

import com.civicpulse.dto.ComplaintDto.*;
import com.civicpulse.entity.*;
import com.civicpulse.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;

@Service
public class ComplaintService {

    private final ComplaintRepository complaintRepo;
    private final ProfileRepository profileRepo;
    private final ComplaintImageRepository imageRepo;
    private final CommunityVoteRepository voteRepo;
    private final OfficerAssignmentRepository assignmentRepo;
    private final ComplaintUpdateRepository updateRepo;
    private final VerificationRecordRepository verificationRepo;
    private final EscalationRecordRepository escalationRepo;
    private final NotificationRepository notificationRepo;
    private final ComplaintCodeService codeService;

    public ComplaintService(
            ComplaintRepository complaintRepo,
            ProfileRepository profileRepo,
            ComplaintImageRepository imageRepo,
            CommunityVoteRepository voteRepo,
            OfficerAssignmentRepository assignmentRepo,
            ComplaintUpdateRepository updateRepo,
            VerificationRecordRepository verificationRepo,
            EscalationRecordRepository escalationRepo,
            NotificationRepository notificationRepo,
            ComplaintCodeService codeService) {
        this.complaintRepo = complaintRepo;
        this.profileRepo = profileRepo;
        this.imageRepo = imageRepo;
        this.voteRepo = voteRepo;
        this.assignmentRepo = assignmentRepo;
        this.updateRepo = updateRepo;
        this.verificationRepo = verificationRepo;
        this.escalationRepo = escalationRepo;
        this.notificationRepo = notificationRepo;
        this.codeService = codeService;
    }

    @Transactional
    public ComplaintView create(CreateComplaintRequest req, Profile citizen) {
        if (req.localUuid() != null && !req.localUuid().isBlank()) {
            Optional<Complaint> existing = complaintRepo.findByLocalUuid(req.localUuid());
            if (existing.isPresent()) {
                return toView(existing.get(), citizen.getId());
            }
        }

        Complaint c = new Complaint();
        c.setCode(codeService.nextCode());
        c.setTitle(req.title());
        c.setDescription(req.description());
        c.setCategory(req.category());
        c.setStatus(ComplaintStatus.SUBMITTED);
        c.setPriority(Priority.MEDIUM);
        c.setLat(req.lat() != null ? req.lat() : 12.9716);
        c.setLng(req.lng() != null ? req.lng() : 77.5946);
        c.setAddress(req.address());
        c.setArea(req.area());
        c.setCitizenId(citizen.getId());
        c.setLocalUuid(req.localUuid());
        Complaint saved = complaintRepo.save(c);

        for (Profile admin : profileRepo.findByRole(Role.MUNICIPAL_OFFICER)) {
            notificationRepo.save(new Notification(
                    admin.getId(),
                    saved.getId(),
                    "STATUS_UPDATE",
                    "New grievance " + saved.getCode() + " reported in " + saved.getArea() + ": " + saved.getTitle()
            ));
        }
        return toView(saved, citizen.getId());
    }

    public List<ComplaintView> listAll(Long viewerId) {
        return complaintRepo.findAllByOrderByCreatedAtDesc().stream()
                .map(c -> toView(c, viewerId))
                .toList();
    }

    public List<ComplaintView> listByCitizen(Long citizenId) {
        return complaintRepo.findByCitizenIdOrderByCreatedAtDesc(citizenId).stream()
                .map(c -> toView(c, citizenId))
                .toList();
    }

    public List<ComplaintView> listByOfficer(Long officerId) {
        return complaintRepo.findByOfficerIdOrderByCreatedAtDesc(officerId).stream()
                .map(c -> toView(c, officerId))
                .toList();
    }

    public List<ComplaintView> listUnassigned(Long viewerId) {
        return complaintRepo.findByOfficerIdIsNullOrderByCreatedAtDesc().stream()
                .map(c -> toView(c, viewerId))
                .toList();
    }

    public ComplaintView getById(Long id, Long viewerId) {
        Complaint c = complaintRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Complaint not found"));
        return toView(c, viewerId);
    }

    public ComplaintView getByCode(String code, Long viewerId) {
        Complaint c = complaintRepo.findByCode(code)
                .orElseThrow(() -> new IllegalArgumentException("Complaint not found: " + code));
        return toView(c, viewerId);
    }

    @Transactional
    public ComplaintView toggleVote(Long complaintId, Long userId) {
        Complaint c = complaintRepo.findById(complaintId)
                .orElseThrow(() -> new IllegalArgumentException("Complaint not found"));
        Optional<CommunityVote> existing = voteRepo.findByComplaintIdAndUserId(complaintId, userId);
        if (existing.isPresent()) {
            voteRepo.delete(existing.get());
        } else {
            voteRepo.save(new CommunityVote(complaintId, userId));
        }
        long count = voteRepo.countByComplaintId(complaintId);
        if (count >= 10 && c.getPriority() == Priority.LOW) {
            c.setPriority(Priority.HIGH);
            complaintRepo.save(c);
        } else if (count >= 5 && c.getPriority() == Priority.MEDIUM) {
            c.setPriority(Priority.HIGH);
            complaintRepo.save(c);
        }
        return toView(c, userId);
    }

    @Transactional
    public ComplaintView assign(Long complaintId, AssignRequest req, Profile admin) {
        Complaint c = complaintRepo.findById(complaintId)
                .orElseThrow(() -> new IllegalArgumentException("Complaint not found"));
        Profile officer = profileRepo.findById(req.fieldOfficerId())
                .orElseThrow(() -> new IllegalArgumentException("Field officer not found"));

        int days = Math.max(1, req.slaDays());
        Instant deadline = Instant.now().plus(days, ChronoUnit.DAYS);

        c.setOfficerId(officer.getId());
        c.setDepartment(req.department());
        c.setPriority(req.priority());
        c.setDeadline(deadline);
        c.setInstructions(req.instructions());
        c.setOfficerAccepted(null);
        c.setOfficerStage("ASSIGNED");
        c.setStatus(ComplaintStatus.ASSIGNED);
        complaintRepo.save(c);

        OfficerAssignment assignment = new OfficerAssignment();
        assignment.setComplaintId(c.getId());
        assignment.setFieldOfficerId(officer.getId());
        assignment.setAssignedBy(admin.getId());
        assignment.setDepartment(req.department());
        assignment.setPriority(req.priority());
        assignment.setDeadline(deadline);
        assignmentRepo.save(assignment);

        notificationRepo.save(new Notification(
                officer.getId(), c.getId(), "ASSIGNMENT",
                "Assigned work order " + c.getCode() + " (" + req.department() + ") - SLA " + days + "d"
        ));
        notificationRepo.save(new Notification(
                c.getCitizenId(), c.getId(), "STATUS_UPDATE",
                "Your complaint " + c.getCode() + " has been assigned to " + officer.getName() + " (" + req.department() + ")."
        ));
        return toView(c, admin.getId());
    }

    @Transactional
    public ComplaintView verifyByAdmin(Long complaintId, Profile admin) {
        Complaint c = complaintRepo.findById(complaintId)
                .orElseThrow(() -> new IllegalArgumentException("Complaint not found"));
        c.setStatus(ComplaintStatus.UNDER_REVIEW);
        complaintRepo.save(c);
        notificationRepo.save(new Notification(
                c.getCitizenId(), c.getId(), "STATUS_UPDATE",
                "Your complaint " + c.getCode() + " has been verified by Municipal HQ and queued for dispatch."
        ));
        return toView(c, admin.getId());
    }

    @Transactional
    public ComplaintView officerDecision(Long complaintId, OfficerDecisionRequest req, Profile officer) {
        Complaint c = complaintRepo.findById(complaintId)
                .orElseThrow(() -> new IllegalArgumentException("Complaint not found"));
        if (req.accepted()) {
            c.setOfficerAccepted(true);
            c.setOfficerStage("ACCEPTED");
            complaintRepo.save(c);

            ComplaintUpdate upd = new ComplaintUpdate();
            upd.setComplaintId(c.getId());
            upd.setFieldOfficerId(officer.getId());
            upd.setStatus(c.getStatus());
            upd.setNote("Assignment accepted by " + officer.getName());
            updateRepo.save(upd);

            for (Profile admin : profileRepo.findByRole(Role.MUNICIPAL_OFFICER)) {
                notificationRepo.save(new Notification(
                        admin.getId(), c.getId(), "STATUS_UPDATE",
                        officer.getName() + " accepted assignment " + c.getCode()
                ));
            }
        } else {
            String reason = req.reason() != null && !req.reason().isBlank() ? req.reason() : "Officer unavailable";
            c.setOfficerAccepted(false);
            c.setOfficerStage("REJECTED_BY_OFFICER");
            c.setOfficerId(null);
            c.setStatus(ComplaintStatus.UNDER_REVIEW);
            complaintRepo.save(c);

            ComplaintUpdate upd = new ComplaintUpdate();
            upd.setComplaintId(c.getId());
            upd.setFieldOfficerId(officer.getId());
            upd.setStatus(ComplaintStatus.UNDER_REVIEW);
            upd.setNote("Assignment declined by " + officer.getName() + ": " + reason);
            updateRepo.save(upd);

            for (Profile admin : profileRepo.findByRole(Role.MUNICIPAL_OFFICER)) {
                notificationRepo.save(new Notification(
                        admin.getId(), c.getId(), "OVERDUE_ALERT",
                        officer.getName() + " declined " + c.getCode() + ": " + reason
                ));
            }
        }
        return toView(c, officer.getId());
    }

    @Transactional
    public ComplaintView updateOfficerProgress(Long complaintId, OfficerProgressRequest req, Profile officer) {
        Complaint c = complaintRepo.findById(complaintId)
                .orElseThrow(() -> new IllegalArgumentException("Complaint not found"));
        c.setOfficerAccepted(true);
        c.setOfficerStage(req.stage());
        if ("WORK_STARTED".equalsIgnoreCase(req.stage()) || "ON_THE_WAY".equalsIgnoreCase(req.stage()) || "ARRIVED".equalsIgnoreCase(req.stage())) {
            c.setStatus(ComplaintStatus.IN_PROGRESS);
        }
        complaintRepo.save(c);

        ComplaintUpdate upd = new ComplaintUpdate();
        upd.setComplaintId(c.getId());
        upd.setFieldOfficerId(officer.getId());
        upd.setStatus(c.getStatus());
        upd.setNote("[" + req.stage().replace("_", " ") + "] " + (req.remarks() != null ? req.remarks() : ""));
        upd.setDispatchTime(Instant.now());
        updateRepo.save(upd);

        notificationRepo.save(new Notification(
                c.getCitizenId(), c.getId(), "STATUS_UPDATE",
                "Field update for " + c.getCode() + ": " + req.stage().replace("_", " ")
        ));
        return toView(c, officer.getId());
    }

    @Transactional
    public ComplaintView adminVerifyWork(Long complaintId, AdminVerifyWorkRequest req, Profile admin) {
        Complaint c = complaintRepo.findById(complaintId)
                .orElseThrow(() -> new IllegalArgumentException("Complaint not found"));
        if (req.approved()) {
            c.setStatus(ComplaintStatus.CLOSED);
            c.setOfficerStage("APPROVED_BY_ADMIN");
            c.setClosedAt(Instant.now());
            complaintRepo.save(c);
            if (c.getOfficerId() != null) {
                notificationRepo.save(new Notification(
                        c.getOfficerId(), c.getId(), "VERIFICATION",
                        "Municipal Officer APPROVED resolution for " + c.getCode() + "."
                ));
            }
            notificationRepo.save(new Notification(
                    c.getCitizenId(), c.getId(), "STATUS_UPDATE",
                    "Your complaint " + c.getCode() + " has been verified and RESOLVED by Municipal HQ."
            ));
        } else {
            String reason = req.reason() != null && !req.reason().isBlank() ? req.reason() : "Incomplete repair evidence.";
            c.setStatus(ComplaintStatus.REOPENED);
            c.setOfficerStage("REJECTED_BY_ADMIN");
            c.setRejectionReason(reason);
            complaintRepo.save(c);
            if (c.getOfficerId() != null) {
                notificationRepo.save(new Notification(
                        c.getOfficerId(), c.getId(), "OVERDUE_ALERT",
                        "Municipal Officer REJECTED work for " + c.getCode() + ": " + reason
                ));
            }
        }
        return toView(c, admin.getId());
    }

    @Transactional
    public ComplaintView createOfficerInspectionReport(CreateComplaintRequest req, Profile officer) {
        Complaint c = new Complaint();
        c.setCode(codeService.nextCode());
        c.setTitle(req.title());
        c.setDescription(req.description());
        c.setCategory(req.category());
        c.setStatus(ComplaintStatus.SUBMITTED);
        c.setPriority(Priority.HIGH);
        c.setLat(req.lat() != null ? req.lat() : 12.9716);
        c.setLng(req.lng() != null ? req.lng() : 77.5946);
        c.setAddress(req.address());
        c.setArea(req.area());
        c.setCitizenId(officer.getId());
        c.setReportedByOfficer(true);
        c.setLocalUuid(req.localUuid());
        Complaint saved = complaintRepo.save(c);

        for (Profile admin : profileRepo.findByRole(Role.MUNICIPAL_OFFICER)) {
            notificationRepo.save(new Notification(
                    admin.getId(), saved.getId(), "STATUS_UPDATE",
                    "Field Inspection Report " + saved.getCode() + " submitted by " + officer.getName() + " for review."
            ));
        }
        return toView(saved, officer.getId());
    }

    @Transactional
    public void sendReminder(Long complaintId, Profile admin) {
        Complaint c = complaintRepo.findById(complaintId)
                .orElseThrow(() -> new IllegalArgumentException("Complaint not found"));
        if (c.getOfficerId() != null) {
            notificationRepo.save(new Notification(
                    c.getOfficerId(), c.getId(), "OVERDUE_ALERT",
                    "REMINDER from " + admin.getName() + ": Please expedite " + c.getCode() + " (" + c.getTitle() + ")."
            ));
        }
    }

    @Transactional
    public ComplaintView reject(Long complaintId, RejectRequest req, Profile admin) {
        Complaint c = complaintRepo.findById(complaintId)
                .orElseThrow(() -> new IllegalArgumentException("Complaint not found"));
        c.setStatus(ComplaintStatus.CLOSED);
        c.setClosedAt(Instant.now());
        c.setRejectionReason(req.reason());
        complaintRepo.save(c);

        notificationRepo.save(new Notification(
                c.getCitizenId(), c.getId(), "STATUS_UPDATE",
                "Your complaint " + c.getCode() + " was closed/rejected by Admin: " + req.reason()
        ));
        return toView(c, admin.getId());
    }

    @Transactional
    public ComplaintView mobilize(Long complaintId, MobilizeRequest req, Profile officer) {
        Complaint c = complaintRepo.findById(complaintId)
                .orElseThrow(() -> new IllegalArgumentException("Complaint not found"));
        c.setStatus(ComplaintStatus.IN_PROGRESS);
        complaintRepo.save(c);

        ComplaintUpdate upd = new ComplaintUpdate();
        upd.setComplaintId(c.getId());
        upd.setFieldOfficerId(officer.getId());
        upd.setStatus(ComplaintStatus.IN_PROGRESS);
        upd.setNote(req != null && req.note() != null ? req.note() : "Crew mobilized to site.");
        upd.setDispatchTime(Instant.now());
        updateRepo.save(upd);

        notificationRepo.save(new Notification(
                c.getCitizenId(), c.getId(), "STATUS_UPDATE",
                "Field crew mobilized for " + c.getCode() + ". Work is now In Progress."
        ));
        return toView(c, officer.getId());
    }

    @Transactional
    public ComplaintView resolve(Long complaintId, ResolveRequest req, Profile officer) {
        Complaint c = complaintRepo.findById(complaintId)
                .orElseThrow(() -> new IllegalArgumentException("Complaint not found"));
        c.setStatus(ComplaintStatus.AWAITING_VERIFICATION);
        complaintRepo.save(c);

        ComplaintUpdate upd = new ComplaintUpdate();
        upd.setComplaintId(c.getId());
        upd.setFieldOfficerId(officer.getId());
        upd.setStatus(ComplaintStatus.AWAITING_VERIFICATION);
        upd.setContractor(req.contractor());
        upd.setSupervisor(req.supervisor());
        upd.setMaterials(req.materials());
        upd.setNote(req.note() != null ? req.note() : "Repair completed. Submitted for citizen verification.");
        upd.setDispatchTime(Instant.now());
        updateRepo.save(upd);

        VerificationRecord l1 = new VerificationRecord();
        l1.setComplaintId(c.getId());
        l1.setCitizenId(officer.getId());
        l1.setLevel(1);
        l1.setResult("fixed");
        l1.setComment("L1 Field Officer evidence submitted by " + officer.getName());
        verificationRepo.save(l1);

        notificationRepo.save(new Notification(
                c.getCitizenId(), c.getId(), "VERIFICATION",
                "Repair completed for " + c.getCode() + ". Please verify before/after photos to close."
        ));
        return toView(c, officer.getId());
    }

    @Transactional
    public ComplaintView verify(Long complaintId, VerifyRequest req, Profile citizen) {
        Complaint c = complaintRepo.findById(complaintId)
                .orElseThrow(() -> new IllegalArgumentException("Complaint not found"));

        boolean isFixed = "fixed".equalsIgnoreCase(req.result());
        VerificationRecord l2 = new VerificationRecord();
        l2.setComplaintId(c.getId());
        l2.setCitizenId(citizen.getId());
        l2.setLevel(2);
        l2.setResult(isFixed ? "fixed" : "not_fixed");
        l2.setComment(req.comment());
        verificationRepo.save(l2);

        if (isFixed) {
            c.setStatus(ComplaintStatus.CLOSED);
            c.setClosedAt(Instant.now());
            complaintRepo.save(c);
            if (c.getOfficerId() != null) {
                notificationRepo.save(new Notification(
                        c.getOfficerId(), c.getId(), "VERIFICATION",
                        "Citizen verified and CLOSED " + c.getCode() + "."
                ));
            }
        } else {
            c.setStatus(ComplaintStatus.REOPENED);
            c.setRejectionReason(req.comment() != null ? req.comment() : "Citizen reported issue still exists.");
            complaintRepo.save(c);
            if (c.getOfficerId() != null) {
                notificationRepo.save(new Notification(
                        c.getOfficerId(), c.getId(), "VERIFICATION",
                        "Citizen REOPENED " + c.getCode() + ": " + c.getRejectionReason()
                ));
            }
        }
        return toView(c, citizen.getId());
    }

    public ComplaintView toView(Complaint c, Long viewerId) {
        String citizenName = profileRepo.findById(c.getCitizenId()).map(Profile::getName).orElse("Citizen");
        String citizenPhone = profileRepo.findById(c.getCitizenId()).map(Profile::getPhone).orElse(null);
        String officerName = c.getOfficerId() != null
                ? profileRepo.findById(c.getOfficerId()).map(Profile::getName).orElse("Field Officer")
                : null;
        long voteCount = voteRepo.countByComplaintId(c.getId());
        boolean votedByMe = viewerId != null && voteRepo.existsByComplaintIdAndUserId(c.getId(), viewerId);

        return new ComplaintView(
                c.getId(), c.getCode(), c.getTitle(), c.getDescription(), c.getCategory(),
                c.getStatus(), c.getPriority(), c.getLat(), c.getLng(), c.getAddress(), c.getArea(),
                c.getCitizenId(), citizenName, citizenPhone, c.getOfficerId(), officerName,
                c.getDepartment(), c.getDeadline(), c.getClosedAt(), c.getLocalUuid(), c.getRejectionReason(),
                c.getInstructions(), c.getOfficerAccepted(), c.getOfficerStage(), c.isReportedByOfficer(),
                c.getCreatedAt(), c.getUpdatedAt(), voteCount, votedByMe,
                imageRepo.findByComplaintIdOrderByCreatedAtAsc(c.getId()),
                updateRepo.findByComplaintIdOrderByCreatedAtDesc(c.getId()),
                verificationRepo.findByComplaintIdOrderByCreatedAtDesc(c.getId()),
                escalationRepo.findByComplaintIdOrderByEscalatedAtDesc(c.getId())
        );
    }
}
