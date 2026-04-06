import { useEffect, useState } from 'react';
import axios from 'axios';
import {
  apiUrl,
  clearAuth,
  getToken,
  getUser,
  isTokenExpired,
  redirectTo,
  ensureValidToken,
} from '@japhub/shared';

export interface AuthGuardState {
  isReady: boolean;
  user: any | null;
  error: string | null;
}

const PERMISSION_KEY = 'japstation';

let authCache: AuthGuardState | null = null;
let initPromise: Promise<void> | null = null;
const subscribers = new Set<(s: AuthGuardState) => void>();

function publish(next: AuthGuardState) {
  authCache = next;
  subscribers.forEach((fn) => fn(next));
}

export function resetAuthGuardCache() {
  authCache = null;
  initPromise = null;
}

async function runInitialize(): Promise<void> {
  let authTimeout: ReturnType<typeof setTimeout> | null = setTimeout(() => {
    if (authCache?.isReady && authCache.user) return;
    publish({ isReady: true, user: getUser(), error: 'Timeout. Continuando com sessão local…' });
  }, 8_000);

  const clearT = () => { if (authTimeout) { clearTimeout(authTimeout); authTimeout = null; } };

  try {
    const authParam = (window as any).__JAPHUB_SSO_AUTH__ as string | undefined
      || new URLSearchParams(window.location.search).get('auth');
    if (authParam) {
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

    if (!token || !user) { clearT(); redirectTo.login(); return; }

    if (isTokenExpired(token)) {
      try {
        const fresh = await ensureValidToken();
        if (!fresh) { clearT(); clearAuth(); redirectTo.login({ endSession: true }); return; }
      } catch {
        clearT(); clearAuth(); redirectTo.login({ endSession: true }); return;
      }
    }

    // Admin: acesso imediato
    if (String(user?.role || '').toLowerCase() === 'admin') {
      clearT();
      publish({ isReady: true, user, error: null });
      return;
    }

    // UI imediata enquanto verifica permissão
    publish({ isReady: true, user, error: null });

    const { data } = await axios.get(apiUrl.permissions.userApps(user.id), {
      headers: { Authorization: `Bearer ${getToken() || token}` },
      timeout: 6_000,
    });

    if (!data?.data?.[PERMISSION_KEY]) {
      clearT();
      publish({ isReady: true, user: null, error: 'Você não possui acesso ao JapStation.' });
      setTimeout(() => redirectTo.apps('japstation'), 1500);
      return;
    }

    clearT();
    publish({ isReady: true, user, error: null });
  } catch (error: unknown) {
    clearT();
    const err = error as { response?: { status?: number; data?: { message?: string } } };
    if (err?.response?.status === 401) { clearAuth(); redirectTo.login({ endSession: true }); return; }
    publish({ isReady: true, user: getUser(), error: null });
  }
}

export const useAuthGuard = (): AuthGuardState => {
  const [state, setState] = useState<AuthGuardState>(
    () => authCache ?? { isReady: false, user: null, error: null },
  );

  useEffect(() => {
    const listener = (s: AuthGuardState) => setState(s);
    subscribers.add(listener);
    if (authCache) setState(authCache);
    if (!initPromise) {
      initPromise = runInitialize().finally(() => { initPromise = null; });
    }
    return () => { subscribers.delete(listener); };
  }, []);

  return state;
};
