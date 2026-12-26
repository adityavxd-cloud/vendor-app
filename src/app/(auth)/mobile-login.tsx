import { LinearGradient } from 'expo-linear-gradient';
import { Link, Redirect, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card, CircularLogo } from '@/components/Brand';
import { Button, Input } from '@/components/Controls';
import { colors, spacing, typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { authApi } from '@/services/api/authApi';
import { validMobile } from '@/utils/validation';

export default function MobileLoginScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { hydrated, user } = useApp();
  const [mobile, setMobile] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    const check = validMobile(mobile);
    if (check !== true) { setError(t(check)); return; }
    setLoading(true);
    setError('');
    const result = await authApi.loginOtp(mobile);
    setLoading(false);
    if (!result.success || !result.data?.challengeId) {
      setError(result.message ?? t('error'));
      return;
    }
    router.push({
      pathname: '/otp',
      params: {
        mode: 'login-otp',
        challengeId: result.data.challengeId,
        identifier: result.data.maskedMobile ?? mobile,
        maskedEmail: result.data.maskedMobile ?? '',
        devOtp: result.data.devOtp ?? '',
      },
    });
  };

  if (hydrated && user) return <Redirect href={user.role === 'employee' ? '/employee-home' : user.role === 'admin' ? '/admin' : '/home'} />;

  return (
    <SafeAreaView style={styles.safe}>
      <LinearGradient colors={['#040C18', '#0A2540', '#164E8C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={styles.content}>
        <View style={styles.brandRow}><CircularLogo size={72} /></View>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <Card style={styles.card}>
            <Text style={styles.title}>{t('mobileLoginTitle')}</Text>
            <Text style={styles.subtitle}>{t('mobileLoginSubtitle')}</Text>
            <Input label={t('mobileNumber')} value={mobile} onChangeText={(v) => setMobile(v.replace(/\D/g, '').slice(0, 10))} keyboardType="phone-pad" maxLength={10} placeholder="9876543210" error={error} />
            <Button title={t('sendOtp')} onPress={() => void submit()} loading={loading} icon="keypad" />
          </Card>
          <View style={styles.footer}>
            <Text style={styles.footerText}>{t('newEmployee')}</Text>
            <Link href={'/employee-register' as never} asChild><Pressable style={{ marginLeft: 6 }}><Text style={styles.footerLink}>{t('registerHere')}</Text></Pressable></Link>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { flex: 1, padding: spacing.xl },
  brandRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: spacing.xl },
  scrollContent: { flexGrow: 1, justifyContent: 'center' },
  card: { padding: spacing.xl },
  title: { color: colors.text, fontSize: typography.h1, fontWeight: '900' },
  subtitle: { color: colors.muted, fontSize: typography.small, marginTop: 4, marginBottom: spacing.lg },
  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: spacing.xl },
  footerText: { color: 'rgba(255,255,255,0.78)', fontSize: typography.small },
  footerLink: { color: colors.white, fontWeight: '900', fontSize: typography.small, textDecorationLine: 'underline' },
});
