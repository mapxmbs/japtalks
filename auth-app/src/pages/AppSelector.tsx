import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Settings } from 'lucide-react'
import axios from 'axios'
import toast from 'react-hot-toast'
import { APP_CONFIG, apiUrl, isTokenExpired, clearAuth, ensureValidToken } from '@japhub/shared'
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
  vehicle: boolean
  japstation: boolean
  japdaily: boolean
  japtalks: boolean
}

// Mapeamento de nomes de apps
const APP_NAMES: Record<string, string> = {
  frontend: 'Admin do Sistema',
  dashboard: 'JAPForm Admin',
  submission: 'JAPForm',
  japfinance: 'JAPFinance',
  vehicle: 'JAPLog',
  japstation: 'JapStation',
  japdaily: 'JapDaily',
  japtalks: 'JapTalks',
}

/** Card de módulo ativo — tamanho padronizado e compacto (tela inicial) */
const AppCard: React.FC<{
  iconSrc: string
  title: string
  description: string
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void
}> = ({ iconSrc, title, description, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="w-full h-[152px] flex flex-col items-center justify-start text-center p-4 rounded-xl bg-[#ffffff] border border-gray-200 shadow-card hover:shadow-lg hover:-translate-y-1 transition-all duration-300 cursor-pointer focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark focus:ring-offset-2"
  >
    <div className="w-full flex flex-col items-center flex-1 min-h-0">
      <div className="w-9 h-9 flex items-center justify-center mb-2.5 shrink-0">
        <img src={iconSrc} alt="" className="w-full h-full object-contain" />
      </div>
      <h3 className="text-sm font-semibold text-japhub-gray-dark mb-0.5 leading-tight line-clamp-1">
        {title}
      </h3>
      <p className="text-xs text-japhub-gray-dark/90 leading-snug line-clamp-2">
        {description}
      </p>
    </div>
  </button>
)

/** Card de módulo sem acesso — app existe mas o user não tem permissão */
const NoAccessCard: React.FC<{ title: string; description?: string }> = ({ title, description }) => (
    <div
      className="w-full h-[152px] flex flex-col items-center text-center p-4 rounded-xl bg-[#ffffff] border border-gray-200 shadow-card opacity-60 cursor-not-allowed"
      aria-disabled
    >
      <div className="w-full flex flex-col items-center flex-1 min-h-0">
        <div className="w-9 h-9 flex items-center justify-center mb-2.5 shrink-0">
          <img src={icons.aro2} alt="" className="w-full h-full object-contain" />
        </div>
        <h3 className="text-sm font-semibold text-japhub-gray-dark mb-0.5 leading-tight line-clamp-1">
          {title}
        </h3>
        {description && (
          <p className="text-xs text-japhub-gray-dark/90 leading-snug line-clamp-2">
            {description}
          </p>
        )}
        <p className="text-[10px] text-japhub-gray-medium mt-auto">
          Sem acesso
        </p>
      </div>
    </div>
)

/** Card de módulo em breve — app ainda não existe */
const LockedModuleCard: React.FC<{ title: string; description?: string }> = ({ title, description }) => (
    <div
      className="w-full h-[152px] flex flex-col items-center text-center p-4 rounded-xl bg-[#ffffff] border border-gray-200 shadow-card opacity-60 cursor-not-allowed"
      aria-disabled
    >
      <div className="w-full flex flex-col items-center flex-1 min-h-0">
        <div className="w-9 h-9 flex items-center justify-center mb-2.5 shrink-0">
          <img src={icons.aro2} alt="" className="w-full h-full object-contain" />
        </div>
        <h3 className="text-sm font-semibold text-japhub-gray-dark mb-0.5 leading-tight line-clamp-1">
          {title}
        </h3>
        {description && (
          <p className="text-xs text-japhub-gray-dark/90 leading-snug line-clamp-2">
            {description}
          </p>
        )}
        <p className="text-[10px] text-japhub-gray-medium mt-auto">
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
  const [modalPerfil, setModalPerfil] = useState(false)
  const [modalFeedback, setModalFeedback] = useState(false)
  const [modalSobre, setModalSobre] = useState(false)
  const [modalSuporte, setModalSuporte] = useState(false)
  const [recentActivity, setRecentActivity] = useState<Array<{ label: string; date: string }>>([])
  const navigate = useNavigate()

  useEffect(() => {
    const loadUserAndAccess = async () => {
      try {
        let token = localStorage.getItem('japhub_token')
        const userStr = localStorage.getItem('japhub_user')
        
        if (!token || !userStr) {
          clearAuth()
          navigate('/login', { replace: true })
          return
        }

        if (isTokenExpired(token)) {
          const refreshedToken = await Promise.race([
            ensureValidToken(),
            new Promise<null>((resolve) => setTimeout(() => resolve(null), 6_000)),
          ])
          if (!refreshedToken) {
            clearAuth()
            navigate('/login', { replace: true })
            return
          }
          token = refreshedToken
        }
        
        const userData = JSON.parse(userStr)
        setUser(userData)
        
        const response = await axios.get(
          apiUrl.permissions.userApps(userData.id),
          { headers: { Authorization: `Bearer ${token}` }, timeout: 6000 }
        )
        
        if (response.data.success) {
          const data = response.data.data || {}
          setAccess({
            frontend: !!data.frontend,
            dashboard: !!data.dashboard,
            submission: !!data.submission,
            japfinance: !!data.japfinance,
            vehicle: !!data.vehicle,
            japstation: !!data.japstation,
            japdaily: !!data.japdaily,
            japtalks: !!data.japtalks,
          })
        }
      } catch (error: any) {
        if (error?.response?.status === 401) {
          clearAuth()
          navigate('/login', { replace: true })
          return
        }
        toast.error('Erro ao carregar permissões')
        clearAuth()
        navigate('/login', { replace: true })
      } finally {
        setIsLoading(false)
      }
    }
    
    loadUserAndAccess()
  }, [navigate])

  const handleAppClick = (app: 'frontend' | 'dashboard' | 'submission' | 'japfinance' | 'vehicle' | 'japstation' | 'japdaily' | 'japtalks', _event: React.MouseEvent<HTMLButtonElement>) => {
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
          vehicle: '/japlog/',
          japstation: '/japstation/',
          japdaily: '/japdaily/',
          japtalks: '/japtalks/',
        }
      : {
          frontend: (isLocal ? `${base}:3000` : APP_CONFIG.FRONTEND_URL) || 'http://localhost:3000',
          dashboard: (isLocal ? `${base}:5173/dashboard` : APP_CONFIG.DASHBOARD_URL) || 'http://localhost:5173/dashboard',
          submission: (isLocal ? `${base}:5174/submission` : APP_CONFIG.SUBMISSION_URL) || 'http://localhost:5174/submission',
          japfinance: (isLocal ? `${base}:5176/japfinance` : APP_CONFIG.JAPFINANCE_URL) || 'http://localhost:5176/japfinance',
          vehicle: (isLocal ? `${base}:5178` : APP_CONFIG.VEHICLE_URL) || 'http://localhost:5178',
          japstation: (isLocal ? `${base}:5179/japstation` : APP_CONFIG.JAPSTATION_URL) || 'http://localhost:5179/japstation',
          japdaily: (isLocal ? `${base}:5175/japdaily` : APP_CONFIG.JAPDAILY_URL) || 'http://localhost:5175/japdaily',
          japtalks: (isLocal ? `${base}:5175/japtalks` : APP_CONFIG.JAPTALKS_URL) || 'http://localhost:5175/japtalks',
        }

    const finalUrl = isUnified
      ? `${window.location.origin}${appUrls[app]}?auth=${encodeURIComponent(authParam)}`
      : `${appUrls[app].replace(/\/$/, '')}?auth=${encodeURIComponent(authParam)}`

    setIsRedirecting(true)
    window.location.href = finalUrl
  }

  const handleLogout = () => {
    localStorage.removeItem('japhub_token')
    localStorage.removeItem('japhub_refresh_token')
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

  const isAdmin = user?.role === 'admin'
  const hasAnyAccess = !!access && (
    (isAdmin && access.frontend) ||
    (isAdmin && access.dashboard) ||
    access.submission ||
    access.japfinance ||
    access.vehicle ||
    access.japstation ||
    access.japdaily ||
    access.japtalks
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
      <div className="relative z-0 flex-1 flex flex-col min-w-0 min-h-0">
        {/* Faixa cinza até a linha da marcação — empurra "Seus módulos" para baixo */}
        <header
          className="flex-shrink-0 relative min-h-[56px] sm:min-h-[80px] lg:min-h-[115px] overflow-hidden bg-japhub-sidebar"
          aria-hidden
        >
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundImage: `url(${icons.circuloJapurabilidade})`,
              backgroundRepeat: 'repeat',
              backgroundSize: '420px',
              backgroundPosition: '0 0',
              opacity: 0.14,
            }}
          />
        </header>
        <main className="flex-1 min-h-0 overflow-y-auto scrollbar-clean" style={{ backgroundColor: '#F0EFEE' }}>
          <div className="w-full px-4 sm:px-6 lg:px-8 py-5 sm:py-8">
            <h3 className="text-[10px] font-semibold text-japhub-gray-dark uppercase tracking-widest mb-5">
              Seus módulos
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
              {user?.role === 'admin' && access?.frontend && (
                <AppCard
                  iconSrc={icons.aro2}
                  title="Admin do Sistema"
                  description="Usuários, permissões e configurações do sistema"
                  onClick={(e) => handleAppClick('frontend', e)}
                />
              )}
              {user?.role === 'admin' && access?.dashboard && (
                <AppCard
                  iconSrc={icons.aro2}
                  title="JAPForm Admin"
                  description="Criar, gerenciar e aprovar formulários"
                  onClick={(e) => handleAppClick('dashboard', e)}
                />
              )}
              {access?.japfinance && (
                <AppCard
                  iconSrc={icons.aro2}
                  title="JAPFinance"
                  description="Contas a pagar, compliance e dashboard financeiro"
                  onClick={(e) => handleAppClick('japfinance', e)}
                />
              )}
              {!access?.japfinance && (
                <NoAccessCard title="JAPFinance" description="Contas a pagar, compliance e dashboard financeiro" />
              )}
              {access?.submission && (
                <AppCard
                  iconSrc={icons.aro2}
                  title="JAPForm"
                  description="Preencher e enviar formulários"
                  onClick={(e) => handleAppClick('submission', e)}
                />
              )}
              {!access?.submission && (
                <NoAccessCard title="JAPForm" description="Preencher e enviar formulários" />
              )}
              {access?.vehicle && (
                <AppCard
                  iconSrc={icons.aro2}
                  title="JAPLog"
                  description="Logística, gestão de frotas, docas e distribuição"
                  onClick={(e) => handleAppClick('vehicle', e)}
                />
              )}
              {!access?.vehicle && (
                <NoAccessCard title="JAPLog" description="Logística, gestão de frotas, docas e distribuição" />
              )}
              {access?.japstation && (
                <AppCard
                  iconSrc={icons.aro2}
                  title="JapStation"
                  description="Gestão de projetos de inovação"
                  onClick={(e) => handleAppClick('japstation', e)}
                />
              )}
              {!access?.japstation && (
                <NoAccessCard title="JapStation" description="Gestão de projetos de inovação" />
              )}
              {access?.japdaily && (
                <AppCard
                  iconSrc={icons.aro2}
                  title="JapDaily"
                  description="Tarefas, produtividade, reuniões e governança"
                  onClick={(e) => handleAppClick('japdaily', e)}
                />
              )}
              {!access?.japdaily && (
                <NoAccessCard title="JapDaily" description="Tarefas, produtividade, reuniões e governança" />
              )}
              {access?.japtalks && (
                <AppCard
                  iconSrc={icons.aro2}
                  title="JapTalks"
                  description="Comunicação interna, canais e colaboração"
                  onClick={(e) => handleAppClick('japtalks', e)}
                />
              )}
              {!access?.japtalks && (
                <NoAccessCard title="JapTalks" description="Comunicação interna, canais e colaboração" />
              )}
              {[
                { title: 'JAPBid', description: 'Licitação' },
                { title: 'JAPAccounting', description: 'Contabilidade' },
                { title: 'JAPTax', description: 'Fiscal' },
                { title: 'JAPPayroll', description: 'Departamento pessoal' },
                { title: 'JAPTeam', description: 'RH' },
                { title: 'JAPMarketing', description: 'Marketing' },
                { title: 'JAPSupply', description: 'Compras' },
                { title: 'JAPFix', description: 'Manutenção' },
                { title: 'JAPGuard', description: 'TI' },
              ].map(({ title, description }) => (
                <LockedModuleCard key={title} title={title} description={description} />
              ))}
            </div>

            {access && !hasAnyAccess && (
              <section className="mt-10 rounded-2xl bg-[#ffffff] border border-gray-200 shadow-card p-8 text-center">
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

        <footer className="flex-shrink-0 py-6 flex justify-center border-t bg-japhub-gray-light shadow-[0_-2px_8px_rgba(0,0,0,0.04)]" style={{ borderTopWidth: '1px', borderTopColor: 'rgba(32, 33, 33, 0.2)' }}>
          <div
            className="h-8 w-32 max-w-full bg-japhub-gray-dark shrink-0"
            style={{
              maskImage: `url(${icons.arosPlus1975})`,
              maskSize: 'contain',
              maskRepeat: 'no-repeat',
              maskPosition: 'center',
              WebkitMaskImage: `url(${icons.arosPlus1975})`,
              WebkitMaskSize: 'contain',
              WebkitMaskRepeat: 'no-repeat',
              WebkitMaskPosition: 'center',
            }}
            aria-hidden
          />
        </footer>
      </div>
    </div>
  )
}
