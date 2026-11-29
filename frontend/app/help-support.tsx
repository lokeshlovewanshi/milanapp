import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Linking,
  Alert,
  Image,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useEffect, useState } from "react";
import { ticketAPI, type HelpVideo } from "../utils/api";
import { useGuardedRouter } from "../utils/useGuardedRouter";
import { auth, colors, font, spacing, radius } from "../components/theme";
import { useLanguage } from "../localization/LanguageContext";

/**
 * Shown until the API answers, and kept as the fallback if it never does.
 */
const FALLBACK_PHONE = "7440814972";
const FALLBACK_EMAIL = "lovewanshisamaj@gmail.com";

/**
 * Helper to get a YouTube thumbnail if available.
 */
function getYouTubeThumbnail(video: HelpVideo): string | null {
  if (video.thumbnailUrl && video.thumbnailUrl.trim().length > 0) {
    return video.thumbnailUrl;
  }
  if (video.videoUrl) {
    const match = video.videoUrl.match(
      /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/|v\/))([a-zA-Z0-9_-]{11})/
    );
    if (match && match[1]) {
      return `https://img.youtube.com/vi/${match[1]}/hqdefault.jpg`;
    }
  }
  return null;
}

/**
 * Contact details and video help guides for members of Lodha Milan.
 *
 * Videos are strictly fetched dynamically from the backend API.
 * If the backend returns no videos, the video section is not shown.
 */
export default function HelpSupportScreen() {
  const router = useGuardedRouter();
  const { t, isHindi } = useLanguage();
  const insets = useSafeAreaInsets();

  const [phone, setPhone] = useState(FALLBACK_PHONE);
  const [email, setEmail] = useState(FALLBACK_EMAIL);
  const [videos, setVideos] = useState<HelpVideo[]>([]);

  useEffect(() => {
    // 1. Fetch contact info dynamically from backend
    ticketAPI
      .contact()
      .then((res) => {
        if (res?.data?.phone) setPhone(res.data.phone);
        if (res?.data?.email) setEmail(res.data.email);
      })
      .catch(() => {});

    // 2. Fetch help & tutorial video links dynamically from backend API
    ticketAPI
      .videos()
      .then((res) => {
        if (Array.isArray(res.data) && res.data.length > 0) {
          setVideos(res.data);
        } else {
          setVideos([]);
        }
      })
      .catch(() => {
        setVideos([]);
      });
  }, []);

  const openLink = async (url: string, fallback: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert("Could not open", fallback);
    }
  };

  const openVideo = async (url: string) => {
    if (!url || typeof url !== "string") return;
    const cleanUrl = url.trim();
    if (!cleanUrl) return;

    const finalUrl =
      cleanUrl.startsWith("http://") || cleanUrl.startsWith("https://")
        ? cleanUrl
        : `https://${cleanUrl}`;

    try {
      const supported = await Linking.canOpenURL(finalUrl);
      if (supported) {
        await Linking.openURL(finalUrl);
      } else {
        await Linking.openURL(finalUrl);
      }
    } catch {
      Alert.alert(
        isHindi ? "वीडियो नहीं खुल सका" : "Could not open video",
        isHindi
          ? "कृपया अपने ब्राउज़र या यूट्यूब ऐप की जांच करें।"
          : "Could not open the video link. Please check your browser or YouTube."
      );
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.topBar}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          accessibilityLabel="Go back"
        >
          <Ionicons name="chevron-back" size={26} color={colors.text} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>{t("settings.helpSupport")}</Text>
        <Text style={styles.subtitle}>
          {isHindi
            ? "प्रोफ़ाइल, रिश्ते या अकाउंट से जुड़े किसी भी सवाल के लिए हमसे सीधे संपर्क करें।"
            : "Any question about your profile, a match, or your account — reach us directly."}
        </Text>

        {/* 1. Contact Us Section */}
        <Text style={styles.sectionLabel}>
          {isHindi ? "सीधे संपर्क करें / Contact Us" : "Contact Us"}
        </Text>

        <Pressable
          style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
          onPress={() => openLink(`tel:${phone}`, phone)}
          accessibilityRole="button"
          accessibilityLabel={`Call ${phone}`}
        >
          <View style={styles.iconWrap}>
            <Ionicons name="call-outline" size={20} color={auth.iconRed} />
          </View>
          <View style={styles.rowText}>
            <Text style={styles.rowTitle}>{isHindi ? "फ़ोन करें / Call Us" : "Call us"}</Text>
            <Text style={styles.rowValue}>{phone}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textFaint} />
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
          onPress={() =>
            openLink(
              `mailto:${email}?subject=${encodeURIComponent("Lodha Milan - support")}`,
              email
            )
          }
          accessibilityRole="button"
          accessibilityLabel={`Email ${email}`}
        >
          <View style={styles.iconWrap}>
            <Ionicons name="mail-outline" size={20} color={auth.iconRed} />
          </View>
          <View style={styles.rowText}>
            <Text style={styles.rowTitle}>{isHindi ? "ईमेल करें / Email Us" : "Email us"}</Text>
            <Text style={styles.rowValue}>{email}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textFaint} />
        </Pressable>

        {/* 2. Video Tutorials & Help Section - ONLY shown when API actually returns videos */}
        {videos.length > 0 ? (
          <>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionLabelInline}>
                {isHindi ? "सहायता वीडियो गाइड / Help Videos" : "Help & Tutorial Videos"}
              </Text>
              <Pressable
                style={styles.requestVideoBtn}
                onPress={() =>
                  router.push(
                    `/support/new?subject=${encodeURIComponent(
                      isHindi ? "वीडियो गाइड अनुरोध: " : "Video Guide Request: "
                    )}`
                  )
                }
              >
                <Ionicons name="videocam-outline" size={15} color={auth.crimson} />
                <Text style={styles.requestVideoText}>
                  {isHindi ? "वीडियो अनुरोध करें" : "Request Video"}
                </Text>
              </Pressable>
            </View>

            <View style={styles.videosList}>
              {videos.map((vid) => {
                const thumbUrl = getYouTubeThumbnail(vid);
                const titleText = isHindi && vid.titleHi ? vid.titleHi : vid.title;
                const descText = isHindi && vid.descriptionHi ? vid.descriptionHi : vid.description;
                const categoryText = isHindi && vid.categoryHi ? vid.categoryHi : vid.category;

                return (
                  <Pressable
                    key={vid.id}
                    style={({ pressed }) => [styles.videoCard, pressed && styles.rowPressed]}
                    onPress={() => openVideo(vid.videoUrl)}
                    accessibilityRole="button"
                    accessibilityLabel={titleText}
                  >
                    <View style={styles.videoThumbWrap}>
                      {thumbUrl ? (
                        <Image
                          source={{ uri: thumbUrl }}
                          style={StyleSheet.absoluteFillObject}
                          resizeMode="cover"
                        />
                      ) : null}
                      <View style={styles.videoOverlay} />
                      <View style={styles.videoPlayCircle}>
                        <Ionicons name="play" size={16} color="#FFFFFF" style={{ marginLeft: 2 }} />
                      </View>
                      {vid.duration ? (
                        <View style={styles.durationBadge}>
                          <Text style={styles.durationText}>{vid.duration}</Text>
                        </View>
                      ) : null}
                    </View>

                    <View style={styles.videoContent}>
                      {categoryText ? (
                        <View style={styles.videoMetaRow}>
                          <View style={styles.categoryBadge}>
                            <Text style={styles.categoryBadgeText}>{categoryText}</Text>
                          </View>
                        </View>
                      ) : null}
                      <Text style={styles.videoTitle} numberOfLines={2}>
                        {titleText}
                      </Text>
                      {descText ? (
                        <Text style={styles.videoDesc} numberOfLines={2}>
                          {descText}
                        </Text>
                      ) : null}
                      <View style={styles.watchRow}>
                        <Ionicons name="logo-youtube" size={14} color="#FF0000" />
                        <Text style={styles.watchText}>
                          {isHindi ? "यूट्यूब पर देखें (Watch)" : "Watch on YouTube"}
                        </Text>
                      </View>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : null}

        {/* 3. Query & Tickets Section */}
        <Text style={styles.sectionLabel}>
          {isHindi ? "शिकायत या प्रश्न दर्ज करें / Support Ticket" : "Raise a query"}
        </Text>

        <Pressable
          style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
          onPress={() => router.push("/support/new")}
          accessibilityRole="button"
          accessibilityLabel="Raise a query"
        >
          <View style={styles.iconWrap}>
            <Ionicons name="create-outline" size={20} color={auth.iconRed} />
          </View>
          <View style={styles.rowText}>
            <Text style={styles.rowTitle}>
              {isHindi ? "नया सवाल पूछें / Raise Query" : "Raise a query"}
            </Text>
            <Text style={styles.rowValue}>
              {isHindi
                ? "अपनी समस्या बताएं, हम जल्द संपर्क करेंगे"
                : "Tell us what's wrong and we'll follow up here"}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textFaint} />
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
          onPress={() => router.push("/support")}
          accessibilityRole="button"
          accessibilityLabel="My tickets"
        >
          <View style={styles.iconWrap}>
            <Ionicons
              name="chatbubbles-outline"
              size={20}
              color={auth.iconRed}
            />
          </View>
          <View style={styles.rowText}>
            <Text style={styles.rowTitle}>
              {isHindi ? "मेरी पिछली शिकायतें / My Tickets" : "My Tickets"}
            </Text>
            <Text style={styles.rowValue}>
              {isHindi
                ? "आपके द्वारा पूछे गए सवालों के जवाब देखें"
                : "See replies to queries you've raised"}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textFaint} />
        </Pressable>

        <Text style={styles.footnote}>
          {isHindi
            ? "हम आमतौर पर 24 घंटे के भीतर जवाब देते हैं।"
            : "We usually reply within one working day."}
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white },
  topBar: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  body: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl },
  title: { fontSize: 26, fontWeight: "700", color: colors.text },
  subtitle: {
    fontSize: font.body,
    color: "#6B7280",
    marginTop: spacing.sm,
    lineHeight: 19,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: spacing.xl,
    marginBottom: spacing.xs,
  },
  sectionLabelInline: {
    fontSize: font.small,
    color: "#9CA3AF",
    fontWeight: "600",
  },
  sectionLabel: {
    fontSize: font.small,
    color: "#9CA3AF",
    marginTop: spacing.xl,
    marginBottom: spacing.xs,
    fontWeight: "600",
  },
  requestVideoBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: "#FDECEE",
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: "#FBD6DA",
  },
  requestVideoText: {
    fontSize: 12,
    fontWeight: "700",
    color: auth.crimson,
  },
  videosList: {
    gap: 12,
    marginTop: 6,
    marginBottom: 8,
  },
  videoCard: {
    flexDirection: "row",
    backgroundColor: "#FAFAFA",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#EAEAEA",
    padding: 12,
    gap: 12,
  },
  videoThumbWrap: {
    width: 86,
    height: 86,
    borderRadius: 10,
    backgroundColor: "#1F2937",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    overflow: "hidden",
  },
  videoOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.25)",
  },
  videoPlayCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(0,0,0,0.55)",
    borderWidth: 1.5,
    borderColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
  },
  durationBadge: {
    position: "absolute",
    bottom: 4,
    right: 4,
    backgroundColor: "rgba(0,0,0,0.75)",
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
    zIndex: 2,
  },
  durationText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "600",
  },
  videoContent: {
    flex: 1,
    justifyContent: "space-between",
  },
  videoMetaRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  categoryBadge: {
    backgroundColor: "#F5E6E8",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    alignSelf: "flex-start",
  },
  categoryBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: auth.crimson,
  },
  videoTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.text,
    marginTop: 3,
    lineHeight: 18,
  },
  videoDesc: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 2,
    lineHeight: 16,
  },
  watchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 6,
  },
  watchText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#D32F2F",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E4E4E4",
  },
  rowPressed: { opacity: 0.6 },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#FDECEE",
    alignItems: "center",
    justifyContent: "center",
  },
  rowText: { flex: 1 },
  rowTitle: { fontSize: font.title, fontWeight: "600", color: colors.text },
  rowValue: { fontSize: font.body, color: "#6B7280", marginTop: 2 },
  footnote: {
    fontSize: font.small,
    color: colors.textFaint,
    marginTop: spacing.xl,
    textAlign: "center",
  },
});
