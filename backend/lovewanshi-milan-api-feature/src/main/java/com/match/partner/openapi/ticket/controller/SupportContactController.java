package com.match.partner.openapi.ticket.controller;

import com.match.partner.openapi.ticket.model.dto.HelpVideoDTO;
import com.match.partner.openapi.ticket.service.HelpVideoService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * The phone number, email address, and help tutorial videos shown on Help &amp; Support.
 *
 * Serving them from the backend allows links, titles, and contact points to be updated
 * dynamically without needing a new APK build or Play Store release.
 */
@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class SupportContactController {

    private final HelpVideoService helpVideoService;

    @Value("${support.contact.phone:7440814972}")
    private String phone;

    @Value("${support.contact.email:lovewanshisamaj@gmail.com}")
    private String email;

    /**
     * Deliberately unauthenticated: it is the number already printed on the
     * Play Store listing and the website, and someone locked out of their
     * account is exactly who needs it most.
     */
    @GetMapping("/support/contact")
    public Map<String, String> contact() {
        return Map.of("phone", phone, "email", email);
    }

    /**
     * Public endpoint to fetch tutorial and help video links dynamically.
     * Members can view guides or request new videos without requiring app updates.
     */
    @GetMapping("/support/videos")
    public List<HelpVideoDTO> getHelpVideos() {
        return helpVideoService.getAllVideos();
    }

    /**
     * Add or update a help video link and title dynamically.
     */
    @PostMapping("/support/videos")
    public ResponseEntity<HelpVideoDTO> addOrUpdateVideo(@RequestBody HelpVideoDTO video) {
        HelpVideoDTO saved = helpVideoService.addOrUpdateVideo(video);
        return ResponseEntity.ok(saved);
    }

    /**
     * Delete a help video link by ID.
     */
    @DeleteMapping("/support/videos/{id}")
    public ResponseEntity<Map<String, Object>> deleteVideo(@PathVariable String id) {
        boolean removed = helpVideoService.removeVideo(id);
        return ResponseEntity.ok(Map.of("success", removed, "id", id));
    }
}
