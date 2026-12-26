import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card } from '@/components/Brand';
import { AppScreen, Button, EmptyState, Header } from '@/components/Controls';
import { SectionCard, StatCard } from '@/components/Cards';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { formatCurrency } from '@/utils/validation';
import { appAlert } from '@/utils/dialog';

export default function EarningsScreen() {
  const { t } = useTranslation();
  const { earningsTransactions } = useApp();
  const credits = earningsTransactions.filter((item) => item.type === 'credit').reduce((sum, item) => sum + item.amount, 0);
  const debits = earningsTransactions.filter((item) => item.type === 'debit').reduce((sum, item) => sum + item.amount, 0);
  const balance = credits - debits;

  return (
    <AppScreen header={<Header title={t('earnings')} subtitle={t('earningsSummary')} />}>
      <View style={styles.statsGrid}>
        <StatCard label={t('totalEarnings')} value={formatCurrency(credits)} icon="trending-up" tone={colors.success} />
        <StatCard label={t('availableBalance')} value={formatCurrency(balance)} icon="wallet" tone={colors.primary} />
      </View>
      <SectionCard title={t('transactions')} right={<Button title={t('withdrawFunds')} variant="secondary" onPress={() => appAlert(t('withdrawFunds'), t('demoNotice'))} />}>
        {earningsTransactions.length === 0 ? <EmptyState icon="wallet-outline" title={t('noBookings')} /> : earningsTransactions.map((item) => (
          <Card key={item.id} style={styles.txnCard}>
            <View style={[styles.txnIcon, { backgroundColor: item.type === 'credit' ? colors.successSoft : colors.dangerSoft }]}>
              <Ionicons name={item.type === 'credit' ? 'arrow-down-circle' : 'arrow-up-circle'} size={20} color={item.type === 'credit' ? colors.success : colors.danger} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.txnTitle}>{item.title}</Text>
              <Text style={styles.txnDate}>{item.date}</Text>
            </View>
            <Text style={[styles.txnAmount, { color: item.type === 'credit' ? colors.success : colors.danger }]}>{item.type === 'credit' ? '+' : '-'}{formatCurrency(item.amount)}</Text>
          </Card>
        ))}
      </SectionCard>
      <Text style={styles.demo}>{t('demoNotice')}</Text>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  statsGrid: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.lg },
  txnCard: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
  txnIcon: { width: 42, height: 42, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', marginRight: spacing.md },
  txnTitle: { color: colors.text, fontSize: typography.small, fontWeight: '800' },
  txnDate: { color: colors.muted, fontSize: typography.tiny, marginTop: 2 },
  txnAmount: { fontSize: typography.body, fontWeight: '900' },
  demo: { color: colors.muted, fontSize: typography.tiny, textAlign: 'center', marginTop: spacing.sm },
});
