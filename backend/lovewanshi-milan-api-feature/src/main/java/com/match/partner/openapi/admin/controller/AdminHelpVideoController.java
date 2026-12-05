package com.match.partner.openapi.admin.controller;

import com.match.partner.openapi.ticket.model.dto.HelpVideoDTO;
import com.match.partner.openapi.ticket.service.HelpVideoService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * Admin endpoints to manage help & tutorial video links dynamically without app updates.
 * Guarded by AdminJwtInterceptor.
 */
@RestController
@RequestMapping("/api/v1/admin/support/videos")
@RequiredArgsConstructor
public class AdminHelpVideoController {

    private final HelpVideoService helpVideoService;

    @GetMapping
    public List<HelpVideoDTO> list() {
        return helpVideoService.getAllVideos();
    }

    @PostMapping
    public ResponseEntity<HelpVideoDTO> addOrUpdate(@RequestBody HelpVideoDTO video) {
        return ResponseEntity.ok(helpVideoService.addOrUpdateVideo(video));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, Object>> remove(@PathVariable String id) {
        boolean removed = helpVideoService.removeVideo(id);
        return ResponseEntity.ok(Map.of("success", removed, "id", id));
    }
}
