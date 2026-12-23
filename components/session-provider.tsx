"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";

export interface User {
  name: string;
}

interface SessionValue {
  user: User | null;
  login: (user: User | null) => void;
  signOut: () => void;
}

const USER_KEY = "av_user";

const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
};
const emit = () => listeners.forEach((l) => l());

const readRaw = () => {
  try {
    return localStorage.getItem(USER_KEY);
  } catch {
    return null;
  }
};

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  // Servidor y primer render de hidratación: null (invitado).
  const raw = useSyncExternalStore(subscribe, readRaw, () => null);

  const user = useMemo<User | null>(() => {
    if (!raw) return null;
    try {
      return JSON.parse(raw) as User;
    } catch {
      return null;
    }
  }, [raw]);

  const login = useCallback((u: User | null) => {
    try {
      if (u) localStorage.setItem(USER_KEY, JSON.stringify(u));
      else localStorage.removeItem(USER_KEY);
    } catch {}
    emit();
  }, []);

  const signOut = useCallback(() => login(null), [login]);

  const value = useMemo(
    () => ({ user, login, signOut }),
    [user, login, signOut],
  );
  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession debe usarse dentro de SessionProvider");
  return ctx;
}
