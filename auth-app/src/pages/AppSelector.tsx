import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Settings, BarChart3, FileText, LogOut, Loader2, X, ArrowLeft, CreditCard, Car, Truck } from 'lucide-react'
import axios from 'axios'
import toast from 'react-hot-toast'
import confetti from 'canvas-confetti'
import { APP_CONFIG, apiUrl } from '@japhub/shared'

interface AppAccess {
  frontend: boolean
  dashboard: boolean
  submission: boolean
  japfinance: boolean
  vehicle: boolean
}

// Mapeamento de nomes de apps
const APP_NAMES: Record<string, string> = {
  frontend: 'Admin do Sistema',
  dashboard: 'JAPForm Interno',
  submission: 'JAPForm',
  japfinance: 'JAPFinance',
  vehicle: 'JapLog'
}

export const AppSelector: React.FC = () => {
  const [access, setAccess] = useState<AppAccess | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const [fromApp, setFromApp] = useState<string | null>(null)
  const [showBreadcrumb, setShowBreadcrumb] = useState(true)
  const [imageError, setImageError] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    const loadUserAndAccess = async () => {
      try {
        const token = localStorage.getItem('japhub_token')
        const userStr = localStorage.getItem('japhub_user')
        
        if (!token || !userStr) {
          navigate('/login')
          return
        }
        
        const userData = JSON.parse(userStr)
        setUser(userData)
        setImageError(false) // Resetar erro de imagem ao carregar novo usuário
        
        // Detectar de qual app o usuário veio
        const params = new URLSearchParams(window.location.search)
        const from = params.get('from')
        if (from) {
          setFromApp(from)
        }
        
        // Buscar apps acessíveis
        const response = await axios.get(
          apiUrl.permissions.userApps(userData.id),
          { headers: { Authorization: `Bearer ${token}` } }
        )
        
        if (response.data.success) {
          const data = response.data.data || {}
          setAccess({
            frontend: !!data.frontend,
            dashboard: !!data.dashboard,
            submission: !!data.submission,
            japfinance: !!data.japfinance,
            vehicle: !!data.vehicle,
          })
        }
      } catch (error) {
        toast.error('Erro ao carregar permissões')
        navigate('/login')
      } finally {
        setIsLoading(false)
      }
    }
    
    loadUserAndAccess()
  }, [navigate])

  // Função para obter saudação baseada na hora do dia
  const getGreeting = () => {
    const hour = new Date().getHours()
    if (hour >= 5 && hour < 12) return 'Bom dia'
    if (hour >= 12 && hour < 18) return 'Boa tarde'
    return 'Boa noite'
  }

  // Função para gerar cor baseada no nome (fallback avatar)
  const getAvatarColor = (name: string) => {
    const colors = [
      '#3E3F40', '#2563EB', '#059669', '#DC2626', '#D97706', '#7C3AED'
    ]
    const hash = name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)
    return colors[hash % colors.length]
  }

  // Função para obter iniciais do nome
  const getInitials = (name: string) => {
    const parts = name.split(' ')
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
    }
    return name.substring(0, 2).toUpperCase()
  }

  const handleAppClick = (app: 'frontend' | 'dashboard' | 'submission' | 'japfinance' | 'vehicle', event: React.MouseEvent<HTMLButtonElement>) => {
    // Cores do confetti baseadas no app
    const colors = {
      frontend: ['#3E3F40', '#827F7F', '#000000'],
      dashboard: ['#2563EB', '#1E40AF', '#3B82F6'],
      submission: ['#059669', '#065F46', '#10B981'],
      japfinance: ['#C00074', '#8E3B72', '#099268'],
      vehicle: ['#F59E0B', '#D97706', '#FBBF24']
    }
    
    // Capturar a posição do card clicado
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (rect.left + rect.width / 2) / window.innerWidth
    const y = (rect.top + rect.height / 2) / window.innerHeight
    
    // Confetti sutil e elegante a partir do card clicado
    confetti({
      particleCount: 50,
      spread: 70,
      origin: { x, y },
      colors: colors[app],
      ticks: 200,
      gravity: 1,
      decay: 0.94,
      startVelocity: 30
    })
    
    // Passar token, refresh token e user via URL
    const token = localStorage.getItem('japhub_token')
    const refreshToken = localStorage.getItem('japhub_refresh_token')
    const userStr = localStorage.getItem('japhub_user')
    
    if (!token || !userStr) {
      toast.error('Sessão expirada')
      navigate('/login')
      return
    }
    
    const params = new URLSearchParams({
      token: token,
      user: userStr
    })
    
    // Adicionar refresh token se existir
    if (refreshToken) {
      params.set('refreshToken', refreshToken)
    }
    
    // Mapeamento de URLs dos apps
    const appUrls: Record<string, string> = {
      frontend: APP_CONFIG.FRONTEND_URL,
      dashboard: APP_CONFIG.DASHBOARD_URL,
      submission: APP_CONFIG.SUBMISSION_URL,
      japfinance: APP_CONFIG.JAPFINANCE_URL,
      vehicle: APP_CONFIG.VEHICLE_URL,
    }
    
    // Aguardar animação do confetti e redirecionar
    setTimeout(() => {
      const finalUrl = `${appUrls[app]}?auth=${encodeURIComponent(params.toString())}`
      window.location.href = finalUrl
    }, 300)
  }

  const handleLogout = () => {
    localStorage.removeItem('japhub_token')
    localStorage.removeItem('japhub_user')
    navigate('/login')
    toast.success('Logout realizado com sucesso')
  }

  if (isLoading) {
    return (
      <div 
        className="min-h-screen flex items-center justify-center"
        style={{ background: 'linear-gradient(135deg, #F0EFEE 0%, #FFFFFF 100%)' }}
      >
        <div className="text-center">
          {/* Spinner duplo moderno */}
          <div className="relative w-16 h-16 mx-auto mb-6">
            <Loader2 
              className="absolute inset-0 w-16 h-16 animate-spin" 
              style={{ color: '#3E3F40' }}
            />
            <Loader2 
              className="absolute inset-0 w-16 h-16 animate-spin" 
              style={{ 
                color: '#827F7F', 
                animationDirection: 'reverse',
                animationDuration: '1s'
              }}
            />
          </div>
          <p className="text-lg font-medium" style={{ color: '#827F7F' }}>
            Carregando permissões...
          </p>
        </div>
      </div>
    )
  }

  const hasAnyAccess = !!access && (
    access.frontend ||
    access.dashboard ||
    access.submission ||
    access.japfinance ||
    access.vehicle
  )

  return (
    <div 
      className="min-h-screen p-8"
      style={{ background: 'linear-gradient(135deg, #F0EFEE 0%, #FFFFFF 100%)' }}
    >
      <div className="max-w-6xl mx-auto">
        {/* Breadcrumb - Você estava em */}
        {fromApp && showBreadcrumb && (
          <div 
            className="mb-6 px-6 py-4 rounded-lg flex items-center justify-between animate-fade-in-up"
            style={{ 
              backgroundColor: '#FFFFFF',
              border: '1px solid #827F7F'
            }}
          >
            <div className="flex items-center gap-3">
              <ArrowLeft className="w-5 h-5" style={{ color: '#827F7F' }} />
              <span style={{ color: '#827F7F' }}>
                Você estava em: <strong style={{ color: '#3E3F40' }}>{APP_NAMES[fromApp]}</strong>
              </span>
            </div>
            <button 
              onClick={() => setShowBreadcrumb(false)}
              className="p-1 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <X className="w-5 h-5" style={{ color: '#827F7F' }} />
            </button>
          </div>
        )}

        {/* Header com Avatar e Saudação */}
        <div className="flex items-center justify-between mb-12 animate-fade-in-up animate-delay-100">
          <div className="flex items-center gap-4">
            {/* Avatar */}
            <div className="relative">
              {user?.picture && !imageError ? (
                <>
                  <img 
                    src={user.picture} 
                    alt={user.name}
                    className="w-14 h-14 rounded-full border-2 border-white shadow-lg object-cover"
                    crossOrigin="anonymous"
                    referrerPolicy="no-referrer"
                    onError={() => setImageError(true)}
                    style={{ display: 'block' }}
                  />
                  {/* Fallback invisível que aparece se a imagem falhar */}
                  <div 
                    className="w-14 h-14 rounded-full border-2 border-white shadow-lg flex items-center justify-center text-white text-xl font-bold absolute inset-0"
                    style={{ 
                      backgroundColor: getAvatarColor(user?.name || 'User'),
                      display: imageError ? 'flex' : 'none'
                    }}
                  >
                    {getInitials(user?.name || 'User')}
                  </div>
                </>
              ) : (
                <div 
                  className="w-14 h-14 rounded-full border-2 border-white shadow-lg flex items-center justify-center text-white text-xl font-bold"
                  style={{ backgroundColor: getAvatarColor(user?.name || 'User') }}
                >
                  {getInitials(user?.name || 'User')}
                </div>
              )}
            </div>
            
            {/* Saudação */}
            <div>
              <h1 className="text-5xl font-bold" style={{ color: '#000000' }}>
                {getGreeting()}, {user?.name?.split(' ')[0] || 'Usuário'}!
              </h1>
              <p className="text-lg mt-1" style={{ color: '#827F7F' }}>
                Selecione um aplicativo para acessar
              </p>
            </div>
          </div>
          
          {/* Botão Logout */}
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-5 py-3 rounded-lg transition-all duration-200 hover:shadow-md"
            style={{ 
              border: '1px solid #827F7F',
              color: '#3E3F40',
              backgroundColor: '#FFFFFF'
            }}
          >
            <LogOut className="w-5 h-5" />
            <span className="font-medium">Sair</span>
          </button>
        </div>
        
        {/* App Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {/* Admin App */}
          {access?.frontend && (
            <button
              onClick={(e) => handleAppClick('frontend', e)}
              className="relative bg-white rounded-2xl shadow-lg p-8 text-center transition-all duration-200 hover:shadow-2xl hover:-translate-y-1 group animate-fade-in-up animate-delay-150 flex flex-col items-center"
              style={{ 
                border: '1px solid #827F7F'
              }}
            >
              {/* Ícone */}
              <div 
                className="w-20 h-20 rounded-xl flex items-center justify-center mb-6 shadow-md transition-transform duration-200 group-hover:scale-110"
                style={{ background: 'linear-gradient(135deg, #3E3F40 0%, #000000 100%)' }}
              >
                <Settings className="w-10 h-10 text-white" />
              </div>
              
              {/* Conteúdo */}
              <h3 className="text-2xl font-bold mb-2" style={{ color: '#000000' }}>
                Admin do Sistema
              </h3>
              <p className="text-base" style={{ color: '#827F7F' }}>
                Gerenciar usuários, permissões e configurações do sistema
              </p>
              
              {/* Barra inferior de progresso (decorativa) */}
              <div 
                className="absolute bottom-0 left-0 right-0 h-1 rounded-b-2xl transition-transform duration-200 origin-left group-hover:scale-x-100 scale-x-0"
                style={{ backgroundColor: '#3E3F40' }}
              />
            </button>
          )}
          
          {/* Dashboard App */}
          {access?.dashboard && (
            <button
              onClick={(e) => handleAppClick('dashboard', e)}
              className="relative bg-white rounded-2xl shadow-lg p-8 text-center transition-all duration-200 hover:shadow-2xl hover:-translate-y-1 group animate-fade-in-up animate-delay-300 flex flex-col items-center"
              style={{ 
                border: '1px solid #827F7F'
              }}
            >
              {/* Ícone */}
              <div 
                className="w-20 h-20 rounded-xl flex items-center justify-center mb-6 shadow-md transition-transform duration-200 group-hover:scale-110"
                style={{ background: 'linear-gradient(135deg, #2563EB 0%, #1E40AF 100%)' }}
              >
                <BarChart3 className="w-10 h-10 text-white" />
              </div>
              
              {/* Conteúdo */}
              <h3 className="text-2xl font-bold mb-2" style={{ color: '#000000' }}>
                JAPForm Interno
              </h3>
              <p className="text-base" style={{ color: '#827F7F' }}>
                Criar, gerenciar e aprovar formulários
              </p>
              
              {/* Barra inferior de progresso (decorativa) */}
              <div 
                className="absolute bottom-0 left-0 right-0 h-1 rounded-b-2xl transition-transform duration-200 origin-left group-hover:scale-x-100 scale-x-0"
                style={{ backgroundColor: '#2563EB' }}
              />
            </button>
          )}
          
          {/* JAPFinance App */}
          {access?.japfinance && (
            <button
              onClick={(e) => handleAppClick('japfinance', e)}
              className="relative bg-white rounded-2xl shadow-lg p-8 text-center transition-all duration-200 hover:shadow-2xl hover:-translate-y-1 group animate-fade-in-up animate-delay-375 flex flex-col items-center"
              style={{
                border: '1px solid #C00074'
              }}
            >
              <div
                className="w-20 h-20 rounded-xl flex items-center justify-center mb-6 shadow-md transition-transform duration-200 group-hover:scale-110"
                style={{ background: 'linear-gradient(135deg, #C00074 0%, #099268 100%)' }}
              >
                <CreditCard className="w-10 h-10 text-white" />
              </div>
              <h3 className="text-2xl font-bold mb-2" style={{ color: '#000000' }}>
                JAPFinance
              </h3>
              <p className="text-base" style={{ color: '#827F7F' }}>
                Fluxo integrado de contas a pagar, compliance e dashboard financeiro.
              </p>
              <div
                className="absolute inset-x-0 bottom-0 h-1 rounded-b-2xl transition-transform duration-200 origin-left group-hover:scale-x-100 scale-x-0"
                style={{ background: 'linear-gradient(135deg, #C00074 0%, #099268 100%)' }}
              />
            </button>
          )}

          {/* Submission App */}
          {access?.submission && (
            <button
              onClick={(e) => handleAppClick('submission', e)}
              className="relative bg-white rounded-2xl shadow-lg p-8 text-center transition-all duration-200 hover:shadow-2xl hover:-translate-y-1 group animate-fade-in-up animate-delay-450 flex flex-col items-center"
              style={{
                border: '1px solid #827F7F'
              }}
            >
              {/* Ícone */}
              <div
                className="w-20 h-20 rounded-xl flex items-center justify-center mb-6 shadow-md transition-transform duration-200 group-hover:scale-110"
                style={{ background: 'linear-gradient(135deg, #059669 0%, #065F46 100%)' }}
              >
                <FileText className="w-10 h-10 text-white" />
              </div>

              {/* Conteúdo */}
              <h3 className="text-2xl font-bold mb-2" style={{ color: '#000000' }}>
                JAPForm
              </h3>
              <p className="text-base" style={{ color: '#827F7F' }}>
                Preencher e enviar formulários inteligentes
              </p>

              {/* Barra inferior de progresso (decorativa) */}
              <div
                className="absolute bottom-0 left-0 right-0 h-1 rounded-b-2xl transition-transform duration-200 origin-left group-hover:scale-x-100 scale-x-0"
                style={{ backgroundColor: '#059669' }}
              />
            </button>
          )}

          {/* Vehicle App */}
          {access?.vehicle && (
            <button
              onClick={(e) => handleAppClick('vehicle', e)}
              className="relative bg-white rounded-2xl shadow-lg p-8 text-center transition-all duration-200 hover:shadow-2xl hover:-translate-y-1 group animate-fade-in-up animate-delay-525 flex flex-col items-center"
              style={{
                border: '1px solid #F59E0B'
              }}
            >
              {/* Ícone */}
              <div
                className="w-20 h-20 rounded-xl flex items-center justify-center mb-6 shadow-md transition-transform duration-200 group-hover:scale-110"
                style={{ background: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)' }}
              >
                <Truck className="w-10 h-10 text-white" />
              </div>

              {/* Conteúdo */}
              <h3 className="text-2xl font-bold mb-2" style={{ color: '#000000' }}>
                JAPLog
              </h3>
              <p className="text-base" style={{ color: '#827F7F' }}>
                Logística e frotas: distribuição, docas, carga e gestão de frotas
              </p>

              {/* Barra inferior de progresso (decorativa) */}
              <div
                className="absolute bottom-0 left-0 right-0 h-1 rounded-b-2xl transition-transform duration-200 origin-left group-hover:scale-x-100 scale-x-0"
                style={{ backgroundColor: '#F59E0B' }}
              />
            </button>
          )}
        </div>
        
        {/* Sem acesso */}
        {access && !hasAnyAccess && (
          <div 
            className="bg-white rounded-2xl shadow-lg p-12 text-center animate-fade-in-up"
            style={{ border: '1px solid #827F7F' }}
          >
            <div 
              className="w-20 h-20 rounded-full mx-auto mb-6 flex items-center justify-center"
              style={{ backgroundColor: '#F0EFEE' }}
            >
              <Settings className="w-10 h-10" style={{ color: '#827F7F' }} />
            </div>
            <h3 className="text-2xl font-bold mb-3" style={{ color: '#000000' }}>
              Sem Acesso aos Aplicativos
            </h3>
            <p className="text-lg mb-6" style={{ color: '#827F7F' }}>
              Você não tem permissão para acessar nenhum aplicativo.
              <br />
              Entre em contato com o administrador do sistema.
            </p>
            <button 
              onClick={() => window.location.href = 'mailto:admin@japura.com.br'}
              className="px-6 py-3 rounded-lg font-medium transition-all duration-200 hover:shadow-md"
              style={{ 
                backgroundColor: '#3E3F40',
                color: '#FFFFFF'
              }}
            >
              Solicitar Acesso
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
