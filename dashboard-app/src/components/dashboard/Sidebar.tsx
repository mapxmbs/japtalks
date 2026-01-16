import React, { useState } from 'react'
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
  Wrench
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { usePermissions } from '../../contexts/PermissionContext'
import { User } from '../../types/auth'
import { Permission } from '../../types/permissions'
import { redirectTo } from '@japhub/shared'

interface SidebarProps {
  user: User | null
}

export const Sidebar: React.FC<SidebarProps> = ({ user }) => {
  const { logout } = useAuth()
  const { hasPermission } = usePermissions()
  const location = useLocation()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  const menuItems = [
    {
      name: 'Dashboard',
      href: '/',
      icon: LayoutDashboard,
      permission: null
    },
    {
      name: 'Criar Formulário',
      href: '/forms/builder/new',
      icon: Plus,
      permission: 'view_responses' as const
    },
    {
      name: 'Gerenciar Formulários',
      href: '/forms/manage',
      icon: Settings,
      permission: 'view_responses' as const
    },
    {
      name: 'Formulários',
      href: '/forms',
      icon: FileText,
      permission: 'view_responses' as const
    },
    {
      name: 'Setores',
      href: '/forms/sectors',
      icon: Building2,
      permission: 'view_responses' as const
    },
    {
      name: 'Inbox',
      href: '/inbox',
      icon: Inbox,
      permission: 'approve_submissions' as const,
    },
    {
      name: 'Sistemas de Aprovação',
      href: '/approvals',
      icon: CheckCircle,
      permission: Permission.MANAGE_APPROVALS
    },
    {
      name: 'Manutenção de Veículos',
      href: '/vehicles/maintenance',
      icon: Wrench,
      permission: null
    },
  ]

  const handleLogout = () => {
    logout()
    window.location.href = '/login'
  }

  const handleReturnToApps = () => {
    redirectTo.apps('dashboard')
  }

  return (
    <>
      {/* Mobile menu button */}
      <div className="lg:hidden fixed top-4 left-4 z-50">
        <button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="p-3 rounded-xl bg-white shadow-lg border-2 border-gray-200 hover:border-indigo-300 hover:shadow-xl transition-all"
        >
          {isMobileMenuOpen ? (
            <X className="w-5 h-5 text-gray-700" />
          ) : (
            <Menu className="w-5 h-5 text-gray-700" />
          )}
        </button>
      </div>

      {/* Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 z-40 w-72 transform transition-transform duration-300 ease-in-out
        ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
        lg:translate-x-0 lg:static lg:inset-0
      `}>
        <div className="flex flex-col h-full bg-white border-r-2 border-gray-100 shadow-xl">
          {/* Logo Section */}
          <div className="p-6 border-b-2 border-gray-100 bg-gray-50">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-xl bg-japhub-gray-dark flex items-center justify-center shadow-md">
                <img 
                  src="/logo-japura.png" 
                  alt="Japurá Pneus" 
                  className="h-8 w-auto object-contain"
                />
              </div>
              <div>
                <h1 className="text-xl font-extrabold text-gray-900 leading-tight">JAPForm</h1>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Dashboard</p>
              </div>
            </div>
            
            {/* Botão Retornar aos Apps */}
            <button
              onClick={handleReturnToApps}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 bg-gray-100 hover:bg-gray-200 border-2 border-gray-200 hover:border-gray-300 hover:shadow-md group"
              title="Voltar aos aplicativos"
            >
              <LayoutGrid className="w-5 h-5 text-gray-600 group-hover:text-japhub-gray-dark transition-colors" />
              <span className="text-sm font-bold text-gray-700 group-hover:text-japhub-gray-dark transition-colors">Todos os Apps</span>
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 overflow-y-auto px-4 py-6 space-y-2">
            {menuItems.map((item) => {
              if (item.permission && !hasPermission(item.permission)) {
                return null
              }

              const isActive = location.pathname === item.href
              const Icon = item.icon

              return (
                <Link
                  key={item.name}
                  to={item.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`
                    flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-sm font-semibold group
                    ${isActive 
                      ? 'bg-japhub-gray-dark text-white shadow-md' 
                      : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900 hover:translate-x-1'
                    }
                  `}
                >
                  <Icon className={`w-5 h-5 flex-shrink-0 ${isActive ? 'text-white' : 'text-gray-500 group-hover:text-japhub-gray-dark'}`} />
                  <span>{item.name}</span>
                </Link>
              )
            })}
          </nav>

          {/* User section */}
          {user && (
            <div className="p-4 border-t-2 border-gray-100 bg-gray-50">
              <div className="flex items-center gap-3 p-4 bg-white rounded-xl border-2 border-gray-200 mb-3 shadow-sm">
                <div className="w-12 h-12 rounded-xl bg-japhub-gray-dark flex items-center justify-center flex-shrink-0 shadow-md">
                  <span className="text-lg font-bold text-white">
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-gray-900 truncate">
                    {user.name}
                  </p>
                  <p className="text-xs text-gray-500 truncate">
                    {user.email}
                  </p>
                </div>
              </div>
              
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm font-bold rounded-xl transition-all duration-200 text-gray-700 hover:bg-red-50 hover:text-red-600 hover:border-2 hover:border-red-200 border-2 border-transparent"
              >
                <LogOut className="w-5 h-5" />
                <span>Sair</span>
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile overlay */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-sm lg:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}
    </>
  )
}
