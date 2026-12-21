import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card } from '@/components/Brand';
import { AppScreen, Button, Chip, EmptyState, ProgressBar } from '@/components/Controls';
import { BookingRow, InfoPill, LogoHeader, ProgressStat, SectionCard, StatCard } from '@/components/Cards';
import { serviceCategories } from '@/constants/data';
import { colors, spacing, typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { dashboardApi } from '@/services/api/dashboardApi';
import { locationApi } from '@/services/api/locationApi';
import { formatCurrency } from '@/utils/validation';

export default function HomeScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { vendor, user, bookings, earningsTransactions, isOnline, setOnlineStatus, addNotification, notifications, saveVendor, setBookings, setEarningsTransactions } = useApp();
  const unread = notifications.filter((item) => !item.read).length;
  const syncedFor = useRef<string | null>(null);

  // Pull the latest profile, bookings and earnings from the backend once per session.
  useEffect(() => {
    if (!user || syncedFor.current === user.id) return;
    syncedFor.current = user.id;
    void (async () => {
      const summary = await dashboardApi.getSummary();
      if (!summary.success || !summary.data) return;
      const data = summary.data;
      setBookings(data.recentBookings ?? []);
      setEarningsTransactions(data.earnings?.transactions ?? []);
      if (typeof data.isOnline === 'boolean') setOnlineStatus(data.isOnline);
      if (data.profile) await saveVendor(data.profile);
    })();
  }, [user, saveVendor, setBookings, setEarningsTransactions, setOnlineStatus]);

  const totalEarnings = earningsTransactions.reduce((sum, item) => sum + (item.type === 'credit' ? item.amount : -item.amount), 0);
  const pending = bookings.filter((item) => item.status === 'pending').length;
  const completed = bookings.filter((item) => item.status === 'completed').length;
  const selectedServices = (vendor?.services ?? []).map((id) => serviceCategories.find((service) => service.id === id)?.name).filter(Boolean) as string[];

  const toggleOnline = (value: boolean) => {
    setOnlineStatus(value);
    void locationApi.updateOnlineStatus(value).catch(() => {});
    addNotification({ title: value ? t('online') : t('offline'), body: t('locationSharingNotice') });
  };

  return (
    <AppScreen scroll>
      <View style={styles.topRow}>
        <LogoHeader name={vendor?.fullName || user?.name || 'Demo Vendor'} subtitle={`${t('welcomeBack')}, ${vendor?.fullName?.split(' ')[0] || user?.name?.split(' ')[0] || 'Vendor'}`} />
        <Pressable onPress={() => router.push('/notifications')} style={styles.bell}>
          <Ionicons name="notifications" size={22} color={colors.text} />
          {unread > 0 ? <View style={styles.badge}><Text style={styles.badgeText}>{unread}</Text></View> : null}
        </Pressable>
      </View>

      {!vendor ? (
        <Card style={styles.profileCard}>
          <Text style={styles.profileTitle}>{t('completeProfile')}</Text>
          <Text style={styles.profileSubtitle}>{t('profileCompletionCard')}</Text>
          <Button title={t('completeProfile')} onPress={() => router.push('/vendor-registration')} style={styles.profileButton} />
        </Card>
      ) : null}

      <Card style={styles.onlineCard}>
        <View style={{ flex: 1 }}>
          <Text style={styles.onlineTitle}>{isOnline ? t('online') : t('offline')}</Text>
          <Text style={styles.onlineSubtitle}>{t('toggleOnline')}</Text>
        </View>
        <Switch value={isOnline} onValueChange={toggleOnline} trackColor={{ false: colors.border, true: colors.success }} thumbColor={colors.white} />
      </Card>

      {vendor ? (
        <>
          <SectionCard title={t('profileCompletion')} subtitle={`${vendor.profileCompletion}%`}>
            <ProgressBar value={vendor.profileCompletion} />
            <View style={styles.completionRow}>
              <ProgressStat label={t('verificationStatus')} value={vendor.verificationStatus === 'verified' ? 100 : vendor.verificationStatus === 'pending' ? 55 : 0} icon="shield-checkmark" />
            </View>
          </SectionCard>

          <View style={styles.statsGrid}>
            <StatCard label={t('totalBookings')} value={String(bookings.length)} icon="calendar" tone={colors.primary} />
            <StatCard label={t('pendingBookings')} value={String(pending)} icon="time" tone={colors.warning} />
            <StatCard label={t('completedBookings')} value={String(completed)} icon="checkmark-circle" tone={colors.success} />
            <StatCard label={t('totalEarnings')} value={formatCurrency(totalEarnings)} icon="wallet" tone={colors.secondary} />
          </View>

          <SectionCard title={t('selectedServices')} right={<Button title={t('manageServices')} variant="ghost" onPress={() => router.push('/services')} />}>
            <View style={styles.chipWrap}>
              {selectedServices.length ? selectedServices.map((service) => <Chip key={service} label={service} selected />) : <Text style={styles.muted}>{t('selectServices')}</Text>}
            </View>
          </SectionCard>

          <SectionCard title={t('serviceLocations')} right={<Button title={t('edit')} variant="ghost" onPress={() => router.push('/service-areas')} />}>
            {(vendor.serviceAreas.length ? vendor.serviceAreas : []).slice(0, 3).map((area) => (
              <InfoPill key={area.id} icon="location" label={area.label} value={`${area.locality}, ${area.city} • ${t('radiusKm', { value: area.radiusKm })}`} />
            ))}
            {vendor.serviceAreas.length === 0 ? <Text style={styles.muted}>{t('noServiceAreas')}</Text> : null}
          </SectionCard>
        </>
      ) : null}

      <SectionCard title={t('recentBookings')} right={<Button title={t('viewAll')} variant="ghost" onPress={() => router.push('/bookings')} />}>
        {bookings.slice(0, 3).length ? bookings.slice(0, 3).map((booking) => (
          <BookingRow key={booking.id} title={booking.customerName} subtitle={`${booking.service} • ${booking.date} ${booking.time}`} amount={booking.amount} status={booking.status} />
        )) : <EmptyState icon="calendar-outline" title={t('noBookings')} subtitle={t('demoDataNotice')} />}
      </SectionCard>
      <Text style={styles.demo}>{t('demoNotice')}</Text>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.lg },
  bell: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: -3, right: -3, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: colors.danger, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  badgeText: { color: colors.white, fontSize: 10, fontWeight: '900' },
  profileCard: { marginBottom: spacing.lg },
  profileTitle: { color: colors.text, fontSize: typography.h3, fontWeight: '900' },
  profileSubtitle: { color: colors.muted, fontSize: typography.small, marginTop: 4, marginBottom: spacing.md },
  profileButton: { alignSelf: 'flex-start' },
  onlineCard: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.lg },
  onlineTitle: { color: colors.text, fontSize: typography.h3, fontWeight: '900' },
  onlineSubtitle: { color: colors.muted, fontSize: typography.small, marginTop: 2 },
  completionRow: { marginTop: spacing.md },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, marginBottom: spacing.lg },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap' },
  muted: { color: colors.muted, fontSize: typography.small, fontWeight: '700' },
  demo: { color: colors.muted, fontSize: typography.tiny, textAlign: 'center', marginTop: spacing.sm, marginBottom: spacing.xl },
});
