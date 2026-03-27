import React, { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { GoogleLogin } from '@react-oauth/google'
import { Mail, Lock, Loader2, ArrowRight, Eye, EyeOff } from 'lucide-react'
import axios from 'axios'
import toast from 'react-hot-toast'
import { apiUrl, isTokenExpired, clearAuth, normalizeUnifiedSsoReturnUrl } from '@japhub/shared'
import { icons } from '../config/icons'

export const Login: React.FC = () => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isGoogleLoading, setIsGoogleLoading] = useState(false)
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || ''
  const isGoogleAuthEnabled = !!googleClientId

  const buildAuthRedirectUrl = (targetUrl: string, token: string, refreshToken: string, userStr: string): string => {
    const payload = JSON.stringify({
      token,
      user: userStr,
      ...(refreshToken ? { refreshToken } : {})
    })
    const authParam = btoa(unescape(encodeURIComponent(payload)))
    const url = new URL(normalizeUnifiedSsoReturnUrl(targetUrl))
    url.searchParams.set('auth', authParam)
    return url.toString()
  }

  useEffect(() => {
    const endHubSession = searchParams.get('logout') === '1'
    if (endHubSession) {
      clearAuth()
      navigate('/login', { replace: true })
      return
    }

    const token = localStorage.getItem('japhub_token')
    const userStr = localStorage.getItem('japhub_user')
    const refreshToken = localStorage.getItem('japhub_refresh_token')
    if (!token || !userStr) return

    if (isTokenExpired(token)) {
      clearAuth()
      return
    }

    const redirectUrl = searchParams.get('redirect')
    if (redirectUrl) {
      try {
        window.location.replace(buildAuthRedirectUrl(redirectUrl, token, refreshToken || '', userStr))
      } catch {
        navigate('/apps', { replace: true })
      }
    } else {
      navigate('/apps', { replace: true })
    }
  }, [navigate, searchParams])

  const redirectAfterLogin = (token: string, refreshToken: string, user: object) => {
    const redirectUrl = searchParams.get('redirect')

    if (redirectUrl) {
      try {
        const userStr = typeof user === 'string' ? user : JSON.stringify(user)
        window.location.replace(buildAuthRedirectUrl(redirectUrl, token, refreshToken, userStr))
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
      const response = await axios.post(apiUrl.auth.login(), { email, password })
      if (response.data.success) {
        const { token, user, refreshToken } = response.data.data
        localStorage.setItem('japhub_token', token)
        localStorage.setItem('japhub_refresh_token', refreshToken || '')
        localStorage.setItem('japhub_user', JSON.stringify(user))
        toast.success('Login realizado com sucesso!')
        redirectAfterLogin(token, refreshToken, user)
      }
    } catch (error: any) {
      const msg = error.response?.data?.message
        || (error.code === 'ERR_NETWORK' || !error.response ? 'Falha de conexão. Verifique se o backend está rodando em http://localhost:3001' : 'Erro ao fazer login')
      toast.error(msg)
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
      const response = await axios.post(apiUrl.auth.googleVerify(), {
        token: credentialResponse.credential,
      })
      if (response.data.success) {
        const { token, user, refreshToken } = response.data.data
        localStorage.setItem('japhub_token', token)
        localStorage.setItem('japhub_refresh_token', refreshToken || '')
        localStorage.setItem('japhub_user', JSON.stringify(user))
        toast.success('Login com Google realizado com sucesso!')
        redirectAfterLogin(token, refreshToken, user)
      }
    } catch (error: any) {
      const msg = error.response?.data?.message || 'Erro ao fazer login com Google'
      if (error.response?.status === 403) {
        toast.error('Domínio não autorizado. Use um email @japura.com.br')
      } else {
        toast.error(msg)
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
    <div className="min-h-screen flex font-sans antialiased bg-japhub-sidebar">
      {/* Painel esquerdo — marca (mesmo cinza e textura das sidebars) */}
      <div className="hidden lg:flex lg:w-[50%] xl:w-[55%] flex-col relative overflow-hidden bg-japhub-sidebar">
        <div
          className="absolute inset-0 pointer-events-none bg-cover bg-center"
          style={{
            backgroundImage: `url(${icons.circuloJapurabilidade})`,
            opacity: 0.14,
          }}
          aria-hidden
        />
        <div className="relative flex flex-col flex-1 p-10 xl:p-14 min-h-0">
          {/* Título JAPHUB — canto superior esquerdo */}
          <div className="flex flex-col flex-shrink-0">
            <h1 className="text-2xl xl:text-3xl font-bold tracking-tight" style={{ color: '#ffffff' }}>
              JAPHUB
            </h1>
            <p className="text-sm mt-1" style={{ color: 'rgba(255,255,255,0.85)' }}>
              Plataforma de gestão integrada
            </p>
          </div>

          {/* Cubo centralizado — só o cubo, sem contorno */}
          <div className="flex-1 flex flex-col justify-center items-center py-8 min-h-0">
            <img
              src={icons.logoJaphub}
              alt=""
              className="w-56 h-56 xl:w-72 xl:h-72 object-contain invert flex-shrink-0 transition-transform duration-700 ease-out hover:rotate-[360deg]"
              aria-hidden
            />
            {/* Slogan logo abaixo do cubo */}
            <p className="text-lg xl:text-xl font-semibold tracking-tight uppercase text-center mt-6 whitespace-nowrap" style={{ color: '#ffffff' }}>
              Tradição que guia, inovação que acelera
            </p>
          </div>
        </div>
      </div>

      {/* Painel direito — login (fundo cinza clarinho #F0EFEE) */}
      <div
        className="w-full lg:w-[50%] xl:w-[45%] flex flex-col items-center justify-center min-h-screen px-8 py-10 sm:px-12 sm:py-12 relative bg-japhub-gray-light"
        style={{ backgroundColor: '#F0EFEE' }}
      >
        <div className="w-full max-w-[440px] relative z-10">
          {/* Ícone JAP 1973 + formulário (sem JAPHUB/cubinho) */}
          <div className="flex justify-center pt-2 pb-4 mb-8">
            <img
              src={icons.arosPlus1975}
              alt=""
              className="h-20 w-auto object-contain opacity-90"
              aria-hidden
            />
          </div>

          {/* Formulário */}
          <form onSubmit={handleLogin} className="login-form flex flex-col gap-6">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-2 text-japhub-gray-dark">
                E-mail
              </label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#827F7F]" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-12 pr-5 py-4 rounded-xl border border-gray-300 bg-gray-50 text-japhub-gray-dark text-base placeholder-[#827F7F] focus:ring-2 focus:ring-[#202121]/20 focus:border-[#202121] focus:outline-none transition-colors"
                  placeholder="seu.nome@japura.com.br"
                  required
                  disabled={isLoading}
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-2 text-japhub-gray-dark">
                Senha
              </label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#827F7F]" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-12 pr-12 py-4 rounded-xl border border-gray-300 bg-gray-50 text-japhub-gray-dark text-base placeholder-[#827F7F] focus:ring-2 focus:ring-[#202121]/20 focus:border-[#202121] focus:outline-none transition-colors"
                  placeholder="••••••••"
                  required
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-[#827F7F] hover:text-japhub-gray-dark focus:outline-none focus:ring-2 focus:ring-[#202121]/30"
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                >
                  {showPassword ? (
                    <EyeOff className="w-5 h-5" />
                  ) : (
                    <Eye className="w-5 h-5" />
                  )}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={isLoading || isGoogleLoading}
              className="w-full py-4 rounded-xl font-semibold text-base flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed bg-japhub-sidebar text-white hover:opacity-90"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Entrando...
                </>
              ) : (
                <>
                  Entrar no JAPHub
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </form>

          {isGoogleAuthEnabled && (
            <>
              <div className="relative my-8">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-200" />
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-4 bg-white text-[#827F7F] font-medium">
                    ou
                  </span>
                </div>
              </div>
              <div
                className={`w-full flex justify-center ${isLoading || isGoogleLoading ? 'pointer-events-none opacity-50' : ''}`}
              >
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
          )}

          {!isGoogleAuthEnabled && (
            <p className="mt-8 text-center text-sm text-[#827F7F]">
              Configure <code className="px-2 py-1 rounded bg-gray-100 text-japhub-gray-dark">VITE_GOOGLE_CLIENT_ID</code> no .env para login com Google.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
