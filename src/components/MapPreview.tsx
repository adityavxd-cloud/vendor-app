import Constants from 'expo-constants';
import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { AppleMaps, GoogleMaps } from 'expo-maps';

import { colors, radius, spacing, typography } from '@/constants/theme';
import type { Coordinates } from '@/types';

interface MapMarker {
  id: string;
  title: string;
  coordinates: Coordinates;
}

interface MapCircle {
  id: string;
  center: Coordinates;
  radiusMeters: number;
  color?: string;
}

interface MapPreviewProps {
  coordinates?: Coordinates;
  markers?: MapMarker[];
  circles?: MapCircle[];
  height?: number;
  onMapClick?: (coordinates: Coordinates) => void;
}

const fallbackCoordinate: Coordinates = { latitude: 19.076, longitude: 72.8777 };

function toCoordinates(coordinates: { latitude?: number; longitude?: number }): Coordinates | null {
  if (coordinates.latitude == null || coordinates.longitude == null) return null;
  return { latitude: coordinates.latitude, longitude: coordinates.longitude };
}

function handleMapClick(onMapClick: ((coordinates: Coordinates) => void) | undefined, coordinates: { latitude?: number; longitude?: number }) {
  const next = toCoordinates(coordinates);
  if (onMapClick && next) onMapClick(next);
}

function hasAndroidGoogleMapsKey() {
  const config = Constants.expoConfig as { android?: { config?: { googleMaps?: { apiKey?: string } } } } | null;
  return Boolean(config?.android?.config?.googleMaps?.apiKey);
}

export function MapPreview({ coordinates, markers = [], circles = [], height = 220, onMapClick }: MapPreviewProps) {
  const center = coordinates ?? markers[0]?.coordinates ?? fallbackCoordinate;
  const cameraPosition = { coordinates: center, zoom: 13 };
  const googleMarkers = markers.map((marker) => ({ id: marker.id, title: marker.title, coordinates: marker.coordinates, showCallout: true }));
  const googleCircles = circles.map((circle) => ({ id: circle.id, center: circle.center, radius: circle.radiusMeters, color: circle.color ?? 'rgba(22,78,140,0.18)', lineColor: colors.primary, lineWidth: 2 }));
  const appleAnnotations = markers.map((marker) => ({ id: marker.id, title: marker.title, coordinates: marker.coordinates }));
  const appleCircles = circles.map((circle) => ({ id: circle.id, center: circle.center, radius: circle.radiusMeters, color: circle.color ?? 'rgba(22,78,140,0.18)', lineColor: colors.primary, lineWidth: 2 }));

  if (Platform.OS === 'ios') {
    return (
      <View style={[styles.map, { height }]}>
        <AppleMaps.View style={StyleSheet.absoluteFill} cameraPosition={cameraPosition} annotations={appleAnnotations} circles={appleCircles} onMapClick={onMapClick ? (event) => handleMapClick(onMapClick, event.coordinates) : undefined} />
      </View>
    );
  }

  if (Platform.OS === 'android' && hasAndroidGoogleMapsKey()) {
    return (
      <View style={[styles.map, { height }]}>
        <GoogleMaps.View style={StyleSheet.absoluteFill} cameraPosition={cameraPosition} markers={googleMarkers} circles={googleCircles} onMapClick={onMapClick ? (event) => handleMapClick(onMapClick, event.coordinates) : undefined} />
      </View>
    );
  }

  return (
    <View style={[styles.mapFallback, { height }]}>
      <View style={styles.pin}>
        <Text style={styles.pinText}>◎</Text>
      </View>
      <Text style={styles.fallbackTitle}>Map preview</Text>
      <Text style={styles.fallbackSubtitle}>
        {Platform.OS === 'android' ? 'Add android.config.googleMaps.apiKey to enable Google Maps.' : 'Native map is unavailable on this platform.'}
      </Text>
      <Text style={styles.fallbackCoords}>{center.latitude.toFixed(4)}, {center.longitude.toFixed(4)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  map: { borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.secondarySoft },
  mapFallback: { borderRadius: radius.lg, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  pin: { width: 54, height: 54, borderRadius: 27, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
  pinText: { color: colors.white, fontSize: 28 },
  fallbackTitle: { color: colors.text, fontSize: typography.h3, fontWeight: '900' },
  fallbackSubtitle: { color: colors.muted, fontSize: typography.small, textAlign: 'center', marginTop: spacing.xs },
  fallbackCoords: { color: colors.primary, fontSize: typography.tiny, fontWeight: '800', marginTop: spacing.sm },
});
