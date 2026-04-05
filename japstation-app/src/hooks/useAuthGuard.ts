import { useEffect, useState } from 'react';
import axios from 'axios';
import {
  apiUrl,
  clearAuth,
  getToken,
  getUser,
  isTokenExpired,
  redirectTo,
} from '@japhub/shared';

export interface AuthGuardState {
  isReady: boolean;
  user: any | null;
  error: string | null;
}

const PERMISSION_KEY = 'japstation';

/** Estado compartilhado — evita nova requisição e “Carregando…” a cada tela que usa o hook */
let authCache: AuthGuardState | null = null;
let initPromise: Promise<void> | null = null;
const subscribers = new Set<(s: AuthGuardState) => void>();

function publish(next: AuthGuardState) {
  authCache = next;
  subscribers.forEach((fn) => fn(next));
}

/** Para testes ou logout global (opcional) */
export function resetAuthGuardCache() {
  authCache = null;
  initPromise = null;
}

async function runInitialize(): Promise<void> {
  let authTimeout: ReturnType<typeof setTimeout> | null = setTimeout(() => {
    if (authCache?.isReady && authCache.user) return;
    publish({
      isReady: true,
      user: getUser(),
      error: 'Timeout ao validar acesso. Continuando com sessão local…',
    });
  }, 12000);

  const clearAuthTimeout = () => {
    if (authTimeout) {
      clearTimeout(authTimeout);
      authTimeout = null;
    }
  };

  try {
    const urlParams = new URLSearchParams(window.location.search);
    const authParam = urlParams.get('auth');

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
            urlUser =
              typeof payload.user === 'string'
                ? payload.user
                : payload.user
                  ? JSON.stringify(payload.user)
                  : null;
            urlRefreshToken = payload.refreshToken ?? null;
          } catch {
            //
          }
        }
        if (!urlToken || !urlUser) {
          const authData = new URLSearchParams(decoded);
          urlToken = authData.get('token');
          urlUser = authData.get('user');
          urlRefreshToken = authData.get('refreshToken');
        }
      } catch {
        const authData = new URLSearchParams(decodeURIComponent(authParam));
        urlToken = authData.get('token');
        urlUser = authData.get('user');
        urlRefreshToken = authData.get('refreshToken');
      }

      if (urlToken && urlUser) {
        localStorage.setItem('japhub_token', urlToken);
        localStorage.setItem('japhub_user', urlUser);
        if (urlRefreshToken) localStorage.setItem('japhub_refresh_token', urlRefreshToken);
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    }

    const token = getToken();
    const user = getUser();

    if (!token || !user) {
      clearAuthTimeout();
      redirectTo.login();
      return;
    }

    if (isTokenExpired(token)) {
      clearAuthTimeout();
      clearAuth();
      redirectTo.login({ endSession: true });
      return;
    }

    // UI imediata: token válido localmente; permissão é confirmada em seguida
    publish({ isReady: true, user, error: null });

    const { data } = await axios.get(apiUrl.permissions.userApps(user.id), {
      headers: { Authorization: `Bearer ${token}` },
      timeout: 10_000,
    });

    const hasPermission = Boolean(data?.data?.[PERMISSION_KEY]);

    if (!hasPermission) {
      clearAuthTimeout();
      publish({
        isReady: true,
        user: null,
        error: 'Você não possui acesso ao JapStation.',
      });
      setTimeout(() => redirectTo.apps('japstation'), 2000);
      return;
    }

    clearAuthTimeout();
    publish({ isReady: true, user, error: null });
  } catch (error: unknown) {
    clearAuthTimeout();
    clearAuth();
    const err = error as { response?: { data?: { message?: string } } };
    publish({
      isReady: true,
      user: getUser(),
      error: err?.response?.data?.message || 'Erro ao validar acesso.',
    });
  }
}

export const useAuthGuard = (): AuthGuardState => {
  const [state, setState] = useState<AuthGuardState>(
    () => authCache ?? { isReady: false, user: null, error: null }
  );

  useEffect(() => {
    const listener = (s: AuthGuardState) => setState(s);
    subscribers.add(listener);

    if (authCache) {
      setState(authCache);
    }

    if (!initPromise) {
      initPromise = runInitialize().finally(() => {
        initPromise = null;
      });
    }

    return () => {
      subscribers.delete(listener);
    };
  }, []);

  return state;
};
