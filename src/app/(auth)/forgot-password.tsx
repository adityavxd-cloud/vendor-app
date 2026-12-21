import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card } from '@/components/Brand';
import { AppScreen, Button, Header, Input } from '@/components/Controls';
import { colors, spacing, typography } from '@/constants/theme';
import { authApi } from '@/services/api/authApi';
import { validEmail } from '@/utils/validation';

export default function ForgotPasswordScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async () => {
    const result = validEmail(email);
    if (result !== true) {
      setError(t(result));
      return;
    }
    setLoading(true);
    const response = await authApi.forgotPassword(email);
    setLoading(false);
    if (response.success) {
      setSent(true);
    } else {
      setError(response.message ?? t('error'));
    }
  };

  return (
    <AppScreen header={<Header title={t('resetPassword')} subtitle={t('forgotPassword')} />}>
      <Card style={styles.card}>
        <Text style={styles.title}>{t('resetPassword')}</Text>
        <Text style={styles.subtitle}>{t('enterEmailToContinue')}</Text>
        <Input label={t('emailAddress')} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder="vendor@example.com" error={error} />
        {sent ? <Text style={styles.success}>{t('passwordResetSent')}</Text> : null}
        <Button title={sent ? t('done') : t('sendOtp')} onPress={() => void submit()} loading={loading} disabled={sent} />
        <Button title={t('back')} variant="ghost" onPress={() => router.back()} style={styles.back} />
      </Card>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: spacing.xl },
  title: { color: colors.text, fontSize: typography.h2, fontWeight: '900' },
  subtitle: { color: colors.muted, fontSize: typography.small, marginTop: 4, marginBottom: spacing.xl },
  success: { color: colors.success, fontWeight: '800', marginBottom: spacing.md },
  back: { marginTop: spacing.sm },
});
