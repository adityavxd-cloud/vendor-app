import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card } from '@/components/Brand';
import { AppScreen, Button, Header, Input, OptionSelect, type TextInputRef } from '@/components/Controls';
import { MapPreview } from '@/components/MapPreview';
import { indianCities, indianStates } from '@/constants/data';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { detectCurrentLocation, searchLocations } from '@/services/location';
import type { LocationSelection } from '@/types';

export default function LocationScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { selectedLocation, completeLocationSelection } = useApp();
  const searchInputRef = useRef<TextInputRef>(null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<LocationSelection[]>([]);
  const [selected, setSelected] = useState<LocationSelection | undefined>(selectedLocation);
  const [form, setForm] = useState({ city: selectedLocation?.city ?? '', state: selectedLocation?.state ?? '', locality: selectedLocation?.locality ?? '', pincode: selectedLocation?.pincode ?? '', country: selectedLocation?.country ?? 'India' });
  const [detecting, setDetecting] = useState(false);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');

  const update = (key: keyof typeof form, value: string) => setForm((current) => ({ ...current, [key]: value }));

  const detect = async () => {
    setDetecting(true);
    setError('');
    try {
      const location = await detectCurrentLocation();
      if (!location) {
        setError(t('locationPermissionDenied'));
        return;
      }
      setSelected(location);
      setForm({ city: location.city, state: location.state, locality: location.locality, pincode: location.pincode, country: location.country });
      setResults([]);
    } catch {
      setError(t('locationPermissionDenied'));
    } finally {
      setDetecting(false);
    }
  };

  const search = async () => {
    if (query.trim().length < 3) return;
    setSearching(true);
    setError('');
    const places = await searchLocations(query);
    setResults(places);
    if (places.length === 0) setError(t('enterValid'));
    setSearching(false);
  };

  const chooseResult = (location: LocationSelection) => {
    setSelected(location);
    setForm({ city: location.city, state: location.state, locality: location.locality, pincode: location.pincode, country: location.country });
    setResults([]);
    setQuery(location.label);
  };

  const buildManualLocation = (): LocationSelection => ({
    id: `manual_${Date.now()}`,
    label: `${form.locality || form.city}, ${form.state}`,
    city: form.city,
    state: form.state,
    locality: form.locality,
    pincode: form.pincode,
    country: form.country,
    coordinates: selected?.coordinates,
    source: 'manual',
  });

  const canConfirm = form.city.trim().length > 1 && form.state.trim().length > 1 && /^\d{6}$/.test(form.pincode);

  const confirm = () => {
    if (!canConfirm) {
      setError(t('required'));
      return;
    }
    const location = buildManualLocation();
    completeLocationSelection(location);
    router.push('/language');
  };

  return (
    <AppScreen header={<Header title={t('chooseLocationTitle')} subtitle={t('chooseLocationSubtitle')} showBack={false} />}>
      <View style={styles.optionsRow}>
        <Pressable onPress={() => void detect()} disabled={detecting} style={({ pressed }) => [styles.optionCard, pressed && styles.optionCardPressed, detecting && styles.optionCardDisabled]}>
          <View style={styles.optionIcon}><Ionicons name="navigate" size={22} color={colors.white} /></View>
          <Text style={styles.optionTitle}>{t('useCurrentLocation')}</Text>
          <Text style={styles.optionSubtitle}>{detecting ? t('loading') : t('detectLocation')}</Text>
        </Pressable>
        <Pressable onPress={() => searchInputRef.current?.focus()} style={({ pressed }) => [styles.optionCard, pressed && styles.optionCardPressed]}>
          <View style={[styles.optionIcon, styles.optionIconAlt]}><Ionicons name="search" size={22} color={colors.primary} /></View>
          <Text style={styles.optionTitle}>{t('manualEntry')}</Text>
          <Text style={styles.optionSubtitle}>{t('searchLocation')}</Text>
        </Pressable>
      </View>

      {selected ? (
        <Card style={styles.selectedCard}>
          <Ionicons name="location" size={20} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={styles.selectedTitle}>{selected.label}</Text>
            <Text style={styles.selectedSubtitle}>{selected.locality}, {selected.city} • {selected.pincode}</Text>
          </View>
          <Ionicons name="checkmark-circle" size={20} color={colors.success} />
        </Card>
      ) : null}

      <View style={styles.searchRow}>
        <Input ref={searchInputRef} value={query} onChangeText={setQuery} placeholder={t('locationSearchPlaceholder')} returnKeyType="search" onSubmitEditing={() => void search()} />
        <Pressable onPress={() => void search()} style={styles.searchButton} disabled={searching}>
          <Ionicons name="search" size={20} color={colors.white} />
        </Pressable>
      </View>
      {searching ? <Text style={styles.helper}>{t('loading')}</Text> : null}

      {results.length > 0 ? (
        <Card style={styles.resultsCard}>
          {results.map((result) => (
            <Pressable key={result.id} onPress={() => chooseResult(result)} style={styles.resultRow}>
              <Ionicons name="location" size={18} color={colors.primary} />
              <View style={{ flex: 1 }}>
                <Text style={styles.resultTitle}>{result.label}</Text>
                <Text style={styles.resultSubtitle}>{result.locality}, {result.city}, {result.pincode}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.muted} />
            </Pressable>
          ))}
        </Card>
      ) : null}

      {selected?.coordinates ? <MapPreview coordinates={selected.coordinates} markers={[{ id: selected.id, title: selected.label, coordinates: selected.coordinates }]} height={190} /> : null}

      <Text style={styles.sectionTitle}>{t('locationDetails')}</Text>
      <OptionSelect label={t('city')} value={form.city || undefined} options={indianCities} onSelect={(value) => update('city', value)} placeholder={t('city')} />
      <OptionSelect label={t('state')} value={form.state || undefined} options={indianStates} onSelect={(value) => update('state', value)} placeholder={t('state')} />
      <Input label={t('locality')} value={form.locality} onChangeText={(value) => update('locality', value)} placeholder={t('locality')} />
      <Input label={t('pincode')} value={form.pincode} onChangeText={(value) => update('pincode', value.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" maxLength={6} placeholder="400001" />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Button title={t('confirmLocation')} onPress={confirm} disabled={!canConfirm} icon="checkmark" />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  optionsRow: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.lg },
  optionCard: { flex: 1, backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.md, alignItems: 'flex-start' },
  optionCardPressed: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  optionCardDisabled: { opacity: 0.6 },
  optionIcon: { width: 42, height: 42, borderRadius: radius.md, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm },
  optionIconAlt: { backgroundColor: colors.primarySoft },
  optionTitle: { color: colors.text, fontSize: typography.body, fontWeight: '800' },
  optionSubtitle: { color: colors.muted, fontSize: typography.tiny, marginTop: 2 },
  selectedCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.lg },
  selectedTitle: { color: colors.text, fontSize: typography.body, fontWeight: '800' },
  selectedSubtitle: { color: colors.muted, fontSize: typography.small, marginTop: 2 },
  searchRow: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  searchButton: { width: 52, height: 52, borderRadius: radius.md, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.lg },
  helper: { color: colors.muted, fontSize: typography.small, marginBottom: spacing.sm },
  resultsCard: { paddingVertical: spacing.sm, marginBottom: spacing.lg },
  resultRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  resultTitle: { color: colors.text, fontSize: typography.body, fontWeight: '800' },
  resultSubtitle: { color: colors.muted, fontSize: typography.small, marginTop: 2 },
  sectionTitle: { color: colors.text, fontSize: typography.h3, fontWeight: '900', marginBottom: spacing.md, marginTop: spacing.sm },
  error: { color: colors.danger, fontSize: typography.small, marginBottom: spacing.md, fontWeight: '700' },
});
