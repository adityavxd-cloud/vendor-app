import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card, CircularLogo } from '@/components/Brand';
import { Button } from '@/components/Controls';
import { colors, spacing, typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';

export default function AuthWelcomeScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { hydrated, user } = useApp();

  if (hydrated && user) return <Redirect href={user.role === 'employee' ? '/employee-home' : user.role === 'admin' ? '/admin' : '/home'} />;

  return (
    <SafeAreaView style={styles.safe}>
      <LinearGradient colors={['#040C18', '#0A2540', '#164E8C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={styles.content}>
        <View style={styles.hero}>
          <CircularLogo size={120} />
          <Text style={styles.title}>{t('welcomeTitle')}</Text>
          <Text style={styles.subtitle}>{t('authWelcomeSubtitle')}</Text>
        </View>
        <Card style={styles.card}>
          <Button title={t('login')} onPress={() => router.push('/login')} icon="log-in" />
          <Button title={t('createNewAccount')} onPress={() => router.push('/signup')} variant="outline" style={styles.secondaryButton} icon="person-add" />
          <Button title={t('employeeRegisterTitle')} onPress={() => router.push('/employee-register' as never)} variant="outline" style={styles.secondaryButton} icon="call" />
        </Card>
        <Text style={styles.demo}>{t('footerTagline')}</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { flex: 1, padding: spacing.xl, justifyContent: 'space-between' },
  hero: { alignItems: 'center', marginTop: spacing.xxl },
  brand: { color: colors.white, marginTop: spacing.lg },
  title: { color: colors.white, fontSize: typography.h1, fontWeight: '900', textAlign: 'center', marginTop: spacing.xl },
  subtitle: { color: 'rgba(255,255,255,0.78)', fontSize: typography.body, textAlign: 'center', marginTop: spacing.sm, lineHeight: 22 },
  card: { padding: spacing.lg, gap: spacing.md },
  secondaryButton: { marginTop: 0 },
  demo: { color: 'rgba(255,255,255,0.7)', textAlign: 'center', fontSize: typography.tiny, marginTop: spacing.md },
});
