import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { GoogleLogin } from '@react-oauth/google'
import { Loader2 } from 'lucide-react'
import axios from 'axios'
import toast from 'react-hot-toast'
import { apiUrl, APP_CONFIG } from '@japhub/shared'
import { JapHubLogo, JapHubCubeLogo, ChevronPattern } from '../components/JapHubLogo'

export const LoginV2: React.FC = () => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isGoogleLoading, setIsGoogleLoading] = useState(false)
  const navigate = useNavigate()

  const googleClientId = APP_CONFIG.GOOGLE_CLIENT_ID || import.meta.env.VITE_GOOGLE_CLIENT_ID || ''
  const isGoogleAuthEnabled = !!googleClientId

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setIsLoading(true)
      const response = await axios.post(apiUrl.auth.login(), { email, password })
      if (response.data.success) {
        const { token, user, refreshToken } = response.data.data
        localStorage.setItem('japhub_token', token)
        localStorage.setItem('japhub_refresh_token', refreshToken)
        localStorage.setItem('japhub_user', JSON.stringify(user))
        toast.success('Login realizado com sucesso!')
        navigate('/apps')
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
      const response = await axios.post(apiUrl.auth.googleVerify(), {
        token: credentialResponse.credential,
      })
      if (response.data.success) {
        const { token, user, refreshToken } = response.data.data
        localStorage.setItem('japhub_token', token)
        localStorage.setItem('japhub_refresh_token', refreshToken)
        localStorage.setItem('japhub_user', JSON.stringify(user))
        toast.success('Login com Google realizado com sucesso!')
        navigate('/apps')
      }
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Erro ao fazer login com Google'
      if (error.response?.status === 403) {
        toast.error('Domínio não autorizado. Use um email @japura.com.br')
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
    <div
      className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden"
      style={{ backgroundColor: '#F0EFEE' }}
    >
      {/* ── Background: padrão chevron oficial em baixíssima opacidade ── */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden flex items-end">
        <ChevronPattern
          fill="#000000"
          style={{ width: '100%', height: 'auto', opacity: 0.035 }}
        />
      </div>

      {/* ── Barra superior com badge da plataforma ── */}
      <div
        className="fixed top-0 left-0 right-0 z-10 flex items-center justify-between"
        style={{ padding: '14px 28px', borderBottom: '1px solid rgba(0,0,0,0.06)' }}
      >
        <div className="flex items-center gap-2">
          <div className="w-[7px] h-[7px] rounded-full" style={{ backgroundColor: '#827F7F' }} />
          <span
            className="font-mono uppercase"
            style={{ fontSize: '9px', letterSpacing: '0.16em', color: 'rgba(0,0,0,0.35)' }}
          >
            JAPHub · Plataforma Digital Interna
          </span>
        </div>
        <span
          className="font-mono"
          style={{ fontSize: '9px', letterSpacing: '0.08em', color: 'rgba(0,0,0,0.2)' }}
        >
          v2.0
        </span>
      </div>

      {/* ── Card principal (Monolith) ── */}
      <div
        className="relative w-full flex flex-col"
        style={{
          maxWidth: '420px',
          backgroundColor: '#000000',
          margin: '0 16px',
          // Linha lateral esquerda em cinza-escuro — elemento de identidade
          borderLeft: '3px solid #3E3F40',
        }}
      >

        {/* ── Seção da marca ── */}
        <div style={{ padding: '36px 36px 28px' }}>
          {/* Logotipo Japurá Pneus */}
          <div style={{ width: '168px', marginBottom: '24px' }}>
            <JapHubLogo className="w-full h-auto" fill="white" />
          </div>

          {/* Divisor + subtítulo */}
          <div style={{ height: '1px', backgroundColor: 'rgba(255,255,255,0.08)', marginBottom: '16px' }} />
          <p
            className="font-mono uppercase"
            style={{ fontSize: '9px', letterSpacing: '0.2em', color: 'rgba(255,255,255,0.28)' }}
          >
            Sistema de Gestão Interna
          </p>
        </div>

        {/* ── Seção do formulário ── */}
        <div
          style={{
            padding: '32px 36px 36px',
            backgroundColor: 'rgba(255,255,255,0.03)',
            borderTop: '1px solid rgba(255,255,255,0.06)',
          }}
        >
          {/* Título */}
          <h1
            className="font-bebas text-white uppercase"
            style={{ fontSize: '38px', lineHeight: 0.9, letterSpacing: '0.04em', marginBottom: '6px' }}
          >
            Acesse sua conta
          </h1>
          <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.38)', marginBottom: '28px', lineHeight: 1.6 }}>
            Entre com suas credenciais corporativas para continuar
          </p>

          {/* Form */}
          <form onSubmit={handleLogin}>
            {/* Email */}
            <div style={{ marginBottom: '12px' }}>
              <label
                className="block font-mono uppercase"
                style={{ fontSize: '9px', letterSpacing: '0.15em', color: 'rgba(255,255,255,0.3)', marginBottom: '6px' }}
              >
                E-mail
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="field-input-dark"
                placeholder="nome@japura.com.br"
                required
                disabled={isLoading}
              />
            </div>

            {/* Senha */}
            <div style={{ marginBottom: '20px' }}>
              <label
                className="block font-mono uppercase"
                style={{ fontSize: '9px', letterSpacing: '0.15em', color: 'rgba(255,255,255,0.3)', marginBottom: '6px' }}
              >
                Senha
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="field-input-dark"
                placeholder="••••••••"
                required
                disabled={isLoading}
              />
            </div>

            {/* Botão entrar — invertido: branco sobre preto */}
            <button
              type="submit"
              disabled={isLoading || isGoogleLoading}
              className="btn-enter-white"
            >
              {isLoading ? (
                <>
                  <Loader2 className="animate-spin" style={{ width: '16px', height: '16px' }} />
                  Entrando...
                </>
              ) : (
                'Entrar no JAPHub →'
              )}
            </button>
          </form>

          {/* Google Login */}
          {isGoogleAuthEnabled && (
            <>
              <div className="or-divider-dark">ou</div>
              <div
                className={`relative w-full ${isLoading || isGoogleLoading ? 'pointer-events-none opacity-50' : ''}`}
                style={{ height: '46px' }}
              >
                {/* Visual layer */}
                <div className="btn-google-dark absolute inset-0 z-0">
                  <svg width="14" height="14" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/>
                    <path fill="#34A853" d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"/>
                    <path fill="#FBBC05" d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"/>
                    <path fill="#EA4335" d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/>
                  </svg>
                  Fazer Login com o Google
                </div>
                {/* Real button (invisible, on top) */}
                <div className="absolute inset-0 z-10 overflow-hidden" style={{ opacity: 0.011 }}>
                  <GoogleLogin
                    onSuccess={handleGoogleSuccess}
                    onError={handleGoogleError}
                    useOneTap={false}
                    shape="rectangular"
                    theme="outline"
                    size="large"
                    text="signin_with"
                    locale="pt-BR"
                    width={420}
                  />
                </div>
              </div>
            </>
          )}
        </div>

        {/* ── Rodapé do card: stats + logo JAPHub ── */}
        <div
          className="flex items-center justify-between"
          style={{
            padding: '16px 36px',
            borderTop: '1px solid rgba(255,255,255,0.05)',
          }}
        >
          {/* Stats */}
          <div className="flex items-center gap-5">
            {[
              { value: '28', label: 'Lojas' },
              { value: '1973', label: 'Desde' },
              { value: 'Norte', label: 'Brasil' },
            ].map(({ value, label }) => (
              <div key={label}>
                <div
                  className="font-bebas text-white leading-none"
                  style={{ fontSize: '16px', letterSpacing: '0.05em', opacity: 0.55 }}
                >
                  {value}
                </div>
                <div
                  className="font-mono uppercase"
                  style={{ fontSize: '8px', letterSpacing: '0.12em', color: 'rgba(255,255,255,0.22)', marginTop: '2px' }}
                >
                  {label}
                </div>
              </div>
            ))}
          </div>

          {/* Cubo JAPHub pequeno */}
          <div style={{ width: '28px', height: '28px', opacity: 0.6 }}>
            <JapHubCubeLogo className="w-full h-full" />
          </div>
        </div>
      </div>

      {/* ── Texto de rodapé externo ── */}
      <p
        className="font-mono"
        style={{
          marginTop: '24px',
          fontSize: '9px',
          letterSpacing: '0.1em',
          color: 'rgba(0,0,0,0.2)',
          textTransform: 'uppercase',
        }}
      >
        Japurá Pneus · Sistema Interno · Confidencial
      </p>
    </div>
  )
}
