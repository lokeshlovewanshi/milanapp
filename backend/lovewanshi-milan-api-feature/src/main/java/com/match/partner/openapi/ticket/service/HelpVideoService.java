package com.match.partner.openapi.ticket.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.match.partner.openapi.ticket.model.dto.HelpVideoDTO;
import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Service providing dynamic help and tutorial video links.
 * Loads runtime overrides from an external JSON file when present, and falls back
 * to classpath:help_videos.json packaged inside the application artifact so newly
 * deployed builds serve configured videos immediately.
 */
@Service
@Slf4j
public class HelpVideoService {

    private static final Pattern YOUTUBE_PATTERN = Pattern.compile(
            "(?:youtu\\.be\\/|youtube\\.com\\/(?:watch\\?v=|embed\\/|shorts\\/|live\\/|v\\/))([a-zA-Z0-9_-]{11})"
    );

    private final List<HelpVideoDTO> videos = new CopyOnWriteArrayList<>();
    private final ObjectMapper objectMapper;
    private final File storageFile;

    public HelpVideoService(
            ObjectMapper objectMapper,
            @Value("${help.videos.file:help_videos.json}") String storagePath
    ) {
        this.objectMapper = objectMapper;
        File configured = new File(storagePath);
        if (configured.isAbsolute()) {
            this.storageFile = configured;
        } else {
            String userDir = System.getProperty("user.dir", ".");
            this.storageFile = new File(userDir, storagePath);
        }
    }

    @PostConstruct
    public void init() {
        loadVideos();
    }

    private synchronized void loadVideos() {
        if (storageFile.exists()) {
            try {
                List<HelpVideoDTO> loaded = objectMapper.readValue(storageFile, new TypeReference<List<HelpVideoDTO>>() {});
                setLoadedVideos(loaded, storageFile.getAbsolutePath());
                return;
            } catch (IOException e) {
                log.error("Failed to read help videos from {}: {}", storageFile.getAbsolutePath(), e.getMessage());
            }
        }

        ClassPathResource resource = new ClassPathResource("help_videos.json");
        if (!resource.exists()) {
            log.info("No help_videos.json found on filesystem or classpath. Starting with empty video list.");
            return;
        }

        try (InputStream is = resource.getInputStream()) {
            List<HelpVideoDTO> loaded = objectMapper.readValue(is, new TypeReference<List<HelpVideoDTO>>() {});
            setLoadedVideos(loaded, "classpath:help_videos.json");
        } catch (IOException e) {
            log.error("Failed to read classpath help_videos.json: {}", e.getMessage());
        }
    }

    private void setLoadedVideos(List<HelpVideoDTO> loaded, String sourceLabel) {
        videos.clear();
        if (loaded != null) {
            for (HelpVideoDTO vid : loaded) {
                enrichVideo(vid);
                videos.add(vid);
            }
        }
        log.info("Loaded {} help video(s) from {}", videos.size(), sourceLabel);
    }

    private synchronized void persistVideos() {
        try {
            File parent = storageFile.getParentFile();
            if (parent != null && !parent.exists()) {
                parent.mkdirs();
            }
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

        if ((video.getThumbnailUrl() == null || video.getThumbnailUrl().trim().isEmpty())
                && video.getVideoUrl() != null) {
            Matcher matcher = YOUTUBE_PATTERN.matcher(video.getVideoUrl());
            if (matcher.find()) {
                String youtubeId = matcher.group(1);
                video.setThumbnailUrl("https://i.ytimg.com/vi/" + youtubeId + "/hqdefault.jpg");
            }
        }
    }
}
