import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card } from '@/components/Brand';
import { AppScreen, Button, Header, Input } from '@/components/Controls';
import { colors, spacing, typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { authApi } from '@/services/api/authApi';

function param(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default function OtpScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { hydrated, user, loginUser } = useApp();
  const params = useLocalSearchParams();
  const mode = param(params.mode) ?? 'login-otp';
  const identifier = param(params.identifier) ?? '';
  const maskedEmail = param(params.maskedEmail) ?? identifier;
  const [challengeId, setChallengeId] = useState(param(params.challengeId) ?? '');
  const [devOtp, setDevOtp] = useState(param(params.devOtp) ?? '');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');

  const displayIdentifier = useMemo(() => {
    if (maskedEmail) return maskedEmail;
    return identifier.length === 10 ? `${identifier.slice(0, 2)}******${identifier.slice(-2)}` : identifier;
  }, [maskedEmail, identifier]);

  const verify = async () => {
    if (otp.length !== 6) {
      setError(t('required'));
      return;
    }
    setLoading(true);
    setError('');

    if (mode === 'login-otp') {
      const result = await authApi.verifyLoginOtp(challengeId, otp);
      setLoading(false);
      if (result.success && result.data) {
        await loginUser(result.data);
        const role = result.data.role;
        router.replace(role === 'employee' ? '/employee-home' : role === 'admin' ? '/admin' : '/home');
      } else {
        setError(result.message ?? t('invalidCredentials'));
      }
      return;
    }

    // Legacy identifier-based OTP verification (signup purpose only).
    const verification = await authApi.verifyOtp({
      channel: 'email',
      identifier,
      purpose: 'signup',
      otp,
    });
    setLoading(false);
    if (!verification.success || !verification.data?.verified) {
      setError(verification.message ?? t('invalidCredentials'));
      return;
    }
    router.back();
  };

  const resend = async () => {
    if (!challengeId) {
      router.back();
      return;
    }
    setResending(true);
    setError('');
    const result = await authApi.resendOtp(challengeId);
    setResending(false);
    if (result.success && result.data) {
      setChallengeId(result.data.challengeId);
      if (result.data.devOtp) setDevOtp(result.data.devOtp);
    } else {
      setError(result.message ?? t('error'));
    }
  };

  if (hydrated && user) return <Redirect href={user.role === 'employee' ? '/employee-home' : user.role === 'admin' ? '/admin' : '/home'} />;

  return (
    <AppScreen header={<Header title={t('otpTitle')} subtitle={t('otpSubtitle')} />}>
      <Card style={styles.card}>
        <Text style={styles.masked}>{displayIdentifier}</Text>
        {devOtp ? <Text style={styles.demo}>{t('otpDevCode')}: {devOtp}</Text> : null}
        <Input label="OTP" value={otp} onChangeText={(value) => setOtp(value.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" maxLength={6} placeholder="123456" error={error} />
        <Button title={t('verifyOtp')} onPress={() => void verify()} loading={loading} icon="checkmark" />
        <Button title={t('resendOtp')} variant="outline" style={styles.resend} onPress={() => void resend()} loading={resending} />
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
