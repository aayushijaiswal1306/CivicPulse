package com.civicpulse.service;

import com.civicpulse.entity.Complaint;
import com.civicpulse.entity.ComplaintStatus;
import com.civicpulse.repository.ComplaintRepository;
import org.springframework.stereotype.Service;

import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class AnalyticsService {

    private final ComplaintRepository complaintRepo;
    private static final DateTimeFormatter MONTH_FMT = DateTimeFormatter.ofPattern("yyyy-MM").withZone(ZoneId.systemDefault());

    public AnalyticsService(ComplaintRepository complaintRepo) {
        this.complaintRepo = complaintRepo;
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

        // Recurring problem detection: group by area + category where count >= 2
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
        result.put("byStatus", byStatus);
        result.put("byCategory", byCategory);
        result.put("byArea", byArea);
        result.put("monthly", monthly);
        result.put("recurring", recurring);
        return result;
    }
}
