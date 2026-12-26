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
import { adminApi, type ServiceItem } from '@/services/api/adminApi';
import { appAlert } from '@/utils/dialog';

const CATEGORIES = ['home_services', 'personal_care', 'security', 'food', 'events', 'driving', 'other'];
const ARRIVAL_OPTIONS = [5, 10, 20, 25];

const EMPTY_FORM = { name: '', description: '', category: 'other', price: '', arrival: ARRIVAL_OPTIONS.join(',') };

export default function AdminServicesScreen() {
  const { t } = useTranslation();
  const { hydrated, user } = useApp();
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const res = await adminApi.listServices();
    if (res.success && res.data) setServices(res.data);
  }, []);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  if (hydrated && !user) return <Redirect href="/welcome" />;
  if (hydrated && user?.role !== 'admin') return <Redirect href={user?.role === 'employee' ? '/employee-home' : '/home'} />;

  const arrivalList = () =>
    form.arrival.split(',').map((s) => Number(s.trim())).filter((n) => Number.isFinite(n) && n > 0);

  const save = async () => {
    if (!form.name.trim()) { setError(t('required')); return; }
    setLoading(true); setError('');
    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      category: form.category,
      price: Number(form.price) || 0,
      arrivalOptions: arrivalList(),
    };
    const res = editingId
      ? await adminApi.updateService(editingId, payload)
      : await adminApi.createService(payload);
    setLoading(false);
    if (res.success) {
      setShowForm(false); setEditingId(null); setForm(EMPTY_FORM); void load();
    } else setError(res.message ?? t('error'));
  };

  const edit = (s: ServiceItem) => {
    setEditingId(s.id);
    setForm({
      name: s.name,
      description: s.description ?? '',
      category: s.category || 'other',
      price: s.price != null ? String(s.price) : '',
      arrival: (s.arrivalOptions ?? ARRIVAL_OPTIONS).join(','),
    });
    setShowForm(true);
  };

  const toggleActive = async (s: ServiceItem) => {
    const res = await adminApi.updateService(s.id, { isActive: !s.isActive });
    if (res.success) void load();
    else appAlert(t('error'), res.message ?? t('error'));
  };

  const remove = (s: ServiceItem) => {
    appAlert(t('delete'), `${s.name}?`, [
      { text: t('cancel'), style: 'cancel' },
      { text: t('confirm'), style: 'destructive', onPress: async () => { await adminApi.deleteService(s.id); void load(); } },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <LinearGradient colors={['#040C18', '#0A2540', '#164E8C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <Header title={t('services')} subtitle={t('serviceManagement')} />
      <ScrollView contentContainerStyle={styles.content}>
        <Button title={showForm ? t('cancel') : `+ ${t('addService')}`} variant={showForm ? 'outline' : 'primary'} onPress={() => { setShowForm(!showForm); if (!showForm) { setEditingId(null); setForm(EMPTY_FORM); } setError(''); }} />

        {showForm ? (
          <Card style={styles.card}>
            <Text style={styles.formTitle}>{editingId ? t('editService') : t('addService')}</Text>
            <Input label={t('serviceName')} value={form.name} onChangeText={(v) => setForm((f) => ({ ...f, name: v }))} />
            <Input label={t('description')} value={form.description} onChangeText={(v) => setForm((f) => ({ ...f, description: v }))} multiline />
            <Text style={styles.label}>{t('serviceCategory')}</Text>
            <View style={styles.chipWrap}>
              {CATEGORIES.map((c) => (
                <Chip key={c} label={t(`cat_${c}`) !== `cat_${c}` ? t(`cat_${c}`) : c} selected={form.category === c} onPress={() => setForm((f) => ({ ...f, category: c }))} />
              ))}
            </View>
            <Input label={t('price')} value={form.price} onChangeText={(v) => setForm((f) => ({ ...f, price: v }))} keyboardType="numeric" />
            <Input label={t('arrivalOptions')} value={form.arrival} onChangeText={(v) => setForm((f) => ({ ...f, arrival: v }))} placeholder="5,10,20,25" />
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <Button title={editingId ? t('update') : t('add')} onPress={() => void save()} loading={loading} style={{ marginTop: spacing.md }} />
          </Card>
        ) : null}

        {services.map((s) => (
          <Card key={s.id} style={[styles.card, !s.isActive && styles.inactive]}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{s.name}</Text>
                <Text style={styles.meta}>{s.category || 'other'}{s.price ? ` • ₹${s.price}` : ''}{s.arrivalOptions?.length ? ` • ${s.arrivalOptions.join('/')} min` : ''}</Text>
                {s.description ? <Text style={styles.desc}>{s.description}</Text> : null}
              </View>
              <StatusBadge status={s.isActive ? 'active' : 'inactive'} />
            </View>
            <View style={styles.actions}>
              <Pressable onPress={() => edit(s)} style={styles.actionBtn}><Ionicons name="create-outline" size={16} color={colors.primary} /><Text style={styles.actionText}>{t('edit')}</Text></Pressable>
              <Pressable onPress={() => void toggleActive(s)} style={styles.actionBtn}><Ionicons name={s.isActive ? 'pause-circle-outline' : 'play-circle-outline'} size={16} color={colors.warning} /><Text style={styles.actionText}>{s.isActive ? t('deactivate') : t('activate')}</Text></Pressable>
              <Pressable onPress={() => remove(s)} style={styles.actionBtn}><Ionicons name="trash-outline" size={16} color={colors.danger} /><Text style={[styles.actionText, { color: colors.danger }]}>{t('delete')}</Text></Pressable>
            </View>
          </Card>
        ))}
        {services.length === 0 ? <Text style={styles.empty}>{t('noServices')}</Text> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  card: { padding: spacing.lg, marginTop: spacing.md },
  inactive: { opacity: 0.55 },
  formTitle: { color: colors.text, fontSize: typography.h3, fontWeight: '800', marginBottom: spacing.sm },
  label: { color: colors.muted, fontSize: typography.small, fontWeight: '700', marginBottom: spacing.xs },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.sm },
  error: { color: colors.danger, fontSize: typography.small, marginTop: spacing.sm },
  rowBetween: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  name: { color: colors.text, fontSize: typography.body, fontWeight: '800' },
  meta: { color: colors.primary, fontSize: typography.tiny, fontWeight: '700', marginTop: 2 },
  desc: { color: colors.muted, fontSize: typography.small, marginTop: spacing.xs },
  actions: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.md },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  actionText: { color: colors.primary, fontSize: typography.small, fontWeight: '700' },
  empty: { color: colors.muted, textAlign: 'center', marginTop: spacing.xl },
});
