import { Ionicons } from '@expo/vector-icons';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card } from '@/components/Brand';
import { Header, StatusBadge } from '@/components/Controls';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { adminApi, type AdminEmployeeDetail } from '@/services/api/adminApi';
import { API_BASE_URL } from '@/services/api/apiClient';
import { loadAuthToken } from '@/services/storage';
import { appAlert } from '@/utils/dialog';

const EMP_STATUSES = ['draft', 'pending', 'active', 'rejected', 'inactive'];

function ReviewRow({ item, kind, onReview }: { item: any; kind: 'documents' | 'verifications' | 'media'; onReview: (kind: string, id: string, status: 'approved' | 'rejected') => void }) {
  const pending = item.status === 'pending';
  return (
    <View style={styles.reviewRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.reviewTitle}>{item.type || item.questionId || item.label || '—'}</Text>
        <Text style={styles.reviewSub}>{item.originalName || item.reviewNote || ''}</Text>
      </View>
      <StatusBadge status={item.status} />
      {pending && kind !== 'verifications' ? (
        <View style={styles.reviewBtns}>
          <Pressable onPress={() => onReview(kind === 'documents' ? 'document' : 'media', item.id, 'approved')} style={[styles.reviewBtn, { backgroundColor: colors.successSoft }]}>
            <Ionicons name="checkmark" size={16} color={colors.success} />
          </Pressable>
          <Pressable onPress={() => onReview(kind === 'documents' ? 'document' : 'media', item.id, 'rejected')} style={[styles.reviewBtn, { backgroundColor: colors.dangerSoft }]}>
            <Ionicons name="close" size={16} color={colors.danger} />
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

// Play/pause button for an employee audio answer. The file endpoint requires
// the admin's Bearer token, so the source carries an Authorization header.
function AudioPlayButton({ audioId }: { audioId: string }) {
  const [source, setSource] = useState<{ uri: string; headers: Record<string, string> } | null>(null);
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const token = await loadAuthToken();
      if (cancelled || !token) return;
      setSource({ uri: `${API_BASE_URL}/employee/files/${audioId}`, headers: { Authorization: `Bearer ${token}` } });
    })();
    return () => { cancelled = true; };
  }, [audioId]);
  const player = useAudioPlayer(source ?? undefined);
  const status = useAudioPlayerStatus(player);
  if (!source) return <Ionicons name="play-circle-outline" size={26} color={colors.muted} />;
  return (
    <Pressable
      onPress={() => { if (status.playing) player.pause(); else player.play(); }}
      hitSlop={8}
      accessibilityLabel="Play audio"
    >
      <Ionicons name={status.playing ? 'pause-circle' : 'play-circle'} size={30} color={colors.primary} />
    </Pressable>
  );
}

export default function AdminEmployeeScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { hydrated, user } = useApp();
  const [data, setData] = useState<AdminEmployeeDetail | null>(null);
  const [location, setLocation] = useState<{ consent: boolean; coordinates: { latitude: number; longitude: number } | null; updatedAt: string | null } | null>(null);
  const [catalog, setCatalog] = useState<{ id: string; name: string }[]>([]);
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [servicesDirty, setServicesDirty] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    const [res, loc, sv] = await Promise.all([adminApi.getEmployee(id), adminApi.getEmployeeLocation(id), adminApi.listServices()]);
    if (res.success && res.data) {
      setData(res.data);
      setSelectedServices(((res.data.profile as any).assignedServices ?? []) as string[]);
      setServicesDirty(false);
    }
    if (loc.success && loc.data) setLocation(loc.data);
    if (sv.success && sv.data) setCatalog(sv.data.map((s) => ({ id: s.id, name: s.name })));
    setLoading(false);
  }, [id]);

  useEffect(() => {
    if (user?.role !== 'admin') return;
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [user, load]);

  if (hydrated && !user) return <Redirect href="/welcome" />;
  if (hydrated && user && user.role !== 'admin') return <Redirect href="/admin" />;

  const profile: any = data?.profile ?? {};
  const status = profile.status ?? 'draft';

  const review = async (kind: 'document' | 'media' | 'verification', itemId: string, s: 'approved' | 'rejected') => {
    const api = kind === 'document' ? adminApi.reviewDocument : kind === 'media' ? adminApi.reviewMedia : adminApi.reviewVerification;
    const res = await api(itemId, s);
    if (res.success) void load();
    else appAlert(t('error'), res.message ?? t('error'));
  };

  const setStatus = async (s: string) => {
    if (!id) return;
    const res = await adminApi.updateStatus(id, s);
    if (res.success) void load();
    else appAlert(t('error'), res.message ?? t('error'));
  };

  const saveServices = async () => {
    if (!id) return;
    const res = await adminApi.updateEmployeeServices(id, selectedServices);
    if (res.success) { setServicesDirty(false); appAlert(t('success'), t('servicesUpdated')); }
    else appAlert(t('error'), res.message ?? t('error'));
  };

  const infoRows: [string, string][] = [
    ['Name', profile.fullName || profile.user?.name || '—'],
    ['Email', profile.user?.email || '—'],
    ['Mobile', profile.user?.mobile || '—'],
    ['DOB', profile.dateOfBirth ? String(profile.dateOfBirth).slice(0, 10) : '—'],
    ['Gender', profile.gender || '—'],
    ['English', profile.englishProficiency || '—'],
    ['Categories', (profile.categories ?? []).join(', ') || '—'],
    ['Shifts', (profile.shifts ?? []).join(', ') || '—'],
    ['Locations', (profile.workLocations ?? []).join(', ') || '—'],
  ];

  return (
    <SafeAreaView style={styles.safe}>
      <LinearGradient colors={['#040C18', '#0A2540', '#164E8C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <Header title={t('employeeDetail')} subtitle={profile.fullName || profile.user?.name} />
      <ScrollView contentContainerStyle={styles.content}>
        {loading || !data ? <Text style={styles.loading}>{t('loading')}</Text> : (
          <>
            <Card style={styles.card}>
              <View style={styles.statusRow}>
                <StatusBadge status={status} />
                <Text style={styles.submitted}>{profile.submittedAt ? `Submitted ${String(profile.submittedAt).slice(0, 10)}` : ''}</Text>
              </View>
              <View style={styles.actionRow}>
                {EMP_STATUSES.map((s) => (
                  <Pressable key={s} onPress={() => void setStatus(s)} style={[styles.statusBtn, status === s && styles.statusBtnActive]}>
                    <Text style={[styles.statusBtnText, status === s && { color: colors.white }]}>{t(`empStatus_${s}`)}</Text>
                  </Pressable>
                ))}
              </View>
            </Card>

            <Card style={styles.card}>
              <Text style={styles.sectionTitle}>{t('profileDetails')}</Text>
              {infoRows.map(([k, v]) => (
                <View key={k} style={styles.infoRow}>
                  <Text style={styles.infoKey}>{k}</Text>
                  <Text style={styles.infoVal}>{v}</Text>
                </View>
              ))}
              {location ? (
                <>
                  <Text style={styles.sectionTitle}>{t('locationTracking')}</Text>
                  <View style={styles.infoRow}><Text style={styles.infoKey}>{t('locationPermission')}</Text><Text style={styles.infoVal}>{location.consent ? t('verified') : t('pendingVerification')}</Text></View>
                  <View style={styles.infoRow}><Text style={styles.infoKey}>{t('coordinates')}</Text><Text style={styles.infoVal}>{location.coordinates ? `${location.coordinates.latitude.toFixed(5)}, ${location.coordinates.longitude.toFixed(5)}` : '—'}</Text></View>
                  <View style={styles.infoRow}><Text style={styles.infoKey}>{t('lastLocationUpdate')}</Text><Text style={styles.infoVal}>{location.updatedAt ? new Date(location.updatedAt).toLocaleString() : '—'}</Text></View>
                </>
              ) : null}
              {profile.bank ? (
                <>
                  <Text style={styles.sectionTitle}>{t('bankDetails')}</Text>
                  <View style={styles.infoRow}><Text style={styles.infoKey}>Holder</Text><Text style={styles.infoVal}>{profile.bank.accountHolderName || '—'}</Text></View>
                  <View style={styles.infoRow}><Text style={styles.infoKey}>Bank</Text><Text style={styles.infoVal}>{profile.bank.bankName || '—'}</Text></View>
                  <View style={styles.infoRow}><Text style={styles.infoKey}>A/C</Text><Text style={styles.infoVal}>{profile.bank.accountNumber || '—'}</Text></View>
                  <View style={styles.infoRow}><Text style={styles.infoKey}>IFSC</Text><Text style={styles.infoVal}>{profile.bank.ifsc || '—'}</Text></View>
                  <View style={styles.infoRow}><Text style={styles.infoKey}>UPI</Text><Text style={styles.infoVal}>{profile.bank.upiId || '—'}</Text></View>
                </>
              ) : null}
            </Card>

            {catalog.length > 0 ? (
              <Card style={styles.card}>
                <Text style={styles.sectionTitle}>{t('assignedServices')}</Text>
                <View style={styles.chipWrap}>
                  {catalog.map((s) => {
                    const sel = selectedServices.includes(s.id);
                    return (
                      <Pressable key={s.id} onPress={() => { setSelectedServices((cur) => (sel ? cur.filter((x) => x !== s.id) : [...cur, s.id])); setServicesDirty(true); }} style={[styles.svcChip, sel && styles.svcChipSel]}>
                        <Text style={[styles.svcChipText, sel && { color: colors.white }]}>{s.name}</Text>
                      </Pressable>
                    );
                  })}
                </View>
                {servicesDirty ? <Pressable onPress={() => void saveServices()} style={styles.saveSvcBtn}><Text style={styles.saveSvcText}>{t('saveServices')}</Text></Pressable> : null}
              </Card>
            ) : null}

            <Card style={styles.card}>
              <Text style={styles.sectionTitle}>{t('documentsReview')} ({data.documents.length})</Text>
              {data.documents.length === 0 ? <Text style={styles.empty}>{t('noDocuments')}</Text> :
                data.documents.map((d) => <ReviewRow key={d.id} item={d} kind="documents" onReview={(k, i, s) => void review(k as any, i, s)} />)}
            </Card>

            <Card style={styles.card}>
              <Text style={styles.sectionTitle}>{t('verifications')} ({data.verifications.length})</Text>
              {data.verifications.map((v: any) => (
                <ReviewRow key={v.id} item={{ ...v, type: `${v.type} verification` }} kind="verifications" onReview={(k, i, s) => void review('verification', i, s)} />
              ))}
            </Card>

            <Card style={styles.card}>
              <Text style={styles.sectionTitle}>{t('mediaReview')} ({data.media.length})</Text>
              {data.media.length === 0 ? <Text style={styles.empty}>{t('noMedia')}</Text> :
                data.media.map((m) => <ReviewRow key={m.id} item={m} kind="media" onReview={(k, i, s) => void review(k as any, i, s)} />)}
            </Card>

            <Card style={styles.card}>
              <Text style={styles.sectionTitle}>{t('audioReview')} ({data.audio.length})</Text>
              {data.audio.length === 0 ? <Text style={styles.empty}>{t('noAudio')}</Text> :
                data.audio.map((a: any) => (
                  <View key={a.id} style={styles.reviewRow}>
                    <AudioPlayButton audioId={a.id} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.reviewTitle}>{a.section ? `${a.section} · ` : ''}{a.questionId}</Text>
                      <Text style={styles.reviewSub}>{a.transcript || `${a.durationSec ?? '?'}s`}</Text>
                    </View>
                    <StatusBadge status={a.status} />
                  </View>
                ))}
            </Card>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  loading: { color: colors.muted, textAlign: 'center', marginTop: spacing.xl },
  card: { padding: spacing.lg, marginBottom: spacing.md },
  statusRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  submitted: { color: colors.muted, fontSize: typography.tiny },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
  statusBtn: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  statusBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  statusBtnText: { color: colors.text, fontSize: typography.tiny, fontWeight: '800' },
  sectionTitle: { color: colors.text, fontSize: typography.h3, fontWeight: '800', marginTop: spacing.sm, marginBottom: spacing.xs },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  infoKey: { color: colors.muted, fontSize: typography.small, fontWeight: '700' },
  infoVal: { color: colors.text, fontSize: typography.small, fontWeight: '600', flex: 1, textAlign: 'right' },
  reviewRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border, gap: spacing.sm },
  reviewTitle: { color: colors.text, fontSize: typography.small, fontWeight: '800' },
  reviewSub: { color: colors.muted, fontSize: typography.tiny, marginTop: 2 },
  reviewBtns: { flexDirection: 'row', gap: spacing.xs },
  reviewBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  empty: { color: colors.muted, fontSize: typography.small },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  svcChip: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: 6, backgroundColor: colors.card },
  svcChipSel: { backgroundColor: colors.primary, borderColor: colors.primary },
  svcChipText: { color: colors.text, fontSize: typography.tiny, fontWeight: '700' },
  saveSvcBtn: { alignSelf: 'flex-start', backgroundColor: colors.primary, borderRadius: radius.pill, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, marginTop: spacing.md },
  saveSvcText: { color: colors.white, fontSize: typography.small, fontWeight: '800' },
});
