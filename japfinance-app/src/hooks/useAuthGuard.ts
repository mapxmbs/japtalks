import { useEffect, useState } from 'react';
import axios from 'axios';
import {
  APP_CONFIG,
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

const PERMISSION_KEY = 'japfinance';

export const useAuthGuard = (): AuthGuardState => {
  const [state, setState] = useState<AuthGuardState>({
    isReady: false,
    user: null,
    error: null,
  });

  useEffect(() => {
    let mounted = true;

    const initialize = async () => {
      try {
        const urlParams = new URLSearchParams(window.location.search);
        const authParam = urlParams.get('auth');

        if (authParam) {
          const authData = new URLSearchParams(decodeURIComponent(authParam));
          const urlToken = authData.get('token');
          const urlUser = authData.get('user');
          const urlRefreshToken = authData.get('refreshToken');

          if (urlToken && urlUser) {
            localStorage.setItem('japhub_token', urlToken);
            localStorage.setItem('japhub_user', urlUser);
            if (urlRefreshToken) {
              localStorage.setItem('japhub_refresh_token', urlRefreshToken);
            }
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

        // apiUrl.build() já retorna a URL completa, então não precisa de baseURL
        const { data } = await axios.get(apiUrl.permissions.userApps(user.id), {
          headers: { Authorization: `Bearer ${token}` },
        });

        const hasPermission = Boolean(data?.data?.[PERMISSION_KEY]);

        if (!hasPermission) {
          setState({
            isReady: false,
            user: null,
            error: 'Você não possui acesso ao JAPFinance.',
          });
          setTimeout(() => redirectTo.apps('japfinance'), 2000);
          return;
        }

        if (mounted) {
          setState({
            isReady: true,
            user,
            error: null,
          });
        }
      } catch (error: any) {
        console.error('Erro ao validar acesso ao JAPFinance:', error);
        clearAuth();
        setState({
          isReady: false,
          user: null,
          error: 'Erro ao validar acesso. Redirecionando...',
        });
        setTimeout(() => redirectTo.login(), 2000);
      }
    };

    initialize();

    return () => {
      mounted = false;
    };
  }, []);

  return state;
};

