import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User } from '../types/user';
import axios from 'axios';
import toast from 'react-hot-toast';
import { redirectTo, apiUrl } from '@japhub/shared';
import { isTokenExpired, clearAuth, ensureValidToken, setupVisibilityRefresh, getTokenTimeRemaining } from '@japhub/shared';

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  isLoading: boolean;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth deve ser usado dentro de um AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionTimeout, setSessionTimeout] = useState<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const initAuth = async () => {
      try {
        // Verificar se há parâmetros de autenticação na URL
        const urlParams = new URLSearchParams(window.location.search);
        const authParam = urlParams.get('auth');
        
        if (authParam) {
          let urlToken: string | null = null;
          let urlUser: string | null = null;
          let urlRefreshToken: string | null = null;
          try {
            const decoded = decodeURIComponent(authParam);
            // Suporte a payload em base64 (auth-app envia JSON em base64 para evitar & no user)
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
            // Salvar no localStorage local
            localStorage.setItem('japhub_token', urlToken);
            localStorage.setItem('japhub_user', urlUser);
            
            // Salvar refresh token se existir
            if (urlRefreshToken) {
              localStorage.setItem('japhub_refresh_token', urlRefreshToken);
            }
            
            // Limpar URL (remover parâmetros)
            window.history.replaceState({}, document.title, window.location.pathname);
          }
        }
        
        const token = localStorage.getItem('japhub_token');
        const userStr = localStorage.getItem('japhub_user');
        
        // Sem token - redirecionar para login único
        if (!token || !userStr) {
          redirectTo.loginWithRedirect(window.location.href);
          return;
        }

        const userData = JSON.parse(userStr);
        let activeToken = token;
        if (isTokenExpired(token)) {
          try {
            const newToken = await ensureValidToken();
            if (!newToken) {
              clearAuth();
              toast.error('Sua sessão expirou');
              redirectTo.loginWithRedirect(window.location.href);
              return;
            }
            activeToken = newToken;
          } catch {
            clearAuth();
            toast.error('Sua sessão expirou');
            redirectTo.loginWithRedirect(window.location.href);
            return;
          }
        }
        
        // Verificar acesso ao frontend administrativo
        const response = await axios.get(
          apiUrl.permissions.userApps(userData.id),
          { headers: { Authorization: `Bearer ${activeToken}` } }
        );
        
        if (!response.data.success || !response.data.data.frontend) {
          toast.error('Você não tem permissão para acessar o Frontend Administrativo');
          setTimeout(() => redirectTo.apps(), 2000);
          return;
        }

        // Converter dados do backend para formato do frontend
        const frontendUser: User = {
          id: userData.id,
          email: userData.email,
          name: userData.name,
          role: userData.role,
          department: userData.department || '',
          isActive: userData.isActive !== false,
          createdAt: userData.createdAt || new Date().toISOString(),
          updatedAt: userData.updatedAt || new Date().toISOString()
        };
        
        setUser(frontendUser);

        // Configurar timeout de sessão (fallback de segurança)
        const timeout = setTimeout(() => {
          logout();
        }, 8 * 60 * 60 * 1000);
        setSessionTimeout(timeout);
      } catch (error: any) {
        console.error('Erro ao verificar autenticação:', error);
        
        if (error.response?.status === 401) {
          // Token inválido - redirecionar para login
          clearAuth();
          redirectTo.loginWithRedirect(window.location.href);
        } else {
          toast.error('Erro ao verificar permissões');
        }
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();

    let refreshFailCount = 0;
    const MAX_REFRESH_FAILURES = 3;

    const tryRefresh = async (): Promise<boolean> => {
      try {
        const newToken = await ensureValidToken();
        if (newToken) {
          refreshFailCount = 0;
          return true;
        }
        refreshFailCount++;
      } catch {
        refreshFailCount++;
      }
      return false;
    };

    const refreshInterval = setInterval(async () => {
      const t = localStorage.getItem('japhub_token');
      if (!t) return;
      const remaining = getTokenTimeRemaining(t);
      if (remaining > 0 && remaining < 10 * 60) {
        const ok = await tryRefresh();
        if (!ok && refreshFailCount >= MAX_REFRESH_FAILURES) {
          logout();
        }
      }
    }, 30 * 1000);

    const cleanupVisibility = setupVisibilityRefresh(() => {
      tryRefresh().then((ok) => {
        if (!ok && refreshFailCount >= MAX_REFRESH_FAILURES) {
          logout();
        }
      });
    });

    return () => {
      if (sessionTimeout) {
        clearTimeout(sessionTimeout);
      }
      clearInterval(refreshInterval);
      cleanupVisibility();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = async (_email: string, _password: string) => {
    // Login agora é feito via Auth-App (Login Único)
    redirectTo.loginWithRedirect(window.location.href);
  };

  const logout = () => {
    clearAuth();
    setUser(null);

    // Limpar timeout de sessão
    if (sessionTimeout) {
      clearTimeout(sessionTimeout);
      setSessionTimeout(null);
    }

    // Redirecionar para a home inicial (seletor de apps), não para a tela de login
    redirectTo.apps('admin');
  };

  const value: AuthContextType = {
    user,
    login,
    logout,
    isLoading,
    isAuthenticated: !!user,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
