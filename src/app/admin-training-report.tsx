import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, useLocalSearchParams, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Platform, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card } from '@/components/Brand';
import { Button, Header } from '@/components/Controls';
import { colors, spacing, typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { adminApi } from '@/services/api/adminApi';

interface ReportRow { employee: string; mobile: string; email: string; status: string; lessonsCompleted: number; totalLessons: number; quizScore: unknown; attendance: string; certificateIssued: string; assignedAt: string; completedAt: string }

function toCsv(rows: ReportRow[]): string {
  const head = 'Employee,Mobile,Email,Status,Lessons,Total Lessons,Quiz Score,Attendance,Certificate,Assigned At,Completed At';
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  return [head, ...rows.map((r) => [r.employee, r.mobile, r.email, r.status, r.lessonsCompleted, r.totalLessons, r.quizScore, r.attendance, r.certificateIssued, r.assignedAt, r.completedAt].map(esc).join(','))].join('\n');
}

export default function AdminTrainingReportScreen() {
  const { t } = useTranslation();
  const { hydrated, user } = useApp();
  const params = useLocalSearchParams();
  const programId = Array.isArray(params.id) ? params.id[0] : params.id ?? '';
  const [program, setProgram] = useState<Record<string, unknown> | null>(null);
  const [rows, setRows] = useState<ReportRow[]>([]);
  const [generatedAt, setGeneratedAt] = useState('');

  const load = useCallback(async () => {
    if (!programId) return;
    const res = await adminApi.trainingReport(programId);
    if (res.success && res.data) {
      setProgram(res.data.program);
      setRows(res.data.rows as unknown as ReportRow[]);
      setGeneratedAt(res.data.generatedAt);
    }
  }, [programId]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  if (hydrated && !user) return <Redirect href="/welcome" />;
  if (hydrated && user?.role !== 'admin') return <Redirect href="/admin" />;

  const exportCsv = async () => {
    const csv = toCsv(rows);
    if (Platform.OS === 'web') {
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `training-report-${programId}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }
    try {
      await Share.share({ message: csv, title: 'Training Report' });
    } catch {
      // user cancelled
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <LinearGradient colors={['#040C18', '#0A2540', '#164E8C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <Header title={t('completionReport')} subtitle={String(program?.title ?? '')} showBack />
      <ScrollView contentContainerStyle={styles.content}>
        <Button title={t('exportCsv')} icon="download" variant="outline" onPress={() => void exportCsv()} />
        {generatedAt ? <Text style={styles.meta}>{t('generatedAt')}: {new Date(generatedAt).toLocaleString()}</Text> : null}
        {rows.length === 0 ? <Text style={styles.hint}>{t('noAssignments')}</Text> : rows.map((r, i) => (
          <Card key={i} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{r.employee}</Text>
                <Text style={styles.meta}>{r.mobile} {r.email}</Text>
                <Text style={styles.meta}>{r.lessonsCompleted}/{r.totalLessons} {t('lessonsDone')}{r.quizScore !== '' ? ` • ${t('quizScore')}: ${r.quizScore}` : ''}{r.attendance ? ` • ${r.attendance}` : ''}</Text>
              </View>
              <Text style={[styles.status, r.status === 'completed' && { color: colors.success }, r.status === 'failed' && { color: colors.danger }]}>{r.status}</Text>
            </View>
            {r.certificateIssued === 'yes' ? <Text style={styles.cert}>🏅 {t('certificateIssued')}</Text> : null}
          </Card>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  card: { padding: spacing.md, marginTop: spacing.sm },
  rowBetween: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  name: { color: colors.text, fontSize: typography.body, fontWeight: '800' },
  meta: { color: colors.muted, fontSize: typography.tiny, marginTop: 2 },
  status: { color: colors.primary, fontSize: typography.tiny, fontWeight: '900', textTransform: 'uppercase' },
  cert: { color: colors.success, fontSize: typography.tiny, fontWeight: '800', marginTop: spacing.xs },
  hint: { color: colors.muted, fontSize: typography.small, textAlign: 'center', marginTop: spacing.xl },
});
