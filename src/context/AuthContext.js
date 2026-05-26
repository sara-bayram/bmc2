import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { fetchMe, login as loginReq } from '../services/authApi';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const token = localStorage.getItem('bmc_token');
    if (!token) {
      setUser(null);
      setRole(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await fetchMe();
      setUser(data.user);
      setRole(data.role);
      localStorage.setItem('bmc_role', data.role);
    } catch {
      setUser(null);
      setRole(null);
      localStorage.removeItem('bmc_token');
      localStorage.removeItem('bmc_role');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const login = useCallback(async (email, password) => {
    const { data } = await loginReq({ email, password });
    localStorage.setItem('bmc_token', data.token);
    localStorage.setItem('bmc_role', data.role);
    setUser(data.user);
    setRole(data.role);
    return data;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('bmc_token');
    localStorage.removeItem('bmc_role');
    setUser(null);
    setRole(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      role,
      loading,
      login,
      logout,
      refresh,
      isAdmin: role === 'admin',
      isDoctor: role === 'doctor',
      isPatient: role === 'patient',
    }),
    [user, role, loading, login, logout, refresh]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
