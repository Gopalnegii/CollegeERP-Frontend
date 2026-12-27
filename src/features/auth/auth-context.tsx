import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { authAdapter, type LoginCredentials } from '@/api/adapters/auth.adapter';
import { configureApiClientAuth } from '@/api/client';
import { getRemainingSeconds } from '@/lib/jwt';
import type { AuthSession } from '@/types/domain';

const AUTH_STORAGE_KEY = 'college_erp_session_v1';
const EXPIRY_WARNING_THRESHOLD_SECONDS = 60;

export function getRoleHomePath(role: string): string {
  switch (role.trim().toLowerCase()) {
    case 'superadmin':
    case 'admin':
      return '/admin';
    case 'faculty':
      return '/faculty/profile';
    case 'student':
      return '/student/profile';
    default:
      // Custom roles (e.g. Accountant, Registrar) land on Account & Workspace overview
      return '/account';
  }
}

function readStoredSession(): AuthSession | null {
  try {
    const raw = sessionStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (!parsed?.token || !parsed?.expiresAt) return null;
    if (getRemainingSeconds(parsed.expiresAt) <= 0) {
      sessionStorage.removeItem(AUTH_STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    sessionStorage.removeItem(AUTH_STORAGE_KEY);
    return null;
  }
}

export type LogoutReason = 'manual' | 'expired' | 'password_changed';

export interface AuthContextValue {
  session: AuthSession | null;
  isAuthenticated: boolean;
  remainingSeconds: number;
  isExpiringSoon: boolean;
  login: (credentials: LoginCredentials) => Promise<AuthSession>;
  logout: (reason?: LogoutReason) => void;
  updateSessionEmail: (email: string) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

interface AuthProviderProps {
  children: ReactNode;
  onSessionExpiredRedirect?: (reason: LogoutReason) => void;
}

export function AuthProvider({ children, onSessionExpiredRedirect }: AuthProviderProps) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<AuthSession | null>(() => readStoredSession());
  const [remainingSeconds, setRemainingSeconds] = useState<number>(() =>
    session ? getRemainingSeconds(session.expiresAt) : 0,
  );

  const sessionRef = useRef<AuthSession | null>(session);
  sessionRef.current = session;

  const isRedirectingRef = useRef(false);

  const clearSession = useCallback(
    (reason: LogoutReason = 'manual') => {
      sessionStorage.removeItem(AUTH_STORAGE_KEY);
      setSession(null);
      setRemainingSeconds(0);
      queryClient.clear();

      if (reason !== 'manual' && onSessionExpiredRedirect && !isRedirectingRef.current) {
        isRedirectingRef.current = true;
        onSessionExpiredRedirect(reason);
        window.setTimeout(() => {
          isRedirectingRef.current = false;
        }, 500);
      }
    },
    [queryClient, onSessionExpiredRedirect],
  );

  // Wire Axios interceptors to current token & 401 handler
  useEffect(() => {
    configureApiClientAuth({
      getToken: () => sessionRef.current?.token ?? null,
      onUnauthorized: () => {
        if (sessionRef.current) {
          clearSession('expired');
        }
      },
    });
  }, [clearSession]);

  // Track short-lived JWT expiry (backend defaults to 5 min with ClockSkew = Zero)
  useEffect(() => {
    if (!session) {
      setRemainingSeconds(0);
      return;
    }

    const tick = () => {
      const secs = getRemainingSeconds(session.expiresAt);
      setRemainingSeconds(secs);
      if (secs <= 0) {
        clearSession('expired');
      }
    };

    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [session, clearSession]);

  const login = useCallback(async (credentials: LoginCredentials): Promise<AuthSession> => {
    const nextSession = await authAdapter.login(credentials);
    sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextSession));
    setSession(nextSession);
    setRemainingSeconds(getRemainingSeconds(nextSession.expiresAt));
    return nextSession;
  }, []);

  const updateSessionEmail = useCallback((email: string) => {
    setSession((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, email };
      sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      isAuthenticated: Boolean(session && remainingSeconds > 0),
      remainingSeconds,
      isExpiringSoon: Boolean(
        session && remainingSeconds > 0 && remainingSeconds <= EXPIRY_WARNING_THRESHOLD_SECONDS,
      ),
      login,
      logout: clearSession,
      updateSessionEmail,
    }),
    [session, remainingSeconds, login, clearSession, updateSessionEmail],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
