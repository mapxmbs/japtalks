import { useEffect, useState } from 'react';
import axios from 'axios';
import {
  APP_CONFIG,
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
        // Verificar consistência da impersonação (token expirado, sessionStorage órfão, etc.)
        validateImpersonationState();

        // Processar parâmetros de autenticação da URL (vindos do auth-app)
        const urlParams = new URLSearchParams(window.location.search);
        const authParam = urlParams.get('auth');

        if (authParam) {
          // Novo login do auth-app → limpar qualquer impersonação existente
          if (isImpersonating()) {
            clearImpersonationData();
          }
          console.log('🔐 [useAuthGuard] Processando authParam da URL');
          let urlToken: string | null = null;
          let urlUser: string | null = null;
          let urlRefreshToken: string | null = null;
          try {
            const decoded = decodeURIComponent(authParam);
            // Suporte a payload em base64 (auth-app envia JSON em base64)
            if (/^[A-Za-z0-9+/=]+$/.test(decoded) && decoded.length > 50) {
              try {
                const payload = JSON.parse(decodeURIComponent(escape(atob(decoded))));
                urlToken = payload.token ?? null;
                urlUser = typeof payload.user === 'string' ? payload.user : (payload.user ? JSON.stringify(payload.user) : null);
                urlRefreshToken = payload.refreshToken ?? null;
              } catch {
                // Não é base64 JSON, continuar com parse antigo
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
          console.log('🔄 [useAuthGuard] Token expirado, tentando renovar...');
          try {
            const newToken = await ensureValidToken();
            if (!newToken) {
              clearAuth();
              redirectTo.login({ endSession: true });
              return;
            }
          } catch {
            clearAuth();
            redirectTo.login({ endSession: true });
            return;
          }
        }

        // Timeout de 8 segundos para a requisição
        let requestTimeoutId: NodeJS.Timeout | null = null;
        const timeoutPromise = new Promise<never>((_, reject) => {
          requestTimeoutId = setTimeout(() => {
            console.error('⏱️ [useAuthGuard] Timeout de 8s na requisição de permissões');
            reject(new Error('Timeout ao verificar permissões'));
          }, 8000);
        });

        const currentToken = getToken() || token;
        const { data } = await Promise.race([
          axios.get(apiUrl.permissions.userApps(user.id), {
            headers: { Authorization: `Bearer ${currentToken}` },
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

        if (error?.response?.status === 401) {
          clearAuth();
          redirectTo.login({ endSession: true });
          return;
        }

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

    const refreshInterval = setInterval(async () => {
      const token = getToken();
      if (!token) return;
      const remaining = getTokenTimeRemaining(token);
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
      if (authTimeout) {
        clearTimeout(authTimeout);
      }
      clearInterval(refreshInterval);
      cleanupVisibility();
    };
  }, []);

  return state;
};
