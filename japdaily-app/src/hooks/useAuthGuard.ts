import { useEffect, useState } from 'react';
import axios from 'axios';
import {
  apiUrl,
  clearAuth,
  getToken,
  getUser,
  isTokenExpired,
  ensureValidToken,
} from '@japhub/shared';

export interface AuthGuardState {
  isReady: boolean;
  user: any | null;
  error: string | null;
}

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

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let handle: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    handle = setTimeout(() => reject(new Error('timeout')), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(handle!)) as Promise<T>;
}

export const useAuthGuard = (): AuthGuardState => {
  const [state, setState] = useState<AuthGuardState>({
    isReady: false,
    user: null,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;
    const safeSet = (next: AuthGuardState) => { if (!cancelled) setState(next); };

    const run = async () => {
      try {
        // SSO: ler do global (index.html já extraiu ?auth= antes do Vite carregar) ou da URL
        const authParam = (window as any).__JAPHUB_SSO_AUTH__ as string | undefined
          || new URLSearchParams(window.location.search).get('auth');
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
            if (urlToken && urlUser) {
              localStorage.setItem('japhub_token', urlToken);
              localStorage.setItem('japhub_user', urlUser);
              if (urlRefreshToken) localStorage.setItem('japhub_refresh_token', urlRefreshToken);
              delete (window as any).__JAPHUB_SSO_AUTH__;
              // Limpar URL caso index.html não tenha feito (acesso direto via query param)
              if (window.location.search.includes('auth=')) {
                window.history.replaceState({}, document.title, window.location.pathname);
              }
            }
          } catch { /* ignore */ }
        }

        let token = getToken();
        const user = getUser();

        if (!token || !user) {
          safeSet({ isReady: true, user: null, error: 'Sessão não encontrada. Faça login para acessar o JapDaily.' });
          return;
        }

        if (isTokenExpired(token)) {
          try {
            const newToken = await withTimeout(ensureValidToken(), 6_000);
            if (!newToken) {
              clearAuth();
              safeSet({ isReady: true, user: null, error: 'Sessão expirada. Faça login novamente.' });
              return;
            }
            token = newToken;
          } catch {
            clearAuth();
            safeSet({ isReady: true, user: null, error: 'Sessão expirada. Faça login novamente.' });
            return;
          }
        }

        // Admin: acesso imediato sem rede
        const isAdmin = String(user?.role || '').toLowerCase() === 'admin';
        if (isAdmin) {
          safeSet({ isReady: true, user, error: null });
          return;
        }

        // Usuário comum: verificar permissão
        const effectiveToken = getToken() || token;
        const userId = resolveSessionUserId(user, effectiveToken);
        try {
          const res = userId
            ? await withTimeout(
                axios.get(apiUrl.permissions.userApps(userId), {
                  headers: { Authorization: `Bearer ${effectiveToken}` },
                  timeout: 6_000,
                }).then(r => r.data),
                8_000,
              )
            : null;

          if (cancelled) return;
          const hasAccess = res?.success === true && res?.data?.japdaily === true;
          if (hasAccess) {
            safeSet({ isReady: true, user, error: null });
          } else {
            safeSet({ isReady: true, user: null, error: 'Você não possui acesso ao JapDaily. Solicite permissão ao administrador.' });
          }
        } catch {
          if (cancelled) return;
          // Em caso de falha de rede, permitir acesso (fail-open para não bloquear)
          safeSet({ isReady: true, user, error: null });
        }
      } catch {
        // Catch absoluto — nunca deixar o app sem estado
        if (!cancelled) {
          safeSet({ isReady: true, user: getUser(), error: getUser() ? null : 'Erro inesperado. Faça login novamente.' });
        }
      }
    };

    run();
    return () => { cancelled = true; };
  }, []);

  return state;
};
