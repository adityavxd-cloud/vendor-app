import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, useRouter, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card } from '@/components/Brand';
import { Button, Chip, Header, Input } from '@/components/Controls';
import { colors, spacing, typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { adminApi, type TrainingProgramItem, type TrainingProgressItem } from '@/services/api/adminApi';

export default function AdminTrainingsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { hydrated, user } = useApp();
  const [programs, setPrograms] = useState<TrainingProgramItem[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', language: 'en', mode: 'online', trainerName: '', schedule: '', durationMin: '', meetingLink: '', location: '', mandatoryForActivation: false, issueCertificate: false, status: 'published' });
  const [progressFor, setProgressFor] = useState<TrainingProgramItem | null>(null);
  const [catSel, setCatSel] = useState<Record<string, string>>({});
  const [progress, setProgress] = useState<TrainingProgressItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const res = await adminApi.listTrainings();
    if (res.success && res.data) setPrograms(res.data);
  }, []);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  if (hydrated && !user) return <Redirect href="/welcome" />;
  if (hydrated && user?.role !== 'admin') return <Redirect href={user?.role === 'employee' ? '/employee-home' : '/home'} />;

  const update = (key: string, value: unknown) => setForm((c) => ({ ...c, [key]: value }));

  const create = async () => {
    if (!form.title.trim()) { setError(t('required')); return; }
    setLoading(true); setError('');
    const res = await adminApi.createTraining({
      ...form,
      durationMin: form.durationMin ? Number(form.durationMin) : undefined,
      mandatoryForActivation: form.mandatoryForActivation,
      issueCertificate: form.issueCertificate,
    });
    setLoading(false);
    if (res.success) { setShowForm(false); setForm({ ...form, title: '', description: '', trainerName: '', schedule: '', durationMin: '', meetingLink: '', location: '' }); void load(); }
    else setError(res.message ?? t('error'));
  };

  const assignAll = async (program: TrainingProgramItem) => {
    setLoading(true); setError('');
    const res = await adminApi.assignTraining(program.id, undefined, true);
    setLoading(false);
    if (res.success) void load();
    else setError(res.message ?? t('error'));
  };

  const assignCategory = async (program: TrainingProgramItem) => {
    const cat = catSel[program.id];
    if (!cat) return;
    setLoading(true); setError('');
    const res = await adminApi.assignTraining(program.id, undefined, false, [cat]);
    setLoading(false);
    if (res.success) { setCatSel((c) => ({ ...c, [program.id]: '' })); void load(); }
    else setError(res.message ?? t('error'));
  };

  const togglePublish = async (program: TrainingProgramItem) => {
    await adminApi.updateTraining(program.id, { status: program.status === 'published' ? 'draft' : 'published' });
    void load();
  };

  const openProgress = async (program: TrainingProgramItem) => {
    setProgressFor(program); setProgress([]);
    const res = await adminApi.trainingProgress(program.id);
    if (res.success && res.data) setProgress(res.data);
  };

  const markAttendance = async (item: TrainingProgressItem, attendance: string) => {
    await adminApi.reviewAssignment(item.id, { attendance });
    if (progressFor) await openProgress(progressFor);
  };

  if (progressFor) {
    return (
      <SafeAreaView style={styles.safe}>
        <LinearGradient colors={['#040C18', '#0A2540', '#164E8C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        <Header title={progressFor.title} subtitle={t('trainingProgress')} showBack />
        <ScrollView contentContainerStyle={styles.content}>
          {progress.length === 0 ? <Text style={styles.hint}>{t('noAssignments')}</Text> : progress.map((item) => (
            <Card key={item.id} style={styles.card}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{item.employee}</Text>
                  <Text style={styles.meta}>{item.mobile || item.email}</Text>
                </View>
                <Text style={styles.status}>{item.status}</Text>
              </View>
              <Text style={styles.meta}>{item.completedLessons}/{item.totalLessons} {t('lessonsDone')}{item.quizScore !== undefined ? ` • ${t('quizScore')}: ${item.quizScore}` : ''}</Text>
              <View style={styles.row}>
                <Pressable onPress={() => void markAttendance(item, 'present')} style={[styles.attBtn, item.attendance === 'present' && styles.attActive]}><Text style={styles.attText}>{t('present')}</Text></Pressable>
                <Pressable onPress={() => void markAttendance(item, 'absent')} style={[styles.attBtn, item.attendance === 'absent' && styles.attActive]}><Text style={styles.attText}>{t('absent')}</Text></Pressable>
                {item.certificateIssued ? <Text style={styles.cert}>🎓</Text> : null}
              </View>
            </Card>
          ))}
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <LinearGradient colors={['#040C18', '#0A2540', '#164E8C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <Header title={t('trainingManagement')} showBack />
      <ScrollView contentContainerStyle={styles.content}>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Button title={showForm ? t('cancel') : t('createTraining')} icon={showForm ? 'close' : 'add'} variant={showForm ? 'outline' : 'primary'} onPress={() => setShowForm(!showForm)} />

        {showForm ? (
          <Card style={styles.card}>
            <Input label={t('trainingTitle')} value={form.title} onChangeText={(v) => update('title', v)} />
            <Input label={t('description')} value={form.description} onChangeText={(v) => update('description', v)} multiline />
            <View style={styles.chipRow}>
              <Chip label="English" selected={form.language === 'en'} onPress={() => update('language', 'en')} />
              <Chip label="हिंदी" selected={form.language === 'hi'} onPress={() => update('language', 'hi')} />
            </View>
            <View style={styles.chipRow}>
              <Chip label={t('trainingOnline')} selected={form.mode === 'online'} onPress={() => update('mode', 'online')} />
              <Chip label={t('trainingOffline')} selected={form.mode === 'offline'} onPress={() => update('mode', 'offline')} />
            </View>
            <Input label={t('trainer')} value={form.trainerName} onChangeText={(v) => update('trainerName', v)} />
            <Input label={t('schedule')} value={form.schedule} onChangeText={(v) => update('schedule', v)} placeholder="Mon/Wed 10:00 AM" />
            <Input label={t('durationMin')} value={form.durationMin} onChangeText={(v) => update('durationMin', v.replace(/\D/g, ''))} keyboardType="number-pad" />
            {form.mode === 'online' ? (
              <Input label={t('meetingLink')} value={form.meetingLink} onChangeText={(v) => update('meetingLink', v)} autoCapitalize="none" keyboardType="url" />
            ) : (
              <Input label={t('location')} value={form.location} onChangeText={(v) => update('location', v)} />
            )}
            <View style={styles.chipRow}>
              <Chip label={t('mandatoryTraining')} selected={form.mandatoryForActivation} onPress={() => update('mandatoryForActivation', !form.mandatoryForActivation)} />
              <Chip label={t('issueCertificate')} selected={form.issueCertificate} onPress={() => update('issueCertificate', !form.issueCertificate)} />
            </View>
            <Button title={t('create')} onPress={() => void create()} loading={loading} />
          </Card>
        ) : null}

        {programs.map((p) => (
          <Card key={p.id} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{p.title}</Text>
                <Text style={styles.meta}>{p.mode === 'online' ? t('trainingOnline') : t('trainingOffline')} • {p.language === 'hi' ? 'हिंदी' : 'English'} • {p.assigned} {t('assigned')} • {p.completed} {t('completedCount')}</Text>
              </View>
              <Text style={[styles.status, p.status === 'published' ? styles.statusPub : styles.statusDraft]}>{p.status}</Text>
            </View>
            <View style={styles.actions}>
              <Pressable onPress={() => void togglePublish(p)} style={styles.actionBtn}><Text style={styles.actionText}>{p.status === 'published' ? t('unpublish') : t('publish')}</Text></Pressable>
              <Pressable onPress={() => void assignAll(p)} style={styles.actionBtn}><Text style={styles.actionText}>{t('assignAll')}</Text></Pressable>
              <Pressable onPress={() => void openProgress(p)} style={styles.actionBtn}><Text style={styles.actionText}>{t('progress')}</Text></Pressable>
              <Pressable onPress={() => router.push({ pathname: '/admin-training-lessons', params: { id: p.id } } as never)} style={styles.actionBtn}><Text style={styles.actionText}>{t('lessons')}</Text></Pressable>
              <Pressable onPress={() => router.push({ pathname: '/admin-training-report', params: { id: p.id } } as never)} style={styles.actionBtn}><Text style={styles.actionText}>{t('report')}</Text></Pressable>
            </View>
            <View style={styles.assignRow}>
              <Text style={styles.assignLabel}>{t('assignByCategory')}:</Text>
              {(['standard', 'executive_bold', 'star_vip'] as const).map((c) => (
                <Pressable key={c} onPress={() => setCatSel((cur) => ({ ...cur, [p.id]: cur[p.id] === c ? '' : c }))} style={[styles.actionBtn, catSel[p.id] === c && styles.actionBtnActive]}>
                  <Text style={[styles.actionText, catSel[p.id] === c && { color: colors.white }]}>{t(`cat_${c}`)}</Text>
                </Pressable>
              ))}
              {catSel[p.id] ? <Pressable onPress={() => void assignCategory(p)} style={styles.actionBtn}><Text style={styles.actionText}>{t('assign')}</Text></Pressable> : null}
            </View>
          </Card>
        ))}
        {programs.length === 0 ? <Text style={styles.hint}>{t('noTrainings')}</Text> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  card: { padding: spacing.lg, marginBottom: spacing.md },
  rowBetween: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm, alignItems: 'center' },
  name: { color: colors.text, fontSize: typography.h3, fontWeight: '900' },
  meta: { color: colors.muted, fontSize: typography.tiny, marginTop: 2 },
  status: { fontSize: typography.tiny, fontWeight: '900', textTransform: 'uppercase' },
  statusPub: { color: colors.success },
  statusDraft: { color: colors.warning },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
  actionBtn: { borderWidth: 1, borderColor: colors.primary, borderRadius: 8, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  actionText: { color: colors.primary, fontSize: typography.tiny, fontWeight: '800' },
  actionBtnActive: { backgroundColor: colors.primary },
  assignRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.xs, marginTop: spacing.sm },
  assignLabel: { color: colors.muted, fontSize: typography.tiny, fontWeight: '700' },
  chipRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm, flexWrap: 'wrap' },
  attBtn: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  attActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  attText: { fontSize: typography.tiny, fontWeight: '800', color: colors.text },
  cert: { fontSize: 16 },
  hint: { color: colors.muted, fontSize: typography.small, textAlign: 'center', marginTop: spacing.xl },
  error: { color: colors.danger, fontSize: typography.small, fontWeight: '700', marginBottom: spacing.md, textAlign: 'center' },
});
