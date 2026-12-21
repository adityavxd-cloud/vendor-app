import { Ionicons } from '@expo/vector-icons';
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
import { validEmail, validMobile, validPassword } from '@/utils/validation';

export default function SignupScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { hydrated, user, loginUser } = useApp();
  const [form, setForm] = useState({ name: '', mobile: '', email: '', password: '', confirmPassword: '' });
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const update = (key: keyof typeof form, value: string) => setForm((current) => ({ ...current, [key]: value }));

  const validate = (requireOtp: boolean) => {
    const next: Record<string, string> = {};
    if (form.name.trim().length < 2) next.name = t('required');
    const mobile = validMobile(form.mobile);
    if (mobile !== true) next.mobile = t(mobile);
    const email = validEmail(form.email);
    if (email !== true) next.email = t(email);
    const password = validPassword(form.password);
    if (password !== true) next.password = t(password);
    if (form.password !== form.confirmPassword) next.confirmPassword = t('passwordsDoNotMatch');
    if (!acceptedTerms) next.terms = t('termsRequired');
    if (requireOtp && otp.length !== 6) next.otp = t('required');
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submitSignup = async () => {
    setLoading(true);
    const signup = await authApi.signup({ name: form.name, mobile: form.mobile, email: form.email, password: form.password });
    setLoading(false);
    if (signup.success && signup.data) {
      await loginUser(signup.data);
      router.replace('/vendor-registration');
      return true;
    }
    setErrors({ form: signup.message ?? t('error') });
    return false;
  };

  const sendOtp = async () => {
    if (!validate(false)) return;
    setLoading(true);
    const result = await authApi.sendOtp({ channel: 'sms', identifier: form.mobile, purpose: 'signup' });
    setLoading(false);
    if (!result.success) {
      // OTP delivery is only available when a provider is configured on the
      // backend. Without it, account creation goes straight to the signup API.
      if (result.code === 'OTP_NOT_CONFIGURED') {
        await submitSignup();
        return;
      }
      setErrors({ mobile: result.message ?? t('error') });
      return;
    }
    setOtpSent(true);
  };

  const createAccount = async () => {
    if (!validate(true)) return;
    setLoading(true);
    const verification = await authApi.verifyOtp({ channel: 'sms', identifier: form.mobile, purpose: 'signup', otp });
    if (!verification.success) {
      setLoading(false);
      setErrors({ otp: verification.message ?? t('invalidCredentials') });
      return;
    }
    await submitSignup();
  };

  if (hydrated && user) return <Redirect href="/home" />;

  return (
    <SafeAreaView style={styles.safe}>
      <LinearGradient colors={['#040C18', '#0A2540', '#164E8C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={styles.content}>
        <View style={styles.brandRow}><CircularLogo size={64} /></View>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Card style={styles.card}>
            <Text style={styles.title}>{t('signupTitle')}</Text>
            <Text style={styles.subtitle}>{t('signupSubtitle')}</Text>
            <Input label={t('fullName')} value={form.name} onChangeText={(value) => update('name', value)} placeholder="Ramesh Kumar" error={errors.name} />
            <Input label={t('mobileNumber')} value={form.mobile} onChangeText={(value) => update('mobile', value.replace(/\D/g, '').slice(0, 10))} keyboardType="phone-pad" maxLength={10} placeholder="9876543210" error={errors.mobile} />
            <Input label={t('emailAddress')} value={form.email} onChangeText={(value) => update('email', value)} keyboardType="email-address" autoCapitalize="none" placeholder="vendor@example.com" error={errors.email} />
            <Input label={t('password')} value={form.password} onChangeText={(value) => update('password', value)} secureTextEntry placeholder="Minimum 8 characters" error={errors.password} />
            <Input label={t('confirmPassword')} value={form.confirmPassword} onChangeText={(value) => update('confirmPassword', value)} secureTextEntry placeholder="Repeat password" error={errors.confirmPassword} />
            <Pressable onPress={() => setAcceptedTerms((current) => !current)} style={styles.termsRow}>
              <View style={[styles.checkbox, acceptedTerms && styles.checkboxActive]}>
                {acceptedTerms ? <Ionicons name="checkmark" size={14} color={colors.white} /> : null}
              </View>
              <Text style={styles.termsText}>{t('acceptTerms')}</Text>
            </Pressable>
            {errors.terms ? <Text style={styles.error}>{errors.terms}</Text> : null}
            {errors.form ? <Text style={styles.error}>{errors.form}</Text> : null}
            {otpSent ? (
              <>
                <Input label="OTP" value={otp} onChangeText={(value) => setOtp(value.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" maxLength={6} placeholder="123456" error={errors.otp} />
                <Button title={t('createAccount')} onPress={() => void createAccount()} loading={loading} icon="checkmark" />
                <Pressable onPress={() => void sendOtp()} style={styles.resendRow}>
                  <Text style={styles.resendText}>{t('resendOtp')}</Text>
                </Pressable>
              </>
            ) : (
              <Button title={t('sendOtp')} onPress={() => void sendOtp()} loading={loading} icon="keypad" />
            )}
          </Card>
          <View style={styles.footer}>
            <Text style={styles.footerText}>{t('alreadyHaveAccount')}</Text>
            <Link href="/login" asChild><Pressable style={{ marginLeft: 6 }}><Text style={styles.footerLink}>{t('login')}</Text></Pressable></Link>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { flex: 1, padding: spacing.xl },
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1, justifyContent: 'center', paddingBottom: spacing.xl },
  brandRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: spacing.lg },
  brandName: { color: colors.white, marginLeft: spacing.md },
  card: { padding: spacing.xl },
  title: { color: colors.text, fontSize: typography.h1, fontWeight: '900' },
  subtitle: { color: colors.muted, fontSize: typography.small, marginTop: 4, marginBottom: spacing.lg },
  termsRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', marginRight: spacing.sm },
  checkboxActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  termsText: { color: colors.text, fontSize: typography.small, fontWeight: '700', flex: 1 },
  demo: { color: colors.primary, fontSize: typography.small, fontWeight: '800', textAlign: 'center', marginTop: spacing.sm },
  error: { color: colors.danger, fontSize: typography.tiny, marginBottom: spacing.sm, fontWeight: '700' },
  resendRow: { alignItems: 'center', marginTop: spacing.md },
  resendText: { color: colors.primary, fontWeight: '800', fontSize: typography.small, textDecorationLine: 'underline' },
  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: spacing.xl },
  footerText: { color: 'rgba(255,255,255,0.78)', fontSize: typography.small },
  footerLink: { color: colors.white, fontWeight: '900', fontSize: typography.small, textDecorationLine: 'underline' },
});
