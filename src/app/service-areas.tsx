import { Ionicons } from '@expo/vector-icons';
import { Redirect, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Slider from '@react-native-community/slider';

import { Card } from '@/components/Brand';
import { AppScreen, Button, Header, Input, OptionSelect, StatusBadge } from '@/components/Controls';
import { MapPreview } from '@/components/MapPreview';
import { indianCities, indianStates } from '@/constants/data';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { detectCurrentLocation, searchLocations } from '@/services/location';
import { locationApi } from '@/services/api/locationApi';
import type { LocationSelection, ServiceArea } from '@/types';
import { appAlert } from '@/utils/dialog';

export default function ServiceAreasScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { vendor, hydrated, user, addServiceArea, updateServiceArea, deleteServiceArea } = useApp();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ label: '', city: '', state: '', locality: '', pincode: '', country: 'India', radiusKm: 5 });
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<LocationSelection[]>([]);
  const [coordinates, setCoordinates] = useState<LocationSelection['coordinates']>(undefined);
  const [detecting, setDetecting] = useState(false);

  const areas = useMemo(() => vendor?.serviceAreas ?? [], [vendor?.serviceAreas]);
  const editingArea = areas.find((area) => area.id === editingId);

  const mapMarkers = useMemo(() => areas.filter((area) => area.coordinates).map((area) => ({ id: area.id, title: area.label, coordinates: area.coordinates! })), [areas]);
  const mapCircles = useMemo(() => areas.filter((area) => area.coordinates).map((area) => ({ id: area.id, center: area.coordinates!, radiusMeters: area.radiusKm * 1000, color: 'rgba(22,78,140,0.14)' })), [areas]);

  const update = (patch: Partial<typeof form>) => setForm((current) => ({ ...current, ...patch }));

  const detect = async () => {
    setDetecting(true);
    const location = await detectCurrentLocation();
    setDetecting(false);
    if (!location) return;
    setCoordinates(location.coordinates);
    setForm((current) => ({ ...current, label: location.label, city: location.city, state: location.state, locality: location.locality, pincode: location.pincode, country: location.country }));
    setQuery(location.label);
  };

  const search = async () => {
    if (query.trim().length < 3) return;
    const places = await searchLocations(query);
    setResults(places);
  };

  const chooseResult = (location: LocationSelection) => {
    setCoordinates(location.coordinates);
    setForm((current) => ({ ...current, label: location.label, city: location.city, state: location.state, locality: location.locality, pincode: location.pincode, country: location.country }));
    setResults([]);
    setQuery(location.label);
  };

  const startEdit = (area: ServiceArea) => {
    setEditingId(area.id);
    setCoordinates(area.coordinates);
    setForm({ label: area.label, city: area.city, state: area.state, locality: area.locality, pincode: area.pincode, country: area.country, radiusKm: area.radiusKm });
    setQuery(area.label);
  };

  const resetForm = () => {
    setEditingId(null);
    setCoordinates(undefined);
    setQuery('');
    setResults([]);
    setForm({ label: '', city: '', state: '', locality: '', pincode: '', country: 'India', radiusKm: 5 });
  };

  const valid = form.city.trim().length > 1 && form.state.trim().length > 1 && /^\d{6}$/.test(form.pincode) && form.radiusKm > 0;

  const syncAreas = (list: ServiceArea[]) => {
    void locationApi.updateServiceAreas(list).catch(() => {
      // Areas remain persisted locally when the backend is unreachable.
    });
  };

  const save = () => {
    if (!valid) {
      appAlert(t('error'), t('required'));
      return;
    }
    const area: ServiceArea = {
      id: editingId ?? `area_${Date.now()}`,
      label: form.label || `${form.locality || form.city}, ${form.state}`,
      city: form.city,
      state: form.state,
      locality: form.locality || form.city,
      pincode: form.pincode,
      country: form.country,
      coordinates,
      source: coordinates ? 'gps' : 'manual',
      radiusKm: form.radiusKm,
      isPrimary: editingArea?.isPrimary ?? areas.length === 0,
    };
    if (editingId) {
      updateServiceArea(editingId, area);
      syncAreas(areas.map((item) => (item.id === editingId ? { ...area, id: editingId } : item)));
    } else {
      addServiceArea(area);
      syncAreas([...areas, { ...area, isPrimary: areas.length === 0 }]);
    }
    resetForm();
  };

  const remove = (id: string) => {
    appAlert(t('deleteArea'), t('confirmDeleteArea'), [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('delete'),
        style: 'destructive',
        onPress: () => {
          deleteServiceArea(id);
          syncAreas(areas.filter((item) => item.id !== id));
          if (editingId === id) resetForm();
        },
      },
    ]);
  };

  if (hydrated && !user) return <Redirect href="/welcome" />;

  return (
    <AppScreen header={<Header title={t('serviceAreas')} subtitle={t('servicesHelp')} />}>
      {areas.length > 0 ? <MapPreview coordinates={coordinates ?? areas.find((area) => area.coordinates)?.coordinates} markers={mapMarkers} circles={mapCircles} height={210} /> : null}

      <Card style={styles.formCard}>
        <Text style={styles.formTitle}>{editingId ? t('editArea') : t('addServiceArea')}</Text>
        <Button title={detecting ? t('loading') : t('detectLocation')} variant="secondary" icon="navigate" onPress={() => void detect()} loading={detecting} style={styles.detectButton} />
        <View style={styles.searchRow}>
          <View style={{ flex: 1 }}><Input value={query} onChangeText={setQuery} placeholder={t('locationSearchPlaceholder')} returnKeyType="search" onSubmitEditing={() => void search()} /></View>
          <Pressable onPress={() => void search()} style={styles.searchButton}><Ionicons name="search" size={20} color={colors.white} /></Pressable>
        </View>
        {results.map((result) => (
          <Pressable key={result.id} onPress={() => chooseResult(result)} style={styles.resultRow}>
            <Ionicons name="location" size={16} color={colors.primary} />
            <Text style={styles.resultText}>{result.label}</Text>
          </Pressable>
        ))}
        <Input label={t('locality')} value={form.locality} onChangeText={(value) => update({ locality: value })} />
        <OptionSelect label={t('city')} value={form.city || undefined} options={indianCities} onSelect={(value) => update({ city: value })} />
        <OptionSelect label={t('state')} value={form.state || undefined} options={indianStates} onSelect={(value) => update({ state: value })} />
        <Input label={t('pincode')} value={form.pincode} onChangeText={(value) => update({ pincode: value.replace(/\D/g, '').slice(0, 6) })} keyboardType="number-pad" maxLength={6} />
        <View style={styles.radiusWrap}>
          <View style={styles.radiusHeader}>
            <Text style={styles.radiusLabel}>{t('serviceRadius')}</Text>
            <Text style={styles.radiusValue}>{t('radiusKm', { value: form.radiusKm })}</Text>
          </View>
          <Slider minimumValue={1} maximumValue={50} step={1} value={form.radiusKm} onValueChange={(value) => update({ radiusKm: Math.round(value) })} minimumTrackTintColor={colors.primary} maximumTrackTintColor={colors.primarySoft} thumbTintColor={colors.primary} />
        </View>
        <View style={styles.formActions}>
          {editingId ? <Button title={t('cancel')} variant="outline" onPress={resetForm} style={styles.cancelButton} /> : null}
          <Button title={editingId ? t('update') : t('add')} onPress={save} icon={editingId ? 'checkmark' : 'add'} />
        </View>
      </Card>

      {areas.length === 0 ? (
        <Card><Text style={styles.empty}>{t('noServiceAreas')}</Text></Card>
      ) : (
        areas.map((area) => (
          <Card key={area.id} style={styles.areaCard}>
            <View style={styles.areaTop}>
              <View style={[styles.areaIcon, area.isPrimary && { backgroundColor: colors.successSoft }]}>
                <Ionicons name={area.isPrimary ? 'star' : 'location'} size={18} color={area.isPrimary ? colors.success : colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.areaTitle}>{area.label}</Text>
                <Text style={styles.areaSubtitle}>{area.locality}, {area.city} • {area.pincode} • {t('radiusKm', { value: area.radiusKm })}</Text>
              </View>
              {area.isPrimary ? <StatusBadge status={t('primaryArea')} /> : null}
            </View>
            <View style={styles.areaActions}>
              <Pressable onPress={() => startEdit(area)} style={styles.areaAction}><Ionicons name="create-outline" size={18} color={colors.primary} /><Text style={styles.areaActionText}>{t('edit')}</Text></Pressable>
              <Pressable onPress={() => remove(area.id)} style={styles.areaAction}><Ionicons name="trash-outline" size={18} color={colors.danger} /><Text style={[styles.areaActionText, { color: colors.danger }]}>{t('delete')}</Text></Pressable>
            </View>
          </Card>
        ))
      )}
      <Button title={t('saveServiceAreas')} onPress={() => { syncAreas(areas); router.back(); }} icon="checkmark" />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  formCard: { marginBottom: spacing.lg },
  formTitle: { color: colors.text, fontSize: typography.h3, fontWeight: '900', marginBottom: spacing.md },
  detectButton: { marginBottom: spacing.md },
  searchRow: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  searchButton: { width: 52, height: 52, borderRadius: radius.md, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.lg },
  resultRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
  resultText: { color: colors.text, fontSize: typography.small, fontWeight: '700', flex: 1 },
  radiusWrap: { marginBottom: spacing.lg },
  radiusHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.sm },
  radiusLabel: { color: colors.text, fontSize: typography.small, fontWeight: '800' },
  radiusValue: { color: colors.primary, fontSize: typography.small, fontWeight: '900' },
  formActions: { flexDirection: 'row', gap: spacing.md },
  cancelButton: { flex: 0.35 },
  empty: { color: colors.muted, textAlign: 'center', fontWeight: '700' },
  areaCard: { marginBottom: spacing.md },
  areaTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  areaIcon: { width: 42, height: 42, borderRadius: radius.md, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  areaTitle: { color: colors.text, fontSize: typography.body, fontWeight: '900' },
  areaSubtitle: { color: colors.muted, fontSize: typography.small, marginTop: 2 },
  areaActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.xl, marginTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.md },
  areaAction: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  areaActionText: { color: colors.primary, fontSize: typography.small, fontWeight: '800' },
});
