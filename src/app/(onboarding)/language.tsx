import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AppScreen, Button, Header } from '@/components/Controls';
import { languages } from '@/constants/data';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import type { LanguageCode } from '@/types';

export default function LanguageScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { selectedLanguage, setLanguage, completeLanguageSelection } = useApp();
  const params = useLocalSearchParams();
  const returnTo = Array.isArray(params.returnTo) ? params.returnTo[0] : params.returnTo;
  const [selected, setSelected] = useState<LanguageCode>(selectedLanguage);

  const sortedLanguages = useMemo(() => [...languages].sort((a, b) => a.name.localeCompare(b.name)), []);

  return (
    <AppScreen header={<Header title={t('chooseLanguageTitle')} subtitle={t('chooseLanguageSubtitle')} />}>
      <View style={styles.grid}>
        {sortedLanguages.map((language) => {
          const active = selected === language.code;
          return (
            <Pressable key={language.code} onPress={() => setSelected(language.code)} style={[styles.card, active && styles.cardActive]}>
              <View style={[styles.badge, active && styles.badgeActive]}>
                <Text style={[styles.badgeText, active && styles.badgeTextActive]}>{language.shortCode}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.nativeName, active && { color: colors.primary }]}>{language.nativeName}</Text>
                <Text style={styles.name}>{language.name}</Text>
              </View>
              {active ? <View style={styles.check}><Text style={styles.checkText}>✓</Text></View> : null}
            </Pressable>
          );
        })}
      </View>
      <Button title={t('confirmLanguage')} onPress={() => { setLanguage(selected); completeLanguageSelection(); if (returnTo === 'profile') router.back(); else router.push('/welcome'); }} icon="checkmark" />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: spacing.xl },
  card: { width: '48.5%', backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.md, flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
  cardActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  badge: { width: 42, height: 42, borderRadius: radius.md, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginRight: spacing.sm },
  badgeActive: { backgroundColor: colors.primary },
  badgeText: { color: colors.primary, fontWeight: '900', fontSize: typography.small },
  badgeTextActive: { color: colors.white },
  nativeName: { color: colors.text, fontSize: typography.body, fontWeight: '900' },
  name: { color: colors.muted, fontSize: typography.tiny, marginTop: 2 },
  check: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  checkText: { color: colors.white, fontWeight: '900' },
});
