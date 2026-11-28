'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, api, getAuthToken, setAuthToken, removeAuthToken } from '../utils/api';
import { isTelegramWebApp, getTelegramWebApp } from '../utils/telegram';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isAuthLoading: boolean;
  showAuthModal: boolean;
  setShowAuthModal: (show: boolean) => void;
  login: (token: string, user: User) => void;
  logout: () => void;
  refreshUser: () => Promise<void>;
  requireAuth: (callback: () => void) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [showAuthModal, setShowAuthModal] = useState(false);

  const refreshUser = async () => {
    try {
      const token = getAuthToken();
      if (!token) {
        setUser(null);
        setIsAuthLoading(false);
        return;
      }
      const me = await api.getMe();
      setUser(me);
      if (typeof window !== 'undefined') {
        localStorage.setItem('lanswitch_user', JSON.stringify(me));
      }
    } catch {
      removeAuthToken();
      setUser(null);
    } finally {
      setIsAuthLoading(false);
    }
  };

  useEffect(() => {
    // Initial auth hydration
    const initAuth = async () => {
      // 1. Try from localStorage first for instant render
      if (typeof window !== 'undefined') {
        const saved = localStorage.getItem('lanswitch_user');
        if (saved) {
          try {
            setUser(JSON.parse(saved));
          } catch {}
        }
      }

      // 2. Telegram WebApp auto-login
      if (typeof window !== 'undefined' && isTelegramWebApp()) {
        const tg = getTelegramWebApp();
        if (tg?.initData) {
          try {
            const res = await api.loginWithTelegram(tg.initData);
            if (res.token) {
              setAuthToken(res.token);
              setUser(res.user);
              setIsAuthLoading(false);
              return;
            }
          } catch (e) {
            console.warn('Telegram auth error:', e);
          }
        }
      }

      // 3. Normal token validation
      await refreshUser();
    };

    initAuth();
  }, []);

  const login = (token: string, userData: User) => {
    setAuthToken(token);
    setUser(userData);
    if (typeof window !== 'undefined') {
      localStorage.setItem('lanswitch_user', JSON.stringify(userData));
    }
    setShowAuthModal(false);
  };

  const logout = () => {
    removeAuthToken();
    setUser(null);
    if (typeof window !== 'undefined') {
      localStorage.removeItem('lanswitch_user');
    }
  };

  const requireAuth = (callback: () => void) => {
    if (user) {
      callback();
    } else {
      setShowAuthModal(true);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isAuthLoading,
        showAuthModal,
        setShowAuthModal,
        login,
        logout,
        refreshUser,
        requireAuth
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
