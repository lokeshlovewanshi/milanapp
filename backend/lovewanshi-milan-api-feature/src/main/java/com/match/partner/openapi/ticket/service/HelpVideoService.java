package com.match.partner.openapi.ticket.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.match.partner.openapi.ticket.model.dto.HelpVideoDTO;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.io.File;
import java.io.IOException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Service providing dynamic help and tutorial video links.
 * Backed by a persistent JSON file (help_videos.json) so video titles
 * and links provided by the admin are preserved across restarts,
 * and shown exactly as configured without any hardcoded dummy data.
 */
@Service
@Slf4j
public class HelpVideoService {

    private static final Pattern YOUTUBE_PATTERN = Pattern.compile(
            "(?:youtu\\.be\\/|youtube\\.com\\/(?:watch\\?v=|embed\\/|shorts\\/|v\\/))([a-zA-Z0-9_-]{11})"
    );

    private final List<HelpVideoDTO> videos = new CopyOnWriteArrayList<>();
    private final ObjectMapper objectMapper;
    private final File storageFile;

    public HelpVideoService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
        String userDir = System.getProperty("user.dir", ".");
        this.storageFile = new File(userDir, "help_videos.json");
    }

    @PostConstruct
    public void init() {
        loadVideos();
    }

    private synchronized void loadVideos() {
        if (!storageFile.exists()) {
            log.info("No help_videos.json found at {}. Starting with empty video list.", storageFile.getAbsolutePath());
            return;
        }

        try {
            List<HelpVideoDTO> loaded = objectMapper.readValue(storageFile, new TypeReference<List<HelpVideoDTO>>() {});
            videos.clear();
            if (loaded != null) {
                videos.addAll(loaded);
                log.info("Loaded {} help video(s) from {}", videos.size(), storageFile.getAbsolutePath());
            }
        } catch (IOException e) {
            log.error("Failed to read help_videos.json from {}: {}", storageFile.getAbsolutePath(), e.getMessage());
        }
    }

    private synchronized void persistVideos() {
        try {
            objectMapper.writerWithDefaultPrettyPrinter().writeValue(storageFile, new ArrayList<>(videos));
            log.info("Persisted {} help video(s) to {}", videos.size(), storageFile.getAbsolutePath());
        } catch (IOException e) {
            log.error("Failed to save help_videos.json to {}: {}", storageFile.getAbsolutePath(), e.getMessage());
        }
    }

    public List<HelpVideoDTO> getAllVideos() {
        List<HelpVideoDTO> copy = new ArrayList<>(videos);
        copy.sort(Comparator.comparingInt(v -> v.getOrderIndex() != null ? v.getOrderIndex() : 999));
        return copy;
    }

    public synchronized void setVideos(List<HelpVideoDTO> newVideos) {
        videos.clear();
        if (newVideos != null) {
            for (HelpVideoDTO vid : newVideos) {
                enrichVideo(vid);
                videos.add(vid);
            }
        }
        persistVideos();
    }

    public synchronized HelpVideoDTO addOrUpdateVideo(HelpVideoDTO video) {
        if (video == null) return null;

        if (video.getId() == null || video.getId().trim().isEmpty()) {
            video.setId("video-" + UUID.randomUUID().toString().substring(0, 8));
        }

        enrichVideo(video);

        videos.removeIf(v -> video.getId().equalsIgnoreCase(v.getId()));
        videos.add(video);

        persistVideos();
        return video;
    }

    public synchronized boolean removeVideo(String id) {
        if (id == null) return false;
        boolean removed = videos.removeIf(v -> id.equalsIgnoreCase(v.getId()));
        if (removed) {
            persistVideos();
        }
        return removed;
    }

    /**
     * Enriches video DTO:
     * - Auto-extracts YouTube video thumbnail if thumbnailUrl is omitted.
     * - Ensures orderIndex is set.
     */
    private void enrichVideo(HelpVideoDTO video) {
        if (video.getOrderIndex() == null) {
            video.setOrderIndex(videos.size() + 1);
        }

        // If no thumbnail provided, check if videoUrl is a YouTube link
        if ((video.getThumbnailUrl() == null || video.getThumbnailUrl().trim().isEmpty())
                && video.getVideoUrl() != null) {
            Matcher matcher = YOUTUBE_PATTERN.matcher(video.getVideoUrl());
            if (matcher.find()) {
                String youtubeId = matcher.group(1);
                video.setThumbnailUrl("https://img.youtube.com/vi/" + youtubeId + "/hqdefault.jpg");
            }
        }
    }
}
