package com.match.partner.openapi.ticket.controller;

import com.match.partner.openapi.ticket.model.dto.HelpVideoDTO;
import com.match.partner.openapi.ticket.service.HelpVideoService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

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
     * Public read-only endpoint to fetch tutorial and help video links dynamically.
     * Admin mutations live behind AdminJwtInterceptor under /api/v1/admin/support/videos.
     */
    @GetMapping("/support/videos")
    public List<HelpVideoDTO> getHelpVideos() {
        return helpVideoService.getAllVideos();
    }
}
