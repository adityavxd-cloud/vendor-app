import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, useLocalSearchParams, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card } from '@/components/Brand';
import { Button, Header } from '@/components/Controls';
import { SpeakerButton } from '@/components/VoiceControls';
import { colors, spacing, typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { employeeApi, type TrainingDetail } from '@/services/api/employeeApi';

export default function EmployeeTrainingDetailScreen() {
  const { t } = useTranslation();
  const { hydrated, user } = useApp();
  const params = useLocalSearchParams();
  const id = Array.isArray(params.id) ? params.id[0] : params.id ?? '';
  const [data, setData] = useState<TrainingDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [acks, setAcks] = useState<Record<string, boolean>>({});
  const [certificate, setCertificate] = useState<{ certificateId: string; employeeName: string; programTitle: string; completedAt?: string; quizScore?: number } | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    const res = await employeeApi.getTraining(id);
    if (res.success && res.data) setData(res.data);
    else setError(res.message ?? t('error'));
  }, [id, t]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  if (hydrated && !user) return <Redirect href="/welcome" />;
  if (hydrated && user?.role !== 'employee') return <Redirect href={user?.role === 'admin' ? '/admin' : '/home'} />;

  const program = data?.program as Record<string, unknown> | undefined;
  const assignment = data?.assignment;
  const lessons = data?.lessons ?? [];
  const completedIds = new Set(assignment?.completedLessonIds ?? []);
  const allDone = lessons.length > 0 && lessons.every((l) => completedIds.has(l.id));
  const status = assignment?.status ?? 'assigned';

  const completeLesson = async (lessonId: string) => {
    const lesson = lessons.find((l) => l.id === lessonId);
    if (lesson?.type === 'acknowledgement' && !acks[lessonId]) {
      setError(t('ackRequired'));
      return;
    }
    if (lesson?.type === 'quiz' && quizAnswers[lessonId] === undefined) {
      setError(t('quizAnswerRequired'));
      return;
    }
    setLoading(true);
    setError('');
    const res = await employeeApi.completeLesson(id, lessonId, quizAnswers[lessonId]);
    setLoading(false);
    if (res.success) await load();
    else setError(res.message ?? t('error'));
  };

  const finish = async () => {
    setLoading(true);
    setError('');
    const res = await employeeApi.completeTraining(id);
    setLoading(false);
    if (res.success) await load();
    else setError(res.message ?? t('error'));
  };

  const viewCertificate = async () => {
    const res = await employeeApi.getCertificate(id);
    if (res.success && res.data) setCertificate(res.data);
    else setError(res.message ?? t('error'));
  };

  const openLink = (url?: string) => {
    if (url) void Linking.openURL(url);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <LinearGradient colors={['#040C18', '#0A2540', '#164E8C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <Header title={t('trainingDetail')} showBack />
      <ScrollView contentContainerStyle={styles.content}>
        {program ? (
          <Card style={styles.card}>
            <Text style={styles.title}>{String(program.title ?? '')}</Text>
            {program.description ? <Text style={styles.desc}>{String(program.description)}</Text> : null}
            <View style={styles.metaCol}>
              <Text style={styles.meta}>• {program.mode === 'online' ? t('trainingOnline') : t('trainingOffline')}{program.language === 'hi' ? ' • हिंदी' : ''}</Text>
              {program.trainerName ? <Text style={styles.meta}>• {t('trainer')}: {String(program.trainerName)}</Text> : null}
              {program.schedule ? <Text style={styles.meta}>• {t('schedule')}: {String(program.schedule)}</Text> : null}
              {program.durationMin ? <Text style={styles.meta}>• {t('duration')}: {String(program.durationMin)} min</Text> : null}
              {program.location ? <Text style={styles.meta}>• {t('location')}: {String(program.location)}</Text> : null}
            </View>
            {program.meetingLink ? (
              <Button title={t('joinMeeting')} variant="outline" icon="link" onPress={() => openLink(String(program.meetingLink))} style={{ marginTop: spacing.sm }} />
            ) : null}
            <View style={styles.statusRow}>
              <Text style={styles.statusLabel}>{t('status')}:</Text>
              <Text style={[styles.statusValue, status === 'completed' && { color: colors.success }, status === 'failed' && { color: colors.danger }]}>
                {t(`training_${status === 'in_progress' ? 'InProgress' : status === 'failed' ? 'Retake' : status === 'completed' ? 'Completed' : 'Assigned'}`)}
              </Text>
            </View>
            {assignment?.certificateIssued ? (
              <View style={styles.certRow}><Ionicons name="ribbon" size={16} color={colors.success} /><Text style={styles.certText}>{t('certificateIssued')}</Text></View>
            ) : null}
          </Card>
        ) : null}

        <Text style={styles.sectionTitle}>{t('lessons')} ({completedIds.size}/{lessons.length})</Text>
        {lessons.map((lesson, idx) => {
          const done = completedIds.has(lesson.id);
          return (
            <Card key={lesson.id} style={styles.lessonCard}>
              <View style={styles.lessonHead}>
                <Ionicons name={done ? 'checkmark-circle' : 'ellipse-outline'} size={20} color={done ? colors.success : colors.muted} />
                <Text style={styles.lessonTitle}>{idx + 1}. {lesson.title}</Text>
                <Text style={styles.lessonType}>{lesson.type}</Text>
              </View>
              {(lesson.type === 'text' || lesson.type === 'acknowledgement') && lesson.content ? (
                <View style={styles.lessonContentRow}>
                  <Text style={[styles.lessonContent, { flex: 1 }]}>{lesson.content}</Text>
                  <SpeakerButton text={lesson.content} language={program?.language === 'hi' ? 'hi' : 'en'} />
                </View>
              ) : null}
              {lesson.type === 'acknowledgement' && !completedIds.has(lesson.id) ? (
                <Pressable onPress={() => setAcks((c) => ({ ...c, [lesson.id]: !c[lesson.id] }))} style={styles.ackRow}>
                  <Ionicons name={acks[lesson.id] ? 'checkbox' : 'square-outline'} size={18} color={acks[lesson.id] ? colors.primary : colors.muted} />
                  <Text style={styles.ackText}>{t('ackCheckbox')}</Text>
                </Pressable>
              ) : null}
              {lesson.type === 'quiz' && lesson.content ? (
                <QuizBlock content={lesson.content} selected={quizAnswers[lesson.id]} onSelect={(i) => setQuizAnswers((c) => ({ ...c, [lesson.id]: i }))} language={program?.language === 'hi' ? 'hi' : 'en'} />
              ) : null}
              {lesson.uri ? (
                <Text style={styles.fileNote}>{lesson.originalName ?? lesson.type}</Text>
              ) : null}
              {!done && status !== 'completed' ? (
                <Button title={t('markLessonDone')} variant="outline" onPress={() => void completeLesson(lesson.id)} loading={loading} style={{ marginTop: spacing.sm }} />
              ) : null}
            </Card>
          );
        })}

        {error ? <Text style={styles.error}>{error}</Text> : null}

        {allDone && status !== 'completed' ? (
          <Button title={t('finishTraining')} icon="ribbon" onPress={() => void finish()} loading={loading} style={{ marginTop: spacing.md }} />
        ) : null}
        {status === 'completed' ? (
          <Card style={styles.card}>
            <Text style={styles.doneText}>{t('trainingCompletedMsg')}</Text>
            {assignment?.certificateIssued ? (
              certificate ? (
                <View style={styles.certificate}>
                  <Ionicons name="ribbon" size={36} color={colors.warning} />
                  <Text style={styles.certTitle}>{t('certificateOfCompletion')}</Text>
                  <Text style={styles.certName}>{certificate.employeeName}</Text>
                  <Text style={styles.certProg}>{certificate.programTitle}</Text>
                  {certificate.completedAt ? <Text style={styles.certMeta}>{new Date(certificate.completedAt).toLocaleDateString()}</Text> : null}
                  <Text style={styles.certMeta}>{certificate.certificateId}</Text>
                </View>
              ) : (
                <Button title={t('viewCertificate')} variant="outline" icon="ribbon" onPress={() => void viewCertificate()} style={{ marginTop: spacing.sm }} />
              )
            ) : null}
          </Card>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function QuizBlock({ content, selected, onSelect, language }: { content: string; selected?: number; onSelect: (i: number) => void; language: string }) {
  let quiz: { question?: string; options?: string[]; answerIndex?: number } = {};
  try { quiz = JSON.parse(content); } catch { quiz = {}; }
  if (!quiz.question || !quiz.options?.length) return <Text style={styles.lessonContent}>{content}</Text>;
  return (
    <View style={{ marginTop: spacing.sm }}>
      <View style={styles.quizQRow}>
        <Text style={[styles.quizQ, { flex: 1 }]}>{quiz.question}</Text>
        <SpeakerButton text={quiz.question} language={language} />
      </View>
      {quiz.options.map((opt, i) => (
        <Pressable key={i} onPress={() => onSelect(i)} style={[styles.quizOpt, selected === i && styles.quizOptActive]}>
          <Text style={[styles.quizOptText, selected === i && { color: colors.white }]}>{opt}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  card: { padding: spacing.lg, marginBottom: spacing.md },
  title: { color: colors.text, fontSize: typography.h2, fontWeight: '900' },
  desc: { color: colors.muted, fontSize: typography.small, marginTop: spacing.xs },
  metaCol: { marginTop: spacing.sm, gap: 2 },
  meta: { color: colors.muted, fontSize: typography.small },
  statusRow: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.md },
  statusLabel: { color: colors.muted, fontSize: typography.small, fontWeight: '700' },
  statusValue: { color: colors.primary, fontSize: typography.small, fontWeight: '900', marginLeft: spacing.xs },
  certRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: spacing.sm },
  certText: { color: colors.success, fontSize: typography.small, fontWeight: '800' },
  sectionTitle: { color: colors.text, fontSize: typography.h3, fontWeight: '800', marginBottom: spacing.sm },
  lessonCard: { padding: spacing.md, marginBottom: spacing.sm },
  lessonHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  lessonTitle: { color: colors.text, fontSize: typography.small, fontWeight: '800', flex: 1 },
  lessonType: { color: colors.muted, fontSize: typography.tiny, fontWeight: '700', textTransform: 'uppercase' },
  lessonContent: { color: colors.text, fontSize: typography.small, marginTop: spacing.sm, lineHeight: 20 },
  lessonContentRow: { flexDirection: 'row', alignItems: 'flex-start', marginTop: spacing.sm, gap: spacing.xs },
  quizQRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs, marginBottom: spacing.xs },
  fileNote: { color: colors.muted, fontSize: typography.tiny, marginTop: spacing.xs },
  quizQ: { color: colors.text, fontSize: typography.small, fontWeight: '800', marginBottom: spacing.xs },
  quizOpt: { borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: spacing.sm, marginTop: spacing.xs, backgroundColor: colors.white },
  quizOptActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  quizOptText: { color: colors.text, fontSize: typography.small, fontWeight: '600' },
  error: { color: colors.danger, fontSize: typography.small, fontWeight: '700', marginTop: spacing.md, textAlign: 'center' },
  doneText: { color: colors.success, fontSize: typography.small, fontWeight: '800', textAlign: 'center' },
  ackRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.sm },
  ackText: { color: colors.text, fontSize: typography.small, fontWeight: '700' },
  certificate: { alignItems: 'center', marginTop: spacing.md, borderWidth: 2, borderColor: colors.warning, borderRadius: 12, padding: spacing.lg, backgroundColor: '#FFFDF5' },
  certTitle: { color: colors.text, fontSize: typography.small, fontWeight: '800', marginTop: spacing.xs },
  certName: { color: colors.primary, fontSize: typography.h3, fontWeight: '900', marginTop: 2 },
  certProg: { color: colors.text, fontSize: typography.small, fontWeight: '700', marginTop: 2 },
  certMeta: { color: colors.muted, fontSize: typography.tiny, marginTop: 4 },
});
