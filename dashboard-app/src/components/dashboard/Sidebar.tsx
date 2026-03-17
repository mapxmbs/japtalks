import React, { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  FileText,
  Inbox,
  Menu,
  LayoutGrid,
  Building2,
  MapPin,
  Plus,
  Settings,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Layers,
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { usePermissions } from '../../contexts/PermissionContext'
import { User } from '../../types/auth'
import { Permission } from '../../types/permissions'
import { redirectTo } from '@japhub/shared'
import { icons } from '../../config/icons'

const SIDEBAR_COLLAPSED_KEY = 'japhub-sidebar-collapsed'

interface SidebarProps {
  user: User | null
}

export const Sidebar: React.FC<SidebarProps> = ({ user }) => {
  const { logout } = useAuth()
  const { hasPermission } = usePermissions()
  const location = useLocation()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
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

  // Variável CSS para referência (ex.: collapse); no desktop a sidebar está no fluxo (lg:relative), então o layout não depende dela
  useEffect(() => {
    const width = collapsed ? '4.5rem' : '18rem'
    document.documentElement.style.setProperty('--sidebar-width', width)
    return () => { document.documentElement.style.removeProperty('--sidebar-width') }
  }, [collapsed])

  const menuItems = [
    { name: 'Dashboard', href: '/', icon: LayoutDashboard, permission: null },
    { name: 'Criar Formulário', href: '/forms/builder/new', icon: Plus, permission: 'view_responses' as const },
    { name: 'Gerenciar Formulários', href: '/forms/manage', icon: Settings, permission: 'view_responses' as const },
    { name: 'Formulários', href: '/forms', icon: FileText, permission: 'view_responses' as const },
    { name: 'Setores', href: '/forms/sectors', icon: Building2, permission: 'view_responses' as const },
    { name: 'Estados', href: '/forms/states', icon: MapPin, permission: 'view_responses' as const },
    { name: 'Construtor de Layout', href: '/forms/layout-builder', icon: Layers, permission: 'view_responses' as const },
    { name: 'Inbox', href: '/inbox', icon: Inbox, permission: 'approve_submissions' as const },
    { name: 'Sistemas de Aprovação', href: '/approvals', icon: CheckCircle, permission: Permission.MANAGE_APPROVALS },
  ]

  const handleReturnToApps = () => {
    redirectTo.apps('dashboard')
  }

  const toggleCollapsed = () => setCollapsed((c) => !c)

  return (
    <>
      {/* Mobile menu button */}
      <div className="lg:hidden fixed top-4 left-4 z-50">
        <button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="p-3 rounded-xl bg-[#ffffff] border border-gray-200 shadow-card hover:bg-japhub-gray-light transition-colors"
          aria-label="Abrir menu"
        >
          <Menu className="w-5 h-5 text-japhub-text" />
        </button>
      </div>

      {/* Sidebar: no mobile fixa e deslizante; no desktop no fluxo (como Sistema Admin) para o header alinhar */}
      <aside
        className={`
          flex flex-col flex-shrink-0 h-full w-full max-w-[18rem] transform transition-[transform,width] duration-200 ease-out
          fixed inset-y-0 left-0 z-40
          ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
          lg:relative lg:translate-x-0 lg:z-0
          ${collapsed ? 'lg:w-[4.5rem]' : 'lg:w-72'}
        `}
      >
        <div className="relative flex flex-col h-full min-h-0 w-full bg-japhub-sidebar flex-shrink-0 shadow-xl overflow-hidden" style={{ borderRight: '1px solid rgba(255,255,255,0.12)' }}>
          {/* Textura de fundo — padrão JAPHub (igual sistema_admin e submission-app) */}
          <div
            className="absolute inset-0 pointer-events-none z-0"
            aria-hidden
            style={{
              backgroundImage: `url(${icons.circuloJapurabilidade})`,
              backgroundRepeat: 'repeat',
              backgroundSize: '420px',
              opacity: 0.16,
            }}
          />
          <div className="relative z-10 flex flex-col h-full min-h-0">
            {/* Logo / Título — mesma altura do header da coluna principal (linha divisória alinhada) */}
            <div className={`flex-shrink-0 border-b border-white/10 flex flex-col justify-center ${collapsed ? 'px-3 py-4' : 'p-5'}`} style={{ height: 'var(--header-height, 120px)' }}>
              <div className={`flex items-center gap-3 ${collapsed ? 'justify-center' : ''}`}>
                <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0 overflow-hidden p-1.5">
                  <img
                    src={icons.logoJaphub}
                    alt="JAPForm"
                    className="w-full h-full object-contain object-center"
                  />
                </div>
                {!collapsed && (
                  <div className="min-w-0 flex-1">
                    <h1 className="font-display text-xl font-extrabold text-white tracking-tight leading-none">
                      JAPForm
                    </h1>
                    <p className="text-[10px] font-semibold text-white/70 uppercase tracking-widest mt-0.5">
                      Dashboard
                    </p>
                  </div>
                )}
              </div>
              <button
                onClick={handleReturnToApps}
                className={`mt-4 w-full flex items-center gap-3 px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white/90 text-sm font-medium transition-colors border border-white/10 ${collapsed ? 'justify-center' : ''}`}
                title="Voltar aos aplicativos"
              >
                <LayoutGrid className="w-4 h-4 flex-shrink-0" />
                {!collapsed && <span className="truncate">Todos os Apps</span>}
              </button>
            </div>

            {/* Navigation */}
            <nav className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden py-3 px-2 space-y-0.5 sidebar-nav-scroll">
              {menuItems.map((item) => {
                if (item.permission && !hasPermission(item.permission)) return null
                const isActive = location.pathname === item.href
                const Icon = item.icon
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    onClick={() => setIsMobileMenuOpen(false)}
                    title={collapsed ? item.name : undefined}
                    className={`
                      flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors duration-200
                      ${collapsed ? 'justify-center' : ''}
                      ${isActive
                        ? 'bg-white/20 text-white'
                        : 'text-white/85 hover:bg-white/10 hover:text-white'}
                    `}
                  >
                    <Icon className="w-5 h-5 flex-shrink-0" strokeWidth={2} />
                    {!collapsed && <span className="truncate">{item.name}</span>}
                  </Link>
                )
              })}
            </nav>

            {/* User + Sair + Recolher — padrão: Sair acima de Recolher em todas as sidebars */}
            <div className="flex-shrink-0 border-t border-white/10 py-3 px-2 space-y-0.5">
              {user && (
                <div className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-white/90 ${collapsed ? 'justify-center' : ''}`}>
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
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-white/85 hover:bg-white/10 hover:text-white transition-colors ${collapsed ? 'justify-center' : ''}`}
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
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-white/70 hover:bg-white/10 hover:text-white transition-colors ${collapsed ? 'justify-center' : ''}`}
              >
                <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center flex-shrink-0">
                  {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
                </div>
                {!collapsed && <span>Recolher</span>}
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile overlay - cinza escuro conforme IDV */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-japhub-sidebar/60 lg:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}
    </>
  )
}
