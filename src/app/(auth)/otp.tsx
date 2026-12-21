import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card } from '@/components/Brand';
import { AppScreen, Button, Header, Input } from '@/components/Controls';
import { colors, spacing, typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { mockApi } from '@/services/api';

function param(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default function OtpScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { hydrated, user, loginUser } = useApp();
  const params = useLocalSearchParams();
  const mode = param(params.mode) ?? 'login';
  const channel = param(params.channel) ?? 'mobile';
  const identifier = param(params.identifier) ?? '';
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const maskedIdentifier = useMemo(() => {
    if (channel === 'email') return identifier.replace(/^(.{2}).*(@.*)$/, '$1***$2');
    return identifier.length === 10 ? `${identifier.slice(0, 2)}******${identifier.slice(-2)}` : identifier;
  }, [channel, identifier]);

  const verify = async () => {
    if (otp.length !== 6) {
      setError(t('required'));
      return;
    }
    setLoading(true);
    setError('');
    const verification = await mockApi.verifyMobileOtp(otp);
    if (!verification.success) {
      setLoading(false);
      setError(t('invalidCredentials'));
      return;
    }
    if (mode === 'login') {
      const login = await mockApi.login({ mobile: channel === 'mobile' ? identifier : undefined, email: channel === 'email' ? identifier : undefined, password: 'Demo@123' });
      setLoading(false);
      if (login.success && login.data) {
        await loginUser(login.data);
        router.replace('/home');
      }
      return;
    }
    if (mode === 'signup') {
      const signup = await mockApi.signup({ name: param(params.name) ?? 'Demo Vendor', mobile: param(params.identifier) ?? identifier, email: param(params.email) ?? '', password: param(params.password) ?? 'Demo@123' });
      setLoading(false);
      if (signup.success && signup.data) {
        await loginUser(signup.data);
        router.replace('/vendor-registration');
      }
      return;
    }
    setLoading(false);
    router.back();
  };

  if (hydrated && user) return <Redirect href="/home" />;

  return (
    <AppScreen header={<Header title={t('otpTitle')} subtitle={t('otpSubtitle')} />}>
      <Card style={styles.card}>
        <Text style={styles.masked}>{maskedIdentifier}</Text>
        <Text style={styles.demo}>{t('otpDemoHint')}</Text>
        <Input label="OTP" value={otp} onChangeText={(value) => setOtp(value.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" maxLength={6} placeholder="123456" error={error} />
        <Button title={t('verifyOtp')} onPress={() => void verify()} loading={loading} icon="checkmark" />
        <Button title={t('resendOtp')} variant="outline" style={styles.resend} onPress={() => router.back()} />
      </Card>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: spacing.xl },
  masked: { color: colors.text, fontSize: typography.h2, fontWeight: '900', textAlign: 'center' },
  demo: { color: colors.primary, fontSize: typography.small, fontWeight: '800', textAlign: 'center', marginTop: spacing.xs, marginBottom: spacing.xl },
  resend: { marginTop: spacing.sm },
});
