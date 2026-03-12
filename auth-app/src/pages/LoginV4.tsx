import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { GoogleLogin } from '@react-oauth/google'
import { Loader2, Eye, EyeOff } from 'lucide-react'
import axios from 'axios'
import toast from 'react-hot-toast'
import { apiUrl, APP_CONFIG } from '@japhub/shared'
import { JapHubLogo, JapHubCubeLogo } from '../components/JapHubLogo'

export const LoginV4: React.FC = () => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isGoogleLoading, setIsGoogleLoading] = useState(false)
  const navigate = useNavigate()

  const googleClientId =
    APP_CONFIG.GOOGLE_CLIENT_ID || import.meta.env.VITE_GOOGLE_CLIENT_ID || ''
  const isGoogleEnabled = !!googleClientId
  const busy = isLoading || isGoogleLoading

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setIsLoading(true)
      const { data } = await axios.post(apiUrl.auth.login(), { email, password })
      if (data.success) {
        const { token, user, refreshToken } = data.data
        localStorage.setItem('japhub_token', token)
        localStorage.setItem('japhub_refresh_token', refreshToken)
        localStorage.setItem('japhub_user', JSON.stringify(user))
        toast.success('Login realizado com sucesso!')
        navigate('/apps')
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Credenciais inválidas. Tente novamente.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleGoogleSuccess = async (credentialResponse: any) => {
    if (!credentialResponse?.credential) return toast.error('Erro ao obter credenciais do Google')
    try {
      setIsGoogleLoading(true)
      const { data } = await axios.post(apiUrl.auth.googleVerify(), {
        token: credentialResponse.credential,
      })
      if (data.success) {
        const { token, user, refreshToken } = data.data
        localStorage.setItem('japhub_token', token)
        localStorage.setItem('japhub_refresh_token', refreshToken)
        localStorage.setItem('japhub_user', JSON.stringify(user))
        toast.success('Login com Google realizado!')
        navigate('/apps')
      }
    } catch (err: any) {
      if (err.response?.status === 403) {
        toast.error('Domínio não autorizado. Use seu e-mail @japura.com.br')
      } else {
        toast.error(err.response?.data?.message || 'Erro ao autenticar com Google')
      }
    } finally {
      setIsGoogleLoading(false)
    }
  }

  return (
    <div className="v4-root">

      {/* ═══════════════════════════════════════════════════
          PAINEL ESQUERDO — Cubo como elemento principal
      ═══════════════════════════════════════════════════ */}
      <div className="v4-left">

        {/* Tag da plataforma — canto superior */}
        <div className="v4-platform-tag">
          <span>JAPHub</span>
          <span className="v4-platform-dot" aria-hidden>·</span>
          <span>Plataforma de Gestão</span>
        </div>

        {/* Palco do cubo */}
        <div className="v4-stage">
          {/* Glow radial por trás do cubo */}
          <div className="v4-stage__glow" />
          {/* Halo superior */}
          <div className="v4-stage__halo" />

          {/* O cubo — hero visual */}
          <div className="v4-cube-wrap">
            <JapHubCubeLogo className="v4-cube" />
          </div>

          {/* Sombra projetada no "chão" */}
          <div className="v4-stage__shadow" />
        </div>

        {/* Identidade de marca abaixo do cubo */}
        <div className="v4-identity">
          <div className="v4-identity__logo">
            <JapHubLogo className="w-full h-auto" fill="white" />
          </div>
          <p className="v4-identity__tagline">
            Sistema de Gestão Interna &nbsp;·&nbsp; Desde 1973
          </p>
        </div>

      </div>

      {/* ═══════════════════════════════════════════════════
          PAINEL DIREITO — Formulário de login
      ═══════════════════════════════════════════════════ */}
      <div className="v4-right">

        {/* Cubo compacto para mobile (visível apenas em telas pequenas) */}
        <div className="v4-mobile-header">
          <div className="v4-mobile-cube-wrap">
            <JapHubCubeLogo className="w-full h-full" />
          </div>
          <div className="v4-mobile-brand">
            <JapHubLogo className="w-full h-auto" fill="white" />
          </div>
        </div>

        {/* Badge no topo do painel direito (desktop) */}
        <div className="v4-right__topbar">
          <div className="v4-badge">
            <div className="v4-badge__icon">
              <JapHubCubeLogo className="w-full h-full" />
            </div>
            <span className="v4-badge__text">JAPHub</span>
          </div>
        </div>

        {/* Área central com formulário */}
        <div className="v4-right__body">
          <div className="v4-form-wrap">

            {/* Cabeçalho */}
            <div className="v4-form-header">
              <h2 className="v4-form-title">Bem-vindo de volta</h2>
              <p className="v4-form-subtitle">
                Acesse sua conta para continuar na plataforma
              </p>
            </div>

            {/* Formulário */}
            <form onSubmit={handleLogin} noValidate>
              <div className="v3-field">
                <label htmlFor="v4-email" className="v3-label">E-mail corporativo</label>
                <input
                  id="v4-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nome@japura.com.br"
                  required
                  disabled={busy}
                  className="v3-input"
                  autoComplete="email"
                />
              </div>

              <div className="v3-field">
                <div className="v3-field__row">
                  <label htmlFor="v4-password" className="v3-label">Senha</label>
                  <a href="#" className="v3-forgot">Esqueceu a senha?</a>
                </div>
                <div className="v3-input-wrap">
                  <input
                    id="v4-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    disabled={busy}
                    className="v3-input v3-input--password"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    className="v3-eye-btn"
                    onClick={() => setShowPassword((v) => !v)}
                    tabIndex={-1}
                    aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={busy} className="v3-btn-primary">
                {isLoading ? (
                  <><Loader2 size={17} className="animate-spin" />Entrando...</>
                ) : (
                  'Entrar no JAPHub'
                )}
              </button>
            </form>

            {/* Login com Google */}
            {isGoogleEnabled && (
              <>
                <div className="v3-divider"><span>ou continue com</span></div>
                <div className={`v3-google-wrap${busy ? ' v3-google-wrap--disabled' : ''}`}>
                  <div className="v3-btn-google" aria-hidden>
                    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
                      <path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
                      <path fill="#34A853" d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z" />
                      <path fill="#FBBC05" d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z" />
                      <path fill="#EA4335" d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
                    </svg>
                    <span>Fazer Login com o Google</span>
                  </div>
                  <div className="v3-google-real">
                    <GoogleLogin
                      onSuccess={handleGoogleSuccess}
                      onError={() => {
                        toast.error('Erro ao autenticar com Google.')
                        setIsGoogleLoading(false)
                      }}
                      useOneTap={false}
                      shape="rectangular"
                      theme="outline"
                      size="large"
                      text="signin_with"
                      locale="pt-BR"
                      width={360}
                    />
                  </div>
                </div>
              </>
            )}

          </div>
        </div>

        {/* Rodapé */}
        <div className="v4-right__footer">
          <p className="v3-footer-text">
            © {new Date().getFullYear()} Japurá Pneus · Sistema Interno · Uso Restrito
          </p>
        </div>

      </div>
    </div>
  )
}
