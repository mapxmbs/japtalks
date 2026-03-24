import React, { createContext, useContext, useState, useEffect, useRef, ReactNode } from 'react'
import { User, AuthContextType, UserRole } from '../types/auth'
import { googleAuthService } from '../services/googleAuth'
import axios from 'axios'
import toast from 'react-hot-toast'
import { APP_CONFIG, redirectTo, apiUrl } from '@japhub/shared'
import { useDiagnostics } from '../hooks/useDiagnostics'
import { isTokenExpired, getToken, getUser, clearAuth, saveUser, getTokenTimeRemaining } from '@japhub/shared'
import { ensureValidToken, setupVisibilityRefresh } from '@japhub/shared'

const AuthContext = createContext<AuthContextType | undefined>(undefined)

interface AuthProviderProps {
  children: ReactNode
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  // Sistema de diagnóstico
  const { logApiCall, logError } = useDiagnostics('AuthContext')
  
  // Cache de permissões para evitar chamadas repetidas
  const permissionsCacheRef = useRef<{ data: any; timestamp: number } | null>(null)
  const CACHE_DURATION = 10 * 60 * 1000 // 10 minutos (aumentado)
  
  // Flag para prevenir múltiplas inicializações simultâneas
  const isInitializingRef = useRef(false)
  const initTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    // Debounce para evitar múltiplas execuções
    if (initTimeoutRef.current) {
      clearTimeout(initTimeoutRef.current);
    }
    
    initTimeoutRef.current = setTimeout(async () => {
      const initAuth = async () => {
        // Prevenir múltiplas inicializações simultâneas
        if (isInitializingRef.current) {
          console.log('⏸️ [AuthContext] Inicialização já em andamento, ignorando...');
          return;
        }
        
        isInitializingRef.current = true;
        console.log('🔐 [AuthContext] Iniciando autenticação...', {
          timestamp: new Date().toISOString(),
          isInitializing: isInitializingRef.current,
          hasCache: !!permissionsCacheRef.current,
          currentUrl: window.location.href,
          currentSearch: window.location.search
        });
      
      try {
        setError(null)
        
        console.log('🚀 [AuthContext] INICIANDO PROCESSAMENTO DE AUTH');
        console.log('🚀 [AuthContext] Timestamp:', new Date().toISOString());
        
        // Verificar se há parâmetros de autenticação na URL
        console.log('🔍 [AuthContext] URL COMPLETA:', window.location.href);
        console.log('🔍 [AuthContext] SEARCH PARAMS:', window.location.search);
        console.log('🔍 [AuthContext] HASH:', window.location.hash);
        console.log('🔍 [AuthContext] PATHNAME:', window.location.pathname);
        
        const urlParams = new URLSearchParams(window.location.search)
        const authParam = urlParams.get('auth')
        
        console.log('🔍 [AuthContext] Verificando URL:', {
          url: window.location.href,
          search: window.location.search,
          hasAuthParam: !!authParam,
          authParamValue: authParam ? authParam.substring(0, 50) + '...' : 'null',
          allParams: Array.from(urlParams.entries())
        });
        
        if (authParam) {
          console.log('🔑 [AuthContext] Parâmetros de auth encontrados na URL');
          console.log('🔑 [AuthContext] authParam raw:', authParam);
          console.log('🔑 [AuthContext] authParam decoded:', decodeURIComponent(authParam));
          
          let urlToken: string | null = null
          let urlUser: string | null = null
          let urlRefreshToken: string | null = null
          try {
            const decoded = decodeURIComponent(authParam)
            // Suporte a payload em base64 (auth-app envia JSON em base64)
            if (/^[A-Za-z0-9+/=]+$/.test(decoded) && decoded.length > 50) {
              try {
                const payload = JSON.parse(decodeURIComponent(escape(atob(decoded))))
                urlToken = payload.token ?? null
                urlUser = typeof payload.user === 'string' ? payload.user : (payload.user ? JSON.stringify(payload.user) : null)
                urlRefreshToken = payload.refreshToken ?? null
              } catch {
                // Não é base64 JSON, continuar com parse antigo
              }
            }
            if (!urlToken || !urlUser) {
              const authData = new URLSearchParams(decoded)
              urlToken = authData.get('token')
              urlUser = authData.get('user')
              urlRefreshToken = authData.get('refreshToken')
            }
          } catch {
            const authData = new URLSearchParams(decodeURIComponent(authParam))
            urlToken = authData.get('token')
            urlUser = authData.get('user')
            urlRefreshToken = authData.get('refreshToken')
          }
          
          console.log('🔑 [AuthContext] Dados decodificados:', {
            hasToken: !!urlToken,
            hasUser: !!urlUser,
            hasRefreshToken: !!urlRefreshToken,
            tokenPreview: urlToken ? `${urlToken.substring(0, 20)}...` : 'null',
            userPreview: urlUser ? `${urlUser.substring(0, 50)}...` : 'null'
          });
          
          if (urlToken && urlUser) {
            // Salvar no localStorage local
            localStorage.setItem('japhub_token', urlToken)
            localStorage.setItem('japhub_user', urlUser)
            
            // Salvar refresh token se existir
            if (urlRefreshToken) {
              localStorage.setItem('japhub_refresh_token', urlRefreshToken)
            }
            
            // Limpar URL (remover parâmetros)
            window.history.replaceState({}, document.title, window.location.pathname)
            console.log('✅ [AuthContext] Dados de auth salvos no localStorage');
            
            // Verificar se os dados foram salvos corretamente
            console.log('🔍 [AuthContext] Verificando localStorage após salvar:');
            console.log('🔍 [AuthContext] japhub_token:', localStorage.getItem('japhub_token') ? 'EXISTS' : 'NULL');
            console.log('🔍 [AuthContext] japhub_user:', localStorage.getItem('japhub_user') ? 'EXISTS' : 'NULL');
            console.log('🔍 [AuthContext] japhub_refresh_token:', localStorage.getItem('japhub_refresh_token') ? 'EXISTS' : 'NULL');
          } else {
            console.log('❌ [AuthContext] Token ou user ausentes nos parâmetros');
          }
        } else {
          console.log('ℹ️ [AuthContext] Nenhum parâmetro de auth na URL');
        }
        
        // Verificar localStorage antes da validação
        console.log('🔍 [AuthContext] Verificando localStorage antes da validação:');
        console.log('🔍 [AuthContext] getToken():', getToken() ? 'EXISTS' : 'NULL');
        console.log('🔍 [AuthContext] getUser():', getUser() ? 'EXISTS' : 'NULL');
        console.log('🔍 [AuthContext] getToken() raw:', getToken());
        console.log('🔍 [AuthContext] getUser() raw:', getUser());
        
        const token = getToken()
        const userData = getUser()
        
        if (!token || !userData) {
          console.log('❌ [AuthContext] Sem token ou user, redirecionando para login...');
          redirectTo.login()
          return
        }
        
        // Se token expirado, tentar renovar com refresh token antes de desistir
        if (isTokenExpired(token)) {
          console.log('⏰ [AuthContext] Token expirado, tentando renovar...');
          try {
            const newToken = await ensureValidToken()
            if (newToken) {
              console.log('✅ [AuthContext] Token renovado com sucesso no init');
            } else {
              console.log('❌ [AuthContext] Refresh falhou, redirecionando para login...');
              clearAuth()
              toast.error('Sua sessão expirou')
              redirectTo.login()
              return
            }
          } catch {
            console.log('❌ [AuthContext] Erro ao renovar token, redirecionando para login...');
            clearAuth()
            toast.error('Sua sessão expirou')
            redirectTo.login()
            return
          }
        }
        
        const currentToken = getToken()!
        console.log(`📡 [AuthContext] Verificando permissões para user ${userData.id}...`);
        
        // Rotas de acesso direto por ACL — não exigem permissão "dashboard"
        const pathname = window.location.pathname;
        const isDirectAccessRoute =
          /^\/(table|inbox)\/[a-f0-9-]+/i.test(pathname) ||
          /^\/forms\/[a-f0-9-]+\/(table|inbox)/i.test(pathname) ||
          /^\/t\/[a-zA-Z0-9]+/i.test(pathname);
        
        if (isDirectAccessRoute) {
          console.log('🔓 [AuthContext] Rota de acesso direto detectada, pulando verificação de permissão dashboard');
        } else {
          let response;
          
          // Verificar cache primeiro
          const cached = permissionsCacheRef.current
          if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
            console.log('✅ [AuthContext] Usando permissões do cache');
            response = { data: cached.data }
          } else {
            logApiCall(`/permissions/user/${userData.id}/apps`);
            response = await axios.get(
              apiUrl.permissions.userApps(userData.id),
              { headers: { Authorization: `Bearer ${currentToken}` } }
            )
            console.log('✅ [AuthContext] Permissões verificadas com sucesso');
            
            permissionsCacheRef.current = {
              data: response.data,
              timestamp: Date.now()
            }
          }
          
          if (!response.data.success || !response.data?.data?.dashboard) {
            console.log('❌ [AuthContext] Sem permissão para acessar o Dashboard');
            toast.error('Você não tem permissão para acessar o Dashboard')
            setTimeout(() => redirectTo.apps(), 2000)
            return
          }
          
          console.log('✅ [AuthContext] Permissão para Dashboard confirmada');
        }
        
        // Converter dados do backend para formato do dashboard
        const dashboardUser: User = {
          id: userData.id,
          email: userData.email,
          name: userData.name,
          picture: userData.picture || 'https://via.placeholder.com/150',
          role: userData.role as UserRole,
          domain: userData.domain || 'japura.com.br',
          createdAt: userData.createdAt || new Date().toISOString(),
          updatedAt: userData.updatedAt || new Date().toISOString()
        }
        
        setUser(dashboardUser)
      } catch (error: any) {
        console.error('❌ [AuthContext] ERRO ao verificar autenticação:', error)
        console.error('❌ [AuthContext] Detalhes do erro:', {
          message: error.message,
          status: error.response?.status,
          data: error.response?.data,
          stack: error.stack
        });
        
        if (error.response?.status === 401) {
          console.log('🚫 [AuthContext] Erro 401 - Token inválido, redirecionando para login...');
          clearAuth()
          redirectTo.login()
        } else {
          console.log('⚠️ [AuthContext] Outro erro, mantendo na página');
          setError('Erro ao verificar autenticação')
          toast.error('Erro ao verificar permissões')
          setUser(null)
        }
        
      } finally {
        setIsLoading(false)
        isInitializingRef.current = false;
        console.log('✅ [AuthContext] Inicialização concluída');
      }
      }

      initAuth()
    }, 100); // Debounce de 100ms
    
    // Cleanup
    return () => {
      if (initTimeoutRef.current) {
        clearTimeout(initTimeoutRef.current);
      }
    };
  }, [])

  // Verificação proativa: renova token antes de expirar e detecta expiração
  useEffect(() => {
    if (!user) return;

    const interval = setInterval(async () => {
      const token = getToken();
      if (!token) return;

      const remaining = getTokenTimeRemaining(token);

      // Token expirado ou prestes a expirar: tentar renovar via refresh token
      if (remaining < 5 * 60) {
        try {
          const newToken = await ensureValidToken();
          if (!newToken) {
            clearAuth();
            toast.error('Sua sessão expirou');
            redirectTo.login();
          }
        } catch {
          clearAuth();
          toast.error('Sua sessão expirou');
          redirectTo.login();
        }
      }
    }, 60 * 1000);

    return () => clearInterval(interval);
  }, [user]);

  // Renova token ao voltar para a aba (setInterval é suspenso em background)
  useEffect(() => {
    if (!user) return;

    const cleanup = setupVisibilityRefresh(() => {
      clearAuth();
      toast.error('Sua sessão expirou');
      redirectTo.login();
    });

    return cleanup;
  }, [user]);

  const refreshUser = async () => {
    try {
      const token = localStorage.getItem('japhub_token')
      if (!token) {
        throw new Error('Token não encontrado')
      }

      // Chamada real para API
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001'}/api/auth/me`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      })

      if (!response.ok) {
        if (response.status === 401) {
          // Token inválido ou expirado
          localStorage.removeItem('japhub_token')
          setUser(null)
          throw new Error('Sessão expirada. Faça login novamente.')
        }
        throw new Error(`Erro ao buscar dados do usuário: ${response.statusText}`)
      }

      const result = await response.json()
      
      if (!result.success || !result.data) {
        throw new Error(result.message || 'Erro ao buscar dados do usuário')
      }

      // Mapear dados da API para o formato esperado
      const userData = result.data
      const user: User = {
        id: userData.id,
        email: userData.email,
        name: userData.name,
        picture: userData.picture || `https://ui-avatars.com/api/?name=${encodeURIComponent(userData.name)}&background=2563eb&color=fff`,
        role: userData.role as UserRole,
        domain: userData.email.split('@')[1] || '',
        createdAt: userData.createdAt || new Date().toISOString(),
        updatedAt: userData.updatedAt || new Date().toISOString()
      }
      
      setUser(user)
      setError(null)
      saveUser(user)
    } catch (error: any) {
      console.error('Erro ao atualizar dados do usuário:', error)
      setError(error.message || 'Erro ao atualizar dados do usuário')
      // Não remover token automaticamente - pode ser erro de rede
      if (error.message?.includes('Sessão expirada')) {
        localStorage.removeItem('japhub_token')
        setUser(null)
      }
      throw error
    }
  }

  const loginWithGoogle = async () => {
    try {
      setIsLoading(true)
      setError(null)
      
      // Usar serviço real de Google Auth
      const response = await googleAuthService.signIn()
      
      // Armazenar token
      if (response.token) {
        localStorage.setItem('japhub_token', response.token)
      }
      if (response.refreshToken) {
        localStorage.setItem('japhub_refresh_token', response.refreshToken)
      }
      
      // Buscar dados do usuário usando o token
      await refreshUser()
    } catch (error: any) {
      console.error('Erro no login:', error)
      setError(error.message || 'Erro no login com Google')
      throw error
    } finally {
      setIsLoading(false)
    }
  }

  const login = async (email: string, password: string) => {
    // Implementar login tradicional se necessário
    throw new Error('Login tradicional não implementado. Use loginWithGoogle.')
  }

  const logout = () => {
    try {
      clearAuth()
      setUser(null)
      setError(null)
      googleAuthService.signOut()
      
      // Redirecionar para login único
      redirectTo.login()
    } catch (error) {
      console.error('Erro no logout:', error)
      setError('Erro no logout')
    }
  }

  const value: AuthContextType = {
    user,
    isLoading,
    error,
    login,
    loginWithGoogle,
    logout,
    refreshUser,
    isAuthenticated: !!user
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth deve ser usado dentro de um AuthProvider')
  }
  return context
}

/**
 * Versão segura do useAuth que retorna null se estiver fora do AuthProvider.
 * Útil para providers que são siblings/children do AuthProvider durante HMR.
 */
export const useAuthSafe = (): AuthContextType | null => {
  return useContext(AuthContext) ?? null
}
