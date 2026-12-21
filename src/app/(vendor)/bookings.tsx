import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card } from '@/components/Brand';
import { AppScreen, Chip, EmptyState, Header, StatusBadge } from '@/components/Controls';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { dashboardApi } from '@/services/api/dashboardApi';
import type { BookingStatus } from '@/types';
import { formatCurrency } from '@/utils/validation';

const filters: ('all' | BookingStatus)[] = ['all', 'pending', 'accepted', 'completed', 'cancelled'];

export default function BookingsScreen() {
  const { t } = useTranslation();
  const { bookings, setBookings } = useApp();
  const [filter, setFilter] = useState<'all' | BookingStatus>('all');
  const visible = useMemo(() => (filter === 'all' ? bookings : bookings.filter((booking) => booking.status === filter)), [bookings, filter]);

  const updateStatus = (id: string, status: BookingStatus) => {
    setBookings(bookings.map((booking) => (booking.id === id ? { ...booking, status, isNew: false } : booking)));
    void dashboardApi.updateBookingStatus(id, status).catch(() => {
      // Status stays updated locally if the backend is unreachable.
    });
  };

  return (
    <AppScreen header={<Header title={t('bookings')} subtitle={`${bookings.length} ${t('totalBookings').toLowerCase()}`} />}>
      <View style={styles.filters}>
        {filters.map((item) => <Chip key={item} label={item === 'all' ? t('viewAll') : t(item)} selected={filter === item} onPress={() => setFilter(item)} />)}
      </View>
      {visible.length === 0 ? <EmptyState icon="calendar-outline" title={t('noBookings')} subtitle={t('demoDataNotice')} /> : visible.map((booking) => (
        <Card key={booking.id} style={styles.card}>
          <View style={styles.top}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{booking.customerName}</Text>
              <Text style={styles.subtitle}>{booking.id} • {booking.service}</Text>
            </View>
            <StatusBadge status={t(booking.status)} />
          </View>
          <View style={styles.details}>
            <Text style={styles.detail}>{booking.date} • {booking.time}</Text>
            <Text style={styles.amount}>{formatCurrency(booking.amount)}</Text>
          </View>
          <Text style={styles.address}>{booking.address}</Text>
          {booking.status === 'pending' ? (
            <View style={styles.actions}>
              <Pressable onPress={() => updateStatus(booking.id, 'accepted')} style={[styles.action, { backgroundColor: colors.successSoft }]}><Text style={[styles.actionText, { color: colors.success }]}>{t('accept')}</Text></Pressable>
              <Pressable onPress={() => updateStatus(booking.id, 'cancelled')} style={[styles.action, { backgroundColor: colors.dangerSoft }]}><Text style={[styles.actionText, { color: colors.danger }]}>{t('decline')}</Text></Pressable>
            </View>
          ) : null}
        </Card>
      ))}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  filters: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: spacing.lg },
  card: { marginBottom: spacing.md },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  title: { color: colors.text, fontSize: typography.body, fontWeight: '900' },
  subtitle: { color: colors.muted, fontSize: typography.small, marginTop: 2 },
  details: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.md },
  detail: { color: colors.muted, fontSize: typography.small, fontWeight: '700' },
  amount: { color: colors.primary, fontSize: typography.h3, fontWeight: '900' },
  address: { color: colors.muted, fontSize: typography.tiny, marginTop: spacing.sm },
  actions: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.md },
  action: { flex: 1, borderRadius: radius.pill, paddingVertical: spacing.sm, alignItems: 'center' },
  actionText: { fontWeight: '900', fontSize: typography.small },
});
