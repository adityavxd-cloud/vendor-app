import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card } from '@/components/Brand';
import { Button, Header, Input } from '@/components/Controls';
import { colors, spacing, typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { adminApi } from '@/services/api/adminApi';

export default function AdminAnnouncementsScreen() {
  const { t } = useTranslation();
  const { hydrated, user } = useApp();
  const [form, setForm] = useState({ title: '', titleHi: '', body: '', bodyHi: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState('');

  useFocusEffect(useCallback(() => { setSent(''); }, []));

  if (hydrated && !user) return <Redirect href="/welcome" />;
  if (hydrated && user?.role !== 'admin') return <Redirect href={user?.role === 'employee' ? '/employee-home' : '/home'} />;

  const send = async () => {
    if (!form.title.trim() || !form.body.trim()) { setError(t('required')); return; }
    setLoading(true); setError(''); setSent('');
    const res = await adminApi.sendAnnouncement({
      title: form.title.trim(),
      titleHi: form.titleHi.trim() || undefined,
      body: form.body.trim(),
      bodyHi: form.bodyHi.trim() || undefined,
    });
    setLoading(false);
    if (res.success) {
      setSent(t('announcementSent', { count: res.data?.recipients ?? 0 }));
      setForm({ title: '', titleHi: '', body: '', bodyHi: '' });
    } else setError(res.message ?? t('error'));
  };

  return (
    <SafeAreaView style={styles.safe}>
      <LinearGradient colors={['#040C18', '#0A2540', '#164E8C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <Header title={t('announcements')} subtitle={t('announcementSubtitle')} />
      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.card}>
          <Input label={t('announcementTitleEn')} value={form.title} onChangeText={(v) => setForm((f) => ({ ...f, title: v }))} />
          <Input label={t('announcementTitleHi')} value={form.titleHi} onChangeText={(v) => setForm((f) => ({ ...f, titleHi: v }))} />
          <Input label={t('announcementBodyEn')} value={form.body} onChangeText={(v) => setForm((f) => ({ ...f, body: v }))} multiline />
          <Input label={t('announcementBodyHi')} value={form.bodyHi} onChangeText={(v) => setForm((f) => ({ ...f, bodyHi: v }))} multiline />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          {sent ? <Text style={styles.sent}>{sent}</Text> : null}
          <Button title={t('sendAnnouncement')} icon="megaphone" onPress={() => void send()} loading={loading} style={{ marginTop: spacing.md }} />
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: spacing.lg },
  card: { padding: spacing.lg },
  error: { color: colors.danger, fontSize: typography.small, marginTop: spacing.sm },
  sent: { color: colors.success, fontSize: typography.small, fontWeight: '700', marginTop: spacing.sm },
});
