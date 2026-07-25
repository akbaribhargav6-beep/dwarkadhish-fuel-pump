import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { toast } from 'sonner';
import apiClient from '../api/client';

const AuthContext = createContext(null);
const IDLE_LIMIT_MS = 30 * 60 * 1000; // 30 min auto-logout

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem('fse_user');
    return raw ? JSON.parse(raw) : null;
  });
  const [loading, setLoading] = useState(false);
  const idleTimer = useRef(null);

  const login = useCallback(async (loginId, password) => {
    setLoading(true);
    try {
      const res = await apiClient.post('/auth/login', { loginId, password });
      const { token, user: u } = res.data;
      localStorage.setItem('fse_token', token);
      localStorage.setItem('fse_user', JSON.stringify(u));
      setUser(u);
      return u;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async (silent) => {
    try {
      if (localStorage.getItem('fse_token')) await apiClient.post('/auth/logout');
    } catch {
      /* ignore network errors on logout */
    }
    localStorage.removeItem('fse_token');
    localStorage.removeItem('fse_user');
    setUser(null);
    if (!silent) window.location.href = '/login';
  }, []);

  // Idle auto-logout
  useEffect(() => {
    if (!user) return undefined;
    const resetTimer = () => {
      clearTimeout(idleTimer.current);
      idleTimer.current = setTimeout(() => {
        toast.warning('Logged out due to inactivity');
        logout();
      }, IDLE_LIMIT_MS);
    };
    const events = ['mousemove', 'keydown', 'click', 'scroll'];
    events.forEach((e) => window.addEventListener(e, resetTimer));
    resetTimer();
    return () => {
      clearTimeout(idleTimer.current);
      events.forEach((e) => window.removeEventListener(e, resetTimer));
    };
  }, [user, logout]);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
