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

const PERMISSION_KEY = 'vehicle';

export const useAuthGuard = (): AuthGuardState => {
  const [state, setState] = useState<AuthGuardState>({
    isReady: false,
    user: null,
    error: null,
  });

  useEffect(() => {
    console.log('🔐 [useAuthGuard] useEffect iniciado', { timestamp: new Date().toISOString() });

    let mounted = true;
    let authTimeout: NodeJS.Timeout | null = null;

    // Timeout de segurança: garantir que sempre define isReady após 15 segundos
    authTimeout = setTimeout(() => {
      if (mounted && !state.isReady) {
        console.error('⏱️ [useAuthGuard] TIMEOUT de 15s - forçando isReady = true com erro', {
          timestamp: new Date().toISOString()
        });
        setState({
          isReady: true,
          user: getUser(),
          error: 'Timeout ao validar acesso. Continuando...',
        });
      }
    }, 15000);

    const initialize = async () => {
      console.log('🔐 [useAuthGuard] initialize() iniciado', { timestamp: new Date().toISOString() });

      try {
        // Processar parâmetros de autenticação da URL (vindos do auth-app)
        const urlParams = new URLSearchParams(window.location.search);
        const authParam = urlParams.get('auth');

        if (authParam) {
          console.log('🔐 [useAuthGuard] Processando authParam da URL');
          const authData = new URLSearchParams(decodeURIComponent(authParam));
          const urlToken = authData.get('token');
          const urlUser = authData.get('user');
          const urlRefreshToken = authData.get('refreshToken');

          if (urlToken && urlUser) {
            console.log('🔐 [useAuthGuard] Salvando credenciais do URL');
            localStorage.setItem('japhub_token', urlToken);
            localStorage.setItem('japhub_user', urlUser);
            if (urlRefreshToken) {
              localStorage.setItem('japhub_refresh_token', urlRefreshToken);
            }
            // Limpar URL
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

        // Timeout de 8 segundos para a requisição
        let requestTimeoutId: NodeJS.Timeout | null = null;
        const timeoutPromise = new Promise<never>((_, reject) => {
          requestTimeoutId = setTimeout(() => {
            console.error('⏱️ [useAuthGuard] Timeout de 8s na requisição de permissões');
            reject(new Error('Timeout ao verificar permissões'));
          }, 8000);
        });

        const { data } = await Promise.race([
          axios.get(apiUrl.permissions.userApps(user.id), {
            headers: { Authorization: `Bearer ${token}` },
          }),
          timeoutPromise,
        ]) as any;

        // Cancelar timeout se a requisição completou com sucesso
        if (requestTimeoutId) {
          clearTimeout(requestTimeoutId);
          requestTimeoutId = null;
        }

        const hasPermission = Boolean(data?.data?.[PERMISSION_KEY]);

        if (!hasPermission) {
          setState({
            isReady: false,
            user: null,
            error: 'Você não possui acesso ao JapLog.',
          });
          setTimeout(() => redirectTo.apps('vehicle'), 2000);
          return;
        }

        if (mounted) {
          setState({
            isReady: true,
            user,
            error: null,
          });
          if (authTimeout) {
            clearTimeout(authTimeout);
            authTimeout = null;
          }
        }
      } catch (error: any) {
        if (process.env.NODE_ENV === 'development') {
          console.error('Erro ao validar acesso:', error?.message);
        }
        clearAuth();
        setState({
          isReady: true,
          user: getUser(),
          error: error?.response?.data?.message || 'Erro ao validar acesso. Continuando...',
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
      if (authTimeout) {
        clearTimeout(authTimeout);
      }
    };
  }, []);

  return state;
};
