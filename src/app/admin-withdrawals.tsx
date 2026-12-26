import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card } from '@/components/Brand';
import { Chip, Header } from '@/components/Controls';
import { colors, spacing, typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { adminApi, type WithdrawalItem } from '@/services/api/adminApi';

const FILTERS = ['all', 'pending', 'approved', 'paid', 'rejected'];

export default function AdminWithdrawalsScreen() {
  const { t } = useTranslation();
  const { hydrated, user } = useApp();
  const [items, setItems] = useState<WithdrawalItem[]>([]);
  const [filter, setFilter] = useState('pending');
  const [busy, setBusy] = useState('');

  const load = useCallback(async () => {
    const res = await adminApi.listWithdrawals(filter === 'all' ? undefined : filter);
    if (res.success && res.data) setItems(res.data);
  }, [filter]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  if (hydrated && !user) return <Redirect href="/welcome" />;
  if (hydrated && user?.role !== 'admin') return <Redirect href="/admin" />;

  const review = async (item: WithdrawalItem, status: 'approved' | 'rejected' | 'paid') => {
    setBusy(item.id);
    await adminApi.reviewWithdrawal(item.id, status);
    setBusy('');
    void load();
  };

  return (
    <SafeAreaView style={styles.safe}>
      <LinearGradient colors={['#040C18', '#0A2540', '#164E8C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <Header title={t('withdrawals')} showBack />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.chipRow}>
          {FILTERS.map((f) => (
            <Chip key={f} label={t(`wdStatus_${f}`)} selected={filter === f} onPress={() => setFilter(f)} />
          ))}
        </View>
        {items.length === 0 ? <Text style={styles.hint}>{t('noWithdrawals')}</Text> : items.map((item) => (
          <Card key={item.id} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{item.employee || '—'}</Text>
                <Text style={styles.meta}>₹{item.amount} • {item.upiId || '—'}</Text>
                <Text style={styles.meta}>{new Date(item.createdAt).toLocaleString()}</Text>
                {item.note ? <Text style={styles.note}>{item.note}</Text> : null}
              </View>
              <Text style={[styles.status, item.status === 'paid' && { color: colors.success }, item.status === 'rejected' && { color: colors.danger }]}>{t(`wdStatus_${item.status}`)}</Text>
            </View>
            {item.status === 'pending' ? (
              <View style={styles.actions}>
                <Pressable disabled={busy === item.id} onPress={() => void review(item, 'approved')} style={styles.actionBtn}><Text style={[styles.actionText, { color: colors.success }]}>✓ {t('approve')}</Text></Pressable>
                <Pressable disabled={busy === item.id} onPress={() => void review(item, 'paid')} style={styles.actionBtn}><Text style={styles.actionText}>{t('markPaid')}</Text></Pressable>
                <Pressable disabled={busy === item.id} onPress={() => void review(item, 'rejected')} style={styles.actionBtn}><Text style={[styles.actionText, { color: colors.danger }]}>✗ {t('reject')}</Text></Pressable>
              </View>
            ) : null}
          </Card>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
  card: { padding: spacing.lg, marginBottom: spacing.md },
  rowBetween: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  name: { color: colors.text, fontSize: typography.h3, fontWeight: '900' },
  meta: { color: colors.muted, fontSize: typography.tiny, marginTop: 2 },
  note: { color: colors.warning, fontSize: typography.tiny, marginTop: 4 },
  status: { color: colors.primary, fontSize: typography.tiny, fontWeight: '900', textTransform: 'uppercase' },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  actionBtn: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  actionText: { color: colors.primary, fontSize: typography.tiny, fontWeight: '800' },
  hint: { color: colors.muted, fontSize: typography.small, textAlign: 'center', marginTop: spacing.xl },
});
