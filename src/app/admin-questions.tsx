import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card } from '@/components/Brand';
import { Button, Chip, Header, Input, StatusBadge } from '@/components/Controls';
import { colors, spacing, typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { adminApi, type QuestionItem } from '@/services/api/adminApi';
import { appAlert } from '@/utils/dialog';

const SECTIONS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K'];
const TYPES = ['text', 'multiline', 'number', 'choice'];
const EMPTY = { section: 'A', textEn: '', textHi: '', type: 'text', options: '', mandatory: false, order: '' };

export default function AdminQuestionsScreen() {
  const { t } = useTranslation();
  const { hydrated, user } = useApp();
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const res = await adminApi.listQuestions();
    if (res.success && res.data) setQuestions(res.data);
  }, []);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  if (hydrated && !user) return <Redirect href="/welcome" />;
  if (hydrated && user?.role !== 'admin') return <Redirect href={user?.role === 'employee' ? '/employee-home' : '/home'} />;

  const save = async () => {
    if (!form.textEn.trim()) { setError(t('required')); return; }
    setLoading(true); setError('');
    const payload = {
      section: form.section,
      textEn: form.textEn.trim(),
      textHi: form.textHi.trim(),
      type: form.type,
      options: form.type === 'choice' ? form.options.split(',').map((s) => s.trim()).filter(Boolean) : [],
      mandatory: form.mandatory,
      order: form.order ? Number(form.order) : 0,
    };
    const res = editingId ? await adminApi.updateQuestion(editingId, payload) : await adminApi.createQuestion(payload);
    setLoading(false);
    if (res.success) { setShowForm(false); setEditingId(null); setForm(EMPTY); void load(); }
    else setError(res.message ?? t('error'));
  };

  const edit = (q: QuestionItem) => {
    setEditingId(q.id);
    setForm({ section: q.section, textEn: q.textEn, textHi: q.textHi ?? '', type: q.type, options: (q.options ?? []).join(', '), mandatory: q.mandatory, order: q.order ? String(q.order) : '' });
    setShowForm(true);
  };

  const toggleActive = async (q: QuestionItem) => {
    const res = await adminApi.updateQuestion(q.id, { isActive: !q.isActive });
    if (res.success) void load();
    else appAlert(t('error'), res.message ?? t('error'));
  };

  const remove = (q: QuestionItem) => {
    appAlert(t('delete'), q.textEn.slice(0, 80), [
      { text: t('cancel'), style: 'cancel' },
      { text: t('confirm'), style: 'destructive', onPress: async () => { await adminApi.deleteQuestion(q.id); void load(); } },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <LinearGradient colors={['#040C18', '#0A2540', '#164E8C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <Header title={t('questionnaireManagement')} subtitle={t('questionnaireSubtitle')} />
      <ScrollView contentContainerStyle={styles.content}>
        <Button title={showForm ? t('cancel') : `+ ${t('addQuestion')}`} variant={showForm ? 'outline' : 'primary'} onPress={() => { setShowForm(!showForm); if (!showForm) { setEditingId(null); setForm(EMPTY); } setError(''); }} />

        {showForm ? (
          <Card style={styles.card}>
            <Text style={styles.formTitle}>{editingId ? t('editQuestion') : t('addQuestion')}</Text>
            <Text style={styles.label}>{t('section')}</Text>
            <View style={styles.chipWrap}>
              {SECTIONS.map((s) => <Chip key={s} label={s} selected={form.section === s} onPress={() => setForm((f) => ({ ...f, section: s }))} />)}
            </View>
            <Input label={t('questionEn')} value={form.textEn} onChangeText={(v) => setForm((f) => ({ ...f, textEn: v }))} multiline />
            <Input label={t('questionHi')} value={form.textHi} onChangeText={(v) => setForm((f) => ({ ...f, textHi: v }))} multiline />
            <Text style={styles.label}>{t('questionType')}</Text>
            <View style={styles.chipWrap}>
              {TYPES.map((ty) => <Chip key={ty} label={t(`qType_${ty}`)} selected={form.type === ty} onPress={() => setForm((f) => ({ ...f, type: ty }))} />)}
            </View>
            {form.type === 'choice' ? <Input label={t('optionsComma')} value={form.options} onChangeText={(v) => setForm((f) => ({ ...f, options: v }))} placeholder="Option 1, Option 2" /> : null}
            <Input label={t('order')} value={form.order} onChangeText={(v) => setForm((f) => ({ ...f, order: v }))} keyboardType="numeric" />
            <Pressable onPress={() => setForm((f) => ({ ...f, mandatory: !f.mandatory }))} style={styles.checkRow}>
              <Ionicons name={form.mandatory ? 'checkbox' : 'square-outline'} size={20} color={colors.primary} />
              <Text style={styles.checkText}>{t('mandatory')}</Text>
            </Pressable>
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <Button title={editingId ? t('update') : t('add')} onPress={() => void save()} loading={loading} style={{ marginTop: spacing.md }} />
          </Card>
        ) : null}

        {SECTIONS.map((sec) => {
          const items = questions.filter((q) => q.section === sec);
          if (!items.length) return null;
          return (
            <Card key={sec} style={styles.card}>
              <Text style={styles.sectionTitle}>{t(`empStep${sec}`)}</Text>
              {items.map((q) => (
                <View key={q.id} style={styles.qRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.qText}>{q.textEn}</Text>
                    {q.textHi ? <Text style={styles.qHi}>{q.textHi}</Text> : null}
                    <Text style={styles.qMeta}>{q.type}{q.mandatory ? ` • ${t('mandatory')}` : ''}{q.order ? ` • #${q.order}` : ''}</Text>
                  </View>
                  <StatusBadge status={q.isActive ? 'active' : 'inactive'} />
                  <View style={styles.qActions}>
                    <Pressable onPress={() => edit(q)} hitSlop={6}><Ionicons name="create-outline" size={18} color={colors.primary} /></Pressable>
                    <Pressable onPress={() => void toggleActive(q)} hitSlop={6}><Ionicons name={q.isActive ? 'pause-circle-outline' : 'play-circle-outline'} size={18} color={colors.warning} /></Pressable>
                    <Pressable onPress={() => remove(q)} hitSlop={6}><Ionicons name="trash-outline" size={18} color={colors.danger} /></Pressable>
                  </View>
                </View>
              ))}
            </Card>
          );
        })}
        {questions.length === 0 ? <Text style={styles.empty}>{t('noQuestions')}</Text> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  card: { padding: spacing.lg, marginTop: spacing.md },
  formTitle: { color: colors.text, fontSize: typography.h3, fontWeight: '800', marginBottom: spacing.sm },
  label: { color: colors.muted, fontSize: typography.small, fontWeight: '700', marginBottom: spacing.xs, marginTop: spacing.sm },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.sm },
  error: { color: colors.danger, fontSize: typography.small, marginTop: spacing.sm },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.sm },
  checkText: { color: colors.text, fontSize: typography.small, fontWeight: '700' },
  sectionTitle: { color: colors.text, fontSize: typography.h3, fontWeight: '800', marginBottom: spacing.xs },
  qRow: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, gap: spacing.sm },
  qText: { color: colors.text, fontSize: typography.small, fontWeight: '700' },
  qHi: { color: colors.muted, fontSize: typography.tiny, marginTop: 2 },
  qMeta: { color: colors.primary, fontSize: typography.tiny, fontWeight: '700', marginTop: 4 },
  qActions: { flexDirection: 'row', gap: spacing.md, alignItems: 'center' },
  empty: { color: colors.muted, textAlign: 'center', marginTop: spacing.xl },
});
