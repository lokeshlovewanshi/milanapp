package com.match.partner.common.service;

import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.concurrent.ConcurrentHashMap;

/**
 * In-memory presence tracker for user online status.
 *
 * If any API is called by an authenticated user, their activity timestamp is recorded here.
 * If the user called any API within the last 5 minutes, they are reported as online.
 */
@Service
public class UserPresenceService {

    private static final long ONLINE_THRESHOLD_MINUTES = 5;
    private static final long DB_SYNC_INTERVAL_MINUTES = 10;

    // Stores email/userId (in lowercase) -> Instant of last activity
    private final ConcurrentHashMap<String, Instant> lastActiveMap = new ConcurrentHashMap<>();
    // Throttles DB writes for user_profile.last_active across requests
    private final ConcurrentHashMap<String, Instant> lastDbSyncMap = new ConcurrentHashMap<>();

    /**
     * Records active presence for a given user email or ID.
     */
    public void recordActive(String identifier) {
        if (identifier != null && !identifier.isBlank()) {
            lastActiveMap.put(identifier.toLowerCase().trim(), Instant.now());
        }
    }

    /**
     * Claims a throttled slot (once every 10 minutes per user) to persist
     * user_profile.last_active without hitting the database on every request.
     */
    public boolean claimLastActivePersist(String identifier) {
        if (identifier == null || identifier.isBlank()) {
            return false;
        }
        String key = identifier.toLowerCase().trim();
        Instant now = Instant.now();
        boolean[] claimed = { false };
        lastDbSyncMap.compute(key, (k, prev) -> {
            if (prev == null || Duration.between(prev, now).toMinutes() >= DB_SYNC_INTERVAL_MINUTES) {
                claimed[0] = true;
                return now;
            }
            return prev;
        });
        return claimed[0];
    }

    /**
     * Checks if the user was active in the last 5 minutes.
     */
    public boolean isOnline(String identifier) {
        if (identifier == null || identifier.isBlank()) {
            return false;
        }
        Instant lastActive = lastActiveMap.get(identifier.toLowerCase().trim());
        if (lastActive == null) {
            return false;
        }
        return Duration.between(lastActive, Instant.now()).toMinutes() < ONLINE_THRESHOLD_MINUTES;
    }

    /**
     * Checks if the user is online by either email or user ID object.
     */
    public boolean isOnline(String email, Object userId) {
        if (isOnline(email)) {
            return true;
        }
        if (userId != null && isOnline(String.valueOf(userId))) {
            return true;
        }
        return false;
    }
}
