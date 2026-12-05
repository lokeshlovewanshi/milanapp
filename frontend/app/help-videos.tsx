import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import Ionicons from '@expo/vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ticketAPI, type HelpVideo } from '../utils/api';
import { useGuardedRouter } from '../utils/useGuardedRouter';
import { useLanguage } from '../localization/LanguageContext';
import { auth, cardShadow, colors, font, radius, spacing } from '../components/theme';
import {
  getHelpVideoThumbnail,
  getLocalizedVideoText,
  isYouTubeVideoUrl,
  openHelpVideoUrl,
} from '../utils/helpVideos';

/**
 * Dedicated screen showing all tutorial and help videos returned by `/support/videos`.
 *
 * Unauthenticated-safe: reachable directly from the welcome/first screen and login screen,
 * as well as from Help & Support, Account Settings, and the app drawer.
 */
export default function HelpVideosScreen() {
  const router = useGuardedRouter();
  const { isHindi } = useLanguage();
  const insets = useSafeAreaInsets();

  const [videos, setVideos] = useState<HelpVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [hasSession, setHasSession] = useState(false);

  const loadVideos = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const res = await ticketAPI.videos();
      setVideos(Array.isArray(res.data) ? res.data : []);
    } catch {
      setVideos([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadVideos();
    AsyncStorage.getItem('auth_token')
      .then((token) => setHasSession(Boolean(token)))
      .catch(() => setHasSession(false));
  }, [loadVideos]);

  const categories = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const vid of videos) {
      const { category } = getLocalizedVideoText(vid, isHindi);
      const label = category.trim();
      if (label && !seen.has(label)) {
        seen.add(label);
        list.push(label);
      }
    }
    return list;
  }, [videos, isHindi]);

  const filteredVideos = useMemo(() => {
    if (selectedCategory === 'ALL' || !categories.includes(selectedCategory)) {
      return videos;
    }
    return videos.filter(
      (vid) => getLocalizedVideoText(vid, isHindi).category.trim() === selectedCategory
    );
  }, [videos, selectedCategory, categories, isHindi]);

  const onRequestVideo = () => {
    if (hasSession) {
      router.push(
        `/support/new?subject=${encodeURIComponent(
          isHindi ? 'वीडियो गाइड अनुरोध: ' : 'Video Guide Request: '
        )}`
      );
      return;
    }
    router.push('/help-support');
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.topBar}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="chevron-back" size={26} color={colors.text} />
        </Pressable>

        <Text style={styles.topTitle} numberOfLines={1}>
          {isHindi ? 'सहायता वीडियो / Help Videos' : 'Help & Tutorial Videos'}
        </Text>

        <Pressable
          onPress={() => void loadVideos(true)}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Refresh videos"
        >
          <Ionicons name="refresh" size={22} color={auth.crimson} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.body,
          { paddingBottom: Math.max(insets.bottom, spacing.xl) + 16 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadVideos(true)}
            tintColor={auth.crimson}
            colors={[auth.crimson]}
          />
        }
      >
        <Text style={styles.subtitle}>
          {isHindi
            ? 'ऐप इस्तेमाल करने, प्रोफ़ाइल बनाने और सही रिश्ता खोजने के वीडियो गाइड यहाँ देखें।'
            : 'Watch step-by-step video guides returned from our help library.'}
        </Text>

        {categories.length > 1 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            <Pressable
              style={[
                styles.filterChip,
                selectedCategory === 'ALL' && styles.filterChipActive,
              ]}
              onPress={() => setSelectedCategory('ALL')}
            >
              <Text
                style={[
                  styles.filterText,
                  selectedCategory === 'ALL' && styles.filterTextActive,
                ]}
              >
                {isHindi ? 'सभी' : 'All'} ({videos.length})
              </Text>
            </Pressable>
            {categories.map((cat) => (
              <Pressable
                key={cat}
                style={[
                  styles.filterChip,
                  selectedCategory === cat && styles.filterChipActive,
                ]}
                onPress={() => setSelectedCategory(cat)}
              >
                <Text
                  style={[
                    styles.filterText,
                    selectedCategory === cat && styles.filterTextActive,
                  ]}
                >
                  {cat}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        ) : null}

        {loading ? (
          <View style={styles.stateBox}>
            <ActivityIndicator size="large" color={auth.crimson} />
            <Text style={styles.stateSubtitle}>
              {isHindi ? 'वीडियो लोड हो रहे हैं...' : 'Loading help videos...'}
            </Text>
          </View>
        ) : filteredVideos.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="videocam-outline" size={28} color={auth.crimson} />
            </View>
            <Text style={styles.emptyTitle}>
              {isHindi ? 'अभी कोई सहायता वीडियो उपलब्ध नहीं है' : 'No Help Videos Available Yet'}
            </Text>
            <Text style={styles.emptySubtitle}>
              {isHindi
                ? 'जैसे ही वीडियो लिंक जोड़े जाएंगे, वे तुरंत यहाँ दिखाई देंगे। किसी मदद के लिए सहायता टीम से संपर्क करें।'
                : 'Videos added on the server will appear here automatically. You can tap Refresh to check again or contact support.'}
            </Text>

            <View style={styles.emptyActions}>
              <Pressable
                style={styles.refreshBtn}
                onPress={() => void loadVideos(true)}
                accessibilityRole="button"
              >
                <Ionicons name="refresh-outline" size={16} color={auth.crimson} />
                <Text style={styles.refreshBtnText}>
                  {isHindi ? 'रीफ्रेश करें' : 'Refresh'}
                </Text>
              </Pressable>

              <Pressable
                style={styles.supportBtn}
                onPress={onRequestVideo}
                accessibilityRole="button"
              >
                <Ionicons name="headset-outline" size={16} color="#FFFFFF" />
                <Text style={styles.supportBtnText}>
                  {hasSession
                    ? isHindi
                      ? 'वीडियो अनुरोध करें'
                      : 'Request Video'
                    : isHindi
                      ? 'सहायता टीम'
                      : 'Help & Support'}
                </Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={styles.list}>
            {filteredVideos.map((vid, idx) => {
              const thumbUrl = getHelpVideoThumbnail(vid);
              const { title, description, category } = getLocalizedVideoText(vid, isHindi);
              const youtube = isYouTubeVideoUrl(vid.videoUrl);

              return (
                <Pressable
                  key={vid.id || String(idx)}
                  style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
                  onPress={() => void openHelpVideoUrl(vid.videoUrl, isHindi)}
                  accessibilityRole="button"
                  accessibilityLabel={title}
                >
                  <View style={styles.thumbContainer}>
                    {thumbUrl ? (
                      <Image
                        source={{ uri: thumbUrl }}
                        style={StyleSheet.absoluteFill}
                        contentFit="cover"
                        transition={150}
                      />
                    ) : null}
                    <View style={styles.thumbOverlay} />
                    <View style={styles.playCircle}>
                      <Ionicons
                        name="play"
                        size={22}
                        color="#FFFFFF"
                        style={{ marginLeft: 3 }}
                      />
                    </View>
                    {vid.duration ? (
                      <View style={styles.durationBadge}>
                        <Text style={styles.durationText}>{vid.duration}</Text>
                      </View>
                    ) : null}
                  </View>

                  <View style={styles.cardBody}>
                    {category ? (
                      <View style={styles.categoryBadge}>
                        <Text style={styles.categoryBadgeText}>{category}</Text>
                      </View>
                    ) : null}

                    <Text style={styles.cardTitle}>{title}</Text>

                    {description ? (
                      <Text style={styles.cardDesc}>{description}</Text>
                    ) : null}

                    <View style={styles.watchRow}>
                      <Ionicons
                        name={youtube ? 'logo-youtube' : 'open-outline'}
                        size={16}
                        color={youtube ? '#D32F2F' : auth.crimson}
                      />
                      <Text style={[styles.watchText, !youtube && styles.watchTextPrimary]}>
                        {youtube
                          ? isHindi
                            ? 'यूट्यूब पर वीडियो देखें'
                            : 'Watch on YouTube'
                          : isHindi
                            ? 'वीडियो देखें'
                            : 'Watch Video'}
                      </Text>
                      <Ionicons
                        name="chevron-forward"
                        size={15}
                        color={youtube ? '#D32F2F' : auth.crimson}
                      />
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.white },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#EAEAEA',
  },
  topTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
    marginHorizontal: 8,
  },
  body: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  subtitle: {
    fontSize: font.body,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: spacing.md,
  },
  filterRow: {
    gap: 8,
    paddingBottom: spacing.md,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  filterChipActive: {
    backgroundColor: auth.crimson,
    borderColor: auth.crimson,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4B5563',
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  stateBox: {
    paddingVertical: 56,
    alignItems: 'center',
    gap: 12,
  },
  stateSubtitle: {
    fontSize: font.body,
    color: '#6B7280',
  },
  emptyCard: {
    backgroundColor: '#FAFAFA',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderStyle: 'dashed',
    padding: 24,
    alignItems: 'center',
    marginTop: 12,
  },
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FDECEE',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 19,
    maxWidth: 300,
    marginBottom: 18,
  },
  emptyActions: {
    flexDirection: 'row',
    gap: 10,
  },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: radius.pill,
    backgroundColor: '#FDECEE',
    borderWidth: 1,
    borderColor: '#F5C2C9',
  },
  refreshBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: auth.crimson,
  },
  supportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: radius.pill,
    backgroundColor: auth.crimson,
  },
  supportBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  list: {
    gap: 16,
    marginTop: 4,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#ECECEC',
    overflow: 'hidden',
    ...cardShadow,
  },
  cardPressed: {
    opacity: 0.85,
  },
  thumbContainer: {
    width: '100%',
    height: 178,
    backgroundColor: '#1F2937',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  thumbOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.22)',
  },
  playCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(179,18,46,0.9)',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  durationBadge: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    backgroundColor: 'rgba(0,0,0,0.78)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    zIndex: 2,
  },
  durationText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  cardBody: {
    padding: 14,
  },
  categoryBadge: {
    backgroundColor: '#FDECEE',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  categoryBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: auth.crimson,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    lineHeight: 22,
  },
  cardDesc: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 6,
    lineHeight: 19,
  },
  watchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#EEEEEE',
  },
  watchText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: '#D32F2F',
  },
  watchTextPrimary: {
    color: auth.crimson,
  },
});
