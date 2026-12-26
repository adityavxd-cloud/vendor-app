import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Platform, Pressable, RefreshControl, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card } from '@/components/Brand';
import { Chip, Header, StatusBadge } from '@/components/Controls';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { adminApi, type AdminEmployeeListItem, type AdminStats } from '@/services/api/adminApi';

const STATUS_FILTERS = ['all', 'pending', 'active', 'rejected', 'inactive', 'draft'];

export default function AdminScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { hydrated, user } = useApp();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [employees, setEmployees] = useState<AdminEmployeeListItem[]>([]);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const [s, list] = await Promise.all([
      adminApi.stats(),
      adminApi.listEmployees({ status: statusFilter === 'all' ? undefined : statusFilter, search: search || undefined }),
    ]);
    if (s.success && s.data) setStats(s.data);
    if (list.success && list.data) setEmployees(list.data.employees);
    setLoading(false);
  }, [statusFilter, search]);

  useEffect(() => {
    if (user?.role !== 'admin') return;
    const id = setTimeout(() => void load(), 0);
    return () => clearTimeout(id);
  }, [user, load]);

  const exportCsv = async () => {
    const header = 'Name,Email,Mobile,Status,PCC,Medical,Submitted\n';
    const rows = employees.map((e) => [e.name ?? '', e.email ?? '', e.mobile ?? '', e.status, e.pccStatus, e.medicalStatus, e.submittedAt ? String(e.submittedAt).slice(0, 10) : ''].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const csv = header + rows;
    if (Platform.OS === 'web') {
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = 'employees.csv'; a.click();
      URL.revokeObjectURL(url);
    } else {
      await Share.share({ message: csv, title: 'Employees' });
    }
  };

  if (hydrated && !user) return <Redirect href="/welcome" />;
  if (hydrated && user && user.role !== 'admin') return <Redirect href={user.role === 'employee' ? '/employee-home' : '/home'} />;

  const statCards: { label: string; value?: number; color: string }[] = [
    { label: t('totalEmployees'), value: stats?.totalEmployees, color: colors.primary },
    { label: t('pendingApplications'), value: stats?.pendingApplications, color: colors.warning },
    { label: t('approvedEmployees'), value: stats?.approvedEmployees, color: colors.success },
    { label: t('rejectedApplications'), value: stats?.rejectedApplications, color: colors.danger },
    { label: t('inactiveProfiles'), value: stats?.inactiveProfiles, color: colors.muted },
    { label: t('pccPending'), value: stats?.pccPending, color: colors.secondary },
    { label: t('medicalPending'), value: stats?.medicalPending, color: colors.secondary },
    { label: t('documentsPending'), value: stats?.documentsPending, color: colors.secondary },
  ];

  return (
    <SafeAreaView style={styles.safe}>
      <LinearGradient colors={['#040C18', '#0A2540', '#164E8C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <Header title={t('adminPanel')} subtitle={t('adminSubtitle')} showBack={false} />
      <Pressable onPress={() => router.push('/admin-withdrawals' as never)} style={styles.withdrawLink}>
        <Ionicons name="cash-outline" size={18} color={colors.white} />
        <Text style={styles.trainingLinkText}>{t('withdrawals')}</Text>
        <Ionicons name="chevron-forward" size={16} color="rgba(255,255,255,0.7)" />
      </Pressable>
      <Pressable onPress={() => router.push('/admin-trainings' as never)} style={styles.trainingLink}>
        <Ionicons name="school-outline" size={18} color={colors.white} />
        <Text style={styles.trainingLinkText}>{t('trainingManagement')}</Text>
        <Ionicons name="chevron-forward" size={16} color="rgba(255,255,255,0.7)" />
      </Pressable>
      <Pressable onPress={() => router.push('/admin-services' as never)} style={styles.trainingLink}>
        <Ionicons name="grid-outline" size={18} color={colors.white} />
        <Text style={styles.trainingLinkText}>{t('serviceManagement')}</Text>
        <Ionicons name="chevron-forward" size={16} color="rgba(255,255,255,0.7)" />
      </Pressable>
      <Pressable onPress={() => router.push('/admin-questions' as never)} style={styles.trainingLink}>
        <Ionicons name="help-circle-outline" size={18} color={colors.white} />
        <Text style={styles.trainingLinkText}>{t('questionnaireManagement')}</Text>
        <Ionicons name="chevron-forward" size={16} color="rgba(255,255,255,0.7)" />
      </Pressable>
      <Pressable onPress={() => router.push('/admin-attendance' as never)} style={styles.trainingLink}>
        <Ionicons name="calendar-outline" size={18} color={colors.white} />
        <Text style={styles.trainingLinkText}>{t('attendance')}</Text>
        <Ionicons name="chevron-forward" size={16} color="rgba(255,255,255,0.7)" />
      </Pressable>
      <Pressable onPress={() => router.push('/admin-announcements' as never)} style={styles.trainingLink}>
        <Ionicons name="megaphone-outline" size={18} color={colors.white} />
        <Text style={styles.trainingLinkText}>{t('announcements')}</Text>
        <Ionicons name="chevron-forward" size={16} color="rgba(255,255,255,0.7)" />
      </Pressable>
      <FlatList
        data={employees}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={() => void load()} tintColor={colors.white} />}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View>
            <View style={styles.statsGrid}>
              {statCards.map((s) => (
                <Card key={s.label} style={styles.statCard}>
                  <Text style={[styles.statValue, { color: s.color }]}>{s.value ?? '—'}</Text>
                  <Text style={styles.statLabel}>{s.label}</Text>
                </Card>
              ))}
            </View>
            <View style={styles.searchRow}>
              <Ionicons name="search" size={18} color={colors.muted} />
              <TextInput value={search} onChangeText={setSearch} onSubmitEditing={() => void load()} placeholder={t('searchEmployees')} placeholderTextColor={colors.muted} style={styles.searchInput} autoCapitalize="none" />
              <Pressable onPress={() => void exportCsv()} hitSlop={8} accessibilityLabel={t('exportCsv')}>
                <Ionicons name="download-outline" size={18} color={colors.primary} />
              </Pressable>
            </View>
            <View style={styles.filterRow}>
              {STATUS_FILTERS.map((f) => (
                <Chip key={f} label={t(`empStatus_${f === 'all' ? 'all' : f}`)} selected={statusFilter === f} onPress={() => setStatusFilter(f)} />
              ))}
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable onPress={() => router.push({ pathname: '/admin-employee', params: { id: item.id } })}>
            <Card style={styles.empCard}>
              <View style={styles.empRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.empName}>{item.name || item.email || item.mobile}</Text>
                  <Text style={styles.empSub}>{item.email || item.mobile}</Text>
                  <View style={styles.badgeRow}>
                    <Text style={styles.miniBadge}>PCC: {item.pccStatus}</Text>
                    <Text style={styles.miniBadge}>MED: {item.medicalStatus}</Text>
                  </View>
                </View>
                <StatusBadge status={item.status} />
              </View>
            </Card>
          </Pressable>
        )}
        ListEmptyComponent={<Text style={styles.empty}>{loading ? t('loading') : t('noEmployees')}</Text>}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  list: { padding: spacing.lg, paddingBottom: spacing.xxl },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
  statCard: { width: '48%', padding: spacing.md, alignItems: 'center' },
  statValue: { fontSize: typography.h1, fontWeight: '900' },
  statLabel: { color: colors.muted, fontSize: typography.tiny, fontWeight: '700', marginTop: 2, textAlign: 'center' },
  withdrawLink: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.success, borderRadius: radius.md, marginHorizontal: spacing.lg, marginBottom: spacing.sm, padding: spacing.md },
  trainingLink: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.primary, borderRadius: radius.md, marginHorizontal: spacing.lg, marginBottom: spacing.md, padding: spacing.md },
  trainingLinkText: { color: colors.white, fontWeight: '800', fontSize: typography.small, flex: 1 },
  searchRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.md, marginBottom: spacing.sm },
  searchInput: { flex: 1, color: colors.text, paddingVertical: spacing.md, marginLeft: spacing.sm, fontSize: typography.small },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: spacing.md },
  empCard: { padding: spacing.md, marginBottom: spacing.sm },
  empRow: { flexDirection: 'row', alignItems: 'center' },
  empName: { color: colors.text, fontSize: typography.body, fontWeight: '800' },
  empSub: { color: colors.muted, fontSize: typography.tiny, marginTop: 2 },
  badgeRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  miniBadge: { color: colors.muted, fontSize: 10, fontWeight: '700' },
  empty: { color: colors.muted, textAlign: 'center', marginTop: spacing.xl, fontSize: typography.small },
});
