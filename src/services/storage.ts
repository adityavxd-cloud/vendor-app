import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

import type { AuthUser, PersistedState, VendorProfile } from '@/types';

const STATE_KEY = 'swift_secretary_state_v1';
const AUTH_KEY = 'swift_secretary_auth_v1';
const VENDOR_KEY = 'swift_secretary_vendor_v1';

export async function loadPersistedState(): Promise<Partial<PersistedState> | null> {
  try {
    const raw = await AsyncStorage.getItem(STATE_KEY);
    return raw ? (JSON.parse(raw) as Partial<PersistedState>) : null;
  } catch {
    return null;
  }
}

export async function savePersistedState(state: PersistedState): Promise<void> {
  try {
    await AsyncStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch {
    // Persistence is best-effort in the demo build.
  }
}

export async function clearPersistedState(): Promise<void> {
  try {
    await AsyncStorage.removeItem(STATE_KEY);
    await SecureStore.deleteItemAsync(AUTH_KEY);
    await SecureStore.deleteItemAsync(VENDOR_KEY);
  } catch {
    // Ignore storage cleanup failures in demo mode.
  }
}

export async function saveAuthSession(user: AuthUser): Promise<void> {
  await SecureStore.setItemAsync(AUTH_KEY, JSON.stringify(user));
}

export async function loadAuthSession(): Promise<AuthUser | null> {
  try {
    const raw = await SecureStore.getItemAsync(AUTH_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export async function clearAuthSession(): Promise<void> {
  await SecureStore.deleteItemAsync(AUTH_KEY);
}

export async function loadAuthToken(): Promise<string | null> {
  const user = await loadAuthSession();
  return user?.sessionToken ?? null;
}

export async function saveVendorProfile(vendor: VendorProfile): Promise<void> {
  await SecureStore.setItemAsync(VENDOR_KEY, JSON.stringify(vendor));
}

export async function loadVendorProfile(): Promise<VendorProfile | null> {
  try {
    const raw = await SecureStore.getItemAsync(VENDOR_KEY);
    return raw ? (JSON.parse(raw) as VendorProfile) : null;
  } catch {
    return null;
  }
}
