import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, useRouter, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card, CircularLogo } from '@/components/Brand';
import { Button, Header, StatusBadge } from '@/components/Controls';
import { colors, spacing, typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { employeeApi, type ProfileProgress, type TrainingAssignmentItem } from '@/services/api/employeeApi';
import { servicesApi, type ServiceItem } from '@/services/api/servicesApi';
import { getDeviceLocation } from '@/services/location';

const TRAINING_STATUS_KEYS: Record<string, string> = {
  assigned: 'trainingAssigned',
  in_progress: 'trainingInProgress',
  completed: 'trainingCompleted',
  failed: 'trainingRetake',
};

export default function EmployeeHomeScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { hydrated, user, logoutUser } = useApp();
  const [profile, setProfile] = useState<any>(null);
  const [progress, setProgress] = useState<ProfileProgress | null>(null);
  const [trainings, setTrainings] = useState<TrainingAssignmentItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [attendance, setAttendance] = useState<{ today: { id: string; checkInAt: string; checkOutAt?: string } | null; recent: { id: string; date: string; checkInAt: string; checkOutAt?: string; status: string }[] } | null>(null);
  const [catalog, setCatalog] = useState<ServiceItem[]>([]);
  const [attendanceBusy, setAttendanceBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    const [p, pr, tr, nt, at, sv] = await Promise.all([
      employeeApi.getProfile(),
      employeeApi.getProgress(),
      employeeApi.listTrainings(),
      employeeApi.listNotifications(),
      employeeApi.attendanceToday(),
      servicesApi.list(),
    ]);
    if (p.success && p.data) setProfile(p.data);
    if (pr.success && pr.data) setProgress(pr.data);
    if (tr.success && tr.data) setTrainings(tr.data);
    if (nt.success && nt.data) setUnreadCount(nt.data.unread);
    if (at.success && at.data) setAttendance(at.data);
    if (sv.success && sv.data) setCatalog(sv.data);
  }, [user]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  if (hydrated && !user) return <Redirect href="/welcome" />;
  if (hydrated && user?.role === 'admin') return <Redirect href="/admin" />;

  const status = progress?.profileStatus ?? profile?.status ?? 'draft';
  const percent = progress?.completionPercent ?? 0;
  const activeTrainings = trainings.filter((x) => x.status !== 'completed');
  const completedTrainings = trainings.filter((x) => x.status === 'completed');
  const assignedServices = (profile?.assignedServices ?? []) as string[];
  const serviceNames = assignedServices.map((id) => catalog.find((s) => s.id === id)?.name ?? id);

  const attendanceAction = async (kind: 'in' | 'out') => {
    setAttendanceBusy(true);
    try {
      const coords = await getDeviceLocation().catch(() => null);
      const res = kind === 'in' ? await employeeApi.checkIn(coords ?? undefined) : await employeeApi.checkOut(coords ?? undefined);
      if (res.success) await load();
    } finally {
      setAttendanceBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <LinearGradient colors={['#040C18', '#0A2540', '#164E8C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <Header title={t('employeeHome')} subtitle={user?.name} showBack={false} />
      <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} tintColor={colors.primary} />}>
        <Card style={styles.card}>
          <View style={styles.row}>
            <CircularLogo size={48} />
            <View style={{ flex: 1, marginLeft: spacing.md }}>
              <Text style={styles.name}>{profile?.fullName || user?.name}</Text>
              <Text style={styles.sub}>{t('welcomeEmployee', { name: user?.name ?? '' })}</Text>
            </View>
            <StatusBadge status={status} />
          </View>
        </Card>

        {/* Profile completion */}
        <Card style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.sectionTitle}>{t('profileCompletion')}</Text>
            <Text style={styles.percent}>{percent}%</Text>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${percent}%` }]} />
          </View>
          <Button
            title={status === 'pending' ? t('viewApplication') : t('completeYourProfile')}
            icon="clipboard"
            onPress={() => router.push('/employee-onboarding' as never)}
            style={{ marginTop: spacing.md }}
          />
        </Card>

        {/* Pending documents */}
        {(progress?.pendingDocuments?.length || progress?.pendingVerifications?.length) ? (
          <Card style={styles.card}>
            <Text style={styles.sectionTitle}>{t('pendingDocuments')}</Text>
            {(progress?.pendingDocuments ?? []).map((d) => (
              <View key={d.type} style={styles.docRow}>
                <Ionicons name="document-outline" size={16} color={colors.warning} />
                <Text style={styles.docText}>{t(`doc_${d.type}`)} — {t(`docStatus_${d.status}`)}</Text>
              </View>
            ))}
            {(progress?.pendingVerifications ?? []).map((v) => (
              <View key={`v-${v.type}`} style={styles.docRow}>
                <Ionicons name="shield-outline" size={16} color={colors.warning} />
                <Text style={styles.docText}>{t(`verif_${v.type}`)} — {t(`docStatus_${v.status}`)}</Text>
              </View>
            ))}
          </Card>
        ) : null}

        {/* Attendance */}
        <Card style={styles.card}>
          <Text style={styles.sectionTitle}>{t('attendance')}</Text>
          {attendance?.today ? (
            <View style={styles.rowBetween}>
              <View>
                <Text style={styles.hint}>{t('checkedInAt')} {new Date(attendance.today.checkInAt).toLocaleTimeString()}</Text>
                <Text style={styles.hint}>{attendance.today.checkOutAt ? `${t('checkedOutAt')} ${new Date(attendance.today.checkOutAt).toLocaleTimeString()}` : t('notCheckedOut')}</Text>
              </View>
              {!attendance.today.checkOutAt ? (
                <Button title={t('checkOut')} variant="secondary" onPress={() => void attendanceAction('out')} loading={attendanceBusy} />
              ) : null}
            </View>
          ) : (
            <Button title={t('checkIn')} icon="log-in-outline" onPress={() => void attendanceAction('in')} loading={attendanceBusy} />
          )}
        </Card>

        {/* Assigned services */}
        {serviceNames.length > 0 ? (
          <Card style={styles.card}>
            <Text style={styles.sectionTitle}>{t('myServices')}</Text>
            <View style={styles.serviceChips}>
              {serviceNames.map((n) => (
                <View key={n} style={styles.serviceChip}><Text style={styles.serviceChipText}>{n}</Text></View>
              ))}
            </View>
          </Card>
        ) : null}

        {/* Notifications */}
        <Pressable onPress={() => router.push('/notifications' as never)}>
          <Card style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={styles.row}>
                <Ionicons name="notifications-outline" size={20} color={colors.primary} />
                <Text style={[styles.sectionTitle, { marginLeft: spacing.sm }]}>{t('notifications')}</Text>
              </View>
              {unreadCount > 0 ? (
                <View style={styles.unreadBadge}><Text style={styles.unreadText}>{unreadCount}</Text></View>
              ) : null}
            </View>
          </Card>
        </Pressable>

        {/* Training */}
        <Card style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.sectionTitle}>{t('training')}</Text>
            <Pressable onPress={() => router.push('/employee-training' as never)}>
              <Text style={styles.viewAll}>{t('viewAll')}</Text>
            </Pressable>
          </View>
          {trainings.length === 0 ? (
            <Text style={styles.hint}>{t('noTrainings')}</Text>
          ) : (
            <>
              {activeTrainings.slice(0, 3).map((item) => (
                <Pressable key={item.id} style={styles.trainingRow} onPress={() => router.push(`/employee-training-detail?id=${item.id}` as never)}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.trainingTitle}>{item.program?.title ?? '—'}</Text>
                    <Text style={styles.trainingMeta}>
                      {item.program?.mode === 'online' ? t('trainingOnline') : t('trainingOffline')}
                      {item.program?.trainerName ? ` • ${item.program.trainerName}` : ''}
                    </Text>
                  </View>
                  <View style={styles.badgeCol}>
                    <Text style={styles.trainingStatus}>{t(TRAINING_STATUS_KEYS[item.status] ?? 'trainingAssigned')}</Text>
                    {item.completedLessons > 0 && item.program ? (
                      <Text style={styles.trainingMeta}>{item.completedLessons} {t('lessonsDone')}</Text>
                    ) : null}
                  </View>
                </Pressable>
              ))}
              {completedTrainings.length > 0 ? (
                <Text style={styles.hint}>{t('trainingsCompleted', { count: completedTrainings.length })}</Text>
              ) : null}
            </>
          )}
        </Card>

        {/* Settings: language + location */}
        <Card style={styles.card}>
          <Pressable onPress={() => router.push({ pathname: '/language', params: { returnTo: 'employee-home' } } as never)} style={styles.settingRow}>
            <Ionicons name="language-outline" size={20} color={colors.primary} />
            <Text style={styles.settingText}>{t('changeLanguage')}</Text>
            <Ionicons name="chevron-forward" size={16} color={colors.muted} />
          </Pressable>
          <View style={styles.settingDivider} />
          <Pressable onPress={() => router.push('/location-tracking' as never)} style={styles.settingRow}>
            <Ionicons name="location-outline" size={20} color={colors.primary} />
            <Text style={styles.settingText}>{t('locationTracking')}</Text>
            <Ionicons name="chevron-forward" size={16} color={colors.muted} />
          </Pressable>
        </Card>

        <Pressable onPress={() => void logoutUser()} style={styles.logout}>
          <Ionicons name="log-out-outline" size={18} color={colors.danger} />
          <Text style={styles.logoutText}>{t('logout')}</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  card: { padding: spacing.lg, marginBottom: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  name: { color: colors.text, fontSize: typography.h3, fontWeight: '900' },
  sub: { color: colors.muted, fontSize: typography.small, marginTop: 2 },
  sectionTitle: { color: colors.text, fontSize: typography.h3, fontWeight: '800' },
  percent: { color: colors.primary, fontSize: typography.h2, fontWeight: '900' },
  progressTrack: { height: 8, borderRadius: 4, backgroundColor: colors.border, marginTop: spacing.sm, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4, backgroundColor: colors.primary },
  hint: { color: colors.muted, fontSize: typography.small, marginTop: spacing.sm },
  docRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.sm },
  docText: { color: colors.text, fontSize: typography.small, fontWeight: '600', flex: 1 },
  viewAll: { color: colors.primary, fontWeight: '800', fontSize: typography.small },
  trainingRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, marginTop: spacing.xs },
  trainingTitle: { color: colors.text, fontSize: typography.small, fontWeight: '800' },
  trainingMeta: { color: colors.muted, fontSize: typography.tiny, marginTop: 2 },
  badgeCol: { alignItems: 'flex-end', marginLeft: spacing.sm },
  trainingStatus: { color: colors.primary, fontSize: typography.tiny, fontWeight: '800' },
  unreadBadge: { backgroundColor: colors.danger, borderRadius: 10, minWidth: 20, height: 20, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  unreadText: { color: colors.white, fontSize: 11, fontWeight: '900' },
  serviceChips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.sm },
  serviceChip: { backgroundColor: colors.primarySoft, borderRadius: 16, paddingHorizontal: spacing.md, paddingVertical: 6 },
  serviceChipText: { color: colors.primary, fontSize: typography.tiny, fontWeight: '800' },
  settingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm },
  settingText: { color: colors.text, fontSize: typography.small, fontWeight: '700', flex: 1 },
  settingDivider: { height: 1, backgroundColor: colors.border },
  logout: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, marginTop: spacing.lg, padding: spacing.md },
  logoutText: { color: colors.danger, fontWeight: '800', fontSize: typography.small },
});
