package com.match.partner.openapi.admin.service;

import com.match.partner.common.Utils.CommonUtils;
import com.match.partner.common.service.S3ServiceInterface;
import com.match.partner.openapi.admin.model.dao.FeaturedStory;
import com.match.partner.openapi.admin.model.dto.CachedFeaturedStory;
import com.match.partner.openapi.admin.model.dto.FeaturedStoryDTO;
import com.match.partner.openapi.admin.repository.AdminUserRepository;
import com.match.partner.openapi.admin.repository.FeaturedStoryRepository;
import com.match.partner.openapi.attachment.model.entity.dao.AttachmentDao;
import com.match.partner.openapi.attachment.repository.AttachmentRepository;
import com.match.partner.openapi.likes.repository.ProfileLikeRepository;
import com.match.partner.openapi.user.model.dao.UserProfile;
import com.match.partner.openapi.user.repository.UserProfileRepository;
import com.match.partner.openapi.views.repository.ViewsRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AdminFeaturedStoryServiceTest {

    @Mock
    private FeaturedStoryRepository featuredStoryRepository;

    @Mock
    private UserProfileRepository userProfileRepository;

    @Mock
    private AdminUserRepository adminUserRepository;

    @Mock
    private AttachmentRepository attachmentRepository;

    @Mock
    private ViewsRepository viewsRepository;

    @Mock
    private ProfileLikeRepository profileLikeRepository;

    @Mock
    private S3ServiceInterface s3Service;

    private CommonUtils commonUtils = new CommonUtils();
    private AdminFeaturedStoryService featuredStoryService;

    @BeforeEach
    void setUp() {
        featuredStoryService = new AdminFeaturedStoryService(
                featuredStoryRepository,
                userProfileRepository,
                adminUserRepository,
                attachmentRepository,
                viewsRepository,
                profileLikeRepository,
                s3Service,
                commonUtils
        );
    }

    @Test
    void cachesOnlyDataAndSignsImagesFreshOnListActive() {
        FeaturedStory story = new FeaturedStory();
        story.setId(1);
        story.setUserProfileId(101);
        story.setIsActive(true);
        story.setSortOrder(10);
        story.setNote("Doctor from Bhopal");

        UserProfile profile = new UserProfile();
        profile.setId(101);
        profile.setName("Aarav Lodha");
        profile.setVerified(true);

        AttachmentDao attachment = new AttachmentDao();
        attachment.setName("photo_101.jpg");
        attachment.setIsPrimary(true);

        when(featuredStoryRepository.findAllByIsActiveTrueOrderBySortOrderAsc())
                .thenReturn(List.of(story));
        when(userProfileRepository.findById(101))
                .thenReturn(Optional.of(profile));
        when(attachmentRepository.findByUserId(101))
                .thenReturn(List.of(attachment));
        when(viewsRepository.countByIdProfileId(101)).thenReturn(42L);
        when(profileLikeRepository.countByIdLikedProfileId(101)).thenReturn(15L);
        when(s3Service.generatePresignedUrl("photo_101.jpg"))
                .thenReturn("https://cdn.example.com/photo_101.jpg?signed=fresh1")
                .thenReturn("https://cdn.example.com/photo_101.jpg?signed=fresh2");

        // 1. Get cached data directly
        List<CachedFeaturedStory> cachedData = featuredStoryService.getActiveStoriesData();
        assertEquals(1, cachedData.size());
        assertEquals("Aarav Lodha", cachedData.get(0).getName());
        assertEquals("photo_101.jpg", cachedData.get(0).getPhotoFileName());
        assertEquals(101, cachedData.get(0).getUserProfileId());
        assertEquals(42L, cachedData.get(0).getViewsCount());
        assertEquals(15L, cachedData.get(0).getConnectsCount());

        // 2. Call listActive() - should sign image with fresh URL and retain cached counts
        List<FeaturedStoryDTO> firstCall = featuredStoryService.listActive();
        assertEquals(1, firstCall.size());
        assertEquals("https://cdn.example.com/photo_101.jpg?signed=fresh1", firstCall.get(0).getProfileImage());
        assertEquals(42L, firstCall.get(0).getViewsCount());
        assertEquals(15L, firstCall.get(0).getConnectsCount());

        // 3. Call listActive() again - receives a fresh URL from s3Service
        List<FeaturedStoryDTO> secondCall = featuredStoryService.listActive();
        assertEquals(1, secondCall.size());
        assertEquals("https://cdn.example.com/photo_101.jpg?signed=fresh2", secondCall.get(0).getProfileImage());
        assertEquals(42L, secondCall.get(0).getViewsCount());
        assertEquals(15L, secondCall.get(0).getConnectsCount());
    }

    @Test
    void listTopStoriesFallsBackToVerifiedCandidatesWhenFewerThanTenFeatured() {
        FeaturedStory story = new FeaturedStory();
        story.setId(1);
        story.setUserProfileId(224);
        story.setIsActive(true);
        story.setSortOrder(0);

        UserProfile featuredUser = new UserProfile();
        featuredUser.setId(224);
        featuredUser.setName("Abhishek Lowanshi");
        featuredUser.setGender("Male");
        featuredUser.setVerified(true);

        UserProfile caller = new UserProfile();
        caller.setId(999);
        caller.setEmail("caller@example.com");

        when(featuredStoryRepository.findAllByIsActiveTrueOrderBySortOrderAsc()).thenReturn(List.of(story));
        when(userProfileRepository.findById(224)).thenReturn(Optional.of(featuredUser));
        when(userProfileRepository.findByEmail("caller@example.com")).thenReturn(Optional.of(caller));
        when(viewsRepository.countByIdProfileId(224)).thenReturn(0L);
        when(profileLikeRepository.countByIdLikedProfileId(224)).thenReturn(0L);

        List<Integer> candidateIds = List.of(224, 201, 202, 203, 204, 205, 206, 207, 208, 209, 210, 211);
        when(userProfileRepository.findStoryCandidateIds(999, null)).thenReturn(candidateIds);

        List<UserProfile> candidateProfiles = new java.util.ArrayList<>();
        for (Integer cid : candidateIds) {
            UserProfile u = new UserProfile();
            u.setId(cid);
            u.setName(cid == 224 ? "Abhishek Lowanshi" : "Member " + cid);
            u.setGender(cid % 2 == 0 ? "Female" : "Male");
            u.setVerified(true);
            candidateProfiles.add(u);
        }
        when(userProfileRepository.findAllById(anyCollection())).thenReturn(candidateProfiles);

        // Give photo to 205 & 210 so photo priority is also exercised
        AttachmentDao att205 = new AttachmentDao();
        att205.setName("p205.jpg");
        att205.setIsPrimary(true);
        when(attachmentRepository.findByUserId(anyInt())).thenReturn(List.of());
        when(attachmentRepository.findByUserId(205)).thenReturn(List.of(att205));
        when(s3Service.generatePresignedUrl("p205.jpg")).thenReturn("https://cdn.example.com/p205.jpg");

        List<FeaturedStoryDTO> top = featuredStoryService.listTopStories("caller@example.com", 12);

        assertEquals(12, top.size(), "Should top up from 1 curated featured profile to 12 profiles");
        assertEquals(224, top.get(0).getUserProfileId(), "Curated featured profile stays first");
        assertEquals(205, top.get(1).getUserProfileId(), "Photo-bearing candidates appear immediately after curated");
        assertEquals("https://cdn.example.com/p205.jpg", top.get(1).getProfileImage());
        long distinctCount = top.stream().map(FeaturedStoryDTO::getUserProfileId).distinct().count();
        assertEquals(12, distinctCount, "Must not duplicate featured profile IDs");
    }
}
