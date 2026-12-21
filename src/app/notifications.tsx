import { Ionicons } from '@expo/vector-icons';
import { Redirect } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card } from '@/components/Brand';
import { AppScreen, Button, EmptyState, Header } from '@/components/Controls';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';

export default function NotificationsScreen() {
  const { t } = useTranslation();
  const { hydrated, user, notifications, markAllNotificationsRead } = useApp();

  if (hydrated && !user) return <Redirect href="/welcome" />;

  return (
    <AppScreen header={<Header title={t('notifications')} right={<Button title={t('markAllRead')} variant="ghost" onPress={markAllNotificationsRead} />} />}>
      {notifications.length === 0 ? <EmptyState icon="notifications-off-outline" title={t('notificationsEmpty')} /> : notifications.map((item) => (
        <Card key={item.id} style={[styles.card, !item.read && styles.unread]}>
          <View style={[styles.icon, !item.read && { backgroundColor: colors.primarySoft }]}>
            <Ionicons name={item.read ? 'notifications' : 'notifications'} size={20} color={item.read ? colors.muted : colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <View style={styles.titleRow}>
              <Text style={styles.title}>{item.title}</Text>
              {!item.read ? <View style={styles.dot} /> : null}
            </View>
            <Text style={styles.body}>{item.body}</Text>
            <Text style={styles.time}>{item.createdAt}</Text>
          </View>
        </Card>
      ))}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', marginBottom: spacing.md },
  unread: { borderColor: colors.primary },
  icon: { width: 42, height: 42, borderRadius: radius.md, backgroundColor: colors.border, alignItems: 'center', justifyContent: 'center', marginRight: spacing.md },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { color: colors.text, fontSize: typography.body, fontWeight: '900', flex: 1 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },
  body: { color: colors.muted, fontSize: typography.small, marginTop: 4, lineHeight: 19 },
  time: { color: colors.muted, fontSize: typography.tiny, marginTop: spacing.sm, fontWeight: '700' },
});
