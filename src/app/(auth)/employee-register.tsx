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

const GENDERS = ['male', 'female', 'other', 'prefer_not_to_say'] as const;

export default function EmployeeRegisterScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { hydrated, user, loginUser } = useApp();
  const [form, setForm] = useState({ name: '', age: '', gender: '', mobile: '' });
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [challengeId, setChallengeId] = useState('');
  const [devOtp, setDevOtp] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const update = (key: keyof typeof form, value: string) => setForm((current) => ({ ...current, [key]: value }));

  const validate = (requireOtp: boolean) => {
    const next: Record<string, string> = {};
    if (form.name.trim().length < 2) next.name = t('required');
    const age = Number(form.age);
    if (!form.age || !Number.isInteger(age) || age < 16 || age > 80) next.age = t('invalidAge');
    if (!form.gender) next.gender = t('required');
    const mobile = validMobile(form.mobile);
    if (mobile !== true) next.mobile = t(mobile);
    if (requireOtp && otp.length !== 6) next.otp = t('required');
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const sendOtp = async () => {
    if (!validate(false)) return;
    setLoading(true);
    setErrors({});
    const result = await authApi.sendOtp({ channel: 'sms', identifier: form.mobile, purpose: 'signup' });
    setLoading(false);
    if (!result.success || !result.data?.challengeId) {
      setErrors({ form: result.message ?? t('error') });
      return;
    }
    setChallengeId(result.data.challengeId);
    setDevOtp(result.data.devOtp ?? '');
    setOtpSent(true);
  };

  const resendOtp = async () => {
    if (!challengeId) return;
    setLoading(true);
    setErrors({});
    const result = await authApi.resendOtp(challengeId);
    setLoading(false);
    if (result.success && result.data) {
      setChallengeId(result.data.challengeId);
      setDevOtp(result.data.devOtp ?? '');
      setOtp('');
    } else {
      setErrors({ otp: result.message ?? t('error') });
    }
  };

  const createAccount = async () => {
    if (!validate(true) || !challengeId) return;
    setLoading(true);
    setErrors({});
    const verification = await authApi.verifySignupOtp(challengeId, otp);
    if (!verification.success || !verification.data?.signupToken) {
      setLoading(false);
      setErrors({ otp: verification.message ?? t('invalidCredentials') });
      return;
    }
    const signup = await authApi.registerEmployee({
      name: form.name.trim(),
      mobile: form.mobile,
      age: Number(form.age),
      gender: form.gender,
      signupToken: verification.data.signupToken,
    });
    setLoading(false);
    if (signup.success && signup.data) {
      await loginUser(signup.data);
      router.replace('/employee-home' as never);
      return;
    }
    setErrors({ form: signup.message ?? t('error') });
  };

  if (hydrated && user) return <Redirect href={user.role === 'employee' ? '/employee-home' : user.role === 'admin' ? '/admin' : '/home'} />;

  return (
    <SafeAreaView style={styles.safe}>
      <LinearGradient colors={['#040C18', '#0A2540', '#164E8C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={styles.content}>
        <View style={styles.brandRow}><CircularLogo size={64} /></View>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Card style={styles.card}>
            <Text style={styles.title}>{t('employeeRegisterTitle')}</Text>
            <Text style={styles.subtitle}>{t('employeeRegisterSubtitle')}</Text>
            <Input label={t('fullName')} value={form.name} onChangeText={(value) => update('name', value)} placeholder="Ramesh Kumar" error={errors.name} />
            <Input label={t('age')} value={form.age} onChangeText={(value) => update('age', value.replace(/\D/g, '').slice(0, 2))} keyboardType="number-pad" maxLength={2} placeholder="25" error={errors.age} />
            <Text style={styles.label}>{t('gender')}</Text>
            <View style={styles.genderRow}>
              {GENDERS.map((g) => (
                <Pressable key={g} onPress={() => update('gender', g)} style={[styles.genderBtn, form.gender === g && styles.genderBtnActive]}>
                  <Text style={[styles.genderBtnText, form.gender === g && styles.genderBtnTextActive]}>{t(`gender_${g}`)}</Text>
                </Pressable>
              ))}
            </View>
            {errors.gender ? <Text style={styles.error}>{errors.gender}</Text> : null}
            <Input label={t('mobileNumber')} value={form.mobile} onChangeText={(value) => update('mobile', value.replace(/\D/g, '').slice(0, 10))} keyboardType="phone-pad" maxLength={10} placeholder="9876543210" error={errors.mobile} />
            {errors.form ? <Text style={styles.error}>{errors.form}</Text> : null}
            {otpSent ? (
              <>
                <Text style={styles.sentTo}>{t('otpSentToMobile', { mobile: form.mobile })}</Text>
                {devOtp ? <Text style={styles.demo}>{t('otpDevCode')}: {devOtp}</Text> : null}
                <Input label="OTP" value={otp} onChangeText={(value) => setOtp(value.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" maxLength={6} placeholder="123456" error={errors.otp} />
                <Button title={t('verifyAndLogin')} onPress={() => void createAccount()} loading={loading} icon="checkmark" />
                <Pressable onPress={() => void resendOtp()} style={styles.resendRow}>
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
  card: { padding: spacing.xl },
  title: { color: colors.text, fontSize: typography.h1, fontWeight: '900' },
  subtitle: { color: colors.muted, fontSize: typography.small, marginTop: 4, marginBottom: spacing.lg },
  label: { color: colors.text, fontSize: typography.small, fontWeight: '800', marginBottom: spacing.xs },
  genderRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
  genderBtn: { borderWidth: 1.5, borderColor: colors.border, borderRadius: 12, paddingVertical: spacing.sm, paddingHorizontal: spacing.md, backgroundColor: colors.white },
  genderBtnActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  genderBtnText: { color: colors.muted, fontWeight: '700', fontSize: typography.tiny },
  genderBtnTextActive: { color: colors.primary },
  demo: { color: colors.primary, fontSize: typography.small, fontWeight: '800', textAlign: 'center', marginTop: spacing.sm },
  sentTo: { color: colors.muted, fontSize: typography.small, textAlign: 'center', marginBottom: spacing.sm },
  error: { color: colors.danger, fontSize: typography.tiny, marginBottom: spacing.sm, fontWeight: '700' },
  resendRow: { alignItems: 'center', marginTop: spacing.md },
  resendText: { color: colors.primary, fontWeight: '800', fontSize: typography.small, textDecorationLine: 'underline' },
  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: spacing.xl },
  footerText: { color: 'rgba(255,255,255,0.78)', fontSize: typography.small },
  footerLink: { color: colors.white, fontWeight: '900', fontSize: typography.small, textDecorationLine: 'underline' },
});
