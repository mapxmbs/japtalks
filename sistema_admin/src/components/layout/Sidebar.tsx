import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Shield,
  Settings,
  Menu,
  LayoutGrid,
  ChevronLeft,
  ChevronRight,
  Building2,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useSidebar } from '../../contexts/SidebarContext';
import { redirectTo } from '@japhub/shared';
import { icons } from '../../config/icons';

const ADMIN_MENU_ITEMS = [
  { name: 'Visão Geral', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Usuários', href: '/users', icon: Users },
  { name: 'Permissões', href: '/permissions', icon: Shield },
  { name: 'Departamentos', href: '/departments', icon: Building2 },
  { name: 'Unidades de Despesa', href: '/expense-units', icon: Building2 },
  { name: 'Centros de Custo', href: '/cost-centers', icon: Building2 },
  { name: 'Governança', href: '/finance-governance', icon: Shield },
  { name: 'Configurações', href: '/settings', icon: Settings },
];

interface SidebarProps {
  isOpen: boolean;
  onToggle: (open: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onToggle }) => {
  const { user, logout } = useAuth();
  const { sidebarCollapsed, setSidebarCollapsed } = useSidebar();
  const collapsed = sidebarCollapsed;
  const [logoError, setLogoError] = useState(false);

  const handleReturnToApps = () => {
    redirectTo.apps('frontend');
  };

  const toggleCollapsed = () => setSidebarCollapsed(!collapsed);

  return (
    <>
      <div className="lg:hidden fixed top-4 left-4 z-50">
        <button
          onClick={() => onToggle(!isOpen)}
          className="p-3 rounded-xl bg-[#ffffff] border border-gray-200 shadow-card hover:bg-japhub-gray-light transition-colors"
          aria-label="Abrir menu"
        >
          <Menu className="w-5 h-5 text-japhub-text" />
        </button>
      </div>

      <aside
        className={`
          flex flex-col flex-shrink-0 h-full transform transition-[width] duration-200 ease-out
          ${collapsed ? 'w-[4.5rem]' : 'w-72'}
          fixed inset-y-0 left-0 z-40
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
          lg:relative lg:translate-x-0 lg:z-0
        `}
      >
        <div className="relative flex flex-col h-full min-h-0 bg-japhub-sidebar flex-shrink-0 shadow-xl overflow-hidden" style={{ borderRight: '1px solid rgba(255,255,255,0.12)' }}>
          {/* Textura Japurabilidade (design system) */}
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
            <div className={`flex-shrink-0 border-b border-white/10 ${collapsed ? 'px-3 py-4' : 'p-5'}`} style={{ height: 'var(--header-height, 120px)' }}>
              <div className={`flex items-center gap-3 ${collapsed ? 'justify-center' : ''}`}>
                <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0 overflow-hidden p-1.5">
                  {logoError ? (
                    <span className="text-white font-bold text-lg">J</span>
                  ) : (
                    <img
                      src={icons.logoJaphub}
                      alt="Sistema Admin"
                      className="w-full h-full object-contain object-center"
                      onError={() => setLogoError(true)}
                    />
                  )}
                </div>
                {!collapsed && (
                  <div className="min-w-0 flex-1">
                    <h1 className="font-display text-xl font-extrabold text-white tracking-tight leading-none">
                      Sistema Admin
                    </h1>
                    <p className="text-[10px] font-semibold text-white/70 uppercase tracking-widest mt-0.5">
                      Administração
                    </p>
                  </div>
                )}
              </div>
              <button
                onClick={handleReturnToApps}
                className={`mt-4 mb-4 w-full flex items-center gap-3 px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white/90 text-sm font-medium transition-colors border border-white/10 ${collapsed ? 'justify-center' : ''}`}
                title="Ver todos os aplicativos"
              >
                <LayoutGrid className="w-4 h-4 flex-shrink-0" />
                {!collapsed && <span className="truncate">Todos os Apps</span>}
              </button>
            </div>

            <nav className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden py-3 px-2 space-y-0.5 sidebar-nav-scroll">
              {!collapsed && (
                <p className="px-3 py-1.5 mt-3 text-[10px] font-semibold text-white/50 uppercase tracking-widest">
                  Admin
                </p>
              )}
              {ADMIN_MENU_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.name}
                    to={item.href}
                    end={item.href === '/dashboard'}
                    onClick={() => onToggle(false)}
                    title={collapsed ? item.name : undefined}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${collapsed ? 'justify-center' : ''} ${isActive ? 'bg-white/20 text-white' : 'text-white/85 hover:bg-white/10 hover:text-white'}`
                    }
                  >
                    <Icon className="w-5 h-5 flex-shrink-0" strokeWidth={2} />
                    {!collapsed && <span className="truncate">{item.name}</span>}
                  </NavLink>
                );
              })}
            </nav>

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

      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-japhub-sidebar/60 lg:hidden"
          onClick={() => onToggle(false)}
          aria-hidden="true"
        />
      )}
    </>
  );
};
