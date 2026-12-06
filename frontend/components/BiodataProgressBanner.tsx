import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { isBiodataBusy, subscribeBiodataBusy } from '../utils/biodata';
import { colors, font, radius, spacing } from './theme';

export default function BiodataProgressBanner() {
  const [busy, setBusy] = useState(isBiodataBusy);

  useEffect(() => {
    setBusy(isBiodataBusy());
    return subscribeBiodataBusy(setBusy);
  }, []);

  if (!busy) return null;

  return (
    <View style={styles.wrap} pointerEvents="none">
      <View style={styles.pill} accessibilityLiveRegion="polite">
        <ActivityIndicator size="small" color={colors.white} />
        <Text style={styles.text}>
          Preparing your biodata PDF... / बायोडाटा तैयार हो रहा है...
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: 84,
    alignItems: 'center',
    zIndex: 9999,
    elevation: 16,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.text,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.pill,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 10,
  },
  text: {
    color: colors.white,
    fontSize: font.small,
    fontWeight: '600',
    flexShrink: 1,
  },
});
