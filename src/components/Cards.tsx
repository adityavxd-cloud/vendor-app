import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Card, CircularLogo, IconBadge } from '@/components/Brand';
import { ProgressBar, StatusBadge } from '@/components/Controls';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { formatCurrency } from '@/utils/validation';

export function SectionCard({ title, subtitle, right, children, style }: { title?: string; subtitle?: string; right?: React.ReactNode; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <Card style={[styles.section, style]}>
      {(title || right) ? (
        <View style={styles.sectionHeader}>
          <View style={{ flex: 1 }}>
            {title ? <Text style={styles.sectionTitle}>{title}</Text> : null}
            {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
          </View>
          {right}
        </View>
      ) : null}
      {children}
    </Card>
  );
}

export function StatCard({ label, value, icon, tone = colors.primary }: { label: string; value: string; icon: keyof typeof Ionicons.glyphMap; tone?: string }) {
  return (
    <View style={styles.statCard}>
      <IconBadge icon={icon} color={tone} background={`${tone}18`} size={38} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

export function ProgressStat({ label, value, icon }: { label: string; value: number; icon: keyof typeof Ionicons.glyphMap }) {
  return (
    <View style={styles.progressStat}>
      <View style={styles.progressStatHeader}>
        <Ionicons name={icon} size={18} color={colors.primary} />
        <Text style={styles.progressStatLabel}>{label}</Text>
        <Text style={styles.progressStatValue}>{value}%</Text>
      </View>
      <ProgressBar value={value} />
    </View>
  );
}

export function InfoPill({ icon, label, value }: { icon: keyof typeof Ionicons.glyphMap; label: string; value: string }) {
  return (
    <View style={styles.infoPill}>
      <Ionicons name={icon} size={16} color={colors.primary} />
      <View style={{ flex: 1 }}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue} numberOfLines={1}>{value}</Text>
      </View>
    </View>
  );
}

export function BookingRow({ title, subtitle, amount, status, onPress }: { title: string; subtitle: string; amount: number; status: string; onPress?: () => void }) {
  return (
    <Card style={styles.bookingCard}>
      <View style={styles.bookingTop}>
        <View style={{ flex: 1 }}>
          <Text style={styles.bookingTitle}>{title}</Text>
          <Text style={styles.bookingSubtitle}>{subtitle}</Text>
        </View>
        <StatusBadge status={status} />
      </View>
      <View style={styles.bookingBottom}>
        <Text style={styles.bookingAmount}>{formatCurrency(amount)}</Text>
        <Ionicons name="chevron-forward" size={18} color={colors.muted} />
      </View>
    </Card>
  );
}

export function LogoHeader({ name, subtitle }: { name: string; subtitle: string }) {
  return (
    <View style={styles.logoHeader}>
      <CircularLogo size={40} />
      <View style={{ flex: 1, marginLeft: spacing.md }}>
        <Text style={styles.logoTitle}>{subtitle}</Text>
        <Text style={styles.logoName}>{name}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: spacing.lg },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
  sectionTitle: { color: colors.text, fontSize: typography.h3, fontWeight: '800' },
  sectionSubtitle: { color: colors.muted, fontSize: typography.small, marginTop: 2 },
  statCard: { flex: 1, backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.md, alignItems: 'flex-start' },
  statValue: { color: colors.text, fontSize: typography.h2, fontWeight: '900', marginTop: spacing.sm },
  statLabel: { color: colors.muted, fontSize: typography.tiny, marginTop: 2 },
  progressStat: { marginBottom: spacing.md },
  progressStatHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  progressStatLabel: { flex: 1, color: colors.text, fontSize: typography.small, fontWeight: '700' },
  progressStatValue: { color: colors.primary, fontSize: typography.small, fontWeight: '900' },
  infoPill: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.primarySoft, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.sm },
  infoLabel: { color: colors.muted, fontSize: typography.tiny, fontWeight: '700' },
  infoValue: { color: colors.text, fontSize: typography.small, fontWeight: '800', marginTop: 1 },
  bookingCard: { marginBottom: spacing.md },
  bookingTop: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  bookingTitle: { color: colors.text, fontSize: typography.body, fontWeight: '800' },
  bookingSubtitle: { color: colors.muted, fontSize: typography.small, marginTop: 2 },
  bookingBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.md },
  bookingAmount: { color: colors.primary, fontSize: typography.h3, fontWeight: '900' },
  logoHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.xl },
  logoTitle: { color: colors.muted, fontSize: typography.small, fontWeight: '600' },
  logoName: { color: colors.text, fontSize: typography.h2, fontWeight: '900', marginTop: 2 },
});
