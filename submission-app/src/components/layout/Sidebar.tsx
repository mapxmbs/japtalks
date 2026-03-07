import React, { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  Home,
  Clock,
  LogOut,
  Menu,
  LayoutGrid,
  ChevronLeft,
  ChevronRight,
  FileText,
  DollarSign,
  LayoutDashboard,
  Building2,
  Lock,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../../contexts/AuthContext'
import { User, UserRole } from '../../types/auth'
import { redirectTo } from '@japhub/shared'
import { icons } from '../../config/icons'

const SIDEBAR_COLLAPSED_KEY = 'japhub-submission-sidebar-collapsed'

const LOCKED_MESSAGE = 'Esta opção está bloqueada para você.'

interface SidebarProps {
  user: User | null
}

/** Apps do ecossistema JAPHUB — JAPForm é o app atual; admin só para role admin; outros podem estar bloqueados */
const APP_ITEMS_BASE = [
  { id: 'japform', name: 'JAPForm', icon: FileText, go: () => {}, isCurrent: true, adminOnly: false, locked: false },
  { id: 'japfinance', name: 'JAPFinance', icon: DollarSign, go: () => redirectTo.japfinance(), isCurrent: false, adminOnly: false, locked: true },
  { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard, go: () => redirectTo.dashboard(), isCurrent: false, adminOnly: false, locked: true },
  { id: 'admin', name: 'Admin', icon: Building2, go: () => redirectTo.frontend(), isCurrent: false, adminOnly: true, locked: false },
]

/**
 * Padrão da sidebar: ao selecionar um app, abaixo aparece o nome do app + itens do menu dele.
 * Cada módulo (JAPForm, JAPFinance, Dashboard, etc.) deve ter aqui sua label e seus itens.
 * Ao liberar JAPFinance/Dashboard, adicionar entrada em APP_MENUS e usar currentAppId (ex.: da rota) para mostrar o bloco correto.
 */
const CURRENT_APP_ID = 'japform'

type MenuItem = { name: string; href: string; icon: React.ComponentType<{ className?: string; strokeWidth?: number }> }

const APP_MENUS: Record<string, { label: string; items: MenuItem[] }> = {
  japform: {
    label: 'JAPForm',
    items: [
      { name: 'Início', href: '/', icon: Home },
      { name: 'Histórico', href: '/history', icon: Clock },
    ],
  },
  // Quando JAPFinance for liberado, adicionar:
  // japfinance: { label: 'JAPFinance', items: [{ name: 'Início', href: '/japfinance', icon: Home }, ...] },
  // dashboard: { label: 'Dashboard', items: [...] },
}

const currentAppMenu = APP_MENUS[CURRENT_APP_ID] ?? { label: 'JAPForm', items: [] }

export const Sidebar: React.FC<SidebarProps> = ({ user }) => {
  const { logout } = useAuth()
  const location = useLocation()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true'
    } catch {
      return false
    }
  })

  const isAdmin = user?.role === UserRole.ADMIN
  const appItems = APP_ITEMS_BASE.filter((app) => !app.adminOnly || isAdmin)

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(collapsed))
    } catch {}
  }, [collapsed])

  const handleLogout = () => {
    logout()
  }

  const handleReturnToApps = () => {
    redirectTo.apps('submission')
  }

  const toggleCollapsed = () => setCollapsed((c) => !c)

  const handleAppClick = (app: typeof APP_ITEMS_BASE[0]) => {
    if (app.locked) {
      toast(LOCKED_MESSAGE, { icon: '🔒' })
      setIsMobileMenuOpen(false)
      return
    }
    if (!app.isCurrent) app.go()
    setIsMobileMenuOpen(false)
  }

  return (
    <>
      <div className="lg:hidden fixed top-4 left-4 z-50">
        <button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="p-3 rounded-xl bg-white border border-gray-200 shadow-sm hover:bg-japhub-gray-light transition-colors"
          aria-label="Abrir menu"
        >
          <Menu className="w-5 h-5 text-japhub-gray-dark" />
        </button>
      </div>

      <aside
        className={`
          fixed inset-y-0 left-0 z-40 flex flex-col h-screen transform transition-[width] duration-200 ease-out
          ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
          lg:translate-x-0 lg:static lg:h-full
          ${collapsed ? 'w-[4.5rem]' : 'w-72'}
        `}
      >
        <div className="flex flex-col h-full min-h-0 bg-japhub-gray-dark border-r border-white/5 flex-shrink-0 shadow-xl">
          {/* Logo JAPHUB (cubinho) + título — fixo no topo */}
          <div className={`flex-shrink-0 border-b border-white/10 ${collapsed ? 'px-3 py-4' : 'p-5'}`}>
            <div className={`flex items-center gap-3 ${collapsed ? 'justify-center' : ''}`}>
              <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0 overflow-hidden p-1.5">
                <img
                  src={icons.logoJaphub}
                  alt="JAPHUB"
                  className="w-full h-full object-contain object-center"
                />
              </div>
              {!collapsed && (
                <div className="min-w-0 flex-1">
                  <h1 className="font-display text-xl font-extrabold text-white tracking-tight leading-none">
                    JAPHUB
                  </h1>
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

          {/* Área rolável: apps + menu (só esta parte rola; topo e rodapé ficam fixos) */}
          <nav className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden py-3 px-2 space-y-0.5">
            {!collapsed && (
              <p className="px-3 py-1.5 text-[10px] font-semibold text-white/50 uppercase tracking-widest">
                Aplicativos
              </p>
            )}
            {appItems.map((app) => {
              const Icon = app.icon
              const isCurrent = app.isCurrent
              const isLocked = app.locked
              return (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => handleAppClick(app)}
                  title={collapsed ? (isLocked ? `${app.name} (bloqueado)` : app.name) : undefined}
                  className={`
                    w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors
                    ${collapsed ? 'justify-center' : ''}
                    ${isCurrent
                      ? 'bg-white/20 text-white'
                      : isLocked
                        ? 'text-white/60 cursor-default hover:bg-white/5'
                        : 'text-white/85 hover:bg-white/10 hover:text-white'}
                  `}
                >
                  <div className="flex flex-shrink-0 items-center justify-center">
                    <Icon className="w-5 h-5" strokeWidth={2} />
                  </div>
                  {!collapsed && (
                    <>
                      <span className="truncate flex-1 text-left">{app.name}</span>
                      {isLocked && <Lock className="w-3.5 h-3.5 flex-shrink-0 text-white/50" aria-hidden />}
                    </>
                  )}
                </button>
              )
            })}

            {!collapsed && (
              <p className="px-3 py-1.5 mt-3 text-[10px] font-semibold text-white/50 uppercase tracking-widest">
                {currentAppMenu.label}
              </p>
            )}
            {currentAppMenu.items.map((item) => {
              const isActive = location.pathname === item.href
              const Icon = item.icon
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  title={collapsed ? item.name : undefined}
                  className={`
                    flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors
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

          {/* Rodapé fixo: usuário, sair e recolher — sempre visível no final da sidebar */}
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
              onClick={handleLogout}
              className={`
                w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-white/80 hover:bg-white/10 hover:text-white transition-colors
                ${collapsed ? 'justify-center' : ''}
              `}
            >
              <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center flex-shrink-0">
                <LogOut className="w-4 h-4 opacity-90" />
              </div>
              {!collapsed && <span>Sair</span>}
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
      </aside>

      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-japhub-gray-dark/60 lg:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}
    </>
  )
}
