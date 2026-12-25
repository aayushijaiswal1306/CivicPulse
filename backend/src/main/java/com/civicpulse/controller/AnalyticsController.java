package com.civicpulse.controller;

import com.civicpulse.entity.EscalationRecord;
import com.civicpulse.repository.EscalationRecordRepository;
import com.civicpulse.service.AnalyticsService;
import com.civicpulse.service.EscalationSchedulerService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class AnalyticsController {

    private final AnalyticsService analyticsService;
    private final EscalationRecordRepository escalationRepo;
    private final EscalationSchedulerService escalationScheduler;

    public AnalyticsController(
            AnalyticsService analyticsService,
            EscalationRecordRepository escalationRepo,
            EscalationSchedulerService escalationScheduler) {
        this.analyticsService = analyticsService;
        this.escalationRepo = escalationRepo;
        this.escalationScheduler = escalationScheduler;
    }

    @GetMapping("/analytics/summary")
    public Map<String, Object> summary() {
        return analyticsService.getSummary();
    }

    @GetMapping("/analytics/officer-performance")
    @PreAuthorize("hasAnyRole('MUNICIPAL_OFFICER', 'FIELD_OFFICER')")
    public Map<String, Object> officerPerformance() {
        return analyticsService.getOfficerPerformance();
    }

    @GetMapping("/escalations")
    @PreAuthorize("hasAnyRole('MUNICIPAL_OFFICER', 'FIELD_OFFICER')")
    public List<EscalationRecord> escalations() {
        return escalationRepo.findAllByOrderByEscalatedAtDesc();
    }

    @PostMapping("/escalations/run")
    @PreAuthorize("hasRole('MUNICIPAL_OFFICER')")
    public Map<String, String> triggerEscalations() {
        escalationScheduler.runEscalationCheck();
        return Map.of("status", "Escalation check completed");
    }
}
