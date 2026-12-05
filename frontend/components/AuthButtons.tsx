import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import { GoogleG } from './BrandIcons';
import { auth } from './theme';

/**
 * The primary action on the sign-in and sign-up cards.
 *
 * A gradient here, even though gradients were stripped out of this app once
 * before. That removal was about a pink-to-rose sweep that made one button look
 * like a different product from the flat screen beside it; this is the fill the
 * comp specifies for both auth screens, and both use it, so there is nothing
 * for it to disagree with.
 */
export function PrimaryButton({
  label,
  icon,
  loading,
  disabled,
  onPress,
  testID,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  loading?: boolean;
  disabled?: boolean;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <TouchableOpacity
      testID={testID}
      onPress={onPress}
      disabled={loading || disabled}
      activeOpacity={0.88}
      accessibilityRole="button"
    >
      <LinearGradient
        colors={[auth.crimson, auth.crimsonDeep]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.primary, (loading || disabled) && styles.dim]}
      >
        {loading ? (
          <ActivityIndicator color="#FFFFFF" size="small" />
        ) : (
          <Ionicons name={icon} size={19} color="#FFFFFF" />
        )}
        {/* One line, shrinking rather than wrapping: a bilingual label is
            about twice the width of either language alone, and a button that
            grows to two lines pushes everything below it down the screen. */}
        <Text style={styles.primaryText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65}>
          {label}
        </Text>
      </LinearGradient>
    </TouchableOpacity>
  );
}

/**
 * The second action on the landing card, under the primary one.
 *
 * Outlined rather than a second fill: two filled crimson buttons stacked would
 * give a first-time visitor no way to tell which one the screen expects, and
 * the choice between signing in and signing up is not a coin toss - the label
 * you match is the one you want.
 */
export function SecondaryButton({
  label,
  icon,
  onPress,
  testID,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <TouchableOpacity
      testID={testID}
      style={styles.secondary}
      onPress={onPress}
      activeOpacity={0.85}
      accessibilityRole="button"
    >
      <Ionicons name={icon} size={19} color={auth.crimson} />
      <Text
        style={styles.secondaryText}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

/**
 * "Continue with Google".
 *
 * Google's brand guidelines require their mark on their own light surface, so
 * this stays white-on-outline rather than picking up the maroon around it.
 */
export function GoogleButton({
  label = 'Continue with Google / गूगल से अकाउंट लॉगिन करें',
  loading,
  onPress,
  testID,
  darkRed = true,
}: {
  label?: string;
  loading?: boolean;
  onPress: () => void;
  testID?: string;
  darkRed?: boolean;
}) {
  return (
    <TouchableOpacity
      testID={testID}
      style={[
        styles.google,
        darkRed && styles.googleDarkRed,
        loading && styles.dim,
      ]}
      onPress={onPress}
      disabled={loading}
      activeOpacity={0.85}
      accessibilityRole="button"
    >
      <View style={darkRed ? styles.googleIconBadge : undefined}>
        <GoogleG size={19} />
      </View>
      <Text
        style={[styles.googleText, darkRed && styles.googleTextDarkRed]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.65}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

/** The "OR" rule between the two sign-in routes. */
export function OrRule() {
  return (
    <View style={styles.orRow}>
      <View style={styles.orLine} />
      <Text style={styles.orText}>OR</Text>
      <View style={styles.orLine} />
    </View>
  );
}

/**
 * Compact button on welcome/login screens that opens the dedicated Help Videos screen.
 */
export function HelpVideosButton({
  label,
  onPress,
  testID = 'help-videos-btn',
}: {
  label: string;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <TouchableOpacity
      testID={testID}
      style={styles.helpVideos}
      onPress={onPress}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <View style={styles.helpVideosIcon}>
        <Ionicons name="play-circle" size={18} color={auth.crimson} />
      </View>
      <Text
        style={styles.helpVideosText}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
      >
        {label}
      </Text>
      <Ionicons name="chevron-forward" size={16} color={auth.crimson} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  primary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: 12,
    paddingVertical: 14,
  },
  primaryText: { color: '#FFFFFF', fontSize: 17, fontWeight: '700' },
  dim: { opacity: 0.7 },

  secondary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: auth.line,
    paddingVertical: 14,
  },
  secondaryText: { color: auth.crimson, fontSize: 17, fontWeight: '700' },

  google: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: auth.line,
    paddingVertical: 13,
  },
  googleDarkRed: {
    backgroundColor: '#7B1220',
    borderColor: '#600B17',
    borderWidth: 1,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
  },
  googleIconBadge: {
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleText: { fontSize: 15, fontWeight: '700', color: '#1A1A1A' },
  googleTextDarkRed: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },

  orRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 13 },
  orLine: { flex: 1, height: 1, backgroundColor: auth.line },
  orText: { fontSize: 13, color: '#9AA0A6', fontWeight: '600' },

  helpVideos: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FFF5F6',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#F3D2D7',
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  helpVideosIcon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  helpVideosText: {
    flexShrink: 1,
    fontSize: 14,
    fontWeight: '700',
    color: auth.crimson,
  },
});
