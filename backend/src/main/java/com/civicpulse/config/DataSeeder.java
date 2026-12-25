package com.civicpulse.config;

import com.civicpulse.entity.*;
import com.civicpulse.repository.*;
import com.civicpulse.service.ComplaintCodeService;
import com.civicpulse.service.EscalationSchedulerService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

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

        Complaint c5 = createComplaint("Public sanitation waste pile at Bus Stand",
                "Uncollected garbage around passenger shelter.",
                "Public Sanitation", ComplaintStatus.SUBMITTED, Priority.MEDIUM,
                12.9660, 77.5870, "KR Market Bus Terminus", "Ward 12",
                citizen.getId(), null, null, null, null);

        // --- ASSIGNED & IN PROGRESS (6) ---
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

        Complaint c9 = createComplaint("Unlit streetlamp pole at Richmond Park",
                "Dark pedestrian crossing after 7 PM.",
                "Streetlight Issues", ComplaintStatus.ASSIGNED, Priority.MEDIUM,
                12.9675, 77.6012, "Richmond Road, Park Gate", "Ward 7",
                citizen.getId(), officer42.getId(), "BESCOM Electrical",
                Instant.now().plus(3, ChronoUnit.DAYS), null);

        Complaint c10 = createComplaint("Sewer drain overflow near HSR 27th Main",
                "Clogged curb drain causing waterlogging.",
                "Drainage Problems", ComplaintStatus.IN_PROGRESS, Priority.CRITICAL,
                12.9121, 77.6446, "HSR Layout 27th Main", "Ward 18",
                citizen.getId(), officer18.getId(), "BWSSB Drainage",
                Instant.now().plus(1, ChronoUnit.DAYS), null);

        Complaint c11 = createComplaint("Asphalt rutting on Outer Ring Service Rd",
                "Heavy bus lane asphalt damage.",
                "Road Damage", ComplaintStatus.IN_PROGRESS, Priority.HIGH,
                12.9580, 77.6520, "Bellandur Service Rd", "Ward 18",
                citizen.getId(), officer42.getId(), "PWD Roads",
                Instant.now().plus(2, ChronoUnit.DAYS), null);

        // Extra assignments for Field Officer Ward 42 so officer42 has 14+ tasks across all stages
        Complaint c31 = createComplaint("Damaged kerbstone near HAL 3rd Stage",
                "Broken roadside kerbstone causing water pooling.",
                "Road Damage", ComplaintStatus.ASSIGNED, Priority.HIGH,
                12.9712, 77.6442, "HAL 3rd Stage, 10th Main", "Ward 42",
                citizen.getId(), officer42.getId(), "PWD Roads",
                Instant.now().plus(1, ChronoUnit.DAYS), null);
        c31.setInstructions("Inspect kerb alignment and coordinate cold-mix patch crew.");
        complaintRepo.save(c31);

        Complaint c32 = createComplaint("Overdue: Broken streetlight transformer box",
                "Exposed feeder pillar door near school gate.",
                "Streetlight Issues", ComplaintStatus.REOPENED, Priority.CRITICAL,
                12.9765, 77.6395, "8th Main, Indiranagar", "Ward 42",
                citizen.getId(), officer42.getId(), "BESCOM Electrical",
                Instant.now().minus(18, ChronoUnit.HOURS), null);
        c32.setInstructions("Urgent safety lock replacement required.");
        c32.setRejectionReason("Door latch still loose in previous photo.");
        c32.setOfficerAccepted(true);
        c32.setOfficerStage("REJECTED_BY_ADMIN");
        complaintRepo.save(c32);

        Complaint c33 = createComplaint("Field Inspection: Cracked drainage slab on 100ft Rd",
                "Discovered during routine ward patrol; slab needs immediate replacement.",
                "Drainage Problems", ComplaintStatus.SUBMITTED, Priority.HIGH,
                12.9770, 77.6405, "100 Feet Rd, Near ESI Hospital", "Ward 42",
                officer42.getId(), null, null, null, null);
        c33.setReportedByOfficer(true);
        complaintRepo.save(c33);

        // Set realistic instructions & stages on existing officer42 tasks
        c6.setInstructions("Deploy morning asphalt crew and place safety cones.");
        c6.setOfficerAccepted(true);
        c6.setOfficerStage("WORK_STARTED");
        complaintRepo.save(c6);

        c9.setInstructions("Check feeder relay and replace faulty LED driver.");
        c9.setOfficerAccepted(null); // Pending officer acceptance
        c9.setOfficerStage("ASSIGNED");
        complaintRepo.save(c9);

        // --- AWAITING CITIZEN VERIFICATION (5) ---
        Complaint c12 = createComplaint("LED streetlight outage on 12th Main",
                "Three consecutive streetlamps replaced and tested.",
                "Streetlight Issues", ComplaintStatus.AWAITING_VERIFICATION, Priority.MEDIUM,
                12.9750, 77.6380, "12th Main Rd, HAL 2nd Stage", "Ward 42",
                citizen.getId(), officer42.getId(), "BESCOM Electrical",
                Instant.now().plus(1, ChronoUnit.DAYS), null);
        c12.setInstructions("Replace all 3 burnt LED luminaires and test dusk sensor.");
        c12.setOfficerAccepted(true);
        c12.setOfficerStage("COMPLETED");
        complaintRepo.save(c12);

        Complaint c13 = createComplaint("Water main valve leak at Malleswaram",
                "Corroded valve replaced and pressure tested.",
                "Water Leakage", ComplaintStatus.AWAITING_VERIFICATION, Priority.HIGH,
                13.0031, 77.5643, "8th Cross, Malleswaram", "Ward 12",
                citizen.getId(), officer42.getId(), "BWSSB Drainage",
                Instant.now().plus(2, ChronoUnit.DAYS), null);

        Complaint c14 = createComplaint("Road patch repair at Domlur Flyover",
                "Cold-mix bitumen applied and roller compacted.",
                "Road Damage", ComplaintStatus.AWAITING_VERIFICATION, Priority.HIGH,
                12.9609, 77.6387, "Domlur Service Road", "Ward 42",
                citizen.getId(), officer42.getId(), "PWD Roads",
                Instant.now().plus(1, ChronoUnit.DAYS), null);

        Complaint c15 = createComplaint("Overflowing community bin at Sadashivanagar",
                "Cleared waste and installed covered twin bins.",
                "Garbage and Waste", ComplaintStatus.AWAITING_VERIFICATION, Priority.MEDIUM,
                13.0068, 77.5813, "Sankey Tank Road, Sadashivanagar", "Ward 12",
                citizen.getId(), officer18.getId(), "SWM Solid Waste",
                Instant.now().plus(2, ChronoUnit.DAYS), null);

        Complaint c16 = createComplaint("Streetlight pole wiring fixed at Benson Town",
                "Restored LED lamp illumination along main avenue.",
                "Streetlight Issues", ComplaintStatus.AWAITING_VERIFICATION, Priority.MEDIUM,
                12.9992, 77.6024, "Benson Cross Road", "Ward 7",
                citizen.getId(), officer42.getId(), "BESCOM Electrical",
                Instant.now().plus(1, ChronoUnit.DAYS), null);

        // --- CLOSED / CITIZEN VERIFIED (14) -> Total = 30, Resolved = 19 ---
        Complaint c17 = createComplaint("Pothole resurfaced near Metro Gate B",
                "Damaged asphalt patched and leveled.",
                "Road Damage", ComplaintStatus.CLOSED, Priority.MEDIUM,
                12.9790, 77.6412, "Indiranagar Metro Gate B", "Ward 42",
                citizen.getId(), officer42.getId(), "PWD Roads",
                Instant.now().minus(2, ChronoUnit.DAYS), Instant.now().minus(1, ChronoUnit.DAYS));

        Complaint c18 = createComplaint("Clogged storm drain at Ulsoor Lake Rd",
                "Desilted and jetted 80m of stormwater line.",
                "Drainage Problems", ComplaintStatus.CLOSED, Priority.HIGH,
                12.9817, 77.6190, "Ulsoor Lake Promenade", "Ward 3",
                citizen.getId(), officer42.getId(), "BWSSB Drainage",
                Instant.now().minus(4, ChronoUnit.DAYS), Instant.now().minus(2, ChronoUnit.DAYS));

        Complaint c19 = createComplaint("Dark alley streetlamps at Frazer Town",
                "Installed 4 new 60W LED fixtures.",
                "Streetlight Issues", ComplaintStatus.CLOSED, Priority.MEDIUM,
                12.9968, 77.6130, "Coles Road, Frazer Town", "Ward 7",
                citizen.getId(), officer18.getId(), "BESCOM Electrical",
                Instant.now().minus(5, ChronoUnit.DAYS), Instant.now().minus(3, ChronoUnit.DAYS));

        Complaint c20 = createComplaint("Sanitation cleanup at Shivajinagar Market",
                "Deep-cleaned and disinfected market lane.",
                "Public Sanitation", ComplaintStatus.CLOSED, Priority.HIGH,
                12.9857, 77.6057, "Russell Market Lane", "Ward 3",
                citizen.getId(), officer42.getId(), "SWM Solid Waste",
                Instant.now().minus(3, ChronoUnit.DAYS), Instant.now().minus(1, ChronoUnit.DAYS));

        Complaint c21 = createComplaint("Pothole fixed at Cunningham Rd Junction",
                "Fresh tarmac laid overnight.",
                "Road Damage", ComplaintStatus.CLOSED, Priority.HIGH,
                12.9865, 77.5960, "Cunningham Road", "Ward 3",
                citizen.getId(), officer42.getId(), "PWD Roads",
                Instant.now().minus(6, ChronoUnit.DAYS), Instant.now().minus(4, ChronoUnit.DAYS));

        Complaint c22 = createComplaint("Garbage bin replacement at Basavanagudi",
                "Installed twin segregated bins.",
                "Garbage and Waste", ComplaintStatus.CLOSED, Priority.MEDIUM,
                12.9420, 77.5738, "DVG Road, Basavanagudi", "Ward 12",
                citizen.getId(), officer18.getId(), "SWM Solid Waste",
                Instant.now().minus(7, ChronoUnit.DAYS), Instant.now().minus(5, ChronoUnit.DAYS));

        Complaint c23 = createComplaint("Streetlight restored on Lavelle Road",
                "Replaced burnt ballast with LED unit.",
                "Streetlight Issues", ComplaintStatus.CLOSED, Priority.MEDIUM,
                12.9718, 77.5985, "Lavelle Road", "Ward 3",
                citizen.getId(), officer42.getId(), "BESCOM Electrical",
                Instant.now().minus(8, ChronoUnit.DAYS), Instant.now().minus(6, ChronoUnit.DAYS));

        Complaint c24 = createComplaint("Water leakage sealed at Rajajinagar 3rd Block",
                "Main joint clamped and road dried.",
                "Water Leakage", ComplaintStatus.CLOSED, Priority.HIGH,
                12.9912, 77.5521, "Rajajinagar 3rd Block", "Ward 12",
                citizen.getId(), officer42.getId(), "BWSSB Drainage",
                Instant.now().minus(5, ChronoUnit.DAYS), Instant.now().minus(3, ChronoUnit.DAYS));

        Complaint c25 = createComplaint("Road resurfacing at Koramangala 80ft Rd",
                "Full lane asphalt patching completed.",
                "Road Damage", ComplaintStatus.CLOSED, Priority.HIGH,
                12.9380, 77.6265, "80 Feet Road, Koramangala", "Ward 18",
                citizen.getId(), officer18.getId(), "PWD Roads",
                Instant.now().minus(9, ChronoUnit.DAYS), Instant.now().minus(7, ChronoUnit.DAYS));

        Complaint c26 = createComplaint("Storm drain grate cleared at JP Nagar",
                "Removed silt and plastic blockage.",
                "Drainage Problems", ComplaintStatus.CLOSED, Priority.MEDIUM,
                12.9063, 77.5857, "JP Nagar 2nd Phase", "Ward 18",
                citizen.getId(), officer18.getId(), "BWSSB Drainage",
                Instant.now().minus(4, ChronoUnit.DAYS), Instant.now().minus(2, ChronoUnit.DAYS));

        Complaint c27 = createComplaint("Waste clearance at Malleswaram 15th Cross",
                "Morning compactor cleared backlog.",
                "Garbage and Waste", ComplaintStatus.CLOSED, Priority.MEDIUM,
                13.0055, 77.5690, "15th Cross, Malleswaram", "Ward 12",
                citizen.getId(), officer42.getId(), "SWM Solid Waste",
                Instant.now().minus(3, ChronoUnit.DAYS), Instant.now().minus(1, ChronoUnit.DAYS));

        Complaint c28 = createComplaint("LED streetlamp installed at Cooke Town",
                "New pole energized and verified.",
                "Streetlight Issues", ComplaintStatus.CLOSED, Priority.LOW,
                13.0022, 77.6225, "Cooke Town Main Rd", "Ward 7",
                citizen.getId(), officer42.getId(), "BESCOM Electrical",
                Instant.now().minus(10, ChronoUnit.DAYS), Instant.now().minus(8, ChronoUnit.DAYS));

        Complaint c29 = createComplaint("Sanitation drive at Vijayanagar Metro",
                "Cleared illegal dumping spot.",
                "Public Sanitation", ComplaintStatus.CLOSED, Priority.MEDIUM,
                12.9707, 77.5372, "Vijayanagar Chord Rd", "Ward 12",
                citizen.getId(), officer18.getId(), "SWM Solid Waste",
                Instant.now().minus(6, ChronoUnit.DAYS), Instant.now().minus(4, ChronoUnit.DAYS));

        Complaint c30 = createComplaint("Curb drain repair at Richmond Circle",
                "Rebuilt inlet and cleared grate.",
                "Drainage Problems", ComplaintStatus.CLOSED, Priority.HIGH,
                12.9668, 77.5992, "Richmond Circle", "Ward 7",
                citizen.getId(), officer42.getId(), "BWSSB Drainage",
                Instant.now().minus(5, ChronoUnit.DAYS), Instant.now().minus(3, ChronoUnit.DAYS));

        // Seed strict category-matched real .jpg Before & After photos for ALL 30 complaints
        List<Complaint> all = List.of(
                c1, c2, c3, c4, c5, c6, c7, c8, c9, c10,
                c11, c12, c13, c14, c15, c16, c17, c18, c19, c20,
                c21, c22, c23, c24, c25, c26, c27, c28, c29, c30,
                c31, c32, c33
        );
        for (Complaint c : all) {
            String cat = c.getCategory().toLowerCase();
            String beforeFile;
            String afterFile;
            if (cat.contains("waste") || cat.contains("sanitation")) {
                beforeFile = "garbage-before.jpg";
                afterFile = "garbage-after.jpg";
            } else if (cat.contains("light")) {
                beforeFile = "streetlight-before.jpg";
                afterFile = "streetlight-after.jpg";
            } else if (cat.contains("drain") || cat.contains("water")) {
                beforeFile = "drain-before.jpg";
                afterFile = "drain-after.jpg";
            } else {
                beforeFile = "pothole-before.jpg";
                afterFile = "pothole-after.jpg";
            }

            if (c.getStatus() == ComplaintStatus.SUBMITTED) {
                attachExistingPhoto(c.getId(), citizen.getId(), "report", beforeFile);
            } else {
                attachExistingPhoto(c.getId(), citizen.getId(), "before", beforeFile);
                attachExistingPhoto(c.getId(), officer42.getId(), "after", afterFile);
            }
        }

        voteRepo.save(new CommunityVote(c1.getId(), citizen.getId()));
        voteRepo.save(new CommunityVote(c2.getId(), citizen.getId()));
        voteRepo.save(new CommunityVote(c6.getId(), citizen.getId()));
        voteRepo.save(new CommunityVote(c7.getId(), citizen.getId()));

        notificationRepo.save(new Notification(
                citizen.getId(), c12.getId(), "VERIFICATION",
                "Repair completed for " + c12.getCode() + ". Please verify Before & After photos."));
        notificationRepo.save(new Notification(
                citizen.getId(), c13.getId(), "VERIFICATION",
                "Repair completed for " + c13.getCode() + ". Please verify Before & After photos."));
        notificationRepo.save(new Notification(
                citizen.getId(), c6.getId(), "STATUS_UPDATE",
                "Field crew started work on " + c6.getCode() + " (Pothole on MG Road near Trinity)."));
        notificationRepo.save(new Notification(
                citizen.getId(), c17.getId(), "STATUS_UPDATE",
                "Complaint " + c17.getCode() + " has been Citizen Verified and CLOSED."));
        notificationRepo.save(new Notification(
                officer42.getId(), c6.getId(), "ASSIGNMENT",
                "Work order " + c6.getCode() + " in progress on MG Road."));
        notificationRepo.save(new Notification(
                admin.getId(), c1.getId(), "STATUS_UPDATE",
                "New grievance " + c1.getCode() + " awaiting triage."));

        escalationScheduler.runEscalationCheck();
    }

    private void attachExistingPhoto(Long complaintId, Long userId, String type, String filename) {
        ComplaintImage img = new ComplaintImage();
        img.setComplaintId(complaintId);
        img.setUrl("/api/files/" + filename);
        img.setType(type);
        img.setUploadedBy(userId);
        imageRepo.save(img);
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
