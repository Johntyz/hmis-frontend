import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi } from '../api/auth';
import { clearSession } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null);
  const [loading, setLoading] = useState(true); // true until initial check done

  // ─── Restore session on mount ──────────────────────────────
  useEffect(() => {
    const stored = localStorage.getItem('user');
    const token  = localStorage.getItem('access_token');

    if (stored && token) {
      try {
        setUser(JSON.parse(stored));
      } catch {
        clearSession();
      }
    }
    setLoading(false);
  }, []);

  // ─── Login ─────────────────────────────────────────────────
  const login = useCallback(async (username, password) => {
    const { data } = await authApi.login({ username, password });

    localStorage.setItem('access_token', data.access);
    localStorage.setItem('refresh_token', data.refresh);
    localStorage.setItem('user', JSON.stringify(data.user));

    setUser(data.user);
    return data.user;
  }, []);

  // ─── Logout ────────────────────────────────────────────────
  const logout = useCallback(async () => {
    const refresh = localStorage.getItem('refresh_token');
    try {
      if (refresh) await authApi.logout(refresh);
    } catch {
      // Swallow — we clear the session regardless
    } finally {
      clearSession();
      setUser(null);
    }
  }, []);

  // ─── Role helpers ──────────────────────────────────────────
  const isAdmin        = user?.role === 'admin';
  const isDoctor       = user?.role === 'doctor';
  const isReceptionist = user?.role === 'receptionist';

  const hasRole = (...roles) => roles.includes(user?.role);

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      login,
      logout,
      isAdmin,
      isDoctor,
      isReceptionist,
      hasRole,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
