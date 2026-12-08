package com.match.partner.openapi.admin.service;

import com.match.partner.common.Utils.CommonUtils;
import com.match.partner.common.configuration.ClientException;
import com.match.partner.common.service.S3ServiceInterface;
import com.match.partner.openapi.admin.model.dto.AdminProfileConnectionsDTO;
import com.match.partner.openapi.attachment.model.entity.dao.AttachmentDao;
import com.match.partner.openapi.attachment.repository.AttachmentRepository;
import com.match.partner.openapi.auth.service.EmailService;
import com.match.partner.openapi.billing.service.BillingService;
import com.match.partner.openapi.likes.model.ProfileLike;
import com.match.partner.openapi.likes.model.ProfileLikeId;
import com.match.partner.openapi.likes.model.Status;
import com.match.partner.openapi.likes.repository.ProfileLikeRepository;
import com.match.partner.openapi.notification.service.NotificationServiceInterface;
import com.match.partner.openapi.shortlist.model.dao.Shortlist;
import com.match.partner.openapi.shortlist.model.dao.ShortlistId;
import com.match.partner.openapi.shortlist.repository.ShortlistRepository;
import com.match.partner.openapi.user.model.dao.UserProfile;
import com.match.partner.openapi.user.repository.UserProfileRepository;
import com.match.partner.openapi.user.service.UserProfileServiceInterface;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AdminProfileServiceConnectionsTest {

    @Mock private UserProfileRepository userProfileRepository;
    @Mock private AttachmentRepository attachmentRepository;
    @Mock private S3ServiceInterface s3Service;
    @Mock private UserProfileServiceInterface userProfileService;
    @Mock private EmailService emailService;
    @Mock private NotificationServiceInterface notificationService;
    @Mock private PasswordEncoder passwordEncoder;
    @Mock private BillingService billingService;
    @Mock private ProfileLikeRepository profileLikeRepository;
    @Mock private ShortlistRepository shortlistRepository;

    private AdminProfileService adminProfileService;

    @BeforeEach
    void setUp() {
        adminProfileService = new AdminProfileService(
                userProfileRepository,
                attachmentRepository,
                s3Service,
                new CommonUtils(),
                userProfileService,
                emailService,
                notificationService,
                passwordEncoder,
                billingService,
                profileLikeRepository,
                shortlistRepository
        );
    }

    @Test
    void groupsBidirectionalAcceptedFriendsRequestsAndShortlists() {
        UserProfile target = profile(10, "Target User", true, false, false);
        UserProfile sentFriend = profile(20, "Accepted Outgoing", true, false, false);
        UserProfile receivedFriend = profile(30, "Accepted Incoming", true, true, false);
        UserProfile pendingOut = profile(40, "Pending Sent", false, false, false);
        UserProfile rejectedIn = profile(50, "Rejected Received", true, false, true);
        UserProfile shortlistedUser = profile(60, "Shortlisted Match", true, false, false);

        when(userProfileRepository.findById(10)).thenReturn(Optional.of(target));

        ProfileLike sentAccepted = like(target, sentFriend, Status.ACCEPTED, LocalDateTime.of(2026, 12, 1, 10, 0));
        ProfileLike sentPending = like(target, pendingOut, Status.PENDING, LocalDateTime.of(2026, 12, 2, 10, 0));
        ProfileLike receivedAccepted = like(receivedFriend, target, Status.ACCEPTED, LocalDateTime.of(2026, 12, 5, 10, 0));
        ProfileLike receivedRejected = like(rejectedIn, target, Status.REJECTED, LocalDateTime.of(2026, 12, 3, 10, 0));

        Shortlist sl = new Shortlist();
        ShortlistId shortlistId = new ShortlistId();
        shortlistId.setProfileId(10);
        shortlistId.setShortlistedId(60);
        sl.setId(shortlistId);
        sl.setProfile(target);
        sl.setShortlistedProfile(shortlistedUser);
        sl.setShortlistedAt(LocalDateTime.of(2026, 12, 4, 10, 0));

        when(profileLikeRepository.findAllSentForAdmin(10)).thenReturn(List.of(sentAccepted, sentPending));
        when(profileLikeRepository.findAllReceivedForAdmin(10)).thenReturn(List.of(receivedAccepted, receivedRejected));
        when(shortlistRepository.findAllForAdmin(10)).thenReturn(List.of(sl));

        AttachmentDao sec20 = photo(20, "sec_20.jpg", false);
        AttachmentDao pri20 = photo(20, "pri_20.jpg", true);
        when(attachmentRepository.findByUserIdIn(anyCollection())).thenReturn(List.of(sec20, pri20));
        when(s3Service.generatePresignedThumbnailUrl("pri_20.jpg")).thenReturn("https://cdn.example/pri_20.jpg");

        AdminProfileConnectionsDTO result = adminProfileService.connections(10);

        assertEquals(10, result.getProfileId());
        assertEquals(2, result.getFriends().size());
        // Sorted newest-first: id 30 (Dec 5) before id 20 (Dec 1)
        assertEquals(30, result.getFriends().get(0).getId());
        assertEquals("RECEIVED", result.getFriends().get(0).getDirection());
        assertEquals("accepted", result.getFriends().get(0).getStatus());
        assertTrue(result.getFriends().get(0).getHidden());

        assertEquals(20, result.getFriends().get(1).getId());
        assertEquals("SENT", result.getFriends().get(1).getDirection());
        assertEquals("https://cdn.example/pri_20.jpg", result.getFriends().get(1).getProfileImage());

        assertEquals(1, result.getSentRequests().size());
        assertEquals(40, result.getSentRequests().get(0).getId());
        assertEquals("pending", result.getSentRequests().get(0).getStatus());

        assertEquals(1, result.getReceivedRequests().size());
        assertEquals(50, result.getReceivedRequests().get(0).getId());
        assertEquals("rejected", result.getReceivedRequests().get(0).getStatus());
        assertTrue(result.getReceivedRequests().get(0).getBlocked());

        assertEquals(1, result.getShortlisted().size());
        assertEquals(60, result.getShortlisted().get(0).getId());
        assertEquals("shortlisted", result.getShortlisted().get(0).getStatus());

        verify(attachmentRepository, times(1)).findByUserIdIn(anyCollection());
    }

    @Test
    void rejectsDeletedOrMissingProfile() {
        UserProfile deleted = profile(99, "Deleted", true, true, false);
        deleted.setDeletedAt(LocalDateTime.now());
        when(userProfileRepository.findById(99)).thenReturn(Optional.of(deleted));

        ClientException ex = assertThrows(ClientException.class, () -> adminProfileService.connections(99));
        assertEquals(HttpStatus.NOT_FOUND, ex.getStatus());
        verifyNoInteractions(profileLikeRepository, shortlistRepository);
    }

    private static UserProfile profile(int id, String name, boolean verified, boolean hidden, boolean blocked) {
        UserProfile p = new UserProfile();
        p.setId(id);
        p.setName(name);
        p.setGender("MALE");
        p.setCity("Bhopal");
        p.setState("MP");
        p.setMobileNumber("99999000" + id);
        p.setVerified(verified);
        p.setHidden(hidden);
        p.setBlocked(blocked);
        return p;
    }

    private static ProfileLike like(UserProfile liker, UserProfile liked, Status status, LocalDateTime at) {
        ProfileLike pl = new ProfileLike();
        pl.setId(new ProfileLikeId(liker.getId(), liked.getId()));
        pl.setLiker(liker);
        pl.setLikedProfile(liked);
        pl.setStatus(status);
        pl.setLikedAt(at);
        return pl;
    }

    private static AttachmentDao photo(int userId, String name, boolean primary) {
        AttachmentDao a = new AttachmentDao();
        a.setUserId(userId);
        a.setName(name);
        a.setIsPrimary(primary);
        return a;
    }
}
