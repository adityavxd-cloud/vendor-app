import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { CircularLogo } from '@/components/Brand';
import { colors, typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';

export default function SplashScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { hydrated, hasCompletedOnboarding, selectedLocation, user } = useApp();
  const [rotation] = useState(() => new Animated.Value(0));
  const [pulse] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const spin = Animated.loop(
      Animated.timing(rotation, { toValue: 1, duration: 4000, easing: Easing.linear, useNativeDriver: true }),
    );
    const beat = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
    );
    spin.start();
    beat.start();
    return () => {
      spin.stop();
      beat.stop();
    };
  }, [pulse, rotation]);

  useEffect(() => {
    if (!hydrated) return;
    const timer = setTimeout(() => {
      if (user) router.replace('/home');
      else if (!selectedLocation) router.replace('/location');
      else if (!hasCompletedOnboarding) router.replace('/language');
      else router.replace('/welcome');
    }, 2400);
    return () => clearTimeout(timer);
  }, [hasCompletedOnboarding, hydrated, router, selectedLocation, user]);

  const rotate = rotation.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.04] });

  return (
    <LinearGradient colors={['#040C18', '#0A2540', '#164E8C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.container}>
      <View style={styles.glowOne} />
      <View style={styles.glowTwo} />
      <Animated.View style={[styles.logoOrbit, { transform: [{ rotate: rotate }, { scale }] }]}>
        <CircularLogo size={200} />
      </Animated.View>
      <Text style={styles.appName}>Swift Secretary</Text>
      <Text style={styles.tagline}>{t('tagline')}</Text>
      <View style={styles.loadingRow}>
        <Ionicons name="flash" size={14} color="#D5DCE4" />
        <Text style={styles.loadingText}>{t('loading')}</Text>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  glowOne: { position: 'absolute', width: 320, height: 320, borderRadius: 160, backgroundColor: 'rgba(132,148,168,0.22)', top: -80, right: -80 },
  glowTwo: { position: 'absolute', width: 280, height: 280, borderRadius: 140, backgroundColor: 'rgba(22,78,140,0.35)', bottom: -70, left: -70 },
  logoOrbit: { alignItems: 'center', justifyContent: 'center' },
  appName: { color: colors.white, fontSize: typography.display, fontWeight: '900', marginTop: 34, letterSpacing: -1 },
  tagline: { color: 'rgba(255,255,255,0.78)', fontSize: typography.body, marginTop: 8, fontWeight: '600' },
  loadingRow: { position: 'absolute', bottom: 58, flexDirection: 'row', alignItems: 'center', gap: 8 },
  loadingText: { color: 'rgba(255,255,255,0.72)', fontSize: typography.small, fontWeight: '700' },
});
