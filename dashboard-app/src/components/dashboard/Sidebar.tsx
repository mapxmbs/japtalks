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
      name: 'Formulários (Antigo)',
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
      badge: null // Pode ser usado para mostrar contador de pendentes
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
    {
      name: 'Respostas (Antigo)',
      href: '/responses',
      icon: FileText,
      permission: 'view_responses' as const
    }
  ]

  const handleLogout = () => {
    logout()
    window.location.href = '/login'
  }

  const handleReturnToApps = () => {
    // Passar informação de qual app está saindo
    redirectTo.apps('dashboard')
  }

  return (
    <>
      {/* Mobile menu button */}
      <div className="lg:hidden fixed top-4 left-4 z-50">
        <button
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="p-2 rounded-md bg-white shadow-md border"
          style={{ borderColor: '#827F7F30' }}
        >
          {isMobileMenuOpen ? (
            <X className="w-5 h-5" style={{ color: '#000000' }} />
          ) : (
            <Menu className="w-5 h-5" style={{ color: '#000000' }} />
          )}
        </button>
      </div>

      {/* Sidebar */}
      <div className={`
        sidebar fixed inset-y-0 left-0 z-40 w-64 transform transition-transform duration-300 ease-in-out
        ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
        lg:translate-x-0 lg:static lg:inset-0
      `}>
        <div className="flex flex-col h-full bg-white border-r" style={{ borderColor: '#827F7F30' }}>
          {/* Logo */}
          <div className="flex items-center justify-center h-16 px-4 border-b" style={{ borderColor: '#827F7F30' }}>
            <div className="flex items-center space-x-2">
              <img 
                src="/logo-japura.png" 
                alt="Japurá Pneus" 
                className="h-10 w-auto object-contain"
              />
              <span className="text-xl font-bold" style={{ color: '#000000' }}>JAPForm Interno</span>
            </div>
          </div>

          {/* Botão Retornar aos Apps */}
          <div className="px-4 pt-4">
            <button
              onClick={handleReturnToApps}
              className="w-full flex items-center px-3 py-2 rounded-lg transition-all duration-200 hover:shadow-sm"
              style={{ 
                backgroundColor: '#F0EFEE',
                color: '#3E3F40'
              }}
              title="Voltar aos aplicativos"
            >
              <LayoutGrid className="w-5 h-5 mr-3" />
              <span className="text-sm font-medium">Todos os Apps</span>
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-4 py-4 space-y-2">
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
                  className="flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors"
                  style={{
                    backgroundColor: isActive ? '#3E3F40' : 'transparent',
                    color: isActive ? '#FFFFFF' : '#827F7F',
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.backgroundColor = '#F0EFEE'
                      e.currentTarget.style.color = '#000000'
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.backgroundColor = 'transparent'
                      e.currentTarget.style.color = '#827F7F'
                    }
                  }}
                >
                  <Icon className="w-5 h-5 mr-3" />
                  {item.name}
                </Link>
              )
            })}
          </nav>

          {/* User section */}
          {user && (
            <div className="p-4 border-t" style={{ borderColor: '#827F7F30' }}>
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ backgroundColor: '#F0EFEE' }}>
                  <span className="text-sm font-medium" style={{ color: '#3E3F40' }}>
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate" style={{ color: '#000000' }}>
                    {user.name}
                  </p>
                  <p className="text-xs truncate" style={{ color: '#827F7F' }}>
                    {user.email}
                  </p>
                </div>
              </div>
              
              <button
                onClick={handleLogout}
                className="w-full flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors hover:bg-gray-100"
                style={{ color: '#827F7F' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#F0EFEE'
                  e.currentTarget.style.color = '#000000'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'transparent'
                  e.currentTarget.style.color = '#827F7F'
                }}
              >
                <LogOut className="w-5 h-5 mr-3" />
                Sair
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile overlay */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-black bg-opacity-50 lg:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}
    </>
  )
}