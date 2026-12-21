import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card } from '@/components/Brand';
import { AppScreen, Button, Chip, EmptyState, Header } from '@/components/Controls';
import { serviceCategories } from '@/constants/data';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';

export default function ServicesScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { vendor } = useApp();
  const selected = serviceCategories.filter((service) => vendor?.services.includes(service.id));

  return (
    <AppScreen header={<Header title={t('myServices')} subtitle={t('servicesHelp')} />}>
      <Card style={styles.summary}>
        <Ionicons name="grid" size={28} color={colors.primary} />
        <View style={{ flex: 1, marginLeft: spacing.md }}>
          <Text style={styles.summaryTitle}>{t('selectedServices')}</Text>
          <Text style={styles.summarySubtitle}>{t('servicesSelected', { count: selected.length })}</Text>
        </View>
        <Button title={t('manageServices')} variant="secondary" onPress={() => router.push('/vendor-registration')} />
      </Card>
      {selected.length === 0 ? <EmptyState icon="grid-outline" title={t('selectServices')} subtitle={t('servicesHelp')} /> : selected.map((service) => (
        <Card key={service.id} style={styles.serviceCard}>
          <View style={[styles.serviceIcon, { backgroundColor: service.soft }]}><Ionicons name={service.icon as keyof typeof Ionicons.glyphMap} size={24} color={service.color} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.serviceName}>{service.name}</Text>
            <Text style={styles.serviceSubtitle}>{vendor?.skills.slice(0, 3).join(', ') || t('servicesHelp')}</Text>
          </View>
          <Chip label={t('selected')} selected />
        </Card>
      ))}
      <Pressable onPress={() => router.push('/vendor-registration')} style={styles.addRow}>
        <Ionicons name="add-circle" size={20} color={colors.primary} />
        <Text style={styles.addText}>{t('selectServices')}</Text>
      </Pressable>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  summary: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.lg },
  summaryTitle: { color: colors.text, fontSize: typography.h3, fontWeight: '900' },
  summarySubtitle: { color: colors.muted, fontSize: typography.small, marginTop: 2 },
  serviceCard: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
  serviceIcon: { width: 48, height: 48, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', marginRight: spacing.md },
  serviceName: { color: colors.text, fontSize: typography.body, fontWeight: '900' },
  serviceSubtitle: { color: colors.muted, fontSize: typography.small, marginTop: 2 },
  addRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, marginTop: spacing.sm },
  addText: { color: colors.primary, fontSize: typography.body, fontWeight: '900' },
});
