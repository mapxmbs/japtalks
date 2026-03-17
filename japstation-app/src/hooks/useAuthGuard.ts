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

interface AuthGuardState {
  isReady: boolean;
  user: any | null;
  error: string | null;
}

const PERMISSION_KEY = 'japstation';

export const useAuthGuard = (): AuthGuardState => {
  const [state, setState] = useState<AuthGuardState>({
    isReady: false,
    user: null,
    error: null,
  });

  useEffect(() => {
    let mounted = true;
    let authTimeout: ReturnType<typeof setTimeout> | null = null;

    authTimeout = setTimeout(() => {
      if (mounted && !state.isReady) {
        setState({
          isReady: true,
          user: getUser(),
          error: 'Timeout ao validar acesso. Continuando...',
        });
      }
    }, 15000);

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
                urlUser = typeof payload.user === 'string' ? payload.user : (payload.user ? JSON.stringify(payload.user) : null);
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
          redirectTo.login();
          return;
        }

        if (isTokenExpired(token)) {
          clearAuth();
          redirectTo.login();
          return;
        }

        const { data } = await axios.get(apiUrl.permissions.userApps(user.id), {
          headers: { Authorization: `Bearer ${token}` },
        });

        const hasPermission = Boolean(data?.data?.[PERMISSION_KEY]);

        if (!hasPermission) {
          setState({
            isReady: true,
            user: null,
            error: 'Você não possui acesso ao JapStation.',
          });
          setTimeout(() => redirectTo.apps('japstation'), 2000);
          return;
        }

        if (mounted) {
          setState({ isReady: true, user, error: null });
          if (authTimeout) {
            clearTimeout(authTimeout);
            authTimeout = null;
          }
        }
      } catch (error: any) {
        clearAuth();
        setState({
          isReady: true,
          user: getUser(),
          error: error?.response?.data?.message || 'Erro ao validar acesso.',
        });
        if (authTimeout) {
          clearTimeout(authTimeout);
          authTimeout = null;
        }
      }
    };

    initialize();

    return () => {
      mounted = false;
      if (authTimeout) clearTimeout(authTimeout);
    };
  }, []);

  return state;
};
