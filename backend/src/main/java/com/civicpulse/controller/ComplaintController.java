package com.civicpulse.controller;

import com.civicpulse.dto.ComplaintDto.*;
import com.civicpulse.entity.Profile;
import com.civicpulse.service.ComplaintService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/complaints")
public class ComplaintController {

    private final ComplaintService complaintService;

    public ComplaintController(ComplaintService complaintService) {
        this.complaintService = complaintService;
    }

    @GetMapping
    public List<ComplaintView> listAll(@AuthenticationPrincipal Profile viewer) {
        return complaintService.listAll(viewer != null ? viewer.getId() : null);
    }

    @GetMapping("/{id}")
    public ComplaintView getById(@PathVariable Long id, @AuthenticationPrincipal Profile viewer) {
        return complaintService.getById(id, viewer != null ? viewer.getId() : null);
    }

    @GetMapping("/code/{code}")
    public ComplaintView getByCode(@PathVariable String code, @AuthenticationPrincipal Profile viewer) {
        return complaintService.getByCode(code, viewer != null ? viewer.getId() : null);
    }

    @GetMapping("/my")
    @PreAuthorize("isAuthenticated()")
    public List<ComplaintView> myComplaints(@AuthenticationPrincipal Profile user) {
        return complaintService.listByCitizen(user.getId());
    }

    @GetMapping("/officer/my")
    @PreAuthorize("hasRole('FIELD_OFFICER')")
    public List<ComplaintView> officerQueue(@AuthenticationPrincipal Profile officer) {
        return complaintService.listByOfficer(officer.getId());
    }

    @GetMapping("/unassigned")
    @PreAuthorize("hasRole('MUNICIPAL_OFFICER')")
    public List<ComplaintView> unassigned(@AuthenticationPrincipal Profile admin) {
        return complaintService.listUnassigned(admin.getId());
    }

    @PostMapping
    @PreAuthorize("isAuthenticated()")
    public ComplaintView create(@Valid @RequestBody CreateComplaintRequest req, @AuthenticationPrincipal Profile user) {
        return complaintService.create(req, user);
    }

    @PostMapping("/{id}/vote")
    @PreAuthorize("isAuthenticated()")
    public ComplaintView vote(@PathVariable Long id, @AuthenticationPrincipal Profile user) {
        return complaintService.toggleVote(id, user.getId());
    }

    @PostMapping("/{id}/assign")
    @PreAuthorize("hasRole('MUNICIPAL_OFFICER')")
    public ComplaintView assign(
            @PathVariable Long id,
            @Valid @RequestBody AssignRequest req,
            @AuthenticationPrincipal Profile admin) {
        return complaintService.assign(id, req, admin);
    }

    @PostMapping("/{id}/reject")
    @PreAuthorize("hasRole('MUNICIPAL_OFFICER')")
    public ComplaintView reject(
            @PathVariable Long id,
            @Valid @RequestBody RejectRequest req,
            @AuthenticationPrincipal Profile admin) {
        return complaintService.reject(id, req, admin);
    }

    @PostMapping("/{id}/mobilize")
    @PreAuthorize("hasRole('FIELD_OFFICER')")
    public ComplaintView mobilize(
            @PathVariable Long id,
            @RequestBody(required = false) MobilizeRequest req,
            @AuthenticationPrincipal Profile officer) {
        return complaintService.mobilize(id, req, officer);
    }

    @PostMapping("/{id}/resolve")
    @PreAuthorize("hasRole('FIELD_OFFICER')")
    public ComplaintView resolve(
            @PathVariable Long id,
            @Valid @RequestBody ResolveRequest req,
            @AuthenticationPrincipal Profile officer) {
        return complaintService.resolve(id, req, officer);
    }

    @PostMapping("/{id}/verify-admin")
    @PreAuthorize("hasRole('MUNICIPAL_OFFICER')")
    public ComplaintView verifyByAdmin(@PathVariable Long id, @AuthenticationPrincipal Profile admin) {
        return complaintService.verifyByAdmin(id, admin);
    }

    @PostMapping("/{id}/officer-decision")
    @PreAuthorize("hasRole('FIELD_OFFICER')")
    public ComplaintView officerDecision(
            @PathVariable Long id,
            @RequestBody OfficerDecisionRequest req,
            @AuthenticationPrincipal Profile officer) {
        return complaintService.officerDecision(id, req, officer);
    }

    @PostMapping("/{id}/officer-progress")
    @PreAuthorize("hasRole('FIELD_OFFICER')")
    public ComplaintView officerProgress(
            @PathVariable Long id,
            @Valid @RequestBody OfficerProgressRequest req,
            @AuthenticationPrincipal Profile officer) {
        return complaintService.updateOfficerProgress(id, req, officer);
    }

    @PostMapping("/{id}/admin-verify-work")
    @PreAuthorize("hasRole('MUNICIPAL_OFFICER')")
    public ComplaintView adminVerifyWork(
            @PathVariable Long id,
            @RequestBody AdminVerifyWorkRequest req,
            @AuthenticationPrincipal Profile admin) {
        return complaintService.adminVerifyWork(id, req, admin);
    }

    @PostMapping("/officer-report")
    @PreAuthorize("hasRole('FIELD_OFFICER')")
    public ComplaintView officerReport(
            @Valid @RequestBody CreateComplaintRequest req,
            @AuthenticationPrincipal Profile officer) {
        return complaintService.createOfficerInspectionReport(req, officer);
    }

    @PostMapping("/{id}/remind")
    @PreAuthorize("hasRole('MUNICIPAL_OFFICER')")
    public java.util.Map<String, String> remind(@PathVariable Long id, @AuthenticationPrincipal Profile admin) {
        complaintService.sendReminder(id, admin);
        return java.util.Map.of("status", "Reminder sent");
    }

    @PostMapping("/{id}/verify")
    @PreAuthorize("isAuthenticated()")
    public ComplaintView verify(
            @PathVariable Long id,
            @Valid @RequestBody VerifyRequest req,
            @AuthenticationPrincipal Profile citizen) {
        return complaintService.verify(id, req, citizen);
    }
}
