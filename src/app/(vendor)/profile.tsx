import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card, ListRow } from '@/components/Brand';
import { AppScreen, Button, Header, ProgressBar, StatusBadge } from '@/components/Controls';
import { InfoPill, LogoHeader, ProgressStat, SectionCard } from '@/components/Cards';
import { colors, spacing, typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { maskAccount, maskAadhaar, maskPan } from '@/utils/validation';
import { appAlert } from '@/utils/dialog';

export default function ProfileScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { vendor, user, logoutUser, selectedLanguage } = useApp();

  const logout = () => {
    appAlert(t('logoutConfirm'), t('logoutMessage'), [
      { text: t('cancel'), style: 'cancel' },
      { text: t('logout'), style: 'destructive', onPress: () => void logoutUser().then(() => router.replace('/welcome')) },
    ]);
  };

  return (
    <AppScreen header={<Header title={t('profile')} subtitle={t('vendorProfile')} />}>
      <LogoHeader name={vendor?.fullName || user?.name || 'Demo Vendor'} subtitle={user?.email || user?.mobile || 'vendor@swiftsecretary.app'} />
      {!vendor ? (
        <Card style={styles.completeCard}>
          <Text style={styles.completeTitle}>{t('completeProfile')}</Text>
          <Text style={styles.completeSubtitle}>{t('profileCompletionCard')}</Text>
          <Button title={t('completeProfile')} onPress={() => router.push('/vendor-registration')} />
        </Card>
      ) : (
        <>
          <SectionCard title={t('profileCompletion')} subtitle={`${vendor.profileCompletion}%`}>
            <ProgressBar value={vendor.profileCompletion} />
          </SectionCard>
          <SectionCard title={t('verificationStatus')} right={<StatusBadge status={t(vendor.verificationStatus === 'verified' ? 'verified' : vendor.verificationStatus === 'pending' ? 'pendingVerification' : 'rejectedVerification')} />}>
            <ProgressStat label={t('accountVerificationCard')} value={vendor.verificationStatus === 'verified' ? 100 : vendor.verificationStatus === 'pending' ? 60 : 20} icon="shield-checkmark" />
          </SectionCard>
          <SectionCard title={t('personalInformation')}>
            <InfoPill icon="person" label={t('fullName')} value={vendor.fullName || '—'} />
            <InfoPill icon="call" label={t('mobileNumber')} value={vendor.mobileNumber || '—'} />
            <InfoPill icon="mail" label={t('emailAddress')} value={vendor.emailAddress || '—'} />
            <InfoPill icon="business" label={t('city')} value={`${vendor.city}, ${vendor.state} • ${vendor.pincode}`} />
          </SectionCard>
          <SectionCard title={t('identityVerification')}>
            <InfoPill icon="card" label={t('panNumber')} value={maskPan(vendor.panNumber) || '—'} />
            <InfoPill icon="finger-print" label={t('aadhaarNumber')} value={maskAadhaar(vendor.aadhaarNumber) || '—'} />
          </SectionCard>
          <SectionCard title={t('bankInformation')}>
            <InfoPill icon="wallet" label={t('accountHolderName')} value={vendor.accountHolderName || '—'} />
            <InfoPill icon="business" label={t('bankAccountNumber')} value={maskAccount(vendor.accountNumber) || '—'} />
            <InfoPill icon="keypad" label={t('ifscCode')} value={vendor.ifscCode.toUpperCase() || '—'} />
          </SectionCard>
        </>
      )}
      <SectionCard title={t('profileMenu')}>
        <ListRow icon="create" title={t('editProfile')} subtitle={t('vendorProfile')} onPress={() => router.push('/vendor-registration')} />
        <ListRow icon="location" title={t('serviceAreas')} subtitle={t('serviceAreas')} onPress={() => router.push('/service-areas')} />
        <ListRow icon="navigate" title={t('locationTracking')} subtitle={t('locationSharingNotice')} onPress={() => router.push('/location-tracking')} />
        <ListRow icon="notifications" title={t('notifications')} onPress={() => router.push('/notifications')} />
        <ListRow icon="language" title={t('changeLanguage')} subtitle={selectedLanguage.toUpperCase()} onPress={() => router.push({ pathname: '/language', params: { returnTo: 'profile' } })} />
        <ListRow icon="log-out" title={t('logout')} danger onPress={logout} />
      </SectionCard>
      <Text style={styles.demo}>{t('demoNotice')}</Text>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  completeCard: { marginBottom: spacing.lg },
  completeTitle: { color: colors.text, fontSize: typography.h3, fontWeight: '900' },
  completeSubtitle: { color: colors.muted, fontSize: typography.small, marginTop: 4, marginBottom: spacing.md },
  demo: { color: colors.muted, fontSize: typography.tiny, textAlign: 'center', marginTop: spacing.sm, marginBottom: spacing.xl },
});
