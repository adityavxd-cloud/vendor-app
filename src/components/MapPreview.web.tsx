import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, typography } from '@/constants/theme';
import type { Coordinates } from '@/types';

interface MapPreviewProps {
  coordinates?: Coordinates;
  height?: number;
}

const fallbackCoordinate: Coordinates = { latitude: 19.076, longitude: 72.8777 };

// Web build: native maps (expo-maps) are unavailable, so we render the same
// informational fallback card used on Android without a Maps API key.
export function MapPreview({ coordinates, height = 220 }: MapPreviewProps) {
  const center = coordinates ?? fallbackCoordinate;
  return (
    <View style={[styles.mapFallback, { height }]}>
      <View style={styles.pin}>
        <Text style={styles.pinText}>◎</Text>
      </View>
      <Text style={styles.fallbackTitle}>Map preview</Text>
      <Text style={styles.fallbackSubtitle}>Interactive maps are available in the mobile app.</Text>
      <Text style={styles.fallbackCoords}>{center.latitude.toFixed(4)}, {center.longitude.toFixed(4)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  mapFallback: { borderRadius: radius.lg, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  pin: { width: 54, height: 54, borderRadius: 27, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
  pinText: { color: colors.white, fontSize: 28 },
  fallbackTitle: { color: colors.text, fontSize: typography.h3, fontWeight: '900' },
  fallbackSubtitle: { color: colors.muted, fontSize: typography.small, textAlign: 'center', marginTop: spacing.xs },
  fallbackCoords: { color: colors.primary, fontSize: typography.tiny, fontWeight: '800', marginTop: spacing.sm },
});
