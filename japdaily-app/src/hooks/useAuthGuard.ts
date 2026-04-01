import { useEffect, useState } from 'react';
import axios from 'axios';
import {
  apiUrl,
  clearAuth,
  getToken,
  getUser,
  getTokenTimeRemaining,
  isTokenExpired,
  redirectTo,
  ensureValidToken,
  setupVisibilityRefresh,
} from '@japhub/shared';

export interface AuthGuardState {
  isReady: boolean;
  user: any | null;
  error: string | null;
}

const PERMISSION_KEY = 'japdaily';

/**
 * Mesmo padrão do japfinance-app: estado no componente, timeout na API, refresh de token
 * e fallback em module-permissions (evita bloqueio quando app_access ainda não tem `japdaily`
 * ou cache do backend devolveu objeto antigo sem a chave).
 */
export const useAuthGuard = (): AuthGuardState => {
  const [state, setState] = useState<AuthGuardState>({
    isReady: false,
    user: null,
    error: null,
  });

  useEffect(() => {
    let mounted = true;
    let authTimeout: ReturnType<typeof setTimeout> | null = setTimeout(() => {
      if (!mounted) return;
      setState((prev) => {
        if (prev.isReady) return prev;
        return {
          isReady: true,
          user: getUser(),
          error: 'Timeout ao validar acesso. Tente atualizar a página.',
        };
      });
    }, 15000);

    const clearAuthTimeout = () => {
      if (authTimeout) {
        clearTimeout(authTimeout);
        authTimeout = null;
      }
    };

    const initialize = async () => {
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

        let token = getToken();
        const user = getUser();

        if (!token || !user) {
          clearAuthTimeout();
          redirectTo.login();
          return;
        }

        if (isTokenExpired(token)) {
          try {
            const newToken = await ensureValidToken();
            if (!newToken) {
              clearAuthTimeout();
              clearAuth();
              redirectTo.login({ endSession: true });
              return;
            }
            token = newToken;
          } catch {
            clearAuthTimeout();
            clearAuth();
            redirectTo.login({ endSession: true });
            return;
          }
        }

        let requestTimeoutId: ReturnType<typeof setTimeout> | null = null;
        const timeoutPromise = new Promise<never>((_, reject) => {
          requestTimeoutId = setTimeout(() => {
            reject(new Error('Timeout ao verificar permissões'));
          }, 8000);
        });

        const authHeader = { Authorization: `Bearer ${getToken() || token}` };
        const { data } = (await Promise.race([
          axios.get(apiUrl.permissions.userApps(user.id), {
            headers: authHeader,
            timeout: 8000,
          }),
          timeoutPromise,
        ])) as { data: { data?: Record<string, boolean> } };

        if (requestTimeoutId) {
          clearTimeout(requestTimeoutId);
          requestTimeoutId = null;
        }

        const isAdmin = String(user?.role || '').toLowerCase() === 'admin';
        let hasPermission = Boolean(data?.data?.[PERMISSION_KEY]) || isAdmin;

        if (!hasPermission) {
          try {
            const { data: checkData } = await axios.get(
              apiUrl.build('/module-permissions/check/japdaily'),
              { headers: authHeader, timeout: 8000 },
            );
            if (checkData?.data?.canAccess === true) {
              hasPermission = true;
            }
          } catch {
            /* ignora */
          }
        }

        if (!hasPermission) {
          clearAuthTimeout();
          if (mounted) {
            setState({
              isReady: true,
              user: null,
              error: 'Você não possui acesso ao JapDaily.',
            });
          }
          setTimeout(() => redirectTo.apps('japdaily'), 2000);
          return;
        }

        clearAuthTimeout();
        if (mounted) {
          setState({
            isReady: true,
            user,
            error: null,
          });
        }
      } catch (error: unknown) {
        clearAuthTimeout();
        const err = error as { response?: { status?: number; data?: { message?: string } }; message?: string };

        if (err?.response?.status === 401) {
          clearAuth();
          redirectTo.login({ endSession: true });
          return;
        }

        if (mounted) {
          setState({
            isReady: true,
            user: getUser(),
            error: err?.response?.data?.message || err?.message || 'Erro ao validar acesso.',
          });
        }
      }
    };

    void initialize();

    const refreshInterval = setInterval(async () => {
      const t = getToken();
      if (!t) return;
      const remaining = getTokenTimeRemaining(t);
      if (remaining < 60 * 60) {
        try {
          const newToken = await ensureValidToken();
          if (!newToken) {
            clearAuth();
            redirectTo.login({ endSession: true });
          }
        } catch {
          clearAuth();
          redirectTo.login({ endSession: true });
        }
      }
    }, 5 * 60 * 1000);

    const cleanupVisibility = setupVisibilityRefresh(() => {
      clearAuth();
      redirectTo.login({ endSession: true });
    });

    return () => {
      mounted = false;
      if (authTimeout) clearTimeout(authTimeout);
      clearInterval(refreshInterval);
      cleanupVisibility();
    };
  }, []);

  return state;
};
