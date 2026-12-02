import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService } from '../services/api';
import type { AuthResponse, User } from '../types';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (fullName: string, email: string, password: string) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const TOKEN_KEY = 'floravision_token';
const USER_KEY = 'floravision_user';

function isValidUser(value: unknown): value is User {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<User>;
  return (
    typeof candidate.id === 'number' &&
    typeof candidate.email === 'string' &&
    typeof candidate.role === 'string'
  );
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem(USER_KEY);
    if (!saved) return null;
    try {
      const parsed: unknown = JSON.parse(saved);
      if (isValidUser(parsed)) return parsed;
    } catch {
      // Ignore malformed cached user data
    }
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(TOKEN_KEY);
    return null;
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [isLoading, setIsLoading] = useState<boolean>(!!localStorage.getItem(TOKEN_KEY));

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const persistSession = useCallback((data: AuthResponse): User => {
    if (!data?.token || !isValidUser(data?.user)) {
      throw new Error(
        'Invalid authentication response from server. Ensure the Flask backend is reachable and VITE_API_URL is configured.'
      );
    }
    localStorage.setItem(TOKEN_KEY, data.token);
    localStorage.setItem(USER_KEY, JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  useEffect(() => {
    let active = true;
    if (!token) {
      setIsLoading(false);
      return;
    }
    authService
      .me()
      .then((res) => {
        if (!active) return;
        if (!isValidUser(res?.user)) {
          logout();
          return;
        }
        setUser(res.user);
        localStorage.setItem(USER_KEY, JSON.stringify(res.user));
      })
      .catch(() => {
        if (!active) return;
        logout();
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, logout]);

  const login = useCallback(
    async (email: string, password: string): Promise<User> => {
      const data = await authService.login(email, password);
      return persistSession(data);
    },
    [persistSession]
  );

  const register = useCallback(
    async (fullName: string, email: string, password: string): Promise<User> => {
      const data = await authService.register(fullName, email, password);
      return persistSession(data);
    },
    [persistSession]
  );

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
