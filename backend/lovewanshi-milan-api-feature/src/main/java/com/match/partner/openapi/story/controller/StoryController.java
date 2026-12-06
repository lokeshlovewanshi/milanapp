package com.match.partner.openapi.story.controller;

import com.match.partner.openapi.admin.model.dto.FeaturedStoryDTO;
import com.match.partner.openapi.admin.service.AdminFeaturedStoryService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Public/User endpoints for Top Stories / Featured Stories shown on the Home Screen.
 */
@RestController
@RequestMapping("/api/v1/stories")
public class StoryController {

    private final AdminFeaturedStoryService featuredStoryService;

    public StoryController(AdminFeaturedStoryService featuredStoryService) {
        this.featuredStoryService = featuredStoryService;
    }

    /**
     * Returns active curated featured stories first, topped up with eligible verified
     * member profiles so the status rail always shows at least 10 profiles.
     */
    @GetMapping("/top")
    public List<FeaturedStoryDTO> getTopStories(
            @RequestAttribute(value = "username", required = false) String userName) {
        return featuredStoryService.listTopStories(userName, AdminFeaturedStoryService.MIN_TOP_STORIES);
    }
}
