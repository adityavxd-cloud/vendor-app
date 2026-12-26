import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Link, Redirect, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card, CircularLogo } from '@/components/Brand';
import { Button, Input, PasswordInput } from '@/components/Controls';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { authApi } from '@/services/api/authApi';
import { createDemoUser, getDemoRole } from '@/services/api/demoAuth';
import { validEmail, validMobile, validPassword } from '@/utils/validation';

type AuthMode = 'mobile' | 'email';

export default function LoginScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { hydrated, user, loginUser } = useApp();
  const [mode, setMode] = useState<AuthMode>('mobile');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const next: Record<string, string> = {};
    if (mode === 'mobile') {
      const result = validMobile(identifier);
      if (result !== true) next.identifier = t(result);
    } else {
      const result = validEmail(identifier);
      if (result !== true) next.identifier = t(result);
    }
    const passwordResult = validPassword(password);
    if (passwordResult !== true) next.password = t(passwordResult);
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async () => {
    if (!validate()) return;
    setLoading(true);
    const result = await authApi.login({ mobile: mode === 'mobile' ? identifier : undefined, email: mode === 'email' ? identifier : undefined, password });
    setLoading(false);
    if (!result.success) {
      // Backend unreachable → demo login so the app remains usable offline.
      if (result.code === 'NETWORK_ERROR') {
        const role = await getDemoRole(identifier);
        await loginUser(createDemoUser(identifier, undefined, role));
        router.replace((role === 'employee' ? '/employee-home' : '/home') as never);
        return;
      }
      setErrors({ form: result.message ?? t('invalidCredentials') });
      return;
    }
    if (!result.data?.challengeId) {
      setErrors({ form: result.message ?? t('invalidCredentials') });
      return;
    }
    // Step 2 complete — backend emailed a 6-digit OTP. No session yet.
    router.push({
      pathname: '/otp',
      params: {
        mode: 'login-otp',
        challengeId: result.data.challengeId,
        identifier: result.data.maskedEmail ?? identifier,
        maskedEmail: result.data.maskedEmail ?? '',
        devOtp: result.data.devOtp ?? '',
      },
    });
  };

  if (hydrated && user) return <Redirect href={user.role === 'employee' ? '/employee-home' : user.role === 'admin' ? '/admin' : '/home'} />;

  return (
    <SafeAreaView style={styles.safe}>
      <LinearGradient colors={['#040C18', '#0A2540', '#164E8C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={styles.content}>
        <View style={styles.brandRow}>
          <CircularLogo size={72} />
        </View>
        <Card style={styles.card}>
          <Text style={styles.title}>{t('welcomeBack')}</Text>
          <Text style={styles.subtitle}>{t('loginSubtitle')}</Text>
          <View style={styles.tabs}>
            {(['mobile', 'email'] as AuthMode[]).map((item) => (
              <Pressable key={item} onPress={() => { setMode(item); setErrors({}); }} style={[styles.tab, mode === item && styles.tabActive]}>
                <Ionicons name={item === 'mobile' ? 'call' : 'mail'} size={16} color={mode === item ? colors.white : colors.primary} />
                <Text style={[styles.tabText, mode === item && styles.tabTextActive]}>{item === 'mobile' ? t('useMobile') : t('useEmail')}</Text>
              </Pressable>
            ))}
          </View>
          <Input label={mode === 'mobile' ? t('mobileNumber') : t('emailAddress')} value={identifier} onChangeText={setIdentifier} keyboardType={mode === 'mobile' ? 'phone-pad' : 'email-address'} autoCapitalize="none" placeholder={mode === 'mobile' ? '9876543210' : 'vendor@example.com'} error={errors.identifier} />
          <PasswordInput label={t('password')} value={password} onChangeText={setPassword} placeholder="••••••••" error={errors.password} />
          {errors.form ? <Text style={styles.formError}>{errors.form}</Text> : null}
          <View style={styles.forgotRow}>
            <Link href="/forgot-password" asChild><Pressable><Text style={styles.link}>{t('forgotPassword')}</Text></Pressable></Link>
          </View>
          <Button title={t('login')} onPress={() => void submit()} loading={loading} icon="log-in" />
          <Text style={styles.note}>{t('secureLoginNote')}</Text>
          <Pressable onPress={() => router.push('/mobile-login' as never)} style={styles.otpButton}>
            <Text style={styles.link}>{t('mobileOtpLogin')}</Text>
          </Pressable>
        </Card>
        <View style={styles.footer}>
          <Text style={styles.footerText}>{t('dontHaveAccount')} </Text>
          <Link href="/signup" asChild><Pressable><Text style={styles.footerLink}>{t('createAccount')}</Text></Pressable></Link>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { flex: 1, padding: spacing.xl, justifyContent: 'center' },
  brandRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: spacing.xl },
  brandName: { color: colors.white, marginLeft: spacing.md },
  card: { padding: spacing.xl },
  title: { color: colors.text, fontSize: typography.h1, fontWeight: '900' },
  subtitle: { color: colors.muted, fontSize: typography.small, marginTop: 4, marginBottom: spacing.lg },
  tabs: { flexDirection: 'row', backgroundColor: colors.primarySoft, borderRadius: radius.pill, padding: 4, marginBottom: spacing.lg },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: radius.pill },
  tabActive: { backgroundColor: colors.primary },
  tabText: { color: colors.primary, fontWeight: '800', fontSize: typography.small },
  tabTextActive: { color: colors.white },
  forgotRow: { alignItems: 'flex-end', marginBottom: spacing.md, marginTop: -spacing.sm },
  link: { color: colors.primary, fontWeight: '800', fontSize: typography.small },
  formError: { color: colors.danger, fontSize: typography.small, fontWeight: '700', marginBottom: spacing.md },
  otpButton: { marginTop: spacing.sm },
  note: { color: colors.muted, fontSize: typography.tiny, textAlign: 'center', marginTop: spacing.md },
  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: spacing.xl },
  footerText: { color: 'rgba(255,255,255,0.78)', fontSize: typography.small },
  footerLink: { color: colors.white, fontWeight: '900', fontSize: typography.small, marginLeft: 6, textDecorationLine: 'underline' },
});
