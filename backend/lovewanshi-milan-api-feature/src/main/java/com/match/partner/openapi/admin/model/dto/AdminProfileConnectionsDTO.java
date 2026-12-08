package com.match.partner.openapi.admin.model.dto;

import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Admin view of a member's relationships: accepted friends/connections
 * (regardless of which member sent the original request), pending/rejected
 * incoming and outgoing requests, and shortlisted profiles.
 */
@Data
public class AdminProfileConnectionsDTO {
    private Integer profileId;
    private List<ConnectionEntry> friends;
    private List<ConnectionEntry> receivedRequests;
    private List<ConnectionEntry> sentRequests;
    private List<ConnectionEntry> shortlisted;

    @Data
    public static class ConnectionEntry {
        private Integer id;
        private String displayId;
        private String name;
        private String gender;
        private String city;
        private String state;
        private String mobileNo;
        private String profileImage;
        private Boolean verified;
        private Boolean hidden;
        private Boolean blocked;
        private String direction;
        private String status;
        private LocalDateTime at;
    }
}
