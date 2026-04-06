import { useEffect, useState } from 'react';
import axios from 'axios';
import {
  apiUrl,
  clearAuth,
  getToken,
  getUser,
  isTokenExpired,
  getTokenTimeRemaining,
  redirectTo,
  ensureValidToken,
  setupVisibilityRefresh,
} from '@japhub/shared';
import { isImpersonating, clearImpersonationData, validateImpersonationState } from '../components/layout/ImpersonationBanner';

interface AuthGuardState {
  isReady: boolean;
  user: any | null;
  error: string | null;
}

const PERMISSION_KEY = 'vehicle';

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let h: ReturnType<typeof setTimeout>;
  const t = new Promise<never>((_, rej) => { h = setTimeout(() => rej(new Error('timeout')), ms); });
  return Promise.race([promise, t]).finally(() => clearTimeout(h!)) as Promise<T>;
}

export const useAuthGuard = (): AuthGuardState => {
  const [state, setState] = useState<AuthGuardState>({ isReady: false, user: null, error: null });

  useEffect(() => {
    let mounted = true;
    let authTimeout: ReturnType<typeof setTimeout> | null = setTimeout(() => {
      if (mounted && !state.isReady) {
        setState({ isReady: true, user: getUser(), error: 'Timeout. Continuando…' });
      }
    }, 8_000);

    const clearT = () => { if (authTimeout) { clearTimeout(authTimeout); authTimeout = null; } };

    const initialize = async () => {
      try {
        validateImpersonationState();
        const authParam = (window as any).__JAPHUB_SSO_AUTH__ as string | undefined
          || new URLSearchParams(window.location.search).get('auth');
        if (authParam) {
          if (isImpersonating()) clearImpersonationData();
          let urlToken: string | null = null;
          let urlUser: string | null = null;
          let urlRefreshToken: string | null = null;
          try {
            const decoded = decodeURIComponent(authParam);
            if (/^[A-Za-z0-9+/=]+$/.test(decoded) && decoded.length > 50) {
              try {
                const payload = JSON.parse(decodeURIComponent(escape(atob(decoded))));
                urlToken = payload.token ?? null;
                urlUser = typeof payload.user === 'string' ? payload.user : payload.user ? JSON.stringify(payload.user) : null;
                urlRefreshToken = payload.refreshToken ?? null;
              } catch { /* ignore */ }
            }
            if (!urlToken || !urlUser) {
              const q = new URLSearchParams(decoded);
              urlToken = q.get('token');
              urlUser = q.get('user');
              urlRefreshToken = q.get('refreshToken');
            }
          } catch {
            const q = new URLSearchParams(decodeURIComponent(authParam));
            urlToken = q.get('token');
            urlUser = q.get('user');
            urlRefreshToken = q.get('refreshToken');
          }
          if (urlToken && urlUser) {
            localStorage.setItem('japhub_token', urlToken);
            localStorage.setItem('japhub_user', urlUser);
            if (urlRefreshToken) localStorage.setItem('japhub_refresh_token', urlRefreshToken);
            delete (window as any).__JAPHUB_SSO_AUTH__;
            if (window.location.search.includes('auth=')) {
              window.history.replaceState({}, document.title, window.location.pathname);
            }
          }
        }

        const token = getToken();
        const user = getUser();
        if (!token || !user) { redirectTo.login(); return; }

        if (isTokenExpired(token)) {
          try {
            const fresh = await withTimeout(ensureValidToken(), 6_000);
            if (!fresh) { clearAuth(); redirectTo.login({ endSession: true }); return; }
          } catch {
            clearAuth(); redirectTo.login({ endSession: true }); return;
          }
        }

        // Admin: acesso imediato
        if (String(user?.role || '').toLowerCase() === 'admin') {
          if (mounted) { clearT(); setState({ isReady: true, user, error: null }); }
          return;
        }

        const currentToken = getToken() || token;
        const { data } = await withTimeout(
          axios.get(apiUrl.permissions.userApps(user.id), {
            headers: { Authorization: `Bearer ${currentToken}` },
            timeout: 6_000,
          }),
          8_000,
        );

        if (!data?.data?.[PERMISSION_KEY]) {
          if (mounted) {
            clearT();
            setState({ isReady: true, user: null, error: 'Você não possui acesso ao JapLog.' });
            setTimeout(() => redirectTo.apps('vehicle'), 1500);
          }
          return;
        }

        if (mounted) { clearT(); setState({ isReady: true, user, error: null }); }
      } catch (error: any) {
        if (error?.response?.status === 401) { clearAuth(); redirectTo.login({ endSession: true }); return; }
        if (mounted) { clearT(); setState({ isReady: true, user: getUser(), error: null }); }
      }
    };

    initialize();

    const refreshInterval = setInterval(async () => {
      const t = getToken();
      if (!t) return;
      if (getTokenTimeRemaining(t) < 3600) {
        try {
          const ok = await ensureValidToken();
          if (!ok) { clearAuth(); redirectTo.login({ endSession: true }); }
        } catch { clearAuth(); redirectTo.login({ endSession: true }); }
      }
    }, 5 * 60_000);

    const cleanupVis = setupVisibilityRefresh(() => {
      clearAuth();
      redirectTo.login({ endSession: true });
    });

    return () => {
      mounted = false;
      clearT();
      clearInterval(refreshInterval);
      cleanupVis();
    };
  }, []);

  return state;
};
