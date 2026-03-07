import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Shield,
  Settings,
  LogOut,
  Menu,
  LayoutGrid,
  ChevronLeft,
  ChevronRight,
  FileText,
  DollarSign,
  LayoutDashboard as LayoutDashboardIcon,
  Building2,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useSidebar } from '../../contexts/SidebarContext';
import { redirectTo } from '@japhub/shared';
import { icons } from '../../config/icons';

/** Apps do ecossistema — Admin é o app atual */
const APP_ITEMS = [
  { id: 'japform', name: 'JAPForm', icon: FileText, go: () => redirectTo.submission(), isCurrent: false },
  { id: 'japfinance', name: 'JAPFinance', icon: DollarSign, go: () => redirectTo.japfinance(), isCurrent: false },
  { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboardIcon, go: () => redirectTo.dashboard(), isCurrent: false },
  { id: 'admin', name: 'Admin', icon: Building2, go: () => {}, isCurrent: true },
];

/** Menu do app Admin */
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

  const handleReturnToApps = () => {
    redirectTo.apps('frontend');
  };

  const toggleCollapsed = () => {
    setSidebarCollapsed(!collapsed);
  };

  const handleAppClick = (app: (typeof APP_ITEMS)[0]) => {
    if (!app.isCurrent && app.go) app.go();
    onToggle(false);
  };

  return (
    <>
      <div className="lg:hidden fixed top-4 left-4 z-50">
        <button
          onClick={() => onToggle(!isOpen)}
          className="p-3 rounded-xl bg-white border border-gray-200 shadow-sm hover:bg-japhub-gray-light transition-colors"
          aria-label="Abrir menu"
        >
          <Menu className="w-5 h-5 text-japhub-gray-dark" />
        </button>
      </div>

      <aside
        className={`
          fixed inset-y-0 left-0 z-50 flex flex-col h-screen transform transition-[width] duration-200 ease-out
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
          lg:translate-x-0 lg:static lg:h-full
          ${collapsed ? 'w-[4.5rem]' : 'w-72'}
        `}
      >
        <div className="flex flex-col h-full min-h-0 bg-japhub-gray-dark border-r border-white/5 flex-shrink-0 shadow-xl">
          {/* Logo JAPHUB + título */}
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

          <nav className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden py-3 px-2 space-y-0.5">
            {!collapsed && (
              <p className="px-3 py-1.5 text-[10px] font-semibold text-white/50 uppercase tracking-widest">
                Aplicativos
              </p>
            )}
            {APP_ITEMS.map((app) => {
              const Icon = app.icon;
              const isCurrent = app.isCurrent;
              return (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => handleAppClick(app)}
                  title={collapsed ? app.name : undefined}
                  className={`
                    w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors
                    ${collapsed ? 'justify-center' : ''}
                    ${isCurrent ? 'bg-white/20 text-white' : 'text-white/85 hover:bg-white/10 hover:text-white'}
                  `}
                >
                  <div className="flex flex-shrink-0 items-center justify-center">
                    <Icon className="w-5 h-5" strokeWidth={2} />
                  </div>
                  {!collapsed && <span className="truncate flex-1 text-left">{app.name}</span>}
                </button>
              );
            })}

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
                    `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      collapsed ? 'justify-center' : ''
                    } ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'text-white/85 hover:bg-white/10 hover:text-white'
                    }`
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
              <div
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-white/90 ${
                  collapsed ? 'justify-center' : ''
                }`}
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
              onClick={logout}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-white/80 hover:bg-white/10 hover:text-white transition-colors ${
                collapsed ? 'justify-center' : ''
              }`}
            >
              <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center flex-shrink-0">
                <LogOut className="w-4 h-4 opacity-90" />
              </div>
              {!collapsed && <span>Sair</span>}
            </button>
            <button
              onClick={toggleCollapsed}
              aria-label={collapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-white/70 hover:bg-white/10 hover:text-white transition-colors ${
                collapsed ? 'justify-center' : ''
              }`}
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

      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-japhub-gray-dark/60 lg:hidden"
          onClick={() => onToggle(false)}
          aria-hidden="true"
        />
      )}
    </>
  );
};
