import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Image, Pressable, StyleSheet, Text, View, type ImageStyle, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';

import { colors, radius, spacing, typography } from '@/constants/theme';

const swiftSecretaryLogo = require('../../assets/images/swift_secretary_logo.png');

export function LogoImage({ size = 120, style }: { size?: number; style?: StyleProp<ImageStyle> }) {
  return <Image source={swiftSecretaryLogo} resizeMode="contain" style={[{ width: size, height: size }, style]} />;
}

export function CircularLogo({ size = 120, style }: { size?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: colors.secondary, alignItems: 'center', justifyContent: 'center' }, style]}>
      <Image source={swiftSecretaryLogo} resizeMode="cover" style={{ width: '100%', height: '100%' }} />
    </View>
  );
}

export function BrandMark({ size = 64 }: { size?: number }) {
  return (
    <View style={[styles.brandMark, { width: size, height: size, borderRadius: size / 2 }]}>
      <LinearGradient colors={['#164E8C', '#0A2540', '#8494A8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <Ionicons name="flash" size={size * 0.48} color={colors.white} />
    </View>
  );
}

export function BrandName({ style }: { style?: StyleProp<TextStyle> }) {
  return (
    <Text style={[styles.brandName, style]}>
      Swift <Text style={styles.brandAccent}>Secretary</Text>
    </Text>
  );
}

export function Screen({ children, style, contentStyle }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; contentStyle?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.screen, style]}>
      <LinearGradient colors={['#F5F7FA', '#EDF1F5', '#E2E8EF']} locations={[0, 0.55, 1]} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={[styles.content, contentStyle]}>{children}</View>
    </View>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function IconBadge({ icon, color = colors.primary, background = colors.primarySoft, size = 42 }: { icon: keyof typeof Ionicons.glyphMap; color?: string; background?: string; size?: number }) {
  return (
    <View style={[styles.iconBadge, { width: size, height: size, borderRadius: size / 2, backgroundColor: background }]}>
      <Ionicons name={icon} size={size * 0.48} color={color} />
    </View>
  );
}

export function ListRow({ icon, title, subtitle, right, onPress, danger = false }: { icon?: keyof typeof Ionicons.glyphMap; title: string; subtitle?: string; right?: React.ReactNode; onPress?: () => void; danger?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={({ pressed }) => [styles.listRow, pressed && styles.pressed]}>
      {icon ? <IconBadge icon={icon} color={danger ? colors.danger : colors.primary} background={danger ? colors.dangerSoft : colors.primarySoft} size={40} /> : null}
      <View style={styles.listRowText}>
        <Text style={[styles.listTitle, danger && { color: colors.danger }]}>{title}</Text>
        {subtitle ? <Text style={styles.listSubtitle}>{subtitle}</Text> : null}
      </View>
      {right ?? (onPress ? <Ionicons name="chevron-forward" size={18} color={colors.muted} /> : null)}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  brandMark: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  brandName: { color: colors.text, fontSize: typography.h1, fontWeight: '800', letterSpacing: -0.5 },
  brandAccent: { color: colors.primary },
  screen: { flex: 1, backgroundColor: colors.background },
  content: { flex: 1 },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.lg },
  iconBadge: { alignItems: 'center', justifyContent: 'center' },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  listRowText: { flex: 1 },
  listTitle: { color: colors.text, fontSize: typography.body, fontWeight: '700' },
  listSubtitle: { color: colors.muted, fontSize: typography.small, marginTop: 2 },
  pressed: { opacity: 0.75 },
});
