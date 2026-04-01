import { useEffect, useState, useRef } from 'react';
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
          isReady: true, // Definir como true para não travar
          user: getUser(), // Tentar pegar usuário do localStorage
          error: 'Timeout ao validar acesso. Continuando...',
        });
      }
    }, 15000);

    const initialize = async () => {
      const startTime = Date.now();
      console.log('🔐 [useAuthGuard] initialize() iniciado', { timestamp: new Date().toISOString() });
      
      try {
        const urlParams = new URLSearchParams(window.location.search);
        const authParam = urlParams.get('auth');

        if (authParam) {
          console.log('🔐 [useAuthGuard] Processando authParam da URL');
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
                // Não é base64 JSON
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
          console.log('[useAuthGuard] Token expirado, tentando renovar...');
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

        // 1) Flag em app_access (hub). 2) Admin no perfil local. 3) Qualquer módulo financeiro em module_permissions
        // (evita bloqueio quando só existem permissões de módulo sem linha japfinance em app_access).
        let hasPermission =
          Boolean(data?.data?.[PERMISSION_KEY]) || String(user?.role || '').toLowerCase() === 'admin';

        if (!hasPermission) {
          const authHeader = { Authorization: `Bearer ${currentToken}` };
          const modules = ['japfinance', 'jappay', 'japreceive', 'japdaily'] as const;
          for (const mod of modules) {
            try {
              const { data: checkData } = await axios.get(
                apiUrl.build(`/module-permissions/check/${mod}`),
                { headers: authHeader, timeout: 8000 },
              );
              if (checkData?.data?.canAccess === true) {
                hasPermission = true;
                break;
              }
            } catch {
              /* tenta próximo módulo */
            }
          }
        }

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

    // Renovação proativa: verifica token a cada 60s e renova se perto de expirar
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

