import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { createInitialState } from '@/constants/mockData';
import i18n, { changeAppLanguage } from '@/i18n';
import { clearAuthSession, clearPersistedState, loadAuthSession, loadPersistedState, loadVendorProfile, saveAuthSession, savePersistedState, saveVendorProfile } from '@/services/storage';
import { authApi } from '@/services/api/authApi';
import type { AppNotification, AuthUser, Booking, Coordinates, EarningsTransaction, LanguageCode, LocationSelection, PersistedState, ServiceArea, VendorProfile } from '@/types';
import { calculateProfileCompletion, emptyVendorProfile } from '@/utils/profile';

interface AppContextValue extends PersistedState {
  hydrated: boolean;
  setLanguage: (language: LanguageCode) => void;
  completeLocationSelection: (location: LocationSelection) => void;
  completeLanguageSelection: () => void;
  loginUser: (user: AuthUser) => Promise<void>;
  logoutUser: () => Promise<void>;
  saveVendor: (vendor: VendorProfile) => Promise<void>;
  updateVendor: (patch: Partial<VendorProfile>) => void;
  setOnlineStatus: (online: boolean) => void;
  setLocationConsent: (consent: boolean) => void;
  updateLastLocation: (coordinates: Coordinates) => void;
  addServiceArea: (area: ServiceArea) => void;
  updateServiceArea: (id: string, area: ServiceArea) => void;
  deleteServiceArea: (id: string) => void;
  setBookings: (bookings: Booking[]) => void;
  setEarningsTransactions: (transactions: EarningsTransaction[]) => void;
  addNotification: (notification: Omit<AppNotification, 'id' | 'createdAt' | 'read'>) => void;
  markAllNotificationsRead: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function withoutSensitiveData(state: PersistedState): PersistedState {
  return {
    ...state,
    user: undefined,
    vendor: undefined,
  };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(() => createInitialState(i18n.language as LanguageCode));
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function hydrate() {
      const persisted = await loadPersistedState();
      const user = await loadAuthSession();
      const vendor = await loadVendorProfile();
      if (!mounted) return;
      setState((current) => ({
        ...current,
        ...(persisted ?? {}),
        selectedLanguage: (persisted?.selectedLanguage as LanguageCode) || current.selectedLanguage,
        user: user ?? persisted?.user,
        vendor: vendor ?? persisted?.vendor,
      }));
      if (user) {
        // Session token is sensitive and intentionally kept only in SecureStore.
      }
      setHydrated(true);
    }
    void hydrate();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    void savePersistedState(withoutSensitiveData(state));
    if (state.user) void saveAuthSession(state.user);
    if (state.vendor) void saveVendorProfile(state.vendor);
  }, [hydrated, state]);

  const setLanguage = useCallback((language: LanguageCode) => {
    changeAppLanguage(language);
    setState((current) => ({ ...current, selectedLanguage: language }));
  }, []);

  const completeLocationSelection = useCallback((location: LocationSelection) => {
    setState((current) => ({ ...current, selectedLocation: location }));
  }, []);

  const completeLanguageSelection = useCallback(() => {
    setState((current) => ({ ...current, hasCompletedOnboarding: true }));
  }, []);

  const loginUser = useCallback(async (user: AuthUser) => {
    await saveAuthSession(user);
    setState((current) => ({ ...current, user }));
  }, []);

  const logoutUser = useCallback(async () => {
    void authApi.logout().catch(() => {});
    await Promise.all([clearAuthSession(), clearPersistedState()]);
    setState((current) => ({
      ...createInitialState(state.selectedLanguage),
      hasCompletedOnboarding: current.hasCompletedOnboarding,
      selectedLocation: current.selectedLocation,
    }));
    changeAppLanguage(state.selectedLanguage);
  }, [state.selectedLanguage]);

  const saveVendor = useCallback(async (vendor: VendorProfile) => {
    const completedVendor = { ...vendor, profileCompletion: calculateProfileCompletion(vendor) };
    await saveVendorProfile(completedVendor);
    setState((current) => ({ ...current, vendor: completedVendor }));
  }, []);

  const updateVendor = useCallback((patch: Partial<VendorProfile>) => {
    setState((current) => {
      if (!current.vendor) return current;
      const vendor = { ...current.vendor, ...patch };
      return { ...current, vendor: { ...vendor, profileCompletion: calculateProfileCompletion(vendor) } };
    });
  }, []);

  const setOnlineStatus = useCallback((online: boolean) => {
    setState((current) => ({ ...current, isOnline: online }));
  }, []);

  const setLocationConsent = useCallback((consent: boolean) => {
    setState((current) => ({ ...current, locationConsent: consent }));
  }, []);

  const updateLastLocation = useCallback((coordinates: Coordinates) => {
    setState((current) => ({ ...current, lastKnownCoordinates: coordinates, lastLocationUpdate: new Date().toISOString() }));
  }, []);

  const addServiceArea = useCallback((area: ServiceArea) => {
    setState((current) => {
      const vendor = current.vendor ?? emptyVendorProfile();
      const serviceAreas = [...vendor.serviceAreas, { ...area, isPrimary: vendor.serviceAreas.length === 0 }];
      const nextVendor = { ...vendor, serviceAreas };
      return { ...current, vendor: { ...nextVendor, profileCompletion: calculateProfileCompletion(nextVendor) } };
    });
  }, []);

  const updateServiceArea = useCallback((id: string, area: ServiceArea) => {
    setState((current) => {
      if (!current.vendor) return current;
      const serviceAreas = current.vendor.serviceAreas.map((item) => (item.id === id ? { ...area, id } : item));
      const vendor = { ...current.vendor, serviceAreas };
      return { ...current, vendor: { ...vendor, profileCompletion: calculateProfileCompletion(vendor) } };
    });
  }, []);

  const deleteServiceArea = useCallback((id: string) => {
    setState((current) => {
      if (!current.vendor) return current;
      const serviceAreas = current.vendor.serviceAreas.filter((item) => item.id !== id);
      const vendor = { ...current.vendor, serviceAreas };
      return { ...current, vendor: { ...vendor, profileCompletion: calculateProfileCompletion(vendor) } };
    });
  }, []);

  const setBookings = useCallback((bookings: Booking[]) => {
    setState((current) => ({ ...current, bookings }));
  }, []);

  const setEarningsTransactions = useCallback((earningsTransactions: EarningsTransaction[]) => {
    setState((current) => ({ ...current, earningsTransactions }));
  }, []);

  const addNotification = useCallback((notification: Omit<AppNotification, 'id' | 'createdAt' | 'read'>) => {
    setState((current) => ({
      ...current,
      notifications: [
        {
          ...notification,
          id: `NTF-${Date.now()}`,
          createdAt: 'Just now',
          read: false,
        },
        ...current.notifications,
      ],
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((current) => ({
      ...current,
      notifications: current.notifications.map((notification) => ({ ...notification, read: true })),
    }));
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      ...state,
      hydrated,
      setLanguage,
      completeLocationSelection,
      completeLanguageSelection,
      loginUser,
      logoutUser,
      saveVendor,
      updateVendor,
      setOnlineStatus,
      setLocationConsent,
      updateLastLocation,
      addServiceArea,
      updateServiceArea,
      deleteServiceArea,
      setBookings,
      setEarningsTransactions,
      addNotification,
      markAllNotificationsRead,
    }),
    [state, hydrated, setLanguage, completeLocationSelection, completeLanguageSelection, loginUser, logoutUser, saveVendor, updateVendor, setOnlineStatus, setLocationConsent, updateLastLocation, addServiceArea, updateServiceArea, deleteServiceArea, setBookings, setEarningsTransactions, addNotification, markAllNotificationsRead],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
}
