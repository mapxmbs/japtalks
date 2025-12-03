import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { authService } from '../services/authService';
import { User } from '../types/user';
import axios from 'axios';
import toast from 'react-hot-toast';
import { APP_CONFIG, redirectTo, apiUrl } from '@japhub/shared';
import { isTokenExpired, getToken, getUser, clearAuth } from '@japhub/shared';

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
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    const initAuth = async () => {
      try {
        // Verificar se há parâmetros de autenticação na URL
        const urlParams = new URLSearchParams(window.location.search);
        const authParam = urlParams.get('auth');
        
        if (authParam) {
          // Decodificar parâmetros de autenticação
          const authData = new URLSearchParams(decodeURIComponent(authParam));
          const urlToken = authData.get('token');
          const urlUser = authData.get('user');
          const urlRefreshToken = authData.get('refreshToken');
          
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
          redirectTo.login();
          return;
        }

        // Verificar se o token está expirado
        const userData = JSON.parse(userStr);
        if (isTokenExpired(token)) {
          clearAuth();
          toast.error('Sua sessão expirou');
          redirectTo.login();
          return;
        }
        
        // Verificar acesso ao frontend administrativo
        const response = await axios.get(
          apiUrl.permissions.userApps(userData.id),
          { headers: { Authorization: `Bearer ${token}` } }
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
          redirectTo.login();
        } else {
          toast.error('Erro ao verificar permissões');
        }
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();
    
    // Cleanup function
    return () => {
      if (sessionTimeout) {
        clearTimeout(sessionTimeout);
      }
    };
  }, []);

  const login = async (email: string, password: string) => {
    // Login agora é feito via Auth-App (Login Único)
    // Redirecionar para login único
    redirectTo.login();
  };

  const logout = () => {
    clearAuth();
    setUser(null);
    
    // Limpar timeout de sessão
    if (sessionTimeout) {
      clearTimeout(sessionTimeout);
      setSessionTimeout(null);
    }
    
    // Redirecionar para login único
    redirectTo.login();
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
