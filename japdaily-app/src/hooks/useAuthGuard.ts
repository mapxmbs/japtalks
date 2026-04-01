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
  resolveAuthBaseUrl,
} from '@japhub/shared';

export interface AuthGuardState {
  isReady: boolean;
  user: any | null;
  error: string | null;
}

/** user no localStorage pode usar `id` ou `userId`; JWT pode trazer `sub` / `userId`. */
function decodeJwtPayloadSub(token: string): string | null {
  try {
    const part = token.split('.')[1];
    if (!part) return null;
    const json = atob(part.replace(/-/g, '+').replace(/_/g, '/'));
    const payload = JSON.parse(json) as Record<string, unknown>;
    const v = payload.userId ?? payload.sub ?? payload.id;
    return v != null && String(v).length > 0 ? String(v) : null;
  } catch {
    return null;
  }
}

function resolveSessionUserId(user: any, token: string): string | null {
  if (user?.id != null && String(user.id).trim() !== '') return String(user.id);
  if (user?.userId != null && String(user.userId).trim() !== '') return String(user.userId);
  return decodeJwtPayloadSub(token);
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let handle: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    handle = setTimeout(() => reject(new Error(label)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(handle!)) as Promise<T>;
}

/**
 * Entrada no app: token válido + (admin OU app_access.japdaily OU canAccess no check japdaily).
 * Checagens em paralelo, timeouts agressivos, id do usuário também lido do JWT.
 */
export const useAuthGuard = (): AuthGuardState => {
  const [state, setState] = useState<AuthGuardState>({
    isReady: false,
    user: null,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;

    const safeSet = (next: AuthGuardState) => {
      if (!cancelled) setState(next);
    };

    const goLogin = (endSession?: boolean) => {
      try {
        redirectTo.login(endSession ? { endSession: true } : undefined);
      } catch {
        window.location.assign(`${resolveAuthBaseUrl()}/login`);
      }
    };

    const run = async () => {
      const authParam = new URLSearchParams(window.location.search).get('auth');
      if (authParam) {
        try {
          let urlToken: string | null = null;
          let urlUser: string | null = null;
          let urlRefreshToken: string | null = null;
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
            const q = new URLSearchParams(decoded);
            urlToken = q.get('token');
            urlUser = q.get('user');
            urlRefreshToken = q.get('refreshToken');
          }
          if (urlToken && urlUser) {
            localStorage.setItem('japhub_token', urlToken);
            localStorage.setItem('japhub_user', urlUser);
            if (urlRefreshToken) localStorage.setItem('japhub_refresh_token', urlRefreshToken);
            window.history.replaceState({}, document.title, window.location.pathname);
          }
        } catch {
          //
        }
      }

      let token = getToken();
      const user = getUser();

      if (!token || !user) {
        safeSet({ isReady: true, user: null, error: 'Sessão não encontrada. Redirecionando ao login…' });
        goLogin();
        return;
      }

      if (isTokenExpired(token)) {
        try {
          const newToken = await withTimeout(ensureValidToken(), 12_000, 'refresh-timeout');
          if (!newToken) {
            clearAuth();
            safeSet({ isReady: true, user: null, error: 'Sessão expirada.' });
            goLogin(true);
            return;
          }
          token = newToken;
        } catch {
          clearAuth();
          safeSet({ isReady: true, user: null, error: 'Sessão expirada.' });
          goLogin(true);
          return;
        }
      }

      const effectiveToken = getToken() || token;
      const authHeader = { Authorization: `Bearer ${effectiveToken}` };
      const userId = resolveSessionUserId(user, effectiveToken);

      const modReq = axios
        .get(apiUrl.build('/module-permissions/check/japdaily'), {
          headers: authHeader,
          timeout: 12_000,
        })
        .then((r) => r.data)
        .catch(() => null);

      const appsReq =
        userId != null
          ? axios
              .get(apiUrl.permissions.userApps(userId), {
                headers: authHeader,
                timeout: 12_000,
              })
              .then((r) => r.data)
              .catch(() => null)
          : Promise.resolve(null);

      let modRes: { success?: boolean; data?: { canAccess?: boolean } } | null;
      let appsRes: { success?: boolean; data?: Record<string, boolean> } | null;

      try {
        [modRes, appsRes] = await withTimeout(Promise.all([modReq, appsReq]), 14_000, 'perm-timeout');
      } catch {
        modRes = null;
        appsRes = null;
      }

      if (cancelled) return;

      const isAdmin = String(user?.role || '').toLowerCase() === 'admin';
      const modOk = modRes?.success === true && modRes?.data?.canAccess === true;
      const appsOk = appsRes?.success === true && appsRes?.data?.japdaily === true;
      const hasPermission = isAdmin || modOk || appsOk;

      if (!hasPermission) {
        safeSet({
          isReady: true,
          user: null,
          error: 'Você não possui acesso ao JapDaily.',
        });
        setTimeout(() => redirectTo.apps('japdaily'), 2000);
        return;
      }

      safeSet({ isReady: true, user, error: null });
    };

    void run().catch((e: unknown) => {
      if (cancelled) return;
      const err = e as { response?: { status?: number } };
      if (err?.response?.status === 401) {
        clearAuth();
        goLogin(true);
        return;
      }
      safeSet({
        isReady: true,
        user: getUser(),
        error: 'Não foi possível validar o acesso. Confira se o backend está no ar (porta 3001) e tente de novo.',
      });
    });

    return () => {
      cancelled = true;
    };
  }, []);

  return state;
};
