import { Stack } from 'expo-router';
import React from 'react';
import { StatusBar } from 'expo-status-bar';

import { AppProvider } from '@/context/AppContext';
import '@/i18n';

export default function RootLayout() {
  return (
    <AppProvider>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#F3F5F8' } }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="location" />
        <Stack.Screen name="language" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(vendor)" />
        <Stack.Screen name="vendor-registration" />
        <Stack.Screen name="service-areas" />
        <Stack.Screen name="location-tracking" />
        <Stack.Screen name="notifications" />
      </Stack>
    </AppProvider>
  );
}
