package com.match.partner.openapi.ticket.model.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Help and tutorial video link DTO.
 * Allows the backend to provide guide video links dynamically
 * so videos can be added or updated without releasing new APKs.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class HelpVideoDTO {
    private String id;
    private String title;
    private String titleHi;
    private String description;
    private String descriptionHi;
    private String videoUrl;
    private String thumbnailUrl;
    private String category;
    private String categoryHi;
    private String duration;
    private Integer orderIndex;
}
