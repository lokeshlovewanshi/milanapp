package com.match.partner.openapi.ticket.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.match.partner.openapi.ticket.model.dto.HelpVideoDTO;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Path;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;

class HelpVideoServiceTest {

    @TempDir
    Path tempDir;

    @Test
    void loadsConfiguredYoutubeWatchUrlAndThumbnailFromClasspathSeed() {
        HelpVideoService service = new HelpVideoService(
                new ObjectMapper(),
                tempDir.resolve("nonexistent-help-videos.json").toString()
        );
        service.init();

        List<HelpVideoDTO> videos = service.getAllVideos();
        assertFalse(videos.isEmpty(), "Classpath help_videos.json should seed at least one video");
        assertEquals("https://www.youtube.com/watch?v=PfUwG_QYRq8", videos.get(0).getVideoUrl());
        assertEquals("https://i.ytimg.com/vi/PfUwG_QYRq8/hqdefault.jpg", videos.get(0).getThumbnailUrl());
    }
}
