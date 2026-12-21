import { Ionicons } from '@expo/vector-icons';
import { Redirect } from 'expo-router';
import React, { useState } from 'react';
import { Alert, StyleSheet, Switch, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card } from '@/components/Brand';
import { AppScreen, Button, Header, StatusBadge } from '@/components/Controls';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { getDeviceLocation } from '@/services/location';
import { locationApi } from '@/services/api/locationApi';

export default function LocationTrackingScreen() {
  const { t } = useTranslation();
  const { hydrated, user, isOnline, locationConsent, lastKnownCoordinates, lastLocationUpdate, setLocationConsent, updateLastLocation, addNotification } = useApp();
  const [updating, setUpdating] = useState(false);

  const toggleConsent = (value: boolean) => {
    if (value) {
      Alert.alert(
        t('locationTracking'),
        t('locationSharingNotice'),
        [
          { text: t('cancel'), style: 'cancel' },
          { text: t('confirm'), onPress: () => setLocationConsent(true) },
        ],
      );
      return;
    }
    setLocationConsent(false);
  };

  const updateLocation = async () => {
    setUpdating(true);
    try {
      const coordinates = await getDeviceLocation();
      if (!coordinates) {
        Alert.alert(t('error'), t('locationPermissionDenied'));
        return;
      }
      updateLastLocation(coordinates);
      await locationApi.updateCurrentLocation({ coordinates, online: isOnline, consent: locationConsent });
      addNotification({ title: t('locationTracking'), body: `${coordinates.latitude.toFixed(5)}, ${coordinates.longitude.toFixed(5)}` });
    } finally {
      setUpdating(false);
    }
  };

  if (hydrated && !user) return <Redirect href="/welcome" />;

  return (
    <AppScreen header={<Header title={t('locationTracking')} subtitle={t('locationSharingNotice')} />}>
      <Card style={styles.card}>
        <View style={styles.row}>
          <View style={styles.icon}><Ionicons name="shield-checkmark" size={24} color={colors.success} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{t('shareLocationWhileOnline')}</Text>
            <Text style={styles.subtitle}>{t('locationSharingNotice')}</Text>
          </View>
          <Switch value={locationConsent} onValueChange={toggleConsent} trackColor={{ false: colors.border, true: colors.primary }} thumbColor={colors.white} />
        </View>
      </Card>

      <Card style={styles.card}>
        <View style={styles.statusRow}>
          <View>
            <Text style={styles.label}>{t('online')}</Text>
            <Text style={styles.value}>{isOnline ? t('online') : t('offline')}</Text>
          </View>
          <StatusBadge status={isOnline ? t('online') : t('offline')} />
        </View>
        <View style={styles.divider} />
        <View style={styles.statusRow}>
          <View>
            <Text style={styles.label}>{t('locationPermission')}</Text>
            <Text style={styles.value}>{locationConsent ? t('verified') : t('pendingVerification')}</Text>
          </View>
          <Ionicons name={locationConsent ? 'checkmark-circle' : 'time-outline'} size={24} color={locationConsent ? colors.success : colors.warning} />
        </View>
        <View style={styles.divider} />
        <View style={styles.statusRow}>
          <View>
            <Text style={styles.label}>{t('coordinates')}</Text>
            <Text style={styles.value}>{lastKnownCoordinates ? `${lastKnownCoordinates.latitude.toFixed(5)}, ${lastKnownCoordinates.longitude.toFixed(5)}` : '—'}</Text>
          </View>
          <Ionicons name="location" size={24} color={colors.primary} />
        </View>
        <View style={styles.divider} />
        <View style={styles.statusRow}>
          <View>
            <Text style={styles.label}>{t('lastLocationUpdate')}</Text>
            <Text style={styles.value}>{lastLocationUpdate ? new Date(lastLocationUpdate).toLocaleString() : '—'}</Text>
          </View>
          <Ionicons name="time-outline" size={24} color={colors.muted} />
        </View>
      </Card>

      <Text style={styles.privacy}>{t('sensitiveDataNote')}</Text>
      <Button title={t('updateLocation')} onPress={() => void updateLocation()} loading={updating} icon="navigate" disabled={!locationConsent} />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  icon: { width: 48, height: 48, borderRadius: radius.md, backgroundColor: colors.successSoft, alignItems: 'center', justifyContent: 'center' },
  title: { color: colors.text, fontSize: typography.body, fontWeight: '900' },
  subtitle: { color: colors.muted, fontSize: typography.small, marginTop: 2, lineHeight: 18 },
  statusRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { color: colors.muted, fontSize: typography.tiny, fontWeight: '700' },
  value: { color: colors.text, fontSize: typography.body, fontWeight: '800', marginTop: 2 },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.md },
  privacy: { color: colors.muted, fontSize: typography.tiny, textAlign: 'center', marginBottom: spacing.md },
});
