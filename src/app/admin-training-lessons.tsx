import * as DocumentPicker from 'expo-document-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, useLocalSearchParams, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card } from '@/components/Brand';
import { Button, Chip, Header, Input } from '@/components/Controls';
import { colors, spacing, typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { adminApi, type LessonItem } from '@/services/api/adminApi';

const LESSON_TYPES = ['video', 'pdf', 'audio', 'text', 'quiz'] as const;

export default function AdminTrainingLessonsScreen() {
  const { t } = useTranslation();
  const { hydrated, user } = useApp();
  const params = useLocalSearchParams();
  const programId = Array.isArray(params.id) ? params.id[0] : params.id ?? '';
  const [lessons, setLessons] = useState<LessonItem[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', type: 'text' as string, content: '', quizQuestion: '', quizOption1: '', quizOption2: '', quizOption3: '', quizOption4: '', quizAnswer: '0' });
  const [fileUri, setFileUri] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!programId) return;
    const res = await adminApi.listLessons(programId);
    if (res.success && res.data) setLessons(res.data);
  }, [programId]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  if (hydrated && !user) return <Redirect href="/welcome" />;
  if (hydrated && user?.role !== 'admin') return <Redirect href="/admin" />;

  const pickFile = async () => {
    const res = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'video/*', 'audio/*', 'image/*'], copyToCacheDirectory: true });
    if (!res.canceled && res.assets?.[0]) setFileUri(res.assets[0].uri);
  };

  const addLesson = async () => {
    if (!form.title.trim()) { setError(t('required')); return; }
    setLoading(true); setError('');
    let content = form.content;
    let quiz: unknown;
    if (form.type === 'quiz') {
      const options = [form.quizOption1, form.quizOption2, form.quizOption3, form.quizOption4].filter(Boolean);
      if (!form.quizQuestion.trim() || options.length < 2) { setLoading(false); setError(t('quizInvalid')); return; }
      content = JSON.stringify({ question: form.quizQuestion, options, answerIndex: Number(form.quizAnswer) });
      quiz = { question: form.quizQuestion, options, answerIndex: Number(form.quizAnswer) };
    }
    const res = await adminApi.addLesson(programId, {
      title: form.title.trim(), type: form.type, order: lessons.length, content, quiz,
    }, fileUri);
    setLoading(false);
    if (res.success) {
      setShowForm(false); setFileUri(undefined);
      setForm({ title: '', type: 'text', content: '', quizQuestion: '', quizOption1: '', quizOption2: '', quizOption3: '', quizOption4: '', quizAnswer: '0' });
      void load();
    } else setError(res.message ?? t('error'));
  };

  const remove = async (lessonId: string) => {
    await adminApi.deleteLesson(programId, lessonId);
    void load();
  };

  return (
    <SafeAreaView style={styles.safe}>
      <LinearGradient colors={['#040C18', '#0A2540', '#164E8C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <Header title={t('lessons')} showBack />
      <ScrollView contentContainerStyle={styles.content}>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Button title={showForm ? t('cancel') : t('addLesson')} icon={showForm ? 'close' : 'add'} variant={showForm ? 'outline' : 'primary'} onPress={() => setShowForm(!showForm)} />

        {showForm ? (
          <Card style={styles.card}>
            <Input label={t('lessonTitle')} value={form.title} onChangeText={(v) => setForm({ ...form, title: v })} />
            <View style={styles.chipRow}>
              {LESSON_TYPES.map((lt) => (
                <Chip key={lt} label={t(`lessonType_${lt}`)} selected={form.type === lt} onPress={() => setForm({ ...form, type: lt })} />
              ))}
            </View>
            {form.type === 'text' || form.type === 'pdf' || form.type === 'video' || form.type === 'audio' ? (
              <Input label={t('instructions')} value={form.content} onChangeText={(v) => setForm({ ...form, content: v })} multiline />
            ) : null}
            {form.type === 'quiz' ? (
              <>
                <Input label={t('quizQuestion')} value={form.quizQuestion} onChangeText={(v) => setForm({ ...form, quizQuestion: v })} />
                {[1, 2, 3, 4].map((n) => (
                  <Input key={n} label={`${t('option')} ${n}`} value={form[`quizOption${n}` as keyof typeof form] as string} onChangeText={(v) => setForm({ ...form, [`quizOption${n}`]: v })} />
                ))}
                <Text style={styles.label}>{t('correctAnswer')}</Text>
                <View style={styles.chipRow}>
                  {[0, 1, 2, 3].map((i) => (
                    <Chip key={i} label={String(i + 1)} selected={Number(form.quizAnswer) === i} onPress={() => setForm({ ...form, quizAnswer: String(i) })} />
                  ))}
                </View>
              </>
            ) : null}
            {form.type !== 'text' && form.type !== 'quiz' ? (
              <Button title={fileUri ? t('fileSelected') : t('attachFile')} variant="outline" icon="attach" onPress={() => void pickFile()} />
            ) : null}
            <Button title={t('add')} onPress={() => void addLesson()} loading={loading} />
          </Card>
        ) : null}

        {lessons.map((lesson, idx) => (
          <Card key={lesson.id} style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.name}>{idx + 1}. {lesson.title}</Text>
              <Text style={styles.type}>{lesson.type}</Text>
            </View>
            {lesson.originalName ? <Text style={styles.meta}>{lesson.originalName}</Text> : null}
            {lesson.type === 'text' && lesson.content ? <Text style={styles.bodyText} numberOfLines={3}>{lesson.content}</Text> : null}
            <Pressable onPress={() => void remove(lesson.id)} style={styles.deleteBtn}><Text style={styles.deleteText}>{t('delete')}</Text></Pressable>
          </Card>
        ))}
        {lessons.length === 0 ? <Text style={styles.hint}>{t('noLessons')}</Text> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  card: { padding: spacing.lg, marginBottom: spacing.md },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  name: { color: colors.text, fontSize: typography.body, fontWeight: '800', flex: 1 },
  type: { color: colors.primary, fontSize: typography.tiny, fontWeight: '900', textTransform: 'uppercase' },
  meta: { color: colors.muted, fontSize: typography.tiny, marginTop: 2 },
  bodyText: { color: colors.text, fontSize: typography.small, marginTop: spacing.sm },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.sm },
  label: { color: colors.text, fontSize: typography.small, fontWeight: '800', marginBottom: spacing.xs },
  deleteBtn: { alignSelf: 'flex-end', marginTop: spacing.sm },
  deleteText: { color: colors.danger, fontSize: typography.tiny, fontWeight: '800' },
  hint: { color: colors.muted, fontSize: typography.small, textAlign: 'center', marginTop: spacing.xl },
  error: { color: colors.danger, fontSize: typography.small, fontWeight: '700', marginBottom: spacing.md, textAlign: 'center' },
});
