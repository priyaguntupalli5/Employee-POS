import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { pos, posSession } from './pos';
import { storage } from './storage';

export type Employee = {
  id: number;
  username: string;
  email?: string;
  role: string;
  firstName?: string;
  lastName?: string;
};

type AuthState = {
  ready: boolean;
  employee: Employee | null;
  signIn: (identifier: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const EMPLOYEE_KEY = 'evergreen-staff.employee';
const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [employee, setEmployee] = useState<Employee | null>(null);
  const qc = useQueryClient();

  useEffect(() => {
    (async () => {
      const [savedToken, saved] = await Promise.all([posSession.load(), storage.getJson<Employee | null>(EMPLOYEE_KEY, null)]);
      if (savedToken && saved) setEmployee(saved);
      setReady(true);
    })();
    posSession.onSignedOut(() => {
      setEmployee(null);
      qc.clear();
    });
  }, [qc]);

  const signIn = useCallback(async (identifier: string, password: string) => {
    const res = await pos<{ token: string; user: Employee & { image?: string } }>('/auth/login', {
      body: { identifier: identifier.trim(), password },
    });
    const { image: _photo, ...user } = res.user; // the photo is large; the app doesn't need it
    await posSession.save(res.token);
    await storage.setJson(EMPLOYEE_KEY, user);
    setEmployee(user);
  }, []);

  const signOut = useCallback(async () => {
    await posSession.clear();
    await storage.remove(EMPLOYEE_KEY);
    qc.clear();
    setEmployee(null);
  }, [qc]);

  const value = useMemo(() => ({ ready, employee, signIn, signOut }), [ready, employee, signIn, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

export function displayName(e: Employee | null) {
  if (!e) return '';
  return e.firstName?.trim() || e.username;
}
