import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, useRouter, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card } from '@/components/Brand';
import { Header } from '@/components/Controls';
import { colors, spacing, typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { employeeApi, type TrainingAssignmentItem } from '@/services/api/employeeApi';

const STATUS_KEYS: Record<string, string> = {
  assigned: 'trainingAssigned',
  in_progress: 'trainingInProgress',
  completed: 'trainingCompleted',
  failed: 'trainingRetake',
};

export default function EmployeeTrainingScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { hydrated, user } = useApp();
  const [trainings, setTrainings] = useState<TrainingAssignmentItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const res = await employeeApi.listTrainings();
    if (res.success && res.data) setTrainings(res.data);
  }, []);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  if (hydrated && !user) return <Redirect href="/welcome" />;
  if (hydrated && user?.role !== 'employee') return <Redirect href={user?.role === 'admin' ? '/admin' : '/home'} />;

  return (
    <SafeAreaView style={styles.safe}>
      <LinearGradient colors={['#040C18', '#0A2540', '#164E8C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <Header title={t('training')} showBack />
      <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} tintColor={colors.primary} />}>
        {trainings.length === 0 ? (
          <Card style={styles.card}><Text style={styles.hint}>{t('noTrainings')}</Text></Card>
        ) : trainings.map((item) => {
          const p = item.program;
          return (
            <Pressable key={item.id} onPress={() => router.push(`/employee-training-detail?id=${item.id}` as never)}>
              <Card style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.title}>{p?.title ?? '—'}</Text>
                  <Text style={[styles.status, item.status === 'completed' && styles.statusDone, item.status === 'failed' && styles.statusFail]}>
                    {t(STATUS_KEYS[item.status] ?? 'trainingAssigned')}
                  </Text>
                </View>
                {p?.description ? <Text style={styles.desc} numberOfLines={2}>{p.description}</Text> : null}
                <View style={styles.metaRow}>
                  <Ionicons name={p?.mode === 'online' ? 'videocam-outline' : 'location-outline'} size={14} color={colors.muted} />
                  <Text style={styles.meta}>{p?.mode === 'online' ? t('trainingOnline') : t('trainingOffline')}</Text>
                  {p?.language === 'hi' ? <Text style={styles.meta}>• हिंदी</Text> : null}
                  {p?.durationMin ? <Text style={styles.meta}>• {p.durationMin} min</Text> : null}
                </View>
                {p?.trainerName ? <Text style={styles.meta}>{t('trainer')}: {p.trainerName}</Text> : null}
                {p?.schedule ? <Text style={styles.meta}>{t('schedule')}: {p.schedule}</Text> : null}
                {item.completedLessons > 0 ? (
                  <Text style={styles.meta}>{item.completedLessons} {t('lessonsDone')}</Text>
                ) : null}
              </Card>
            </Pressable>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  card: { padding: spacing.lg, marginBottom: spacing.md },
  rowBetween: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing.sm },
  title: { color: colors.text, fontSize: typography.h3, fontWeight: '900', flex: 1 },
  status: { color: colors.primary, fontSize: typography.tiny, fontWeight: '800' },
  statusDone: { color: colors.success },
  statusFail: { color: colors.danger },
  desc: { color: colors.muted, fontSize: typography.small, marginTop: spacing.xs },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: spacing.sm },
  meta: { color: colors.muted, fontSize: typography.tiny },
  hint: { color: colors.muted, fontSize: typography.small },
});
