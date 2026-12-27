import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { User } from '../../types/models';
import { fetchCurrentUser, loginRequest, logoutRequest, registerRequest } from './auth.api';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (email: string, displayName: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetchCurrentUser(controller.signal)
      .then((res) => setUser(res.data))
      .catch(() => setUser(null))
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  async function login(email: string, password: string) {
    const res = await loginRequest(email, password);
    setUser(res.data);
    return res.data;
  }

  async function register(email: string, displayName: string, password: string) {
    const res = await registerRequest(email, displayName, password);
    setUser(res.data);
    return res.data;
  }

  async function logout() {
    await logoutRequest();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
