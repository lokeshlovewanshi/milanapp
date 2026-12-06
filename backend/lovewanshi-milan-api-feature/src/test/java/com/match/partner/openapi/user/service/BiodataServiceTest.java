package com.match.partner.openapi.user.service;

import com.match.partner.common.Utils.CommonUtils;
import com.match.partner.common.service.S3ServiceInterface;
import com.match.partner.openapi.attachment.model.entity.dao.AttachmentDao;
import com.match.partner.openapi.attachment.repository.AttachmentRepository;
import com.match.partner.openapi.reference.model.dao.LookupOption;
import com.match.partner.openapi.reference.repository.LookupOptionRepository;
import com.match.partner.openapi.user.model.dao.UserProfile;
import com.match.partner.openapi.user.repository.KundaliRepository;
import com.match.partner.openapi.user.repository.UserProfileRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BiodataServiceTest {

    @Mock
    private UserProfileRepository userProfileRepository;

    @Mock
    private KundaliRepository kundaliRepository;

    @Mock
    private AttachmentRepository attachmentRepository;

    @Mock
    private S3ServiceInterface s3Service;

    @Mock
    private LookupOptionRepository lookupOptionRepository;

    private CommonUtils commonUtils = new CommonUtils();
    private BiodataService biodataService;

    @BeforeEach
    void setUp() {
        biodataService = new BiodataService(
                userProfileRepository,
                kundaliRepository,
                attachmentRepository,
                s3Service,
                commonUtils,
                lookupOptionRepository
        );
    }

    @Test
    void rendersHeightLabelFromLookup() {
        UserProfile profile = new UserProfile();
        profile.setId(101);
        profile.setName("Rahul Lodha");
        profile.setEmail("rahul@example.com");
        profile.setHeight("H_53");
        profile.setAnnualIncome("INR_10_15");
        profile.setDiet("VEG");
        profile.setDateOfBirth(LocalDateTime.of(1996, 5, 15, 10, 30));

        LookupOption heightOption = new LookupOption();
        heightOption.setCategory("height");
        heightOption.setCode("H_53");
        heightOption.setLabel("4' 5\" (135 cm)");

        LookupOption incomeOption = new LookupOption();
        incomeOption.setCategory("annual_income");
        incomeOption.setCode("INR_10_15");
        incomeOption.setLabel("₹10 - 15 Lakh");

        when(userProfileRepository.findByEmail("rahul@example.com"))
                .thenReturn(Optional.of(profile));
        when(kundaliRepository.findById(101)).thenReturn(Optional.empty());
        when(attachmentRepository.findByUserId(101)).thenReturn(Collections.emptyList());
        when(lookupOptionRepository.findByCategoryAndActiveTrueOrderBySortOrderAsc("height"))
                .thenReturn(List.of(heightOption));
        when(lookupOptionRepository.findByCategoryAndActiveTrueOrderBySortOrderAsc("annual_income"))
                .thenReturn(List.of(incomeOption));
        when(lookupOptionRepository.findByCategoryAndActiveTrueOrderBySortOrderAsc("diet"))
                .thenReturn(Collections.emptyList());

        String html = biodataService.renderForUser("rahul@example.com");

        assertFalse(html.contains("H_53"), "HTML should not contain raw height code H_53");
        assertTrue(html.contains("4&#39; 5&quot; (135 cm)") || html.contains("4' 5\" (135 cm)"),
                "HTML should contain formatted height label");
        assertFalse(html.contains("INR_10_15"), "HTML should not contain raw income code INR_10_15");
        assertTrue(html.contains("₹10 - 15 Lakh"), "HTML should contain formatted annual income");
        assertTrue(html.contains("Veg"), "HTML should contain formatted fallback for diet");
    }

    @Test
    void rendersHeightFallbackCalculationWhenLookupMissing() {
        UserProfile profile = new UserProfile();
        profile.setId(102);
        profile.setName("Priya Lodha");
        profile.setEmail("priya@example.com");
        profile.setHeight("H_63"); // 63 inches = 5' 3" (160 cm)
        profile.setDateOfBirth(LocalDateTime.of(1998, 8, 20, 14, 0));

        when(userProfileRepository.findByEmail("priya@example.com"))
                .thenReturn(Optional.of(profile));
        when(kundaliRepository.findById(102)).thenReturn(Optional.empty());
        when(attachmentRepository.findByUserId(102)).thenReturn(Collections.emptyList());
        when(lookupOptionRepository.findByCategoryAndActiveTrueOrderBySortOrderAsc(anyString()))
                .thenReturn(Collections.emptyList());

        String html = biodataService.renderForUser("priya@example.com");

        assertFalse(html.contains("H_63"), "HTML should not contain raw height code H_63");
        assertTrue(html.contains("5&#39; 3&quot; (160 cm)") || html.contains("5' 3\" (160 cm)"),
                "HTML should mathematically format H_63 to 5' 3\" (160 cm)");
    }

    @Test
    void rendersBilingualAppAndPlayStoreDownloadFooter() {
        UserProfile profile = new UserProfile();
        profile.setId(103);
        profile.setName("Lokesh Lodha");
        profile.setEmail("lokesh@example.com");

        when(userProfileRepository.findByEmail("lokesh@example.com"))
                .thenReturn(Optional.of(profile));
        when(kundaliRepository.findById(103)).thenReturn(Optional.empty());
        when(attachmentRepository.findByUserId(103)).thenReturn(Collections.emptyList());

        String html = biodataService.renderForUser("lokesh@example.com");

        assertTrue(html.contains("Lodha Parinay App"), "HTML should include English app name");
        assertTrue(html.contains("Download App from Google Play Store"), "HTML should include English Play Store CTA");
        assertTrue(html.contains("लोधा परिणय ऐप"), "HTML should include Hindi app name");
        assertTrue(html.contains("गूगल प्ले स्टोर से"), "HTML should include Hindi Play Store CTA");
        assertTrue(html.contains("https://play.google.com/store/apps/details?id=com.lovewanshi.jeevanmilansathi"),
                "HTML should include Play Store URL");
    }

    @Test
    void embedsInlinePhotoDataUriWhenSmallAndFallsBackToSignedUrlOtherwise() {
        UserProfile profile = new UserProfile();
        profile.setId(227);
        profile.setName("Lokesh Lovewanshi");
        profile.setEmail("l.lovewanshi1998@gmail.com");

        AttachmentDao photo = new AttachmentDao();
        photo.setId(119);
        photo.setUserId(227);
        photo.setName("portrait.jpg");
        photo.setIsPrimary(true);

        when(userProfileRepository.findByEmail("l.lovewanshi1998@gmail.com"))
                .thenReturn(Optional.of(profile));
        when(kundaliRepository.findById(227)).thenReturn(Optional.empty());
        when(attachmentRepository.findByUserId(227)).thenReturn(List.of(photo));
        when(s3Service.fetchPhotoDataUri(anyString(), anyInt()))
                .thenReturn("data:image/jpeg;base64,/9j/4AAQSkZJRg==");

        String inlineHtml = biodataService.renderForUser("l.lovewanshi1998@gmail.com");
        assertTrue(inlineHtml.contains("src=\"data:image/jpeg;base64,/9j/4AAQSkZJRg==\""),
                "HTML should embed inline photo data URI when available");

        when(s3Service.fetchPhotoDataUri(anyString(), anyInt())).thenReturn(null);
        when(s3Service.generatePresignedUrl("portrait.jpg"))
                .thenReturn("https://d2g0im6tuohe62.cloudfront.net/portrait.jpg?sig=1");

        String fallbackHtml = biodataService.renderForUser("l.lovewanshi1998@gmail.com");
        assertTrue(fallbackHtml.contains("https://d2g0im6tuohe62.cloudfront.net/portrait.jpg?sig=1"),
                "HTML should fall back to signed URL when inline fetch returns null");
    }
}
