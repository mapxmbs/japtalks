import React, { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  FileText,
  Inbox,
  LogOut,
  Menu,
  X,
  LayoutGrid,
  Building2,
  Plus,
  Settings,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { usePermissions } from '../../contexts/PermissionContext'
import { User } from '../../types/auth'
import { Permission } from '../../types/permissions'
import { redirectTo } from '@japhub/shared'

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

  const menuItems = [
    { name: 'Dashboard', href: '/', icon: LayoutDashboard, permission: null },
    { name: 'Criar Formulário', href: '/forms/builder/new', icon: Plus, permission: 'view_responses' as const },
    { name: 'Gerenciar Formulários', href: '/forms/manage', icon: Settings, permission: 'view_responses' as const },
    { name: 'Formulários', href: '/forms', icon: FileText, permission: 'view_responses' as const },
    { name: 'Setores', href: '/forms/sectors', icon: Building2, permission: 'view_responses' as const },
    { name: 'Inbox', href: '/inbox', icon: Inbox, permission: 'approve_submissions' as const },
    { name: 'Sistemas de Aprovação', href: '/approvals', icon: CheckCircle, permission: Permission.MANAGE_APPROVALS },
  ]

  const handleLogout = () => {
    logout()
    window.location.href = '/login'
  }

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
          className="p-3 rounded-lg bg-japhub-white border border-gray-200 hover:bg-japhub-gray-light transition-colors"
          aria-label="Abrir menu"
        >
          <Menu className="w-5 h-5 text-japhub-gray-dark" />
        </button>
      </div>

      {/* Sidebar - cinza escuro IDV (manual), sem preto */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-40 flex flex-col transform transition-[width] duration-200 ease-out
          ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
          lg:translate-x-0 lg:static
          ${collapsed ? 'w-[4.5rem]' : 'w-72'}
        `}
      >
        <div className="flex flex-col h-full bg-japhub-gray-dark border-r border-japhub-gray-dark flex-shrink-0">
          {/* Logo / Título */}
          <div className={`border-b border-white/10 ${collapsed ? 'px-3 py-4' : 'p-5'}`}>
            <div className={`flex items-center gap-3 ${collapsed ? 'justify-center' : ''}`}>
              <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0">
                <img
                  src="/logo-japura.png"
                  alt="Japurá"
                  className="h-6 w-auto object-contain brightness-0 invert"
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
            {!collapsed && (
              <button
                onClick={handleReturnToApps}
                className="mt-4 w-full flex items-center gap-3 px-3 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white/90 text-sm font-medium transition-colors border border-white/10"
                title="Voltar aos aplicativos"
              >
                <LayoutGrid className="w-4 h-4 flex-shrink-0" />
                <span className="truncate">Todos os Apps</span>
              </button>
            )}
          </div>

          {/* Navigation */}
          <nav className="flex-1 overflow-y-auto overflow-x-hidden py-4 px-2 space-y-0.5">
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
                    flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors
                    ${collapsed ? 'justify-center' : ''}
                    ${isActive
                      ? 'bg-white/20 text-white'
                      : 'text-white/85 hover:bg-white/10 hover:text-white'}
                  `}
                >
                  <Icon className="w-5 h-5 flex-shrink-0" />
                  {!collapsed && <span className="truncate">{item.name}</span>}
                </Link>
              )
            })}
          </nav>

          {/* User + botão recolher */}
          <div className="border-t border-white/10 p-2 space-y-2">
            {user && !collapsed && (
              <div className="flex items-center gap-3 px-3 py-2.5 bg-white/10 rounded-lg border border-white/10">
                <div className="w-9 h-9 rounded-lg bg-white/20 flex items-center justify-center flex-shrink-0 text-white text-sm font-semibold">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-white truncate">{user.name}</p>
                  <p className="text-xs text-white/60 truncate">{user.email}</p>
                </div>
              </div>
            )}
            {user && collapsed && (
              <div className="flex justify-center">
                <div className="w-9 h-9 rounded-lg bg-white/20 flex items-center justify-center text-white text-sm font-semibold">
                  {user.name.charAt(0).toUpperCase()}
                </div>
              </div>
            )}
            {user && (
              <button
                onClick={handleLogout}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg text-white/85 hover:bg-white/10 hover:text-red-300 border border-transparent transition-colors ${collapsed ? 'justify-center' : ''}`}
              >
                <LogOut className="w-5 h-5 flex-shrink-0" />
                {!collapsed && <span>Sair</span>}
              </button>
            )}
            <button
              onClick={toggleCollapsed}
              aria-label={collapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-white/60 hover:bg-white/10 hover:text-white border border-white/10 transition-colors"
            >
              {collapsed ? (
                <ChevronRight className="w-5 h-5" />
              ) : (
                <>
                  <ChevronLeft className="w-5 h-5" />
                  <span className="text-xs font-medium">Recolher</span>
                </>
              )}
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile overlay - cinza escuro conforme IDV */}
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
