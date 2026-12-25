package com.civicpulse.service;

import com.civicpulse.entity.Complaint;
import com.civicpulse.entity.ComplaintStatus;
import com.civicpulse.entity.Profile;
import com.civicpulse.entity.Role;
import com.civicpulse.repository.ComplaintRepository;
import com.civicpulse.repository.ProfileRepository;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class AnalyticsService {

    private final ComplaintRepository complaintRepo;
    private final ProfileRepository profileRepo;
    private static final DateTimeFormatter MONTH_FMT = DateTimeFormatter.ofPattern("yyyy-MM").withZone(ZoneId.systemDefault());
    private static final DateTimeFormatter DAY_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd").withZone(ZoneId.systemDefault());

    public AnalyticsService(ComplaintRepository complaintRepo, ProfileRepository profileRepo) {
        this.complaintRepo = complaintRepo;
        this.profileRepo = profileRepo;
    }

    public Map<String, Object> getSummary() {
        List<Complaint> all = complaintRepo.findAll();

        Map<String, Long> byStatus = all.stream()
                .collect(Collectors.groupingBy(c -> c.getStatus().name(), Collectors.counting()));

        Map<String, Long> byCategory = all.stream()
                .collect(Collectors.groupingBy(Complaint::getCategory, Collectors.counting()));

        Map<String, Long> byArea = all.stream()
                .collect(Collectors.groupingBy(Complaint::getArea, Collectors.counting()));

        Map<String, Long> monthly = new TreeMap<>(all.stream()
                .collect(Collectors.groupingBy(c -> MONTH_FMT.format(c.getCreatedAt()), Collectors.counting())));

        long pendingCount = byStatus.getOrDefault(ComplaintStatus.SUBMITTED.name(), 0L)
                + byStatus.getOrDefault(ComplaintStatus.UNDER_REVIEW.name(), 0L)
                + byStatus.getOrDefault(ComplaintStatus.ASSIGNED.name(), 0L)
                + byStatus.getOrDefault(ComplaintStatus.REOPENED.name(), 0L);
        long inProgressCount = byStatus.getOrDefault(ComplaintStatus.IN_PROGRESS.name(), 0L);
        long resolvedCount = byStatus.getOrDefault(ComplaintStatus.AWAITING_VERIFICATION.name(), 0L)
                + byStatus.getOrDefault(ComplaintStatus.CLOSED.name(), 0L);
        long reopenedCount = byStatus.getOrDefault(ComplaintStatus.REOPENED.name(), 0L);

        double avgResolutionHours = all.stream()
                .filter(c -> c.getClosedAt() != null && c.getCreatedAt() != null)
                .mapToDouble(c -> Math.max(1.0, Duration.between(c.getCreatedAt(), c.getClosedAt()).toMinutes() / 60.0))
                .average()
                .orElse(0.0);

        double resolutionRate = all.isEmpty() ? 0.0 : (resolvedCount * 100.0) / all.size();

        List<Map<String, Object>> byDepartment = all.stream()
                .filter(c -> c.getDepartment() != null && !c.getDepartment().isBlank())
                .collect(Collectors.groupingBy(Complaint::getDepartment))
                .entrySet().stream()
                .map(e -> {
                    List<Complaint> deptList = e.getValue();
                    long deptResolved = deptList.stream()
                            .filter(c -> c.getStatus() == ComplaintStatus.CLOSED || c.getStatus() == ComplaintStatus.AWAITING_VERIFICATION)
                            .count();
                    long deptPending = deptList.size() - deptResolved;
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("department", e.getKey());
                    m.put("total", deptList.size());
                    m.put("resolved", deptResolved);
                    m.put("pending", deptPending);
                    m.put("rate", deptList.isEmpty() ? 0 : Math.round((deptResolved * 100.0) / deptList.size()));
                    return m;
                })
                .sorted((a, b) -> Integer.compare((Integer) b.get("total"), (Integer) a.get("total")))
                .toList();

        Map<String, long[]> dailyCounts = new TreeMap<>();
        LocalDate today = LocalDate.now();
        for (int i = 89; i >= 0; i--) {
            dailyCounts.put(today.minusDays(i).toString(), new long[]{0L, 0L});
        }
        for (Complaint c : all) {
            String createdDay = DAY_FMT.format(c.getCreatedAt());
            if (dailyCounts.containsKey(createdDay)) {
                dailyCounts.get(createdDay)[0]++;
            }
            if (c.getClosedAt() != null) {
                String closedDay = DAY_FMT.format(c.getClosedAt());
                if (dailyCounts.containsKey(closedDay)) {
                    dailyCounts.get(closedDay)[1]++;
                }
            }
        }
        List<Map<String, Object>> trends = dailyCounts.entrySet().stream()
                .map(e -> {
                    Map<String, Object> point = new LinkedHashMap<>();
                    point.put("date", e.getKey());
                    point.put("reported", e.getValue()[0]);
                    point.put("resolved", e.getValue()[1]);
                    return point;
                })
                .toList();

        List<Map<String, Object>> recurring = all.stream()
                .collect(Collectors.groupingBy(c -> c.getArea() + "||" + c.getCategory()))
                .entrySet().stream()
                .filter(e -> e.getValue().size() >= 2)
                .map(e -> {
                    List<Complaint> group = e.getValue();
                    Complaint sample = group.get(0);
                    Map<String, Object> item = new LinkedHashMap<>();
                    item.put("area", sample.getArea());
                    item.put("category", sample.getCategory());
                    item.put("count", group.size());
                    item.put("lat", sample.getLat());
                    item.put("lng", sample.getLng());
                    return item;
                })
                .sorted((a, b) -> Integer.compare((Integer) b.get("count"), (Integer) a.get("count")))
                .toList();

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("total", all.size());
        result.put("closed", byStatus.getOrDefault(ComplaintStatus.CLOSED.name(), 0L));
        result.put("pendingCount", pendingCount);
        result.put("inProgressCount", inProgressCount);
        result.put("resolvedCount", resolvedCount);
        result.put("reopenedCount", reopenedCount);
        result.put("avgResolutionHours", Math.round(avgResolutionHours * 10.0) / 10.0);
        result.put("resolutionRate", Math.round(resolutionRate * 10.0) / 10.0);
        result.put("byStatus", byStatus);
        result.put("byCategory", byCategory);
        result.put("byArea", byArea);
        result.put("byDepartment", byDepartment);
        result.put("trends", trends);
        result.put("monthly", monthly);
        result.put("recurring", recurring);
        return result;
    }

    public Map<String, Object> getOfficerPerformance() {
        List<Profile> officers = profileRepo.findByRole(Role.FIELD_OFFICER);
        List<Complaint> all = complaintRepo.findAll();
        Instant now = Instant.now();

        List<Map<String, Object>> officerStats = officers.stream().map(o -> {
            List<Complaint> assigned = all.stream()
                    .filter(c -> o.getId().equals(c.getOfficerId()))
                    .toList();
            long completed = assigned.stream()
                    .filter(c -> c.getStatus() == ComplaintStatus.CLOSED || c.getStatus() == ComplaintStatus.AWAITING_VERIFICATION)
                    .count();
            long pending = assigned.size() - completed;
            long overdue = assigned.stream()
                    .filter(c -> c.getDeadline() != null && c.getDeadline().isBefore(now)
                            && c.getStatus() != ComplaintStatus.CLOSED && c.getStatus() != ComplaintStatus.AWAITING_VERIFICATION)
                    .count();
            double solvedPct = assigned.isEmpty() ? 0.0 : Math.round((completed * 1000.0) / assigned.size()) / 10.0;
            double pendingPct = assigned.isEmpty() ? 0.0 : Math.round((pending * 1000.0) / assigned.size()) / 10.0;
            double avgHours = assigned.stream()
                    .filter(c -> c.getClosedAt() != null && c.getCreatedAt() != null)
                    .mapToDouble(c -> Math.max(1.0, Duration.between(c.getCreatedAt(), c.getClosedAt()).toMinutes() / 60.0))
                    .average()
                    .orElse(18.5);

            Map<String, Object> m = new LinkedHashMap<>();
            m.put("officerId", o.getId());
            m.put("name", o.getName());
            m.put("email", o.getEmail());
            m.put("ward", o.getWard());
            m.put("totalAssigned", assigned.size());
            m.put("completed", completed);
            m.put("pending", pending);
            m.put("overdue", overdue);
            m.put("solvedPercent", solvedPct);
            m.put("pendingPercent", pendingPct);
            m.put("avgHours", Math.round(avgHours * 10.0) / 10.0);
            m.put("available", pending < 12);
            return m;
        }).toList();

        long totalAll = all.size();
        long solvedAll = all.stream()
                .filter(c -> c.getStatus() == ComplaintStatus.CLOSED || c.getStatus() == ComplaintStatus.AWAITING_VERIFICATION)
                .count();
        long pendingAll = totalAll - solvedAll;
        double municipalSolvedPct = totalAll == 0 ? 0.0 : Math.round((solvedAll * 1000.0) / totalAll) / 10.0;
        double municipalPendingPct = totalAll == 0 ? 0.0 : Math.round((pendingAll * 1000.0) / totalAll) / 10.0;

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("totalOfficers", officers.size());
        res.put("activeOfficers", officerStats.stream().filter(m -> ((Number) m.get("totalAssigned")).longValue() > 0).count());
        res.put("municipalSolvedPercent", municipalSolvedPct);
        res.put("municipalPendingPercent", municipalPendingPct);
        res.put("officers", officerStats);
        return res;
    }
}
