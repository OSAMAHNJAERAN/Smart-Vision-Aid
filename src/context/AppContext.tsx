import { createContext, PropsWithChildren, useContext, useEffect, useMemo, useState } from 'react';
import { getStoredSession, signOut as clearSession } from '../services/authService';
import { getOnboarded, loadSettings, saveSettings } from '../services/storageService';
import { AppSettings, Session } from '../types';

type AppContextValue = {
  booting: boolean;
  session: Session | null;
  onboarded: boolean;
  settings: AppSettings;
  voiceVisible: boolean;
  toast: string;
  setSession: (session: Session | null) => void;
  completeOnboarding: () => Promise<void>;
  updateSetting: (key: keyof AppSettings, value: boolean) => Promise<void>;
  openVoice: () => void;
  closeVoice: () => void;
  showToast: (message: string) => void;
  logout: () => Promise<void>;
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: PropsWithChildren) {
  const [booting, setBooting] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [onboarded, setOnboardedState] = useState(false);
  const [settings, setSettings] = useState<AppSettings>({
    hazardAlert: true,
    objectRecognition: true,
    sceneDescription: true,
    voiceGuidance: true,
    vibration: false,
  });
  const [voiceVisible, setVoiceVisible] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    Promise.all([getStoredSession(), getOnboarded(), loadSettings()])
      .then(([storedSession, storedOnboarded, storedSettings]) => {
        setSession(storedSession);
        setOnboardedState(storedOnboarded);
        setSettings(storedSettings);
      })
      .finally(() => setBooting(false));
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  const value = useMemo<AppContextValue>(() => ({
    booting,
    session,
    onboarded,
    settings,
    voiceVisible,
    toast,
    setSession,
    completeOnboarding: async () => {
      const { setOnboarded } = await import('../services/storageService');
      await setOnboarded();
      setOnboardedState(true);
    },
    updateSetting: async (key, value) => {
      const next = { ...settings, [key]: value };
      setSettings(next);
      await saveSettings(next);
      setToast('Preference saved');
    },
    openVoice: () => setVoiceVisible(true),
    closeVoice: () => setVoiceVisible(false),
    showToast: setToast,
    logout: async () => {
      await clearSession();
      setVoiceVisible(false);
      setSession(null);
      setToast('Logged out safely');
    },
  }), [booting, session, onboarded, settings, voiceVisible, toast]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const value = useContext(AppContext);
  if (!value) throw new Error('useApp must be used inside AppProvider');
  return value;
}
