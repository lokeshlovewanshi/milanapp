package com.match.partner.openapi.admin.service;

import com.match.partner.common.Utils.CommonUtils;
import com.match.partner.common.service.S3ServiceInterface;
import com.match.partner.common.service.UserPresenceService;
import com.match.partner.openapi.admin.model.dto.AdminProfileDetailDTO;
import com.match.partner.openapi.admin.model.dto.AdminProfileSummaryDTO;
import com.match.partner.openapi.attachment.repository.AttachmentRepository;
import com.match.partner.openapi.auth.service.EmailService;
import com.match.partner.openapi.auth.service.WelcomeEmailService;
import com.match.partner.openapi.billing.repository.SubscriptionPlanRepository;
import com.match.partner.openapi.billing.service.BillingService;
import com.match.partner.openapi.likes.repository.ProfileLikeRepository;
import com.match.partner.openapi.notification.service.NotificationServiceInterface;
import com.match.partner.openapi.shortlist.repository.ShortlistRepository;
import com.match.partner.openapi.user.model.dao.Status;
import com.match.partner.openapi.user.model.dao.UserProfile;
import com.match.partner.openapi.user.model.dto.LoginUserDto;
import com.match.partner.openapi.user.repository.UserProfileRepository;
import com.match.partner.openapi.user.service.AuthenticationServiceImpl;
import com.match.partner.openapi.user.service.UserProfileServiceInterface;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AdminProfileLoginTimestampTest {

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
    @Mock private AuthenticationManager authenticationManager;
    @Mock private SubscriptionPlanRepository planRepository;
    @Mock private WelcomeEmailService welcomeEmailService;

    @Test
    void stampsLastLoginAndLastActiveOnPasswordLogin() {
        AuthenticationServiceImpl authService = new AuthenticationServiceImpl(
                userProfileRepository,
                authenticationManager,
                passwordEncoder,
                billingService,
                planRepository,
                emailService,
                welcomeEmailService
        );

        UserProfile user = new UserProfile();
        user.setId(42);
        user.setEmail("member@example.com");
        user.setStatus(Status.APPROVED);
        when(userProfileRepository.findByEmail("member@example.com")).thenReturn(Optional.of(user));
        when(userProfileRepository.save(any(UserProfile.class))).thenAnswer(inv -> inv.getArgument(0));

        LoginUserDto dto = new LoginUserDto();
        dto.setEmail("member@example.com");
        dto.setPassword("secret");

        UserProfile result = authService.authenticate(dto);

        assertNotNull(result.getLastLogin());
        assertNotNull(result.getLastActive());
        verify(userProfileRepository).save(user);
    }

    @Test
    void exposesLastLoginAndLastActiveInAdminSummaryAndDetail() {
        AdminProfileService adminService = new AdminProfileService(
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

        LocalDateTime created = LocalDateTime.of(2026, 12, 1, 9, 0);
        LocalDateTime lastLogin = LocalDateTime.of(2026, 12, 10, 18, 30);
        LocalDateTime lastActive = LocalDateTime.of(2026, 12, 10, 19, 10);

        UserProfile profile = new UserProfile();
        profile.setId(77);
        profile.setName("Aarav Lodha");
        profile.setCreatedAt(created);
        profile.setLastLogin(lastLogin);
        profile.setLastActive(lastActive);
        profile.setVerified(true);
        profile.setBlocked(false);
        profile.setHidden(false);

        when(userProfileRepository.findVerified(isNull(), isNull(), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(profile)));
        when(userProfileRepository.findById(77)).thenReturn(Optional.of(profile));
        when(attachmentRepository.findByUserId(77)).thenReturn(List.of());

        Page<AdminProfileSummaryDTO> page = adminService.verified(null, 0, 20);
        AdminProfileSummaryDTO summary = page.getContent().get(0);
        assertEquals(lastLogin, summary.getLastLogin());
        assertEquals(lastActive, summary.getLastActive());

        AdminProfileDetailDTO detail = adminService.find(77);
        assertEquals(lastLogin, detail.getLastLogin());
        assertEquals(lastActive, detail.getLastActive());
    }

    @Test
    void throttlesDbSyncClaimInUserPresenceService() {
        UserPresenceService presence = new UserPresenceService();
        assertTrue(presence.claimLastActivePersist("User@Example.com"));
        assertFalse(presence.claimLastActivePersist("user@example.com"));
        assertFalse(presence.claimLastActivePersist("  "));
        assertFalse(presence.claimLastActivePersist(null));
    }
}
