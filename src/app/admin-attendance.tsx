import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card } from '@/components/Brand';
import { Header, Input, StatusBadge } from '@/components/Controls';
import { colors, spacing, typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { adminApi, type AttendanceItem } from '@/services/api/adminApi';

export default function AdminAttendanceScreen() {
  const { t } = useTranslation();
  const { hydrated, user } = useApp();
  const [items, setItems] = useState<AttendanceItem[]>([]);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await adminApi.listAttendance({ from: from || undefined, to: to || undefined });
    if (res.success && res.data) setItems(res.data);
    setLoading(false);
  }, [from, to]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  if (hydrated && !user) return <Redirect href="/welcome" />;
  if (hydrated && user?.role !== 'admin') return <Redirect href={user?.role === 'employee' ? '/employee-home' : '/home'} />;

  const fmt = (iso?: string | null) => (iso ? new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—');

  return (
    <SafeAreaView style={styles.safe}>
      <LinearGradient colors={['#040C18', '#0A2540', '#164E8C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <Header title={t('attendance')} subtitle={t('attendanceSubtitle')} />
      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.filterCard}>
          <View style={styles.filterRow}>
            <View style={{ flex: 1 }}><Input label={t('fromDate')} value={from} onChangeText={setFrom} placeholder="YYYY-MM-DD" /></View>
            <View style={{ flex: 1 }}><Input label={t('toDate')} value={to} onChangeText={setTo} placeholder="YYYY-MM-DD" /></View>
          </View>
        </Card>
        {items.map((a) => (
          <Card key={a.id} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{a.employee}</Text>
                <Text style={styles.meta}>{a.mobile || ''} • {a.date}</Text>
              </View>
              <StatusBadge status={a.status} />
            </View>
            <View style={styles.timeRow}>
              <View style={styles.timeCol}>
                <Ionicons name="log-in-outline" size={16} color={colors.success} />
                <Text style={styles.timeText}>{fmt(a.checkInAt)}</Text>
              </View>
              <View style={styles.timeCol}>
                <Ionicons name="log-out-outline" size={16} color={colors.danger} />
                <Text style={styles.timeText}>{fmt(a.checkOutAt)}</Text>
              </View>
            </View>
          </Card>
        ))}
        {!loading && items.length === 0 ? <Text style={styles.empty}>{t('noAttendance')}</Text> : null}
        {loading ? <Text style={styles.empty}>{t('loading')}</Text> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  filterCard: { padding: spacing.md, marginBottom: spacing.md },
  filterRow: { flexDirection: 'row', gap: spacing.md },
  card: { padding: spacing.lg, marginBottom: spacing.md },
  rowBetween: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  name: { color: colors.text, fontSize: typography.body, fontWeight: '800' },
  meta: { color: colors.muted, fontSize: typography.tiny, marginTop: 2 },
  timeRow: { flexDirection: 'row', gap: spacing.xl, marginTop: spacing.md },
  timeCol: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  timeText: { color: colors.text, fontSize: typography.small, fontWeight: '700' },
  empty: { color: colors.muted, textAlign: 'center', marginTop: spacing.xl },
});
