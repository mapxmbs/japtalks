import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Settings, BarChart3, FileText, CreditCard, Lock } from 'lucide-react'
import axios from 'axios'
import toast from 'react-hot-toast'
import { APP_CONFIG, apiUrl } from '@japhub/shared'
import { icons } from '../config/icons'
import { Sidebar } from '../components/layout/Sidebar'
import { PerfilModal } from '../components/modals/PerfilModal'
import { FeedbackModal } from '../components/modals/FeedbackModal'
import { SobreModal } from '../components/modals/SobreModal'
import { SuporteModal } from '../components/modals/SuporteModal'

const RECENT_ACTIVITY_KEY = 'japhub_recent_activity'
const MAX_RECENT = 10

function getRecentActivity(): Array<{ label: string; date: string }> {
  try {
    const raw = localStorage.getItem(RECENT_ACTIVITY_KEY)
    if (!raw) return []
    const arr = JSON.parse(raw)
    return Array.isArray(arr) ? arr.slice(0, MAX_RECENT) : []
  } catch {
    return []
  }
}

function pushRecentActivity(label: string) {
  try {
    const list = getRecentActivity()
    const next = [{ label, date: new Date().toLocaleString('pt-BR') }, ...list.filter((i) => i.label !== label)].slice(0, MAX_RECENT)
    localStorage.setItem(RECENT_ACTIVITY_KEY, JSON.stringify(next))
  } catch {}
}

interface AppAccess {
  frontend: boolean
  dashboard: boolean
  submission: boolean
  japfinance: boolean
}

// Mapeamento de nomes de apps
const APP_NAMES: Record<string, string> = {
  frontend: 'Admin do Sistema',
  dashboard: 'JAPForm Interno',
  submission: 'JAPForm',
  japfinance: 'JAPFinance'
}

/** Card de módulo — ícone em container visível (bg-gray-100, ícone gray-800), sem textura */
const AppCard: React.FC<{
  icon: React.ReactNode
  title: string
  description: string
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void
}> = ({ icon, title, description, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="w-full flex flex-col items-center text-center p-5 rounded-2xl bg-white border border-gray-200 shadow-sm hover:shadow-lg hover:-translate-y-1.5 transition-all duration-300 cursor-pointer focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark focus:ring-offset-2"
  >
    <div className="w-full flex flex-col items-center">
      <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center mb-3 shrink-0">
        {icon}
      </div>
      <h3 className="text-sm font-semibold text-japhub-black mb-0.5 leading-tight">
        {title}
      </h3>
      <p className="text-xs text-japhub-gray-medium leading-snug line-clamp-2">
        {description}
      </p>
    </div>
  </button>
)

/** Card de módulo em breve — cadeado, sem clique, sem textura */
const LockedModuleCard: React.FC<{ title: string }> = ({ title }) => (
  <div
    className="w-full flex flex-col items-center text-center p-5 rounded-2xl bg-white border border-gray-200 shadow-sm opacity-90 cursor-not-allowed"
    aria-disabled
  >
    <div className="w-full flex flex-col items-center">
      <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center mb-3 shrink-0">
        <Lock className="w-5 h-5 text-japhub-gray-medium" />
      </div>
      <h3 className="text-sm font-semibold text-japhub-black mb-0.5 leading-tight">
        {title}
      </h3>
      <p className="text-xs text-japhub-gray-medium">
        Em breve
      </p>
    </div>
  </div>
)

export const AppSelector: React.FC = () => {
  const [access, setAccess] = useState<AppAccess | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRedirecting, setIsRedirecting] = useState(false)
  const [user, setUser] = useState<any>(null)
  const [fromApp, setFromApp] = useState<string | null>(null)
  const [showBreadcrumb, setShowBreadcrumb] = useState(true)
  const [modalPerfil, setModalPerfil] = useState(false)
  const [modalFeedback, setModalFeedback] = useState(false)
  const [modalSobre, setModalSobre] = useState(false)
  const [modalSuporte, setModalSuporte] = useState(false)
  const [recentActivity, setRecentActivity] = useState<Array<{ label: string; date: string }>>([])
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

  const handleAppClick = (app: 'frontend' | 'dashboard' | 'submission' | 'japfinance', _event: React.MouseEvent<HTMLButtonElement>) => {
    pushRecentActivity(APP_NAMES[app] || app)
    // Passar token, refresh token e user via URL (payload em base64 evita quebra com & no JSON do user)
    const token = localStorage.getItem('japhub_token')
    const refreshToken = localStorage.getItem('japhub_refresh_token')
    const userStr = localStorage.getItem('japhub_user')
    
    if (!token || !userStr) {
      toast.error('Sessão expirada')
      navigate('/login')
      return
    }
    
    const payload = JSON.stringify({
      token,
      user: userStr,
      ...(refreshToken ? { refreshToken } : {})
    })
    const authParam = typeof btoa !== 'undefined'
      ? btoa(unescape(encodeURIComponent(payload)))
      : encodeURIComponent(payload)
    
    // Em desenvolvimento (localhost), usar sempre URLs completas por porta para os cards funcionarem sem proxy
    const isLocal = typeof window !== 'undefined' && /localhost|127\.0\.0\.1|^http:\/\/192\./.test(window.location.origin)
    const base = isLocal ? 'http://localhost' : ''
    // Modo unificado quando estiver na porta do proxy (5175): manter mesma origem para /dashboard/, /submission/, etc.
    const isUnified = typeof window !== 'undefined' && window.location.port === '5175'
    const appUrls: Record<string, string> = isUnified
      ? {
          frontend: '/admin/',
          dashboard: '/dashboard/',
          submission: '/submission/',
          japfinance: '/japfinance/',
        }
      : {
          frontend: (isLocal ? `${base}:3000` : APP_CONFIG.FRONTEND_URL) || 'http://localhost:3000',
          dashboard: (isLocal ? `${base}:5173` : APP_CONFIG.DASHBOARD_URL) || 'http://localhost:5173',
          submission: (isLocal ? `${base}:5174` : APP_CONFIG.SUBMISSION_URL) || 'http://localhost:5174',
          japfinance: (isLocal ? `${base}:5176` : APP_CONFIG.JAPFINANCE_URL) || 'http://localhost:5176',
        }

    const finalUrl = isUnified
      ? `${window.location.origin}${appUrls[app]}?auth=${encodeURIComponent(authParam)}`
      : `${appUrls[app].replace(/\/$/, '')}?auth=${encodeURIComponent(authParam)}`

    // Mostrar tela de transição (cubinho) antes do redirect
    setIsRedirecting(true)
    requestAnimationFrame(() => {
      setTimeout(() => {
        window.location.href = finalUrl
      }, 150)
    })
  }

  const handleLogout = () => {
    localStorage.removeItem('japhub_token')
    localStorage.removeItem('japhub_user')
    navigate('/login')
    toast.success('Logout realizado com sucesso')
  }

  if (isLoading || isRedirecting) {
    return (
      <div className="min-h-screen flex items-center justify-center font-sans antialiased bg-japhub-gray-light">
        <div className="text-center">
          <img
            src={icons.logoJaphub}
            alt=""
            className="w-14 h-14 mx-auto mb-4 opacity-90 animate-spin"
            aria-hidden
          />
          <p className="text-japhub-gray-dark text-sm font-medium">Carregando</p>
        </div>
      </div>
    )
  }

  const openPerfil = () => {
    setRecentActivity(getRecentActivity())
    setModalPerfil(true)
  }

  const hasAnyAccess = !!access && (
    access.frontend ||
    access.dashboard ||
    access.submission ||
    access.japfinance
  )

  return (
    <div className="flex h-screen overflow-hidden font-sans antialiased" style={{ backgroundColor: '#F0EFEE' }}>
      <Sidebar
        user={user}
        onLogout={handleLogout}
        onPerfil={openPerfil}
        onFeedback={() => setModalFeedback(true)}
        onSobre={() => setModalSobre(true)}
        onSuporte={() => setModalSuporte(true)}
      />
      <PerfilModal
        isOpen={modalPerfil}
        onClose={() => setModalPerfil(false)}
        user={user}
        recentActivity={recentActivity}
      />
      <FeedbackModal
        isOpen={modalFeedback}
        onClose={() => setModalFeedback(false)}
        userName={user?.name}
        userEmail={user?.email}
      />
      <SobreModal isOpen={modalSobre} onClose={() => setModalSobre(false)} />
      <SuporteModal
        isOpen={modalSuporte}
        onClose={() => setModalSuporte(false)}
        userName={user?.name}
        userEmail={user?.email}
      />
      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        {/* Faixa cinza com textura Japurabilidade */}
        <header
          className="flex-shrink-0 relative min-h-[56px]"
          style={{ backgroundColor: '#3E3F40' }}
          aria-hidden
        >
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundImage: `url(${icons.circuloJapurabilidade})`,
              backgroundRepeat: 'repeat',
              backgroundSize: '420px',
              opacity: 0.08,
            }}
          />
        </header>
        <main className="flex-1 min-h-0 overflow-y-auto" style={{ backgroundColor: '#F0EFEE' }}>
          <div className="w-full px-6 sm:px-8 py-8">
            <h3 className="text-[10px] font-semibold text-japhub-gray-medium uppercase tracking-widest mb-5">
              Seus módulos
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
              {/* Admin do Sistema em primeiro */}
              {access?.frontend && (
                <AppCard
                  icon={<Settings className="w-5 h-5 text-gray-800" />}
                  title="Admin do Sistema"
                  description="Usuários, permissões e configurações do sistema"
                  onClick={(e) => handleAppClick('frontend', e)}
                />
              )}
              {access?.dashboard && (
                <AppCard
                  icon={<BarChart3 className="w-5 h-5 text-gray-800" />}
                  title="JAPForm Interno"
                  description="Criar, gerenciar e aprovar formulários"
                  onClick={(e) => handleAppClick('dashboard', e)}
                />
              )}
              {access?.japfinance && (
                <AppCard
                  icon={<CreditCard className="w-5 h-5 text-gray-800" />}
                  title="JAPFinance"
                  description="Contas a pagar, compliance e dashboard financeiro"
                  onClick={(e) => handleAppClick('japfinance', e)}
                />
              )}
              {access?.submission && (
                <AppCard
                  icon={<FileText className="w-5 h-5 text-gray-800" />}
                  title="JAPForm"
                  description="Preencher e enviar formulários"
                  onClick={(e) => handleAppClick('submission', e)}
                />
              )}
              {!access?.frontend && (
                <LockedModuleCard title="Admin do Sistema" />
              )}
              {!access?.dashboard && (
                <LockedModuleCard title="JAPForm Interno" />
              )}
              {!access?.japfinance && (
                <LockedModuleCard title="JAPFinance" />
              )}
              {['JAPLog', 'JAPLicit', 'JAPContabilidade', 'JAPFiscal', 'JAPDP', 'JAPRH', 'JAPMarketing', 'JAPInfra', 'JAPCompras', 'JAPTI'].map((name) => (
                <LockedModuleCard key={name} title={name} />
              ))}
            </div>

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
                  className="inline-flex px-6 py-3 rounded-xl text-sm font-semibold bg-japhub-gray-dark text-japhub-white hover:bg-japhub-black transition-colors shadow-sm"
                >
                  Solicitar acesso
                </a>
              </section>
            )}
          </div>
        </main>

        <footer className="flex-shrink-0 py-6 flex justify-center border-t border-gray-200/60" style={{ backgroundColor: '#F0EFEE' }}>
          <img
            src={icons.arosPlus1975}
            alt=""
            className="h-8 w-auto object-contain opacity-70"
            aria-hidden
          />
        </footer>
      </div>
    </div>
  )
}
