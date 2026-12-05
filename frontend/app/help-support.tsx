import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Linking,
  Alert,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useEffect, useState } from "react";
import { ticketAPI } from "../utils/api";
import { useGuardedRouter } from "../utils/useGuardedRouter";
import { auth, colors, font, spacing, radius } from "../components/theme";
import { useLanguage } from "../localization/LanguageContext";

/**
 * Shown until the API answers, and kept as the fallback if it never does.
 */
const FALLBACK_PHONE = "7440814972";
const FALLBACK_EMAIL = "lovewanshisamaj@gmail.com";

/**
 * Contact details, video help guides entry, and support tickets for members of Lodha Milan.
 */
export default function HelpSupportScreen() {
  const router = useGuardedRouter();
  const { t, isHindi } = useLanguage();
  const insets = useSafeAreaInsets();

  const [phone, setPhone] = useState(FALLBACK_PHONE);
  const [email, setEmail] = useState(FALLBACK_EMAIL);
  const [videoCount, setVideoCount] = useState<number>(0);

  useEffect(() => {
    // 1. Fetch contact info dynamically from backend
    ticketAPI
      .contact()
      .then((res) => {
        if (res?.data?.phone) setPhone(res.data.phone);
        if (res?.data?.email) setEmail(res.data.email);
      })
      .catch(() => {});

    // 2. Check dynamic video count from backend API
    ticketAPI
      .videos()
      .then((res) => {
        setVideoCount(Array.isArray(res.data) ? res.data.length : 0);
      })
      .catch(() => {
        setVideoCount(0);
      });
  }, []);

  const openLink = async (url: string, fallback: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert("Could not open", fallback);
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
            ? "प्रोफ़ाइल, रिश्ते या अकाउंट से जुड़े किसी भी सवाल के लिए हमसे सीधे संपर्क करें या सहायता वीडियो देखें।"
            : "Any question about your profile, a match, or your account — reach us directly or watch video guides."}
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

        {/* 2. Help & Tutorial Videos Entry -> Opens dedicated /help-videos screen */}
        <Text style={styles.sectionLabel}>
          {isHindi ? "सहायता वीडियो गाइड / Help Videos" : "Help & Tutorial Videos"}
        </Text>

        <Pressable
          testID="help-support-videos-btn"
          style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
          onPress={() => router.push("/help-videos")}
          accessibilityRole="button"
          accessibilityLabel="Help and tutorial videos"
        >
          <View style={styles.iconWrap}>
            <Ionicons name="play-circle-outline" size={22} color={auth.iconRed} />
          </View>
          <View style={styles.rowText}>
            <View style={styles.videoRowTitleWrap}>
              <Text style={styles.rowTitle}>
                {isHindi ? "सहायता वीडियो देखें / Help Videos" : "Watch Help Videos"}
              </Text>
              {videoCount > 0 ? (
                <View style={styles.countBadge}>
                  <Text style={styles.countBadgeText}>{videoCount}</Text>
                </View>
              ) : null}
            </View>
            <Text style={styles.rowValue}>
              {isHindi
                ? "ऐप और प्रोफ़ाइल से जुड़े सभी वीडियो गाइड खोलें"
                : "Open step-by-step video guides"}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textFaint} />
        </Pressable>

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
  sectionLabel: {
    fontSize: font.small,
    color: "#9CA3AF",
    marginTop: spacing.xl,
    marginBottom: spacing.xs,
    fontWeight: "600",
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
  videoRowTitleWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  countBadge: {
    backgroundColor: auth.crimson,
    borderRadius: radius.pill,
    paddingHorizontal: 7,
    paddingVertical: 1,
  },
  countBadgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  footnote: {
    fontSize: font.small,
    color: colors.textFaint,
    marginTop: spacing.xl,
    textAlign: "center",
  },
});
