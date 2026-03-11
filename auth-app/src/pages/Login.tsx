import React, { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { GoogleLogin } from '@react-oauth/google'
import { LogIn, Mail, Lock, Loader2 } from 'lucide-react'
import axios from 'axios'
import toast from 'react-hot-toast'
import { apiUrl, APP_CONFIG } from '@japhub/shared'

export const Login: React.FC = () => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isGoogleLoading, setIsGoogleLoading] = useState(false)
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  
  // Tentar obter GOOGLE_CLIENT_ID de múltiplas fontes
  const googleClientId = APP_CONFIG.GOOGLE_CLIENT_ID || import.meta.env.VITE_GOOGLE_CLIENT_ID || ''
  const isGoogleAuthEnabled = !!googleClientId

  /**
   * Após login bem-sucedido, se houver ?redirect= na URL, redireciona de volta
   * para o destino original passando o token via ?auth= (mesmo mecanismo do AppSelector).
   * Caso contrário, vai para o seletor de apps.
   */
  const redirectAfterLogin = (token: string, refreshToken: string, user: object) => {
    const redirectUrl = searchParams.get('redirect')

    if (redirectUrl) {
      try {
        const params = new URLSearchParams({
          token,
          user: JSON.stringify(user),
          ...(refreshToken ? { refreshToken } : {})
        })
        const destination = new URL(redirectUrl)
        destination.searchParams.set('auth', encodeURIComponent(params.toString()))
        window.location.href = destination.toString()
        return
      } catch {
        // URL inválida — cai no fluxo padrão
      }
    }

    navigate('/apps')
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      setIsLoading(true)
      
      const response = await axios.post(apiUrl.auth.login(), {
        email,
        password
      })
      
      if (response.data.success) {
        const { token, user, refreshToken } = response.data.data
        
        // Armazenar token, refresh token e dados do usuário
        localStorage.setItem('japhub_token', token)
        localStorage.setItem('japhub_refresh_token', refreshToken)
        localStorage.setItem('japhub_user', JSON.stringify(user))
        
        toast.success('Login realizado com sucesso!')
        redirectAfterLogin(token, refreshToken, user)
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Erro ao fazer login')
    } finally {
      setIsLoading(false)
    }
  }

  const handleGoogleSuccess = async (credentialResponse: any) => {
    if (!credentialResponse?.credential) {
      toast.error('Erro ao obter credenciais do Google')
      return
    }

    try {
      setIsGoogleLoading(true)

      // Enviar token para o backend
      const response = await axios.post(apiUrl.auth.googleVerify(), {
        token: credentialResponse.credential
      })

      if (response.data.success) {
        const { token, user, refreshToken } = response.data.data

        // Armazenar token, refresh token e dados do usuário
        localStorage.setItem('japhub_token', token)
        localStorage.setItem('japhub_refresh_token', refreshToken)
        localStorage.setItem('japhub_user', JSON.stringify(user))

        toast.success('Login com Google realizado com sucesso!')
        redirectAfterLogin(token, refreshToken, user)
      }
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Erro ao fazer login com Google'
      
      // Tratamento específico de erros
      if (error.response?.status === 403) {
        toast.error('Domínio não autorizado. Use um email @japura.com.br')
      } else if (error.response?.status === 400) {
        if (errorMessage.includes('não verificado')) {
          toast.error('Email não verificado pelo Google')
        } else if (errorMessage.includes('inválido') || errorMessage.includes('expirado')) {
          toast.error('Token do Google inválido ou expirado. Tente novamente.')
        } else {
          toast.error(errorMessage)
        }
      } else {
        toast.error(errorMessage)
      }
    } finally {
      setIsGoogleLoading(false)
    }
  }

  const handleGoogleError = () => {
    toast.error('Erro ao autenticar com Google. Tente novamente.')
    setIsGoogleLoading(false)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
        {/* Logo e título */}
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-gradient-to-br from-gray-800 to-gray-600 rounded-2xl mx-auto flex items-center justify-center mb-4">
            <LogIn className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900">JAPHub</h1>
          <p className="text-gray-600 mt-2">Plataforma Digital Interna</p>
        </div>
        
        {/* Formulário */}
        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-transparent"
                placeholder="seu.email@japura.com.br"
                required
                disabled={isLoading}
              />
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Senha
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-transparent"
                placeholder="••••••••"
                required
                disabled={isLoading}
              />
            </div>
          </div>
          
          <button
            type="submit"
            disabled={isLoading || isGoogleLoading}
            className="w-full bg-gradient-to-r from-gray-800 to-gray-600 text-white py-3 rounded-lg font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Entrando...
              </>
            ) : (
              'Entrar'
            )}
          </button>
        </form>

        {/* Separador */}
        {isGoogleAuthEnabled ? (
          <>
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-gray-500">ou</span>
              </div>
            </div>

            {/* Botão Google */}
            <div className={`w-full ${isLoading || isGoogleLoading ? 'pointer-events-none opacity-50' : ''}`}>
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={handleGoogleError}
                useOneTap={false}
                shape="rectangular"
                theme="outline"
                size="large"
                text="signin_with"
                locale="pt-BR"
              />
            </div>
          </>
        ) : (
          <div className="mt-4 text-center text-sm text-gray-500">
            <p>Google Auth não configurado</p>
            <p className="text-xs mt-1">APP_CONFIG: {APP_CONFIG.GOOGLE_CLIENT_ID || 'vazio'}</p>
            <p className="text-xs mt-1">import.meta.env: {import.meta.env.VITE_GOOGLE_CLIENT_ID || 'vazio'}</p>
          </div>
        )}
      </div>
    </div>
  )
}

