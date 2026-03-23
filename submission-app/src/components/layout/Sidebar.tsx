import React, { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  Clock,
  Menu,
  LayoutGrid,
  ChevronLeft,
  ChevronRight,
  FileText,
  Table2,
  LogOut,
  Megaphone,
  Heart,
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { User } from '../../types/auth'
import { redirectTo } from '@japhub/shared'
import { icons } from '../../config/icons'
import { useGetWithConfig } from '../../hooks/useApiWithConfig'

const SIDEBAR_COLLAPSED_KEY = 'japhub-submission-sidebar-collapsed'

interface SidebarProps {
  user: User | null
  /** Controla abertura no mobile (quando fornecido, o layout controla; senão usa estado interno). */
  isOpen?: boolean
  onToggle?: (open: boolean) => void
}

interface PinnedForm {
  id: string
  title: string
}

export const Sidebar: React.FC<SidebarProps> = ({ user, isOpen: controlledOpen, onToggle }) => {
  const { logout } = useAuth()
  const location = useLocation()
  const [internalOpen, setInternalOpen] = useState(false)
  const { data: pinnedForms } = useGetWithConfig<PinnedForm[]>('/public/pinned-forms', { immediate: true })
  const isMobileMenuOpen = controlledOpen !== undefined ? controlledOpen : internalOpen
  const setMobileMenuOpen = onToggle ?? setInternalOpen
  const [logoError, setLogoError] = useState(false)
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true'
    } catch {
      return false
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(collapsed))
    } catch {}
  }, [collapsed])

  const handleReturnToApps = () => {
    redirectTo.apps('submission')
  }

  const toggleCollapsed = () => setCollapsed((c) => !c)

  return (
    <>
      {/* No mobile, botão de menu só aparece se o layout não controlar (ex.: quando não há header); quando controlado, o header tem o botão */}
      {onToggle == null && (
        <div className="lg:hidden fixed top-4 left-4 z-50">
          <button
            onClick={() => setMobileMenuOpen(!isMobileMenuOpen)}
            className="p-3 rounded-xl bg-[#ffffff] border border-gray-200 shadow-card hover:bg-japhub-gray-light transition-colors"
            aria-label="Abrir menu"
          >
            <Menu className="w-5 h-5 text-japhub-text" />
          </button>
        </div>
      )}

      <aside
        className={`
          fixed inset-y-0 left-0 z-40 flex flex-col h-screen transform transition-[width] duration-200 ease-out
          ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
          lg:translate-x-0 lg:static lg:h-full
          ${collapsed ? 'w-[4.5rem]' : 'w-72'}
        `}
      >
        <div className="relative flex flex-col h-full min-h-0 bg-japhub-sidebar flex-shrink-0 shadow-xl overflow-hidden" style={{ borderRight: '1px solid rgba(255,255,255,0.12)', backgroundColor: '#202121' }}>
          {/* Textura Japurabilidade no fundo cinza da sidebar */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundImage: `url(${icons.circuloJapurabilidade})`,
              backgroundRepeat: 'repeat',
              backgroundSize: '420px',
              opacity: 0.16,
            }}
          />
          <div className="relative z-10 flex flex-col h-full min-h-0">
          {/* Logo + nome do módulo — mesma altura do header (linha divisória alinhada como Sistema Admin) */}
          <div className={`flex-shrink-0 border-b border-white/10 flex flex-col justify-center ${collapsed ? 'px-3 py-4' : 'p-5'}`} style={{ height: 'var(--header-height, 120px)' }}>
            <div className={`flex items-center gap-3 ${collapsed ? 'justify-center' : ''}`}>
              <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0 overflow-hidden p-1.5">
                {logoError ? (
                  <span className="text-white font-bold text-lg leading-none">J</span>
                ) : (
                  <img
                    src={icons.logoJaphub}
                    alt="JAPForm"
                    className="w-full h-full object-contain object-center"
                    onError={() => setLogoError(true)}
                  />
                )}
              </div>
              {!collapsed && (
                <div className="min-w-0 flex-1">
                  <h1 className="font-display text-xl font-extrabold text-white tracking-tight leading-none">
                    JAPForm
                  </h1>
                  <p className="text-[10px] font-semibold text-white/70 uppercase tracking-widest mt-0.5">
                    Formulários
                  </p>
                </div>
              )}
            </div>
            <button
              onClick={handleReturnToApps}
              className={`mt-4 w-full flex items-center gap-3 px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white/90 text-sm font-medium transition-colors border border-white/10 ${collapsed ? 'justify-center' : ''}`}
              title="Ver todos os aplicativos"
            >
              <LayoutGrid className="w-4 h-4 flex-shrink-0" />
              {!collapsed && <span className="truncate">Todos os Apps</span>}
            </button>
          </div>

          {/* Área rolável: Formulários + Histórico (JAPForm) */}
          <nav className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden py-3 px-2 space-y-0.5 sidebar-nav-scroll">
            {!collapsed && (
              <p className="px-3 py-1.5 text-[10px] font-semibold text-white/50 uppercase tracking-widest">
                JAPForm
              </p>
            )}
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className={`
                flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors
                ${collapsed ? 'justify-center' : ''}
                ${location.pathname === '/'
                  ? 'bg-white/20 text-white'
                  : 'text-white/85 hover:bg-white/10 hover:text-white'}
              `}
            >
              <FileText className="w-5 h-5 flex-shrink-0" strokeWidth={2} />
              {!collapsed && <span className="truncate">Formulários</span>}
            </Link>
            <Link
              to="/history"
              onClick={() => setMobileMenuOpen(false)}
              className={`
                flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors
                ${collapsed ? 'justify-center' : ''}
                ${location.pathname === '/history'
                  ? 'bg-white/20 text-white'
                  : 'text-white/85 hover:bg-white/10 hover:text-white'}
              `}
            >
              <Clock className="w-5 h-5 flex-shrink-0" strokeWidth={2} />
              {!collapsed && <span className="truncate">Histórico</span>}
            </Link>
            <Link
              to="/my-tables"
              onClick={() => setMobileMenuOpen(false)}
              className={`
                flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors
                ${collapsed ? 'justify-center' : ''}
                ${location.pathname === '/my-tables'
                  ? 'bg-white/20 text-white'
                  : 'text-white/85 hover:bg-white/10 hover:text-white'}
              `}
            >
              <Table2 className="w-5 h-5 flex-shrink-0" strokeWidth={2} />
              {!collapsed && <span className="truncate">Minhas Tabelas</span>}
            </Link>

            {!collapsed && <div className="my-2 mx-3 border-t border-white/10" />}
            {collapsed && <div className="my-2 mx-3 border-t border-white/10" />}
            <Link
              to="/wellness"
              onClick={() => setMobileMenuOpen(false)}
              className={`
                flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors
                ${collapsed ? 'justify-center' : ''}
                ${location.pathname === '/wellness'
                  ? 'bg-emerald-500/30 text-white'
                  : 'text-white/85 hover:bg-white/10 hover:text-white'}
              `}
              title={collapsed ? 'Bem Estar' : undefined}
            >
              <Heart className="w-5 h-5 flex-shrink-0" strokeWidth={2} />
              {!collapsed && <span className="truncate">Bem Estar</span>}
            </Link>

            {pinnedForms && pinnedForms.length > 0 && (
              <>
                {!collapsed && (
                  <p className="px-3 pt-4 pb-1.5 text-[10px] font-semibold text-white/50 uppercase tracking-widest">
                    Canais
                  </p>
                )}
                {collapsed && <div className="my-2 mx-3 border-t border-white/10" />}
                {pinnedForms.map((form) => (
                  <Link
                    key={form.id}
                    to={`/form/${form.id}`}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`
                      flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors
                      ${collapsed ? 'justify-center' : ''}
                      ${location.pathname === `/form/${form.id}`
                        ? 'bg-white/20 text-white'
                        : 'text-white/85 hover:bg-white/10 hover:text-white'}
                    `}
                    title={collapsed ? form.title : undefined}
                  >
                    <Megaphone className="w-5 h-5 flex-shrink-0" strokeWidth={2} />
                    {!collapsed && <span className="truncate">{form.title}</span>}
                  </Link>
                ))}
              </>
            )}
          </nav>

          {/* Rodapé fixo: usuário + Sair + Recolher — padrão: Sair acima de Recolher */}
          <div className="flex-shrink-0 border-t border-white/10 py-3 px-2 space-y-0.5">
            {user && (
              <div
                className={`
                  flex items-center gap-3 px-3 py-2.5 rounded-xl text-white/90
                  ${collapsed ? 'justify-center' : ''}
                `}
              >
                <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center flex-shrink-0 text-white text-xs font-semibold">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                {!collapsed && (
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">{user.name}</p>
                    <p className="text-[11px] text-white/50 truncate">{user.email}</p>
                  </div>
                )}
              </div>
            )}
            <button
              type="button"
              onClick={() => logout()}
              className={`
                w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-white/85 hover:bg-white/10 hover:text-white transition-colors
                ${collapsed ? 'justify-center' : ''}
              `}
              title={collapsed ? 'Sair' : undefined}
            >
              <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center flex-shrink-0">
                <LogOut className="w-4 h-4" strokeWidth={2} />
              </div>
              {!collapsed && <span className="truncate">Sair</span>}
            </button>
            <button
              onClick={toggleCollapsed}
              aria-label={collapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
              className={`
                w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-white/70 hover:bg-white/10 hover:text-white transition-colors
                ${collapsed ? 'justify-center' : ''}
              `}
            >
              <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center flex-shrink-0">
                {collapsed ? (
                  <ChevronRight className="w-4 h-4" />
                ) : (
                  <ChevronLeft className="w-4 h-4" />
                )}
              </div>
              {!collapsed && <span>Recolher</span>}
            </button>
          </div>
          </div>
        </div>
      </aside>

      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-japhub-sidebar/60 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}
    </>
  )
}
