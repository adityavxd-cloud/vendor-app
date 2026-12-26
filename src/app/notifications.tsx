import { Ionicons } from '@expo/vector-icons';
import { Redirect, useRouter, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card } from '@/components/Brand';
import { AppScreen, Button, EmptyState, Header } from '@/components/Controls';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { employeeApi, type ServerNotification } from '@/services/api/employeeApi';

export default function NotificationsScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { hydrated, user, notifications, markAllNotificationsRead } = useApp();
  const [serverItems, setServerItems] = useState<ServerNotification[]>([]);
  const isEmployee = user?.role === 'employee';

  const load = useCallback(async () => {
    if (!isEmployee) return;
    const res = await employeeApi.listNotifications();
    if (res.success && res.data) setServerItems(res.data.notifications);
  }, [isEmployee]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  if (hydrated && !user) return <Redirect href="/welcome" />;

  const markServerRead = async (id: string) => {
    await employeeApi.markNotificationRead(id);
    setServerItems((cur) => cur.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAll = async () => {
    markAllNotificationsRead();
    if (isEmployee) {
      await employeeApi.markAllNotificationsRead();
      setServerItems((cur) => cur.map((n) => ({ ...n, read: true })));
    }
  };

  const openLink = (link?: string) => {
    if (link) router.push(link as never);
  };

  const isHi = i18n.language?.startsWith('hi');

  return (
    <AppScreen header={<Header title={t('notifications')} right={<Button title={t('markAllRead')} variant="ghost" onPress={() => void markAll()} />} />}>
      {isEmployee && serverItems.length > 0 ? (
        <Text style={styles.sectionLabel}>{t('serverNotifications')}</Text>
      ) : null}
      {serverItems.map((item) => (
        <Pressable key={item.id} onPress={() => { void markServerRead(item.id); openLink(item.link); }}>
          <Card style={[styles.card, !item.read && styles.unread]}>
            <View style={[styles.icon, !item.read && { backgroundColor: colors.primarySoft }]}>
              <Ionicons name="notifications" size={20} color={item.read ? colors.muted : colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.titleRow}>
                <Text style={styles.title}>{isHi && item.titleHi ? item.titleHi : item.title}</Text>
                {!item.read ? <View style={styles.dot} /> : null}
              </View>
              <Text style={styles.body}>{isHi && item.bodyHi ? item.bodyHi : item.body}</Text>
              <Text style={styles.time}>{new Date(item.createdAt).toLocaleString()}</Text>
            </View>
          </Card>
        </Pressable>
      ))}
      {serverItems.length === 0 && notifications.length === 0 ? <EmptyState icon="notifications-off-outline" title={t('notificationsEmpty')} /> : null}
      {serverItems.length > 0 && notifications.length > 0 ? <Text style={styles.sectionLabel}>{t('localNotifications')}</Text> : null}
      {notifications.map((item) => (
        <Card key={item.id} style={[styles.card, !item.read && styles.unread]}>
          <View style={[styles.icon, !item.read && { backgroundColor: colors.primarySoft }]}>
            <Ionicons name="notifications" size={20} color={item.read ? colors.muted : colors.primary} />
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
  sectionLabel: { color: colors.muted, fontSize: typography.tiny, fontWeight: '800', textTransform: 'uppercase', marginBottom: spacing.sm },
});
