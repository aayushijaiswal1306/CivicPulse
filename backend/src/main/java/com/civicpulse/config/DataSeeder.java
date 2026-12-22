package com.civicpulse.config;

import com.civicpulse.entity.*;
import com.civicpulse.repository.*;
import com.civicpulse.service.ComplaintCodeService;
import com.civicpulse.service.EscalationSchedulerService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Component
public class DataSeeder implements CommandLineRunner {

    private final ProfileRepository profileRepo;
    private final ComplaintRepository complaintRepo;
    private final ComplaintImageRepository imageRepo;
    private final CommunityVoteRepository voteRepo;
    private final NotificationRepository notificationRepo;
    private final PasswordEncoder passwordEncoder;
    private final ComplaintCodeService codeService;
    private final EscalationSchedulerService escalationScheduler;

    public DataSeeder(
            ProfileRepository profileRepo,
            ComplaintRepository complaintRepo,
            ComplaintImageRepository imageRepo,
            CommunityVoteRepository voteRepo,
            NotificationRepository notificationRepo,
            PasswordEncoder passwordEncoder,
            ComplaintCodeService codeService,
            EscalationSchedulerService escalationScheduler) {
        this.profileRepo = profileRepo;
        this.complaintRepo = complaintRepo;
        this.imageRepo = imageRepo;
        this.voteRepo = voteRepo;
        this.notificationRepo = notificationRepo;
        this.passwordEncoder = passwordEncoder;
        this.codeService = codeService;
        this.escalationScheduler = escalationScheduler;
    }

    @Override
    public void run(String... args) {
        if (profileRepo.count() > 0) {
            return;
        }

        Profile citizen = profileRepo.save(new Profile(
                "Aarav Sharma", "citizen@civicpulse.org", "+91-9876543210",
                passwordEncoder.encode("Citizen@123"), Role.CITIZEN, "Ward 42"));

        Profile admin = profileRepo.save(new Profile(
                "Meera Nair (Commissioner Desk)", "admin@civicpulse.org", "+91-9800000001",
                passwordEncoder.encode("Admin@123"), Role.MUNICIPAL_OFFICER, "HQ"));

        Profile officer42 = profileRepo.save(new Profile(
                "Rajesh Kumar (AE Ward 42)", "officer.ward42@civicpulse.org", "+91-9811112222",
                passwordEncoder.encode("Officer@123"), Role.FIELD_OFFICER, "Ward 42"));

        Profile officer18 = profileRepo.save(new Profile(
                "Priya Verma (AE Ward 18)", "officer.ward18@civicpulse.org", "+91-9833334444",
                passwordEncoder.encode("Officer@123"), Role.FIELD_OFFICER, "Ward 18"));

        // 1. Submitted (unassigned) for Admin Triage
        Complaint c1 = createComplaint(
                "Deep pothole near Indiranagar 100ft Road",
                "Large crater causing two-wheeler skids near CMH junction.",
                "Roads & Potholes", ComplaintStatus.SUBMITTED, Priority.HIGH,
                12.9784, 77.6408, "100 Feet Rd, CMH Junction", "Ward 42",
                citizen.getId(), null, null, null, null);

        // 2. Assigned to Ward 42 Officer
        Complaint c2 = createComplaint(
                "Overflowing garbage bin at Market Square",
                "Solid waste not cleared for 3 days, foul smell near school.",
                "Solid Waste", ComplaintStatus.ASSIGNED, Priority.HIGH,
                12.9716, 77.5946, "Market Square, 4th Cross", "Ward 42",
                citizen.getId(), officer42.getId(), "SWM Solid Waste",
                Instant.now().plus(2, ChronoUnit.DAYS), null);

        // 3. Overdue Assigned (triggers Escalation Radar)
        Complaint c3 = createComplaint(
                "Blocked stormwater drain flooding Main Rd",
                "Drainage backflow flooding footpath and bus stop.",
                "Drainage & Water", ComplaintStatus.IN_PROGRESS, Priority.CRITICAL,
                12.9352, 77.6245, "Koramangala 4th Block Main Rd", "Ward 18",
                citizen.getId(), officer18.getId(), "BWSSB Drainage",
                Instant.now().minus(30, ChronoUnit.HOURS), null);

        // 4. Awaiting Citizen Verification
        Complaint c4 = createComplaint(
                "LED streetlight outage on 12th Main",
                "Three consecutive streetlamps non-functional since Monday.",
                "Streetlights", ComplaintStatus.AWAITING_VERIFICATION, Priority.MEDIUM,
                12.9750, 77.6380, "12th Main Rd, HAL 2nd Stage", "Ward 42",
                citizen.getId(), officer42.getId(), "BESCOM Electrical",
                Instant.now().plus(1, ChronoUnit.DAYS), null);

        // 5. Closed complaint
        Complaint c5 = createComplaint(
                "Broken footpath slabs near Metro Gate B",
                "Pedestrian slabs replaced and leveled.",
                "Roads & Potholes", ComplaintStatus.CLOSED, Priority.MEDIUM,
                12.9790, 77.6412, "Indiranagar Metro Gate B", "Ward 42",
                citizen.getId(), officer42.getId(), "PWD Roads",
                Instant.now().minus(2, ChronoUnit.DAYS), Instant.now().minus(1, ChronoUnit.DAYS));

        // 6. Recurring pothole in Ward 42 (for recurring detection)
        createComplaint(
                "Road cave-in near 100ft Rd Metro",
                "Repeated asphalt sinking at the same intersection.",
                "Roads & Potholes", ComplaintStatus.SUBMITTED, Priority.HIGH,
                12.9786, 77.6410, "100 Feet Rd, Near Metro", "Ward 42",
                citizen.getId(), null, null, null, null);

        voteRepo.save(new CommunityVote(c1.getId(), citizen.getId()));
        voteRepo.save(new CommunityVote(c2.getId(), citizen.getId()));
        voteRepo.save(new CommunityVote(c3.getId(), citizen.getId()));

        notificationRepo.save(new Notification(
                citizen.getId(), c4.getId(), "VERIFICATION",
                "Repair completed for " + c4.getCode() + ". Please verify to close."));
        notificationRepo.save(new Notification(
                officer42.getId(), c2.getId(), "ASSIGNMENT",
                "New work order " + c2.getCode() + " assigned in Ward 42."));
        notificationRepo.save(new Notification(
                admin.getId(), c1.getId(), "STATUS_UPDATE",
                "New grievance " + c1.getCode() + " awaiting triage."));

        // Run escalation check on startup so overdue c3 is immediately flagged
        escalationScheduler.runEscalationCheck();

        // Seed realistic Before & After SVG images in uploads/ for interactive comparison & map popups
        seedSampleImage(c1.getId(), citizen.getId(), "report", "seed-pothole-before.svg",
                "#7F1D1D", "#DC2626", "BEFORE: Road Pothole Damage", "100 Feet Rd, Ward 42");
        seedSampleImage(c4.getId(), citizen.getId(), "before", "seed-streetlight-before.svg",
                "#1E293B", "#F59E0B", "BEFORE: Streetlight Outage", "Dark stretch at 12th Main");
        seedSampleImage(c4.getId(), officer42.getId(), "after", "seed-streetlight-after.svg",
                "#064E3B", "#16A36A", "AFTER: LED Fixture Restored", "3 LED lamps operational");
        seedSampleImage(c5.getId(), citizen.getId(), "before", "seed-footpath-before.svg",
                "#7C2D12", "#EA580C", "BEFORE: Broken Footpath Slabs", "Metro Gate B pedestrian path");
        seedSampleImage(c5.getId(), officer42.getId(), "after", "seed-footpath-after.svg",
                "#0B2545", "#16A36A", "AFTER: New Concrete Slabs", "Leveled & safe walkway");
    }

    private void seedSampleImage(Long complaintId, Long userId, String type, String filename,
                                 String bgStart, String accent, String title, String subtitle) {
        try {
            Path dir = Paths.get("uploads").toAbsolutePath().normalize();
            Files.createDirectories(dir);
            Path target = dir.resolve(filename);
            if (!Files.exists(target)) {
                String svg = """
                        <svg xmlns="http://www.w3.org/2000/svg" width="800" height="480" viewBox="0 0 800 480">
                          <defs>
                            <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
                              <stop offset="0%%" stop-color="%s"/>
                              <stop offset="100%%" stop-color="#0B2545"/>
                            </linearGradient>
                          </defs>
                          <rect width="800" height="480" fill="url(#g)"/>
                          <circle cx="680" cy="110" r="90" fill="%s" opacity="0.22"/>
                          <rect x="60" y="300" width="680" height="90" rx="14" fill="#FFFFFF" opacity="0.1"/>
                          <rect x="60" y="60" width="170" height="36" rx="18" fill="%s"/>
                          <text x="145" y="83" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="#FFFFFF" text-anchor="middle">%s</text>
                          <text x="60" y="210" font-family="Arial, sans-serif" font-size="34" font-weight="bold" fill="#FFFFFF">%s</text>
                          <text x="60" y="255" font-family="Arial, sans-serif" font-size="20" fill="#CBD5E1">%s</text>
                          <text x="60" y="352" font-family="Arial, sans-serif" font-size="16" fill="#E2E8F0">CivicConnect Verified Evidence • Geo-Tagged Municipal Record</text>
                        </svg>
                        """.formatted(bgStart, accent, accent, type.toUpperCase(), title, subtitle);
                Files.writeString(target, svg, StandardCharsets.UTF_8);
            }
            ComplaintImage img = new ComplaintImage();
            img.setComplaintId(complaintId);
            img.setUrl("/api/files/" + filename);
            img.setType(type);
            img.setUploadedBy(userId);
            imageRepo.save(img);
        } catch (IOException ignored) {
        }
    }

    private Complaint createComplaint(
            String title, String desc, String category, ComplaintStatus status, Priority priority,
            double lat, double lng, String address, String area, Long citizenId, Long officerId,
            String dept, Instant deadline, Instant closedAt) {
        Complaint c = new Complaint();
        c.setCode(codeService.nextCode());
        c.setTitle(title);
        c.setDescription(desc);
        c.setCategory(category);
        c.setStatus(status);
        c.setPriority(priority);
        c.setLat(lat);
        c.setLng(lng);
        c.setAddress(address);
        c.setArea(area);
        c.setCitizenId(citizenId);
        c.setOfficerId(officerId);
        c.setDepartment(dept);
        c.setDeadline(deadline);
        c.setClosedAt(closedAt);
        return complaintRepo.save(c);
    }
}
