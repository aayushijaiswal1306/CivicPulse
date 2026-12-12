package com.civicpulse.service;

import com.civicpulse.entity.*;
import com.civicpulse.repository.*;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

@Service
public class EscalationSchedulerService {

    private final ComplaintRepository complaintRepo;
    private final EscalationRecordRepository escalationRepo;
    private final NotificationRepository notificationRepo;
    private final ProfileRepository profileRepo;

    public EscalationSchedulerService(
            ComplaintRepository complaintRepo,
            EscalationRecordRepository escalationRepo,
            NotificationRepository notificationRepo,
            ProfileRepository profileRepo) {
        this.complaintRepo = complaintRepo;
        this.escalationRepo = escalationRepo;
        this.notificationRepo = notificationRepo;
        this.profileRepo = profileRepo;
    }

    @Scheduled(fixedRate = 3600000) // Hourly
    @Transactional
    public void runEscalationCheck() {
        Instant now = Instant.now();
        List<ComplaintStatus> terminalOrPendingVerification = List.of(
                ComplaintStatus.CLOSED,
                ComplaintStatus.AWAITING_VERIFICATION,
                ComplaintStatus.SUBMITTED
        );
        List<Complaint> overdue = complaintRepo.findByDeadlineBeforeAndStatusNotIn(now, terminalOrPendingVerification);
        List<Profile> admins = profileRepo.findByRole(Role.MUNICIPAL_OFFICER);

        for (Complaint c : overdue) {
            long overdueHours = Duration.between(c.getDeadline(), now).toHours();
            int tier = overdueHours >= 72 ? 3 : (overdueHours >= 24 ? 2 : 1);
            String escalatedTo = switch (tier) {
                case 3 -> "Chief Municipal Commissioner";
                case 2 -> "Executive Engineer";
                default -> "Assistant Executive Engineer";
            };

            if (!escalationRepo.existsByComplaintIdAndEscalationTier(c.getId(), tier)) {
                EscalationRecord rec = new EscalationRecord();
                rec.setComplaintId(c.getId());
                rec.setEscalatedAt(now);
                rec.setEscalationTier(tier);
                rec.setEscalatedTo(escalatedTo);
                rec.setReason("SLA deadline exceeded by " + Math.max(1, overdueHours) + "h");
                escalationRepo.save(rec);

                if (c.getPriority() != Priority.CRITICAL) {
                    c.setPriority(tier >= 2 ? Priority.CRITICAL : Priority.HIGH);
                    complaintRepo.save(c);
                }

                String msg = String.format("OVERDUE ESCALATION (Tier %d - %s): %s [%s] exceeded SLA.",
                        tier, escalatedTo, c.getCode(), c.getTitle());

                if (c.getOfficerId() != null) {
                    notificationRepo.save(new Notification(c.getOfficerId(), c.getId(), "OVERDUE_ALERT", msg));
                }
                for (Profile admin : admins) {
                    notificationRepo.save(new Notification(admin.getId(), c.getId(), "OVERDUE_ALERT", msg));
                }
            }
        }
    }
}
