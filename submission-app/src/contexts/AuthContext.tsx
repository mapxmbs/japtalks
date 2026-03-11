import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback, useRef } from 'react'
import { User, AuthContextType } from '../types/auth'
import { googleAuthService } from '../services/googleAuth'
import axios from 'axios'
import toast from 'react-hot-toast'
import { redirectTo, apiUrl } from '@japhub/shared'
import { isTokenExpired, getToken, getUser, clearAuth } from '@japhub/shared'

const AuthContext = createContext<AuthContextType | undefined>(undefined)

interface AuthProviderProps {
  children: ReactNode
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // Refs para gerenciamento de sessão
  const lastActivityRef = useRef<number>(Date.now())
  const checkIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const inactivityTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  // Atualiza o timestamp da última atividade
  const updateLastActivity = useCallback(() => {
    lastActivityRef.current = Date.now()
  }, [])

  // Função de logout
  const logout = useCallback(() => {
    clearAuth()
    setUser(null)
    googleAuthService.signOut()
    
    // Redirecionar para login único
    redirectTo.login()
  }, [])

  // Verifica se a sessão ainda é válida
  const checkSessionValidity = useCallback(() => {
    if (!user) return

    const token = localStorage.getItem('japhub_token')
    const userData = localStorage.getItem('japhub_user')

    // Se não temos token ou dados do usuário, fazer logout
    if (!token || !userData) {
      console.warn('Sessão inválida: dados ausentes no localStorage')
      logout()
      return
    }
  }, [user, logout])

  // Verifica inatividade do usuário
  const checkInactivity = useCallback(() => {
    const now = Date.now()
    const timeSinceLastActivity = now - lastActivityRef.current
    const inactivityTimeout = 30 * 60 * 1000 // 30 minutos

    if (timeSinceLastActivity > inactivityTimeout) {
      console.warn('Sessão expirada por inatividade')
      logout()
    }
  }, [logout])

  useEffect(() => {
    const initAuth = async () => {
      try {
        // Verificar se há parâmetros de autenticação na URL
        const urlParams = new URLSearchParams(window.location.search)
        const authParam = urlParams.get('auth')
        
        if (authParam) {
          // Decodificar parâmetros de autenticação
          const authData = new URLSearchParams(decodeURIComponent(authParam))
          const urlToken = authData.get('token')
          const urlUser = authData.get('user')
          const urlRefreshToken = authData.get('refreshToken')
          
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
          }
        }
        
        const token = getToken()
        const userData = getUser()
        
        if (!token || !userData) {
          // Sem token - redirecionar para login preservando a URL de destino
          redirectTo.loginWithRedirect(window.location.href)
          return
        }
        
        // Verificar se o token está expirado
        if (isTokenExpired(token)) {
          clearAuth()
          toast.error('Sua sessão expirou')
          redirectTo.loginWithRedirect(window.location.href)
          return
        }
        
        // Verificar acesso ao submission-app
        const response = await axios.get(
          apiUrl.permissions.userApps(userData.id),
          { headers: { Authorization: `Bearer ${token}` } }
        )
        
        if (!response.data.success || !response.data.data.submission) {
          toast.error('Você não tem permissão para acessar o Submission App')
          setTimeout(() => redirectTo.apps(), 2000)
          return
        }
        
        setUser(userData)
      } catch (error: any) {
        console.error('Erro ao verificar autenticação:', error)
        
        if (error.response?.status === 401) {
          // Token inválido - redirecionar para login
          clearAuth()
          redirectTo.login()
        } else {
          toast.error('Erro ao verificar permissões')
        }
      } finally {
        setIsLoading(false)
      }
    }

    initAuth()
  }, [])

  // Configurar listeners de atividade do usuário
  useEffect(() => {
    if (!user) return

    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click']
    
    const handleActivity = () => {
      updateLastActivity()
    }

    // Adicionar listeners
    events.forEach(event => {
      document.addEventListener(event, handleActivity, true)
    })

    return () => {
      // Remover listeners
      events.forEach(event => {
        document.removeEventListener(event, handleActivity, true)
      })
    }
  }, [user, updateLastActivity])

  // Configurar verificação periódica da sessão
  useEffect(() => {
    if (!user) {
      // Limpar intervalos se não estiver autenticado
      if (checkIntervalRef.current) {
        clearInterval(checkIntervalRef.current)
        checkIntervalRef.current = null
      }
      if (inactivityTimeoutRef.current) {
        clearTimeout(inactivityTimeoutRef.current)
        inactivityTimeoutRef.current = null
      }
      return
    }

    const checkInterval = 5 * 60 * 1000 // 5 minutos

    // Verificar validade da sessão periodicamente
    checkIntervalRef.current = setInterval(() => {
      checkSessionValidity()
      checkInactivity()
    }, checkInterval)

    // Verificar inatividade
    inactivityTimeoutRef.current = setTimeout(() => {
      checkInactivity()
    }, 30 * 60 * 1000) // 30 minutos

    return () => {
      if (checkIntervalRef.current) {
        clearInterval(checkIntervalRef.current)
      }
      if (inactivityTimeoutRef.current) {
        clearTimeout(inactivityTimeoutRef.current)
      }
    }
  }, [user, checkSessionValidity, checkInactivity])

  const loginWithGoogle = async () => {
    try {
      setIsLoading(true)
      const response = await googleAuthService.signIn()
      localStorage.setItem('japhub_token', response.token)
      localStorage.setItem('japhub_user', JSON.stringify(response.user))
      setUser(response.user)
    } catch (error) {
      console.error('Erro no login:', error)
      throw error
    } finally {
      setIsLoading(false)
    }
  }

  const login = async (email: string, password: string) => {
    try {
      setIsLoading(true)
      
      // Integrar com backend real
      const response = await fetch(apiUrl.auth.login(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })
      })

      if (!response.ok) {
        throw new Error('Credenciais inválidas')
      }

      const result = await response.json()
      
      if (!result.success) {
        throw new Error(result.message || 'Erro ao fazer login')
      }

      const { user, token } = result.data

      localStorage.setItem('japhub_token', token)
      localStorage.setItem('japhub_user', JSON.stringify(user))
      setUser(user)
    } catch (error) {
      console.error('Erro no login:', error)
      throw error
    } finally {
      setIsLoading(false)
    }
  }


  const value: AuthContextType = {
    user,
    isLoading,
    login,
    loginWithGoogle,
    logout,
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
