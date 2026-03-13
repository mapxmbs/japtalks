import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Settings, BarChart3, FileText, LogOut, CreditCard, Truck } from 'lucide-react'
import axios from 'axios'
import toast from 'react-hot-toast'
import confetti from 'canvas-confetti'
import { APP_CONFIG, apiUrl } from '@japhub/shared'
import { icons } from '../config/icons'

interface AppAccess {
  frontend: boolean
  dashboard: boolean
  submission: boolean
  japfinance: boolean
  vehicle: boolean
}

const APP_NAMES: Record<string, string> = {
  frontend: 'Admin do Sistema',
  dashboard: 'JAPForm Interno',
  submission: 'JAPForm',
  japfinance: 'JAPFinance',
  vehicle: 'JAPLog'
}

/** Card de módulo — design system japhub */
const AppCard: React.FC<{
  icon: React.ReactNode
  title: string
  description: string
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void
}> = ({ icon, title, description, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="w-full flex flex-col items-center text-center p-7 rounded-2xl bg-white border border-gray-200 shadow-sm hover:-translate-y-0.5 hover:shadow-md transition-all duration-200"
  >
    <div className="w-12 h-12 rounded-xl bg-gray-100 flex items-center justify-center mb-4 shrink-0">
      {icon}
    </div>
    <h3 className="text-base font-semibold text-japhub-black mb-1">
      {title}
    </h3>
    <p className="text-sm text-japhub-gray-medium">
      {description}
    </p>
  </button>
)

export const AppSelector: React.FC = () => {
  const [access, setAccess] = useState<AppAccess | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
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

  const getGreeting = () => {
    const hour = new Date().getHours()
    if (hour >= 5 && hour < 12) return 'Bom dia'
    if (hour >= 12 && hour < 18) return 'Boa tarde'
    return 'Boa noite'
  }

  const handleAppClick = (app: 'frontend' | 'dashboard' | 'submission' | 'japfinance' | 'vehicle', event: React.MouseEvent<HTMLButtonElement>) => {
    const colors = {
      frontend: ['#3E3F40', '#827F7F', '#000000'],
      dashboard: ['#2563EB', '#1E40AF', '#3B82F6'],
      submission: ['#059669', '#065F46', '#10B981'],
      japfinance: ['#C00074', '#8E3B72', '#099268'],
      vehicle: ['#F59E0B', '#D97706', '#FBBF24']
    }

    const rect = event.currentTarget.getBoundingClientRect()
    const x = (rect.left + rect.width / 2) / window.innerWidth
    const y = (rect.top + rect.height / 2) / window.innerHeight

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

    if (refreshToken) {
      params.set('refreshToken', refreshToken)
    }

    const appUrls: Record<string, string> = {
      frontend: APP_CONFIG.FRONTEND_URL,
      dashboard: APP_CONFIG.DASHBOARD_URL,
      submission: APP_CONFIG.SUBMISSION_URL,
      japfinance: APP_CONFIG.JAPFINANCE_URL,
      vehicle: APP_CONFIG.VEHICLE_URL,
    }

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
      <div className="min-h-screen flex items-center justify-center font-sans antialiased bg-japhub-gray-light">
        <div className="text-center">
          <img
            src={icons.logoJaphub}
            alt=""
            className="w-12 h-12 mx-auto mb-4 opacity-90 animate-spin"
            aria-hidden
          />
          <p className="text-japhub-gray-dark text-sm font-medium">Carregando aplicativos...</p>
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
    <div className="flex flex-col h-screen overflow-hidden font-sans antialiased bg-japhub-gray-light">
      {/* Header dark */}
      <header
        className="flex-shrink-0 relative min-h-[180px] flex items-start justify-between gap-6"
        style={{ backgroundColor: '#3E3F40' }}
      >
        {/* Textura Japurabilidade */}
        <div
          className="absolute inset-0 pointer-events-none"
          aria-hidden
          style={{
            backgroundImage: `url(${icons.circuloJapurabilidade})`,
            backgroundRepeat: 'repeat',
            backgroundSize: '420px',
            opacity: 0.08,
          }}
        />
        <div className="relative z-10 flex-1 max-w-6xl mx-auto px-6 sm:px-8 flex items-start justify-between gap-6 w-full">
          {/* Saudação */}
          <div className="pt-6 sm:pt-8 pb-8 text-left">
            <p className="text-[10px] font-semibold text-white/70 uppercase tracking-widest mb-2">
              Plataforma JAPHub
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mb-2">
              {getGreeting()}, {user?.name?.split(' ')[0] || 'Usuário'}
            </h2>
            <p className="text-sm text-white/80">
              Selecione um módulo para continuar
            </p>
          </div>
          {/* Botão Sair */}
          <div className="pt-6 sm:pt-8 flex-shrink-0">
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center justify-center w-11 h-11 rounded-xl border border-white/30 text-white hover:bg-white/10 transition-colors"
              aria-label="Sair"
              title="Sair"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main — grid de módulos */}
      <main className="flex-1 overflow-y-auto">
        <div className="bg-japhub-gray-light">
          <div className="max-w-6xl mx-auto w-full px-6 sm:px-8 py-10">
            <h3 className="text-[10px] font-semibold text-japhub-gray-medium uppercase tracking-widest mb-6">
              Seus módulos
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {access?.frontend && (
                <AppCard
                  icon={<Settings className="w-6 h-6 text-gray-800" />}
                  title="Admin do Sistema"
                  description="Usuários, permissões e configurações do sistema"
                  onClick={(e) => handleAppClick('frontend', e)}
                />
              )}
              {access?.dashboard && (
                <AppCard
                  icon={<BarChart3 className="w-6 h-6 text-gray-800" />}
                  title="JAPForm Interno"
                  description="Criar, gerenciar e aprovar formulários"
                  onClick={(e) => handleAppClick('dashboard', e)}
                />
              )}
              {access?.japfinance && (
                <AppCard
                  icon={<CreditCard className="w-6 h-6 text-gray-800" />}
                  title="JAPFinance"
                  description="Contas a pagar, compliance e dashboard financeiro"
                  onClick={(e) => handleAppClick('japfinance', e)}
                />
              )}
              {access?.submission && (
                <AppCard
                  icon={<FileText className="w-6 h-6 text-gray-800" />}
                  title="JAPForm"
                  description="Preencher e enviar formulários"
                  onClick={(e) => handleAppClick('submission', e)}
                />
              )}
              {access?.vehicle && (
                <AppCard
                  icon={<Truck className="w-6 h-6 text-gray-800" />}
                  title="JAPLog"
                  description="Logística e frotas: gestão de veículos e manutenção"
                  onClick={(e) => handleAppClick('vehicle', e)}
                />
              )}
            </div>

            {/* Sem acesso */}
            {access && !hasAnyAccess && (
              <section className="mt-10 rounded-2xl bg-white border border-gray-200 shadow-sm p-8 text-center">
                <div className="w-16 h-16 rounded-2xl mx-auto mb-5 flex items-center justify-center bg-japhub-gray-light border border-gray-200">
                  <Settings className="w-8 h-8 text-japhub-gray-medium" />
                </div>
                <h2 className="text-xl font-bold text-japhub-black mb-2">
                  Sem acesso aos módulos
                </h2>
                <p className="text-sm text-japhub-gray-medium mb-6 max-w-sm mx-auto">
                  Entre em contato com o administrador para solicitar acesso.
                </p>
                <a
                  href="mailto:admin@japura.com.br"
                  className="inline-flex px-6 py-3 rounded-xl text-sm font-semibold bg-japhub-gray-dark text-white hover:bg-japhub-black transition-colors shadow-sm"
                >
                  Solicitar acesso
                </a>
              </section>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="flex-shrink-0 py-6 flex justify-center bg-[#E0DFDE] border-t border-gray-200">
        <img
          src={icons.arosPlus1975}
          alt=""
          className="h-8 w-auto object-contain opacity-70"
          aria-hidden
        />
      </footer>
    </div>
  )
}
