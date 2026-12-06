import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Dimensions,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, font, spacing } from './theme';
import AvatarFallback from './AvatarFallback';
import { downloadBiodata, isBiodataBusy, subscribeBiodataBusy } from '../utils/biodata';
import { useLanguage } from '../localization/LanguageContext';
import LanguageSwitcher from './LanguageSwitcher';

/**
 * The account menu that slides in from the left.
 *
 * Built on Modal rather than @react-navigation/drawer on purpose. That library
 * was removed from this project because nothing used it and it was costing APK
 * size; bringing it back for a three-item menu would undo that for navigation
 * this app does not otherwise need. Modal already gives the two things that
 * actually matter here - it renders above everything, and it handles the
 * Android back button - so what is left is one slide animation.
 *
 * `useNativeDriver` on the transform keeps the slide on the UI thread, so it
 * stays smooth even while the screen underneath is fetching.
 */

const WIDTH = Math.min(Dimensions.get('window').width * 0.82, 340);

export type DrawerItem = {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
};

type Props = {
  visible: boolean;
  onClose: () => void;
  name?: string | null;
  memberId?: string | null;
  avatarUrl?: string | null;
  gender?: string | null;
  items: DrawerItem[];
};

export default function AppDrawer({
  visible,
  onClose,
  name,
  memberId,
  avatarUrl,
  gender,
  items,
}: Props) {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const slide = useRef(new Animated.Value(-WIDTH)).current;
  const fade = useRef(new Animated.Value(0)).current;
  const [biodataBusy, setBiodataBusy] = useState(isBiodataBusy);

  useEffect(() => {
    setBiodataBusy(isBiodataBusy());
    return subscribeBiodataBusy(setBiodataBusy);
  }, []);

  useEffect(() => {
    // Slower on the way in than the way out: an entrance wants to feel
    // deliberate, a dismissal wants to feel immediate.
    Animated.parallel([
      Animated.timing(slide, {
        toValue: visible ? 0 : -WIDTH,
        duration: visible ? 220 : 160,
        useNativeDriver: true,
      }),
      Animated.timing(fade, {
        toValue: visible ? 1 : 0,
        duration: visible ? 220 : 160,
        useNativeDriver: true,
      }),
    ]).start();
  }, [visible, slide, fade]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.root}>
        {/* Tapping the dimmed area closes, which is the gesture everyone
            already expects from a drawer. */}
        <Animated.View style={[styles.scrim, { opacity: fade }]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={onClose}
            accessibilityLabel="Close menu"
          />
        </Animated.View>

        <Animated.View
          style={[
            styles.panel,
            {
              width: WIDTH,
              paddingTop: insets.top + spacing.lg,
              // A transparent Modal reaches behind Android's navigation area.
              // Reserve that safe area here so the branded footer never sits
              // under the phone's bottom buttons/gesture bar.
              paddingBottom: Math.max(insets.bottom, spacing.lg),
              transform: [{ translateX: slide }],
            },
          ]}
        >
          <View style={styles.header}>
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={styles.avatar} contentFit="cover" contentPosition="top" />
            ) : (
              <View style={[styles.avatar, styles.avatarFallback]}>
                <AvatarFallback profile={{ gender }} glyphSize={26} />
              </View>
            )}
            <View style={styles.headerText}>
              <Text style={styles.name} numberOfLines={1}>
                {name ? (name.trim().toLowerCase().startsWith('hi') ? name : `Hi, ${name}`) : 'Hi, Member'}
              </Text>
              {!!memberId && <Text style={styles.memberId}>ID - {memberId}</Text>}
            </View>
          </View>

          <View style={styles.divider} />

          {items.map((item) => {
            const isBiodataItem = item.onPress === generateBiodata;
            const disabled = isBiodataItem && biodataBusy;
            return (
              <Pressable
                key={item.label}
                disabled={disabled}
                style={({ pressed }) => [styles.row, (pressed || disabled) && styles.rowPressed]}
                onPress={() => {
                  // Close first and wait past the 160ms exit animation so
                  // Android Modal teardown never races navigation or print/share
                  // dialogs.
                  onClose();
                  setTimeout(item.onPress, 220);
                }}
                accessibilityRole="button"
              >
                <Ionicons name={item.icon} size={20} color={colors.text} />
                <Text style={styles.rowLabel}>
                  {disabled ? 'Preparing your biodata...' : item.label}
                </Text>
                <Ionicons name="chevron-forward" size={18} color={colors.textFaint} />
              </Pressable>
            );
          })}

          <View style={styles.drawerFooter}>
            <Image
              source={require('../assets/images/lovewanshi-parinay-icon-v3.png')}
              style={{ width: 34, height: 34, borderRadius: 8 }}
              contentFit="contain"
            />
            <View>
              <Text style={{ fontSize: 13, fontWeight: '700', color: colors.text }}>Lodha Parinay</Text>
              <Text style={{ fontSize: 11, color: colors.textMuted }}>Premium Matrimony</Text>
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, flexDirection: 'row' },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.45)' },
  panel: {
    height: '100%',
    backgroundColor: colors.white,
    paddingHorizontal: spacing.lg,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.bg },
  avatarFallback: { alignItems: 'center', justifyContent: 'center' },
  headerText: { flex: 1 },
  name: { fontSize: font.title, fontWeight: '700', color: colors.text },
  memberId: { fontSize: font.small, color: colors.textFaint, marginTop: 2 },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#E4E4E4',
    marginVertical: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: 16,
  },
  rowPressed: { opacity: 0.6 },
  rowLabel: { flex: 1, fontSize: font.body, color: colors.text, fontWeight: '500' },
  drawerFooter: {
    marginTop: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E4E4E4',
  },
});

/**
 * The standard drawer contents.
 *
 * Shared rather than written out at each call site, because the drawer is now
 * opened from two screens and a menu that lists different things depending on
 * where you opened it is a menu people stop trusting.
 *
 * @param push router.push, passed in so this file needs no router of its own.
 */
async function generateBiodata(): Promise<void> {
  try {
    // The double-tap guard lives in downloadBiodata itself, so that this item
    // and the profile screen's button share one flag. Two guards, one here and
    // one in React state there, could not see each other - and opening the
    // drawer over that screen and tapping both is exactly how you got two
    // share sheets.
    await downloadBiodata();
  } catch (error: any) {
    // The backend names the missing field - "Add your time of birth to your
    // profile first" - which is the whole reason this is surfaced rather
    // than swallowed.
    Alert.alert('Biodata', error?.message || 'Could not build your biodata');
  }
}

export function defaultDrawerItems(
  push: (href: string) => void,
  t?: (key: string, fallback?: string) => string
): DrawerItem[] {
  const tr = (k: string, fallback: string) => (t ? t(k, fallback) : fallback);
  return [
    { icon: 'images-outline', label: tr('drawer.photos', 'Photos'), onPress: () => push('/manage-photos') },
    // The guided flow, not the single Basic details sheet - from the drawer
    // "Edit Profile" means the whole profile, and it should step through
    // every section (photos, education, religion, ...) the way the first-run
    // setup does, not stop after the first one.
    { icon: 'create-outline', label: tr('drawer.editProfile', 'Edit Profile'), onPress: () => push('/profile-setup') },
    { icon: 'people-outline', label: tr('drawer.switchAddAccount', 'Switch or Add Account'), onPress: () => push('/add-user') },
    { icon: 'sparkles-outline', label: tr('drawer.generateKundali', 'Generate Kundali'), onPress: () => push('/kundali') },
    // Sits next to Generate Kundali because it is the same kind of thing -
    // something the app produces for you - and because the sheet it builds
    // includes that very chart.
    { icon: 'document-text-outline', label: tr('drawer.generateBiodata', 'Generate Biodata'), onPress: generateBiodata },
    // Membership-plan entry intentionally hidden until plans are re-enabled.
    { icon: 'settings-outline', label: tr('drawer.accountSettings', 'Account & Settings'), onPress: () => push('/account-settings') },
    { icon: 'information-circle-outline', label: tr('drawer.aboutApp', 'About Lodha Parinay'), onPress: () => push('/about') },
    { icon: 'play-circle-outline', label: tr('drawer.helpVideos', 'Help Videos / सहायता वीडियो'), onPress: () => push('/help-videos') },
    { icon: 'headset-outline', label: tr('drawer.helpSupport', 'Help & Support'), onPress: () => push('/help-support') },
  ];
}
