import { User, GoogleAuthResponse } from '../types/auth'

// Função auxiliar para garantir que o baseURL sempre termine com /api
const getApiBaseURL = (): string => {
  const envURL = import.meta.env.VITE_API_BASE_URL;
  
  if (envURL) {
    // Se a variável de ambiente existe, garantir que termine com /api
    return envURL.endsWith('/api') 
      ? envURL 
      : `${envURL.replace(/\/$/, '')}/api`;
  }
  
  // Fallback padrão com /api
  return 'http://localhost:3001/api';
};

const API_BASE_URL = getApiBaseURL()

class GoogleAuthService {
  private isInitialized = false

  async initialize(): Promise<void> {
    if (this.isInitialized) return
    this.isInitialized = true
  }

  async login(): Promise<GoogleAuthResponse> {
    // Integrar com o Google Auth real do backend
    try {
      // Simular token Google (em produção viria do Google OAuth)
      const mockGoogleToken = 'mock-google-id-token-' + Date.now()
      
      // Enviar token para o backend verificar
      const response = await fetch(`${API_BASE_URL}/auth/google/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          token: mockGoogleToken
        })
      })

      if (!response.ok) {
        throw new Error('Erro ao fazer login com Google')
      }

      const result = await response.json()
      
      if (!result.success) {
        throw new Error(result.message || 'Erro ao fazer login')
      }

      const { user, token, refreshToken } = result.data

      // Salvar dados do usuário no localStorage para persistência
      localStorage.setItem('japhub_user', JSON.stringify(user))
      localStorage.setItem('japhub_token', token)

      return {
        user,
        token,
        refreshToken
      }
    } catch (error) {
      console.error('Erro no login Google:', error)
      throw error
    }
  }

  async logout(): Promise<void> {
    // Simular logout
    localStorage.removeItem('japhub_token')
    localStorage.removeItem('japhub_user')
  }

  async refreshToken(): Promise<string> {
    // Simular refresh token
    return 'mock-refreshed-token-' + Date.now()
  }

  isAuthenticated(): boolean {
    return !!localStorage.getItem('japhub_token')
  }

  async getCurrentUser(): Promise<User | null> {
    try {
      const token = localStorage.getItem('japhub_token')
      if (!token) {
        return null
      }

      // Tentar buscar do backend
      const response = await fetch(`${API_BASE_URL}/auth/google/me`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (!response.ok) {
        // Se falhar, usar dados do localStorage
        const userStr = localStorage.getItem('japhub_user')
        return userStr ? JSON.parse(userStr) : null
      }

      const result = await response.json()
      
      if (result.success && result.data) {
        // Atualizar localStorage com dados frescos
        localStorage.setItem('japhub_user', JSON.stringify(result.data))
        return result.data
      }

      // Fallback para localStorage
      const userStr = localStorage.getItem('japhub_user')
      return userStr ? JSON.parse(userStr) : null
    } catch (error) {
      console.warn('Erro ao buscar usuário do backend, usando localStorage:', error)
      const userStr = localStorage.getItem('japhub_user')
      return userStr ? JSON.parse(userStr) : null
    }
  }

  // Métodos de compatibilidade
  async signIn(): Promise<GoogleAuthResponse> {
    return this.login()
  }

  async signOut(): Promise<void> {
    return this.logout()
  }
}

export const googleAuthService = new GoogleAuthService()