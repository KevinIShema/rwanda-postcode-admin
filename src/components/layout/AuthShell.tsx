'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { clearStoredToken, getStoredToken, redirectToLogin } from '@/services/apiClient';
import { AdminNav } from './AdminNav';

export function AuthShell({ children }: { children: ReactNode }) {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    if (window.location.pathname === '/login') {
      setIsReady(true);
      return;
    }

    if (!getStoredToken()) {
      redirectToLogin();
      return;
    }

    setIsReady(true);
  }, []);

  function logout() {
    clearStoredToken();
    window.location.href = '/login';
  }

  if (!isReady) return null;

  return (
    <>
      {typeof window !== 'undefined' && window.location.pathname !== '/login' ? <AdminNav onLogout={logout} /> : null}
      {children}
    </>
  );
}
