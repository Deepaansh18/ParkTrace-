import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  ActivityLogItem,
  AppSettings,
  Language,
  NavTab,
  ParkingSession,
  ParkingSlot,
  SlotType,
  UserProfile,
  VehicleType,
} from '../types/parking';
import { createInitialSeedData, DEFAULT_SETTINGS } from '../data/seedData';
import {
  calculateDurationMinutes,
  calculateParkingFee,
  computeOccupancyStats,
  type FacilityOccupancyStats,
  generateTicketId,
  normalizePlate,
  validateParkingSubmission,
} from '../utils/parkingLogic';
import { getSlotRowLabel } from '../utils/dijkstra';

const STORAGE_KEY = 'wmc_app_state_v1';

interface PersistedState {
  slots: ParkingSlot[];
  sessions: ParkingSession[];
  activities: ActivityLogItem[];
  settings: AppSettings;
  language: Language;
  user: UserProfile;
}

export interface ParkVehicleInput {
  vehiclePlate: string;
  vehicleType: VehicleType;
  model?: string;
  color?: string;
  facilityName: string;
  facilityAddress?: string;
  slotId: string;
  photoDataUrl?: string;
  note?: string;
}

interface ParkingContextValue {
  slots: ParkingSlot[];
  sessions: ParkingSession[];
  activities: ActivityLogItem[];
  settings: AppSettings;
  language: Language;
  user: UserProfile;
  activeTab: NavTab;
  stats: FacilityOccupancyStats;
  navTargetSlotId: string;
  navTargetSessionId: string | null;
  isDemoRunning: boolean;
  unreadAlerts: number;
  setActiveTab: (tab: NavTab) => void;
  setLanguage: (lang: Language) => void;
  updateSettings: (partial: Partial<AppSettings>) => void;
  login: (email: string, name?: string, role?: UserProfile['role']) => void;
  continueAsGuest: () => void;
  logout: () => void;
  parkVehicle: (
    input: ParkVehicleInput
  ) => { ok: true; session: ParkingSession } | { ok: false; error: string };
  endParkingSession: (sessionId: string) => void;
  updateSlotType: (slotId: string, newType: SlotType) => void;
  openNavigationForSession: (sessionId: string) => void;
  openNavigationForSlot: (slotId: string) => void;
  resetDemoData: () => void;
  startDemoWalkthrough: () => void;
  stopDemoWalkthrough: () => void;
  markAlertsRead: () => void;
  requestNotificationPermission: () => Promise<NotificationPermission | 'unsupported'>;
}

const ParkingContext = createContext<ParkingContextValue | null>(null);

function loadInitialState(): PersistedState {
  const autostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  try {
    const raw = typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_KEY) : null;
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (Array.isArray(parsed.slots) && parsed.slots.length === 120 && Array.isArray(parsed.sessions)) {
        const user: UserProfile = parsed.user ?? {
          name: 'Guest Explorer',
          email: 'guest@wheresmycar.app',
          role: 'guest',
          isAuthenticated: autostart,
        };
        if (autostart && !user.isAuthenticated) {
          user.isAuthenticated = true;
        }
        return {
          slots: parsed.slots,
          sessions: parsed.sessions,
          activities: Array.isArray(parsed.activities) ? parsed.activities : [],
          settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
          language: parsed.language === 'hi' ? 'hi' : 'en',
          user,
        };
      }
    }
  } catch {
    // Fallback to clean seed state if localStorage is corrupted
  }

  const seed = createInitialSeedData();
  return {
    slots: seed.slots,
    sessions: seed.sessions,
    activities: seed.activities,
    settings: DEFAULT_SETTINGS,
    language: 'en',
    user: {
      name: 'Guest Explorer',
      email: 'guest@wheresmycar.app',
      role: 'guest',
      isAuthenticated: true,
    },
  };
}

export function ParkingProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(() => loadInitialState());
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [navTargetSlotId, setNavTargetSlotId] = useState<string>('B2-ZB-12');
  const [navTargetSessionId, setNavTargetSessionId] = useState<string | null>(
    'sess-mp04ab1234'
  );
  const [isDemoRunning, setIsDemoRunning] = useState(false);
  const [unreadAlerts, setUnreadAlerts] = useState(1);

  // Persist every state change to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  // Apply high-contrast accessibility class on root element
  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.accessibilityMode) {
      root.classList.add('a11y-high-contrast');
    } else {
      root.classList.remove('a11y-high-contrast');
    }
  }, [state.settings.accessibilityMode]);

  // Periodic overstay check for browser notifications
  useEffect(() => {
    if (!state.settings.notificationsEnabled) return;
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;

    const checkOverstay = () => {
      const threshold = state.settings.overstayThresholdMinutes;
      for (const s of state.sessions) {
        if (s.status !== 'active') continue;
        const mins = calculateDurationMinutes(s.startTime);
        if (mins >= threshold) {
          const notifiedKey = `wmc_overstay_${s.id}`;
          if (!window.sessionStorage.getItem(notifiedKey)) {
            window.sessionStorage.setItem(notifiedKey, '1');
            new Notification("ParkTrace — Overstay Alert", {
              body: `${s.vehiclePlate} at ${s.slotId} has been parked for ${mins} minutes.`,
            });
          }
        }
      }
    };

    checkOverstay();
    const timer = window.setInterval(checkOverstay, 60000);
    return () => window.clearInterval(timer);
  }, [state.sessions, state.settings.notificationsEnabled, state.settings.overstayThresholdMinutes]);

  const stats = useMemo(
    () =>
      computeOccupancyStats(
        state.slots,
        state.sessions,
        state.settings.hourlyRate
      ),
    [state.slots, state.sessions, state.settings.hourlyRate]
  );

  const login = useCallback(
    (email: string, name?: string, role: UserProfile['role'] = 'driver') => {
      const displayName =
        name?.trim() ||
        email
          .split('@')[0]
          .replace(/[._-]+/g, ' ')
          .replace(/\b\w/g, (c) => c.toUpperCase()) ||
        'Parking Member';

      setState((prev) => ({
        ...prev,
        user: {
          name: displayName,
          email: email.trim() || 'driver@wheresmycar.app',
          role,
          isAuthenticated: true,
        },
      }));
    },
    []
  );

  const continueAsGuest = useCallback(() => {
    setState((prev) => ({
      ...prev,
      user: {
        name: 'Guest Explorer',
        email: 'demo@wheresmycar.app',
        role: 'guest',
        isAuthenticated: true,
      },
    }));
  }, []);

  const logout = useCallback(() => {
    setIsDemoRunning(false);
    setState((prev) => ({
      ...prev,
      user: {
        name: '',
        email: '',
        role: 'guest',
        isAuthenticated: false,
      },
    }));
    setActiveTab('overview');
  }, []);

  const setLanguage = useCallback((language: Language) => {
    setState((prev) => ({ ...prev, language }));
  }, []);

  const updateSettings = useCallback((partial: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...partial },
    }));
  }, []);

  const parkVehicle = useCallback(
    (
      input: ParkVehicleInput
    ): { ok: true; session: ParkingSession } | { ok: false; error: string } => {
      const validation = validateParkingSubmission(
        { vehiclePlate: input.vehiclePlate, slotId: input.slotId },
        state.slots,
        state.sessions
      );
      if (!validation.valid) {
        return { ok: false, error: validation.error || 'Invalid parking details.' };
      }

      const targetSlot = state.slots.find((s) => s.id === input.slotId)!;
      const normalizedPlate = normalizePlate(input.vehiclePlate);
      const nowIso = new Date().toISOString();
      const newSession: ParkingSession = {
        id: `sess-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        ticketId: generateTicketId(),
        vehiclePlate: normalizedPlate,
        vehicleType: input.vehicleType,
        model: input.model?.trim() || undefined,
        color: input.color?.trim() || undefined,
        facilityName: input.facilityName || state.settings.facilityName,
        facilityAddress: input.facilityAddress?.trim() || undefined,
        floor: targetSlot.floor,
        zone: targetSlot.zone,
        row: getSlotRowLabel(targetSlot.zone, targetSlot.number),
        slotNumber: targetSlot.number,
        slotId: targetSlot.id,
        startTime: nowIso,
        status: 'active',
        photoDataUrl: input.photoDataUrl,
        note: input.note?.trim() || undefined,
      };

      const newActivity: ActivityLogItem = {
        id: `act-${Date.now()}`,
        timestamp: nowIso,
        type: 'parked',
        title: `Vehicle ${normalizedPlate} parked`,
        detail: `Saved at ${targetSlot.floor === 'B1' ? 'Basement 1' : 'Basement 2'}, ${
          targetSlot.zone === 'ZA' ? 'Zone A' : 'Zone B'
        }, Slot ${String(targetSlot.number).padStart(2, '0')}.`,
        vehiclePlate: normalizedPlate,
        slotId: targetSlot.id,
      };

      setState((prev) => ({
        ...prev,
        slots: prev.slots.map((s) =>
          s.id === targetSlot.id
            ? {
                ...s,
                occupied: true,
                vehiclePlate: normalizedPlate,
                sessionId: newSession.id,
                isSimulatedVehicle: false,
              }
            : s
        ),
        sessions: [newSession, ...prev.sessions],
        activities: [newActivity, ...prev.activities].slice(0, 30),
      }));

      setNavTargetSlotId(targetSlot.id);
      setNavTargetSessionId(newSession.id);
      setUnreadAlerts((n) => n + 1);

      return { ok: true, session: newSession };
    },
    [state.slots, state.sessions, state.settings.facilityName]
  );

  const endParkingSession = useCallback((sessionId: string) => {
    setState((prev) => {
      const target = prev.sessions.find((s) => s.id === sessionId);
      if (!target || target.status === 'completed') return prev;

      const endIso = new Date().toISOString();
      const fee = calculateParkingFee(
        target.startTime,
        prev.settings.hourlyRate,
        endIso
      );

      const logItem: ActivityLogItem = {
        id: `act-end-${Date.now()}`,
        timestamp: endIso,
        type: 'ended',
        title: `Session ended for ${target.vehiclePlate}`,
        detail: `Slot ${target.slotId} is now available · Estimated ₹${fee}.`,
        vehiclePlate: target.vehiclePlate,
        slotId: target.slotId,
      };

      return {
        ...prev,
        slots: prev.slots.map((slot) =>
          slot.id === target.slotId
            ? {
                ...slot,
                occupied: false,
                vehiclePlate: undefined,
                sessionId: undefined,
                isSimulatedVehicle: false,
              }
            : slot
        ),
        sessions: prev.sessions.map((s) =>
          s.id === sessionId
            ? { ...s, status: 'completed', endTime: endIso, feePaid: fee }
            : s
        ),
        activities: [logItem, ...prev.activities].slice(0, 30),
      };
    });
  }, []);

  const updateSlotType = useCallback((slotId: string, newType: SlotType) => {
    setState((prev) => ({
      ...prev,
      slots: prev.slots.map((s) => (s.id === slotId ? { ...s, type: newType } : s)),
      activities: [
        {
          id: `act-slot-${Date.now()}`,
          timestamp: new Date().toISOString(),
          type: 'slot_update' as const,
          title: `Updated bay ${slotId}`,
          detail: `Reassigned slot category to ${newType.toUpperCase()}.`,
          slotId,
        },
        ...prev.activities,
      ].slice(0, 30),
    }));
  }, []);

  const openNavigationForSession = useCallback(
    (sessionId: string) => {
      const found = state.sessions.find((s) => s.id === sessionId);
      if (found) {
        setNavTargetSessionId(found.id);
        setNavTargetSlotId(found.slotId);
      }
      setActiveTab('navigate');
    },
    [state.sessions]
  );

  const openNavigationForSlot = useCallback((slotId: string) => {
    setNavTargetSlotId(slotId);
    setNavTargetSessionId(null);
    setActiveTab('navigate');
  }, []);

  const resetDemoData = useCallback(() => {
    const fresh = createInitialSeedData();
    setState((prev) => ({
      ...prev,
      slots: fresh.slots,
      sessions: fresh.sessions,
      activities: fresh.activities,
      settings: DEFAULT_SETTINGS,
    }));
    setNavTargetSlotId('B2-ZB-12');
    setNavTargetSessionId('sess-mp04ab1234');
  }, []);

  const startDemoWalkthrough = useCallback(() => {
    setIsDemoRunning(true);
  }, []);

  const stopDemoWalkthrough = useCallback(() => {
    setIsDemoRunning(false);
  }, []);

  const markAlertsRead = useCallback(() => {
    setUnreadAlerts(0);
  }, []);

  const requestNotificationPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported' as const;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      updateSettings({ notificationsEnabled: true });
    }
    return perm;
  }, [updateSettings]);

  const value: ParkingContextValue = {
    slots: state.slots,
    sessions: state.sessions,
    activities: state.activities,
    settings: state.settings,
    language: state.language,
    user: state.user,
    activeTab,
    stats,
    navTargetSlotId,
    navTargetSessionId,
    isDemoRunning,
    unreadAlerts,
    setActiveTab,
    setLanguage,
    updateSettings,
    login,
    continueAsGuest,
    logout,
    parkVehicle,
    endParkingSession,
    updateSlotType,
    openNavigationForSession,
    openNavigationForSlot,
    resetDemoData,
    startDemoWalkthrough,
    stopDemoWalkthrough,
    markAlertsRead,
    requestNotificationPermission,
  };

  return (
    <ParkingContext.Provider value={value}>{children}</ParkingContext.Provider>
  );
}

export function useParking() {
  const ctx = useContext(ParkingContext);
  if (!ctx) {
    throw new Error('useParking must be used inside ParkingProvider');
  }
  return ctx;
}
