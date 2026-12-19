import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { User } from '@/types';
import { ApiError, apiRequest } from '@/lib/api';

interface AuthContextValue {
  currentUser: User | null;
  authLoading: boolean;
  authError: string | null;
  clearSession: () => void;
  retrySession: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  adminLogin: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  adminLogout: () => Promise<void>;
  updateProfile: (patch: Partial<Pick<User, 'name' | 'bio' | 'location' | 'avatarColor'>>) => Promise<User>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const clearSession = useCallback(() => {
    setCurrentUser(null);
    setAuthError(null);
  }, []);

  const retrySession = useCallback(async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const response = await apiRequest<{ user: User | null }>('/auth/me');
      setCurrentUser(response.user);
    } catch (error) {
      setCurrentUser(null);
      if (!(error instanceof ApiError && error.status === 401)) {
        setAuthError(error instanceof Error ? error.message : 'Unable to restore your session.');
      }
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    void retrySession();
  }, [retrySession]);

  const login = useCallback<AuthContextValue['login']>(async (email, password) => {
    const response = await apiRequest<{ user: User }>('/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    setCurrentUser(response.user);
    setAuthError(null);
  }, []);

  const adminLogin = useCallback<AuthContextValue['adminLogin']>(async (email, password) => {
    const response = await apiRequest<{ user: User }>('/admin/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    setCurrentUser(response.user);
    setAuthError(null);
  }, []);

  const register = useCallback<AuthContextValue['register']>(async (name, email, password) => {
    const response = await apiRequest<{ user: User }>('/auth/register', {
      method: 'POST',
      body: { name, email, password },
    });
    setCurrentUser(response.user);
    setAuthError(null);
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiRequest<{ message: string }>('/auth/logout', {
        method: 'POST',
      });
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const adminLogout = useCallback(async () => {
    try {
      await apiRequest<{ message: string }>('/admin/auth/logout', {
        method: 'POST',
      });
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const updateProfile = useCallback<AuthContextValue['updateProfile']>(
    async (patch) => {
      if (!currentUser) throw new Error('You must be signed in to update your profile.');
      try {
        const response = await apiRequest<{ user: User }>('/users/me', {
          method: 'PATCH',
          body: patch,
        });
        setCurrentUser(response.user);
        return response.user;
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) clearSession();
        throw error;
      }
    },
    [clearSession, currentUser]
  );

  const value = useMemo(
    () => ({
      currentUser,
      authLoading,
      authError,
      clearSession,
      retrySession,
      login,
      adminLogin,
      register,
      logout,
      adminLogout,
      updateProfile,
    }),
    [
      currentUser,
      authLoading,
      authError,
      clearSession,
      retrySession,
      login,
      adminLogin,
      register,
      logout,
      adminLogout,
      updateProfile,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
