package com.civicpulse.controller;

import com.civicpulse.entity.ComplaintImage;
import com.civicpulse.entity.Profile;
import com.civicpulse.repository.ComplaintImageRepository;
import com.civicpulse.service.FileStorageService;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Paths;

@RestController
@RequestMapping("/api/files")
public class FileController {

    private final FileStorageService storageService;
    private final ComplaintImageRepository imageRepo;

    public FileController(FileStorageService storageService, ComplaintImageRepository imageRepo) {
        this.storageService = storageService;
        this.imageRepo = imageRepo;
    }

    @PostMapping("/upload")
    @PreAuthorize("isAuthenticated()")
    public ComplaintImage upload(
            @RequestParam("file") MultipartFile file,
            @RequestParam("complaintId") Long complaintId,
            @RequestParam(value = "type", defaultValue = "report") String type,
            @AuthenticationPrincipal Profile user) throws IOException {
        String url = storageService.store(file);
        ComplaintImage img = new ComplaintImage();
        img.setComplaintId(complaintId);
        img.setUrl(url);
        img.setType(type);
        img.setUploadedBy(user.getId());
        return imageRepo.save(img);
    }

    @GetMapping("/{filename:.+}")
    public ResponseEntity<Resource> serve(@PathVariable String filename) throws IOException {
        Resource resource;
        try {
            resource = storageService.loadAsResource(filename);
        } catch (IllegalArgumentException e) {
            resource = new ClassPathResource("seed-images/" + filename);
            if (!resource.exists()) {
                throw e;
            }
        }
        String lower = filename.toLowerCase();
        String contentType = lower.endsWith(".svg")
                ? "image/svg+xml"
                : (lower.endsWith(".jpg") || lower.endsWith(".jpeg"))
                ? MediaType.IMAGE_JPEG_VALUE
                : lower.endsWith(".png")
                ? MediaType.IMAGE_PNG_VALUE
                : MediaType.APPLICATION_OCTET_STREAM_VALUE;
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(contentType))
                .body(resource);
    }
}
