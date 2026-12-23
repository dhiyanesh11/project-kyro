import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { AuthNext, MeUser } from '@ark/shared';
import { api, HttpError } from './api';
import { stored } from './safe';

interface AuthContextValue {
  user: MeUser | null;
  loading: boolean;
  setUser: (u: MeUser | null) => void;
  reload: () => Promise<void>;
  logout: (everywhere?: boolean) => Promise<void>;
  /** Handles the two possible outcomes of signup/login/forgot. */
  handleNext: (next: AuthNext) => 'session' | 'otp';
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const PENDING_OTP_KEY = 'ark.pendingOtp';

/**
 * "Someone has logged in on this browser." Only a hint, never proof: it saves every
 * passing visitor three pointless requests, which matters on a day with thousands.
 */
const MEMBER_KEY = 'ark.member';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<MeUser | null>(null);
  const [loading, setLoading] = useState(true);

  const setUser = useCallback((u: MeUser | null) => {
    if (u) stored.set(MEMBER_KEY, '1');
    else stored.drop(MEMBER_KEY);
    setUserState(u);
  }, []);

  const reload = useCallback(async () => {
    try {
      setUser(await api.get<MeUser>('/me'));
    } catch (err) {
      if (err instanceof HttpError && err.status === 401) setUser(null);
      // The server or the network is having a moment: they may well still be logged in.
      else setUserState(null);
    } finally {
      setLoading(false);
    }
  }, [setUser]);

  useEffect(() => {
    if (stored.get(MEMBER_KEY) || !stored.works()) void reload();
    else setLoading(false);
  }, [reload]);

  const logout = useCallback(async (everywhere = false) => {
    try {
      await api.post(everywhere ? '/auth/logout-all' : '/auth/logout');
    } finally {
      setUser(null);
    }
  }, [setUser]);

  const handleNext = useCallback((next: AuthNext) => {
    if (next.next === 'session') {
      setUser(next.user);
      sessionStorage.removeItem(PENDING_OTP_KEY);
      return 'session' as const;
    }
    // Only the opaque challenge id and masked email are kept, never the code.
    sessionStorage.setItem(PENDING_OTP_KEY, JSON.stringify(next));
    return 'otp' as const;
  }, [setUser]);

  const value = useMemo(
    () => ({ user, loading, setUser, reload, logout, handleNext }),
    [user, loading, setUser, reload, logout, handleNext],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth outside AuthProvider');
  return ctx;
}
