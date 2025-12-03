import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { clsx } from 'clsx';
import {
  LayoutDashboard,
  Users,
  Shield,
  Settings,
  LogOut,
  X,
  LayoutGrid,
  DollarSign,
  Building2,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { redirectTo } from '@japhub/shared';

interface SidebarProps {
  isOpen: boolean;
  onToggle: (isOpen: boolean) => void;
}

// Estrutura com seções organizadas
const navigationSections = [
  {
    title: null, // Sem título para primeira seção
    items: [
  {
    name: 'Visão Geral',
    href: '/dashboard',
    icon: LayoutDashboard,
    roles: ['admin'],
      },
    ],
  },
  {
    title: 'Gestão de Usuários',
    items: [
  {
    name: 'Usuários',
    href: '/users',
    icon: Users,
    roles: ['admin'],
  },
  {
    name: 'Permissões',
    href: '/permissions',
    icon: Shield,
    roles: ['admin'],
  },
    ],
  },
  {
    title: 'Estrutura Organizacional',
    items: [
      {
        name: 'Departamentos',
        href: '/departments',
        icon: Building2,
        roles: ['admin'],
      },
      {
        name: 'Unidades de Despesa',
        href: '/expense-units',
        icon: Building2,
        roles: ['admin'],
      },
      {
        name: 'Upload de Planilhas',
        href: '/finance-governance',
        icon: DollarSign,
        roles: ['admin'],
      },
    ],
  },
  {
    title: 'Configurações',
    items: [
  {
    name: 'Configurações',
    href: '/settings',
    icon: Settings,
    roles: ['admin'],
  },
    ],
  },
];

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onToggle }) => {
  const { user, logout } = useAuth();
  const location = useLocation();

  const handleLogout = () => {
    logout();
  };

  const handleReturnToApps = () => {
    // Passar informação de qual app está saindo
    redirectTo.apps('frontend');
  };

  return (
    <>
      {/* Overlay para mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black bg-opacity-50 lg:hidden"
          onClick={() => onToggle(false)}
        />
      )}

      {/* Sidebar com largura fixa e layout flexível */}
      <div
        className={clsx(
          'fixed left-0 top-0 z-50 h-screen sidebar bg-white border-r border-gray-200 transform transition-transform duration-300 ease-in-out',
          'lg:relative lg:translate-x-0 lg:z-auto',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex-layout h-full flex-col">
          {/* Header com layout flexível */}
          <div className="flex h-4rem items-center px-1.5rem border-b border-gray-200 relative">
            {/* Logo centralizada */}
            <div className="flex flex-col items-center justify-center w-full">
              <img 
                src="/logo-japura.png" 
                alt="Japurá Pneus" 
                className="h-10 w-auto object-contain mb-1"
              />
              <span className="text-sm font-bold text-gray-900">Admin do Sistema</span>
            </div>
            
            {/* Botão fechar posicionado absolutamente */}
            <button
              onClick={() => onToggle(false)}
              className="lg:hidden absolute right-1.5rem p-0.5rem rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Botão Retornar aos Apps */}
          <div className="px-1rem pt-1rem">
            <button
              onClick={handleReturnToApps}
              className="w-full flex items-center px-0.75rem py-0.5rem rounded-lg transition-all duration-200 hover:shadow-sm spacing-sm"
              style={{ 
                backgroundColor: '#F0EFEE',
                color: '#3E3F40'
              }}
              title="Voltar aos aplicativos"
            >
              <LayoutGrid className="w-5 h-5" />
              <span className="text-sm font-medium">Todos os Apps</span>
            </button>
          </div>

          {/* Navigation com seções */}
          <nav className="flex-1 px-1rem py-1rem overflow-y-auto">
            {navigationSections.map((section, sectionIndex) => {
              // Filtrar itens por role do usuário
              const filteredItems = section.items.filter(item =>
                user?.role && item.roles.includes(user.role)
              );

              // Não renderizar seção se não houver itens visíveis
              if (filteredItems.length === 0) return null;

              return (
                <div key={sectionIndex} className={sectionIndex > 0 ? 'mt-6' : ''}>
                  {/* Título da seção */}
                  {section.title && (
                    <div className="px-0.75rem mb-2">
                      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        {section.title}
                      </h3>
                    </div>
                  )}
                  
                  {/* Itens da seção */}
                  <div className="space-y-1">
                    {filteredItems.map((item) => {
              const isActive = location.pathname === item.href;

              return (
                <NavLink
                  key={item.name}
                  to={item.href}
                  className={clsx(
                            'flex items-center px-0.75rem py-0.5rem text-sm font-medium rounded-lg transition-colors gap-3',
                    isActive
                      ? 'bg-primary-100 text-primary-900'
                      : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                  )}
                  onClick={() => onToggle(false)}
                >
                          <item.icon className="h-5 w-5 flex-shrink-0" />
                          <span>{item.name}</span>
                </NavLink>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </nav>

          {/* User info e logout com layout flexível */}
          <div className="border-t border-gray-200 p-1rem">
            <div className="flex-layout items-center spacing-sm mb-1rem">
              <div className="h-2rem w-2rem bg-gray-300 rounded-full center-content">
                <span className="text-sm font-medium text-gray-700">
                  {user?.name?.charAt(0).toUpperCase()}
                </span>
              </div>
              <div className="flex-1 min-w-0 flex-layout flex-col spacing-xs">
                <p className="text-sm font-medium text-gray-900 truncate">
                  {user?.name}
                </p>
                <p className="text-xs text-gray-500 truncate">
                  {user?.department || user?.role}
                </p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="flex-layout w-full items-center px-0.75rem py-0.5rem text-sm font-medium text-gray-700 rounded-lg hover:bg-gray-100 hover:text-gray-900 transition-colors spacing-sm"
            >
              <LogOut className="h-5 w-5" />
              Sair
            </button>
          </div>
        </div>
      </div>
    </>
  );
};
