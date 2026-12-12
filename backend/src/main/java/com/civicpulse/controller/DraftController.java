package com.civicpulse.controller;

import com.civicpulse.dto.ComplaintDto.DraftSyncRequest;
import com.civicpulse.entity.ComplaintDraft;
import com.civicpulse.entity.Profile;
import com.civicpulse.repository.ComplaintDraftRepository;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/api/drafts")
@PreAuthorize("isAuthenticated()")
public class DraftController {

    private final ComplaintDraftRepository draftRepo;

    public DraftController(ComplaintDraftRepository draftRepo) {
        this.draftRepo = draftRepo;
    }

    @GetMapping
    public List<ComplaintDraft> list(@AuthenticationPrincipal Profile user) {
        return draftRepo.findByUserIdOrderByUpdatedAtDesc(user.getId());
    }

    @PostMapping("/sync")
    public ComplaintDraft sync(@Valid @RequestBody DraftSyncRequest req, @AuthenticationPrincipal Profile user) {
        ComplaintDraft draft = draftRepo.findByUserIdAndLocalUuid(user.getId(), req.localUuid())
                .orElseGet(ComplaintDraft::new);
        draft.setUserId(user.getId());
        draft.setLocalUuid(req.localUuid());
        draft.setPayload(req.payload());
        draft.setSyncStatus("SYNCED");
        draft.setUpdatedAt(Instant.now());
        return draftRepo.save(draft);
    }
}
