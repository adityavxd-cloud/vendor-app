import AsyncStorage from '@react-native-async-storage/async-storage';

import type { AuthUser } from '@/types';

const DEMO_ROLES_KEY = 'swift_secretary_demo_roles_v1';

// Offline/demo fallback used only when the backend is unreachable.
// NOT a real authentication — for UI demonstration without a server.
export function createDemoUser(identifier: string, name?: string, role: 'vendor' | 'employee' = 'vendor'): AuthUser {
  const clean = identifier.replace(/\W/g, '') || 'demo';
  return {
    id: `demo_${clean}`,
    name: name?.trim() || (identifier.includes('@') ? identifier.split('@')[0] : 'Demo Vendor'),
    mobile: /^\d{10}$/.test(identifier) ? identifier : undefined,
    email: identifier.includes('@') ? identifier : undefined,
    role,
    sessionToken: `demo_session_${Date.now()}`,
    createdAt: new Date().toISOString(),
  };
}

// Remember which role a demo identifier signed up as, so demo logins keep it.
export async function rememberDemoRole(identifier: string, role: 'vendor' | 'employee'): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(DEMO_ROLES_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    map[identifier.toLowerCase()] = role;
    await AsyncStorage.setItem(DEMO_ROLES_KEY, JSON.stringify(map));
  } catch {
    // best-effort
  }
}

export async function getDemoRole(identifier: string): Promise<'vendor' | 'employee'> {
  try {
    const raw = await AsyncStorage.getItem(DEMO_ROLES_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    return map[identifier.toLowerCase()] === 'employee' ? 'employee' : 'vendor';
  } catch {
    return 'vendor';
  }
}
