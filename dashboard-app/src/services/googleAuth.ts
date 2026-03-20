import { User, GoogleAuthResponse } from '../types/auth'

// Configuração do Google OAuth
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || ''
const GOOGLE_REDIRECT_URI = import.meta.env.VITE_GOOGLE_REDIRECT_URI || 'http://localhost:3001/auth/callback'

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

const API_BASE_URL = getApiBaseURL();

class GoogleAuthService {
  private isInitialized = false

  async initialize(): Promise<void> {
    if (this.isInitialized) return

    try {
      // Carregar Google Identity Services
      await this.loadGoogleScript()
      this.isInitialized = true
    } catch (error) {
      console.error('Erro ao inicializar Google Auth:', error)
      throw error
    }
  }

  private loadGoogleScript(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (window.google?.accounts?.id) {
        resolve()
        return
      }

      const script = document.createElement('script')
      script.src = 'https://accounts.google.com/gsi/client'
      script.async = true
      script.defer = true
      script.onload = () => resolve()
      script.onerror = () => reject(new Error('Erro ao carregar Google Identity Services'))
      document.head.appendChild(script)
    })
  }

  async signIn(): Promise<GoogleAuthResponse> {
    await this.initialize()

    return new Promise((resolve, reject) => {
      window.google?.accounts?.id?.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async (response: any) => {
          try {
            const result = await this.verifyGoogleToken(response.credential)
            resolve(result)
          } catch (error) {
            reject(error)
          }
        }
      })

      window.google?.accounts?.id?.prompt()
    })
  }

  async signOut(): Promise<void> {
    if (window.google?.accounts?.id) {
      window.google.accounts.id.disableAutoSelect()
    }
  }

  async getCurrentUser(): Promise<User> {
    const token = localStorage.getItem('japhub_token')
    if (!token) {
      throw new Error('Token não encontrado')
    }

    try {
      const response = await fetch(`${API_BASE_URL}/auth/me`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      })

      if (!response.ok) {
        throw new Error('Erro ao buscar usuário')
      }

      const data = await response.json()
      return data.data
    } catch (error) {
      console.error('Erro ao buscar usuário atual:', error)
      throw error
    }
  }

  private async verifyGoogleToken(credential: string): Promise<GoogleAuthResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/google/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ token: credential })
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.message || 'Erro na verificação do token')
      }

      const data = await response.json()
      return data.data
    } catch (error) {
      console.error('Erro na verificação do token Google:', error)
      throw error
    }
  }

  async refreshToken(): Promise<string> {
    const refreshToken = localStorage.getItem('japhub_refresh_token')
    if (!refreshToken) {
      throw new Error('Refresh token não encontrado')
    }

    try {
      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ refreshToken })
      })

      if (!response.ok) {
        throw new Error('Erro ao renovar token')
      }

      const data = await response.json()
      const newToken = data.accessToken || data.data?.token
      localStorage.setItem('japhub_token', newToken)
      return newToken
    } catch (error) {
      console.error('Erro ao renovar token:', error)
      throw error
    }
  }
}

export const googleAuthService = new GoogleAuthService()
