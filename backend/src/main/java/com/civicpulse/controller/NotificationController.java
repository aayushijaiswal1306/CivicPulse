package com.civicpulse.controller;

import com.civicpulse.entity.Notification;
import com.civicpulse.entity.Profile;
import com.civicpulse.repository.NotificationRepository;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
@PreAuthorize("isAuthenticated()")
public class NotificationController {

    private final NotificationRepository notificationRepo;

    public NotificationController(NotificationRepository notificationRepo) {
        this.notificationRepo = notificationRepo;
    }

    @GetMapping
    public List<Notification> list(@AuthenticationPrincipal Profile user) {
        return notificationRepo.findByUserIdOrderByCreatedAtDesc(user.getId());
    }

    @GetMapping("/unread-count")
    public Map<String, Long> unreadCount(@AuthenticationPrincipal Profile user) {
        return Map.of("count", notificationRepo.countByUserIdAndIsReadFalse(user.getId()));
    }

    @PostMapping("/{id}/read")
    public Notification markRead(@PathVariable Long id, @AuthenticationPrincipal Profile user) {
        Notification n = notificationRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Notification not found"));
        if (!n.getUserId().equals(user.getId())) {
            throw new IllegalArgumentException("Not your notification");
        }
        n.setRead(true);
        return notificationRepo.save(n);
    }

    @PostMapping("/read-all")
    public Map<String, String> markAllRead(@AuthenticationPrincipal Profile user) {
        List<Notification> all = notificationRepo.findByUserIdOrderByCreatedAtDesc(user.getId());
        for (Notification n : all) {
            if (!n.isRead()) {
                n.setRead(true);
                notificationRepo.save(n);
            }
        }
        return Map.of("status", "ok");
    }
}
