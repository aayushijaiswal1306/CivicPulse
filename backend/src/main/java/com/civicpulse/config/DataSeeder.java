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

        // --- PENDING / SUBMITTED (5) ---
        Complaint c1 = createComplaint("Deep pothole near Indiranagar 100ft Road",
                "Large crater causing two-wheeler skids near CMH junction.",
                "Road Damage", ComplaintStatus.SUBMITTED, Priority.HIGH,
                12.9784, 77.6408, "100 Feet Rd, CMH Junction", "Ward 42",
                citizen.getId(), null, null, null, null);

        Complaint c2 = createComplaint("Overflowing dustbin at Market Square",
                "Solid waste not cleared for 3 days, foul smell near school.",
                "Garbage and Waste", ComplaintStatus.SUBMITTED, Priority.HIGH,
                12.9716, 77.5946, "Market Square, 4th Cross", "Ward 7",
                citizen.getId(), null, null, null, null);

        Complaint c3 = createComplaint("Road cave-in near 100ft Rd Metro",
                "Repeated asphalt sinking at the same intersection.",
                "Road Damage", ComplaintStatus.SUBMITTED, Priority.HIGH,
                12.9792, 77.6418, "100 Feet Rd, Near Metro", "Ward 42",
                citizen.getId(), null, null, null, null);

        Complaint c4 = createComplaint("Drinking water pipe leakage on Church St",
                "Clean water flowing onto roadway for 24 hours.",
                "Water Leakage", ComplaintStatus.SUBMITTED, Priority.MEDIUM,
                12.9752, 77.6045, "Church Street, Opp. Bookshop", "Ward 3",
                citizen.getId(), null, null, null, null);

        Complaint c5 = createComplaint("Public toilet sanitation issue at Bus Stand",
                "Broken water tap and uncleaned washroom block.",
                "Public Sanitation", ComplaintStatus.SUBMITTED, Priority.MEDIUM,
                12.9660, 77.5870, "KR Market Bus Terminus", "Ward 12",
                citizen.getId(), null, null, null, null);

        // --- ASSIGNED & IN PROGRESS (5) ---
        Complaint c6 = createComplaint("Pothole on MG Road near Trinity",
                "Deep asphalt depression slowing peak-hour traffic.",
                "Road Damage", ComplaintStatus.IN_PROGRESS, Priority.HIGH,
                12.9735, 77.6195, "MG Road, Trinity Circle", "Ward 3",
                citizen.getId(), officer42.getId(), "PWD Roads",
                Instant.now().plus(2, ChronoUnit.DAYS), null);

        Complaint c7 = createComplaint("Blocked stormwater drain flooding Main Rd",
                "Drainage backflow flooding footpath and bus stop.",
                "Drainage Problems", ComplaintStatus.IN_PROGRESS, Priority.CRITICAL,
                12.9352, 77.6245, "Koramangala 4th Block Main Rd", "Ward 18",
                citizen.getId(), officer18.getId(), "BWSSB Drainage",
                Instant.now().minus(30, ChronoUnit.HOURS), null);

        Complaint c8 = createComplaint("Garbage pileup behind Jayanagar Complex",
                "Mixed waste dumped along compound wall.",
                "Garbage and Waste", ComplaintStatus.ASSIGNED, Priority.HIGH,
                12.9298, 77.5835, "Jayanagar 4th Block Complex", "Ward 18",
                citizen.getId(), officer18.getId(), "SWM Solid Waste",
                Instant.now().plus(1, ChronoUnit.DAYS), null);

        Complaint c9 = createComplaint("Flickering streetlight at Richmond Park",
                "Dark pedestrian crossing after 7 PM.",
                "Streetlight Issues", ComplaintStatus.ASSIGNED, Priority.MEDIUM,
                12.9675, 77.6012, "Richmond Road, Park Gate", "Ward 7",
                citizen.getId(), officer42.getId(), "BESCOM Electrical",
                Instant.now().plus(3, ChronoUnit.DAYS), null);

        Complaint c10 = createComplaint("Sewer manhole cover cracked near HSR",
                "Damaged concrete cover posing safety hazard.",
                "Drainage Problems", ComplaintStatus.IN_PROGRESS, Priority.CRITICAL,
                12.9121, 77.6446, "HSR Layout 27th Main", "Ward 18",
                citizen.getId(), officer18.getId(), "BWSSB Drainage",
                Instant.now().plus(1, ChronoUnit.DAYS), null);

        // --- AWAITING CITIZEN VERIFICATION (4) ---
        Complaint c11 = createComplaint("LED streetlight outage on 12th Main",
                "Three consecutive streetlamps replaced and tested.",
                "Streetlight Issues", ComplaintStatus.AWAITING_VERIFICATION, Priority.MEDIUM,
                12.9750, 77.6380, "12th Main Rd, HAL 2nd Stage", "Ward 42",
                citizen.getId(), officer42.getId(), "BESCOM Electrical",
                Instant.now().plus(1, ChronoUnit.DAYS), null);

        Complaint c12 = createComplaint("Water main valve leak at Malleswaram",
                "Corroded valve replaced and pressure tested.",
                "Water Leakage", ComplaintStatus.AWAITING_VERIFICATION, Priority.HIGH,
                13.0031, 77.5643, "8th Cross, Malleswaram", "Ward 12",
                citizen.getId(), officer42.getId(), "BWSSB Drainage",
                Instant.now().plus(2, ChronoUnit.DAYS), null);

        Complaint c13 = createComplaint("Road patch repair at Domlur Flyover",
                "Cold-mix bitumen applied and roller compacted.",
                "Road Damage", ComplaintStatus.AWAITING_VERIFICATION, Priority.HIGH,
                12.9609, 77.6387, "Domlur Service Road", "Ward 42",
                citizen.getId(), officer42.getId(), "PWD Roads",
                Instant.now().plus(1, ChronoUnit.DAYS), null);

        Complaint c14 = createComplaint("Overflowing community bin at Sadashivanagar",
                "Cleared waste and installed covered twin bins.",
                "Garbage and Waste", ComplaintStatus.AWAITING_VERIFICATION, Priority.MEDIUM,
                13.0068, 77.5813, "Sankey Tank Road, Sadashivanagar", "Ward 12",
                citizen.getId(), officer18.getId(), "SWM Solid Waste",
                Instant.now().plus(2, ChronoUnit.DAYS), null);

        // --- CLOSED / CITIZEN VERIFIED (4) ---
        Complaint c15 = createComplaint("Broken footpath slabs near Metro Gate B",
                "Pedestrian slabs replaced and leveled.",
                "Road Damage", ComplaintStatus.CLOSED, Priority.MEDIUM,
                12.9790, 77.6412, "Indiranagar Metro Gate B", "Ward 42",
                citizen.getId(), officer42.getId(), "PWD Roads",
                Instant.now().minus(2, ChronoUnit.DAYS), Instant.now().minus(1, ChronoUnit.DAYS));

        Complaint c16 = createComplaint("Clogged storm drain at Ulsoor Lake Rd",
                "Desilted and jetted 80m of stormwater line.",
                "Drainage Problems", ComplaintStatus.CLOSED, Priority.HIGH,
                12.9817, 77.6190, "Ulsoor Lake Promenade", "Ward 3",
                citizen.getId(), officer42.getId(), "BWSSB Drainage",
                Instant.now().minus(4, ChronoUnit.DAYS), Instant.now().minus(2, ChronoUnit.DAYS));

        Complaint c17 = createComplaint("Dark alley streetlamps at Frazer Town",
                "Installed 4 new 60W LED fixtures.",
                "Streetlight Issues", ComplaintStatus.CLOSED, Priority.MEDIUM,
                12.9968, 77.6130, "Coles Road, Frazer Town", "Ward 7",
                citizen.getId(), officer18.getId(), "BESCOM Electrical",
                Instant.now().minus(5, ChronoUnit.DAYS), Instant.now().minus(3, ChronoUnit.DAYS));

        Complaint c18 = createComplaint("Sanitation cleanup at Shivajinagar Market",
                "Deep-cleaned and disinfected market lane.",
                "Public Sanitation", ComplaintStatus.CLOSED, Priority.HIGH,
                12.9857, 77.6057, "Russell Market Lane", "Ward 3",
                citizen.getId(), officer42.getId(), "SWM Solid Waste",
                Instant.now().minus(3, ChronoUnit.DAYS), Instant.now().minus(1, ChronoUnit.DAYS));

        voteRepo.save(new CommunityVote(c1.getId(), citizen.getId()));
        voteRepo.save(new CommunityVote(c2.getId(), citizen.getId()));
        voteRepo.save(new CommunityVote(c6.getId(), citizen.getId()));
        voteRepo.save(new CommunityVote(c7.getId(), citizen.getId()));

        notificationRepo.save(new Notification(
                citizen.getId(), c11.getId(), "VERIFICATION",
                "Repair completed for " + c11.getCode() + ". Please verify Before & After photos."));
        notificationRepo.save(new Notification(
                citizen.getId(), c12.getId(), "VERIFICATION",
                "Repair completed for " + c12.getCode() + ". Please verify Before & After photos."));
        notificationRepo.save(new Notification(
                officer42.getId(), c6.getId(), "ASSIGNMENT",
                "Work order " + c6.getCode() + " in progress on MG Road."));
        notificationRepo.save(new Notification(
                admin.getId(), c1.getId(), "STATUS_UPDATE",
                "New grievance " + c1.getCode() + " awaiting triage."));

        escalationScheduler.runEscalationCheck();

        // Seed report + Before/After images
        seedSampleImage(c1.getId(), citizen.getId(), "report", "seed-pothole-before.svg",
                "#7F1D1D", "#DC2626", "BEFORE: Road Pothole Damage", "100 Feet Rd, Ward 42");
        seedSampleImage(c2.getId(), citizen.getId(), "report", "seed-garbage-before.svg",
                "#78350F", "#D97706", "BEFORE: Overflowing Dustbin", "Market Square, Ward 7");
        seedSampleImage(c6.getId(), citizen.getId(), "report", "seed-mgroad-before.svg",
                "#7F1D1D", "#EA580C", "BEFORE: Pothole on MG Road", "Trinity Circle, Ward 3");

        seedSampleImage(c11.getId(), citizen.getId(), "before", "seed-streetlight-before.svg",
                "#1E293B", "#F59E0B", "BEFORE: Streetlight Outage", "Dark stretch at 12th Main");
        seedSampleImage(c11.getId(), officer42.getId(), "after", "seed-streetlight-after.svg",
                "#064E3B", "#16A36A", "AFTER: LED Fixture Restored", "3 LED lamps operational");

        seedSampleImage(c12.getId(), citizen.getId(), "before", "seed-water-before.svg",
                "#1E3A8A", "#E5484D", "BEFORE: Water Valve Leak", "8th Cross, Malleswaram");
        seedSampleImage(c12.getId(), officer42.getId(), "after", "seed-water-after.svg",
                "#064E3B", "#16A36A", "AFTER: Valve Replaced & Sealed", "Zero leakage confirmed");

        seedSampleImage(c13.getId(), citizen.getId(), "before", "seed-domlur-before.svg",
                "#7F1D1D", "#DC2626", "BEFORE: Domlur Road Crater", "Service Road, Ward 42");
        seedSampleImage(c13.getId(), officer42.getId(), "after", "seed-domlur-after.svg",
                "#0B2545", "#16A36A", "AFTER: Resurfaced Asphalt", "Roller compacted & smooth");

        seedSampleImage(c14.getId(), citizen.getId(), "before", "seed-bin-before.svg",
                "#78350F", "#F2A900", "BEFORE: Waste Pileup", "Sadashivanagar, Ward 12");
        seedSampleImage(c14.getId(), officer18.getId(), "after", "seed-bin-after.svg",
                "#064E3B", "#16A36A", "AFTER: Clean Twin Bins", "Area sanitized & cleared");

        seedSampleImage(c15.getId(), citizen.getId(), "before", "seed-footpath-before.svg",
                "#7C2D12", "#EA580C", "BEFORE: Broken Footpath Slabs", "Metro Gate B pedestrian path");
        seedSampleImage(c15.getId(), officer42.getId(), "after", "seed-footpath-after.svg",
                "#0B2545", "#16A36A", "AFTER: New Concrete Slabs", "Leveled & safe walkway");

        seedSampleImage(c16.getId(), citizen.getId(), "before", "seed-drain-before.svg",
                "#312E81", "#E5484D", "BEFORE: Clogged Storm Drain", "Ulsoor Lake Rd, Ward 3");
        seedSampleImage(c16.getId(), officer42.getId(), "after", "seed-drain-after.svg",
                "#064E3B", "#16A36A", "AFTER: Desilted & Flowing", "Jetting unit cleared line");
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
