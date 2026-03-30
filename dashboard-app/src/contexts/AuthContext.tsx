import React, { createContext, useContext, useState, useEffect, useRef, ReactNode } from 'react'
import { User, AuthContextType, UserRole } from '../types/auth'
import { googleAuthService } from '../services/googleAuth'
import axios from 'axios'
import toast from 'react-hot-toast'
import { redirectTo, apiUrl } from '@japhub/shared'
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
  
  const { logApiCall } = useDiagnostics('AuthContext')
  
  const permissionsCacheRef = useRef<{ data: any; timestamp: number } | null>(null)
  const CACHE_DURATION = 10 * 60 * 1000
  
  const isInitializingRef = useRef(false)

  useEffect(() => {
    const initAuth = async () => {
      if (isInitializingRef.current) {
        return;
      }
      
      isInitializingRef.current = true;
      
      try {
        setError(null)
        
        const urlParams = new URLSearchParams(window.location.search)
        const authParam = urlParams.get('auth')
        
        if (authParam) {
          let urlToken: string | null = null
          let urlUser: string | null = null
          let urlRefreshToken: string | null = null
          try {
            const decoded = decodeURIComponent(authParam)
            if (/^[A-Za-z0-9+/=]+$/.test(decoded) && decoded.length > 50) {
              try {
                const payload = JSON.parse(decodeURIComponent(escape(atob(decoded))))
                urlToken = payload.token ?? null
                urlUser = typeof payload.user === 'string' ? payload.user : (payload.user ? JSON.stringify(payload.user) : null)
                urlRefreshToken = payload.refreshToken ?? null
              } catch {
                // Not base64 JSON, continue with legacy parse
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
          
          if (urlToken && urlUser) {
            localStorage.setItem('japhub_token', urlToken)
            localStorage.setItem('japhub_user', urlUser)
            
            if (urlRefreshToken) {
              localStorage.setItem('japhub_refresh_token', urlRefreshToken)
            }
            
            window.history.replaceState({}, document.title, window.location.pathname)
          }
        }
        
        const token = getToken()
        const userData = getUser()
        
        if (!token || !userData) {
          redirectTo.login()
          return
        }
        
        if (isTokenExpired(token)) {
          try {
            const newToken = await ensureValidToken()
            if (!newToken) {
              clearAuth()
              toast.error('Sua sessão expirou')
              redirectTo.login({ endSession: true })
              return
            }
          } catch {
            clearAuth()
            toast.error('Sua sessão expirou')
            redirectTo.login({ endSession: true })
            return
          }
        }
        
        const currentToken = getToken()!
        
        const pathname = window.location.pathname;
        const isDirectAccessRoute =
          /^\/(table|inbox)\/[a-f0-9-]+/i.test(pathname) ||
          /^\/forms\/[a-f0-9-]+\/(table|inbox)/i.test(pathname) ||
          /^\/t\/[a-zA-Z0-9]+/i.test(pathname);
        
        if (!isDirectAccessRoute) {
          let response;
          
          const cached = permissionsCacheRef.current
          if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
            response = { data: cached.data }
          } else {
            logApiCall(`/permissions/user/${userData.id}/apps`);
            response = await axios.get(
              apiUrl.permissions.userApps(userData.id),
              { headers: { Authorization: `Bearer ${currentToken}` } }
            )
            
            permissionsCacheRef.current = {
              data: response.data,
              timestamp: Date.now()
            }
          }
          
          if (!response.data.success || !response.data?.data?.dashboard) {
            toast.error('Você não tem permissão para acessar o Dashboard')
            setTimeout(() => redirectTo.apps(), 2000)
            return
          }
        }
        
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
        console.error('[AuthContext] Erro ao verificar autenticação:', error)
        
        if (error.response?.status === 401) {
          clearAuth()
          redirectTo.login({ endSession: true })
        } else {
          setError('Erro ao verificar autenticação')
          toast.error('Erro ao verificar permissões')
          setUser(null)
        }
        
      } finally {
        setIsLoading(false)
        isInitializingRef.current = false;
      }
    }

    initAuth()
  }, [])

  useEffect(() => {
    if (!user) return;

    const interval = setInterval(async () => {
      const token = getToken();
      if (!token) return;

      const remaining = getTokenTimeRemaining(token);

      if (remaining < 60 * 60) {
        try {
          const newToken = await ensureValidToken();
          if (!newToken) {
            clearAuth();
            toast.error('Sua sessão expirou');
            redirectTo.login({ endSession: true });
          }
        } catch {
          clearAuth();
          toast.error('Sua sessão expirou');
          redirectTo.login({ endSession: true });
        }
      }
    }, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, [user]);

  useEffect(() => {
    if (!user) return;

    const cleanup = setupVisibilityRefresh(() => {
      clearAuth();
      toast.error('Sua sessão expirou');
      redirectTo.login({ endSession: true });
    });

    return cleanup;
  }, [user]);

  const refreshUser = async () => {
    try {
      const token = localStorage.getItem('japhub_token')
      if (!token) {
        throw new Error('Token não encontrado')
      }

      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001'}/api/auth/me`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      })

      if (!response.ok) {
        if (response.status === 401) {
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
      
      const response = await googleAuthService.signIn()
      
      if (response.token) {
        localStorage.setItem('japhub_token', response.token)
      }
      if (response.refreshToken) {
        localStorage.setItem('japhub_refresh_token', response.refreshToken)
      }
      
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
    throw new Error('Login tradicional não implementado. Use loginWithGoogle.')
  }

  const logout = () => {
    try {
      clearAuth()
      setUser(null)
      setError(null)
      googleAuthService.signOut()
      redirectTo.login({ endSession: true })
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
