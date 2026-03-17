import { useState, useEffect } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import {
  Home,
  FolderKanban,
  CheckSquare,
  Users,
  User,
  BarChart2,
  LayoutTemplate,
  Bell,
  Settings,
  LayoutGrid,
  LogOut,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import clsx from 'clsx';
import { clearAuth } from '@japhub/shared';
import toast from 'react-hot-toast';
import { icons } from '@/config/icons';

const SIDEBAR_COLLAPSED_KEY = 'japstation-sidebar-collapsed';
const SIDEBAR_WIDTH_EXPANDED = 288; // 18rem
const SIDEBAR_WIDTH_COLLAPSED = 72;  // 4.5rem

type SubItem = { label: string; to: string };

const NAV_ITEMS: {
  to: string;
  icon: typeof Home;
  label: string;
  end?: boolean;
  subs?: SubItem[];
  badge?: number;
}[] = [
  { to: '/inicio', icon: Home, label: 'Início', end: true },
  {
    to: '/projetos',
    icon: FolderKanban,
    label: 'Projetos',
    end: false,
    subs: [
      { label: 'Todos', to: '/projetos' },
      { label: 'Meus', to: '/projetos?filter=meus' },
      { label: 'Favoritos', to: '/projetos?filter=favoritos' },
      { label: 'Arquivo', to: '/projetos?filter=arquivo' },
    ],
  },
  {
    to: '/tarefas',
    icon: CheckSquare,
    label: 'Tarefas',
    end: false,
    subs: [
      { label: 'Minhas', to: '/tarefas' },
      { label: 'Delegadas', to: '/tarefas?view=delegadas' },
      { label: 'Board geral', to: '/tarefas?view=board' },
    ],
  },
  {
    to: '/time',
    icon: Users,
    label: 'Time',
    end: false,
    subs: [
      { label: 'Visão geral', to: '/time' },
      { label: 'Carga de trabalho', to: '/time?view=carga' },
    ],
  },
  {
    to: '/relatorios',
    icon: BarChart2,
    label: 'Relatórios',
    end: false,
    subs: [
      { label: 'Executivo', to: '/relatorios' },
      { label: 'Por projeto', to: '/relatorios?view=projeto' },
      { label: 'Desempenho', to: '/relatorios?view=desempenho' },
    ],
  },
  { to: '/templates', icon: LayoutTemplate, label: 'Templates', end: true },
  { to: '/notificacoes', icon: Bell, label: 'Notificações', end: true },
  { to: '/configuracoes', icon: Settings, label: 'Configurações', end: false },
];

interface SidebarProps {
  user: { id: string; name?: string; email?: string; picture?: string } | null;
  unreadNotificationsCount?: number;
}

function NavItemTooltip({
  children,
  label,
}: {
  children: React.ReactNode;
  label: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div
      className="relative flex items-center justify-center"
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}
    >
      {children}
      {show && (
        <div
          className="absolute left-full ml-2 z-[100] whitespace-nowrap rounded-md bg-zinc-800 px-2.5 py-1.5 text-xs font-medium text-white shadow-lg"
          role="tooltip"
        >
          {label}
        </div>
      )}
    </div>
  );
}

export function Sidebar({ user, unreadNotificationsCount = 0 }: SidebarProps) {
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(collapsed));
    } catch {}
  }, [collapsed]);

  useEffect(() => {
    const width = collapsed ? `${SIDEBAR_WIDTH_COLLAPSED}px` : `${SIDEBAR_WIDTH_EXPANDED}px`;
    document.documentElement.style.setProperty('--sidebar-width', width);
    return () => {
      document.documentElement.style.removeProperty('--sidebar-width');
    };
  }, [collapsed]);

  const isActive = (to: string, end?: boolean) => {
    const path = location.pathname;
    if (to === '/inicio') return path === '/inicio' || path === '/';
    if (end) return path === to;
    return path.startsWith(to);
  };

  return (
    <>
      <aside
        className="flex flex-col flex-shrink-0 h-full transition-[width] duration-200 ease-out overflow-hidden"
        style={{ width: collapsed ? SIDEBAR_WIDTH_COLLAPSED : SIDEBAR_WIDTH_EXPANDED }}
        aria-label="Navegação principal"
      >
        <div
          className="relative flex flex-col h-full min-h-0 w-full flex-shrink-0 shadow-xl overflow-hidden"
          style={{ borderRight: '1px solid rgba(255,255,255,0.12)', backgroundColor: '#202121' }}
        >
          {/* Textura de fundo — padrão JAPHub (JapForm / dashboard) */}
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
            {/* Logo / Título — mesma estrutura e tamanho do JAPForm (dashboard) */}
            <div
              className={clsx(
                'flex-shrink-0 border-b border-white/10 flex flex-col justify-center',
                collapsed ? 'px-3 py-4' : 'p-5'
              )}
              style={{ height: 'var(--header-height, 120px)' }}
            >
              <div className={clsx('flex items-center gap-3', collapsed && 'justify-center')}>
                <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0 overflow-hidden p-1.5">
                  <img
                    src={icons.logoJaphub}
                    alt="JAPStation"
                    className="w-full h-full object-contain object-center"
                  />
                </div>
                {!collapsed && (
                  <div className="min-w-0 flex-1">
                    <h1 className="font-display text-xl font-extrabold text-white tracking-tight leading-none">
                      JAPStation
                    </h1>
                    <p className="text-[10px] font-semibold text-white/70 uppercase tracking-widest mt-0.5">
                      Gestão de Projetos
                    </p>
                  </div>
                )}
              </div>
              <Link
                to="/"
                className={clsx(
                  'mt-4 w-full flex items-center gap-3 px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white/90 text-sm font-medium transition-colors border border-white/10',
                  collapsed && 'justify-center'
                )}
                title="Todos os Apps"
              >
                <LayoutGrid className="w-4 h-4 flex-shrink-0" strokeWidth={2} />
                {!collapsed && <span className="truncate">Todos os Apps</span>}
              </Link>
            </div>

            {/* Rótulo de seção — padrão JAPForm */}
            {!collapsed && (
              <p className="px-3 pt-4 pb-1 text-[11px] font-medium text-white/60 uppercase tracking-wider">
                JAPSTATION
              </p>
            )}
            <nav className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden py-3 px-2 space-y-0.5 sidebar-nav-scroll">
              {NAV_ITEMS.map((item) => {
                const active = isActive(item.to, item.end);
                const Icon = item.icon;
                const badge = item.to === '/notificacoes' ? unreadNotificationsCount : item.badge;

                if (collapsed) {
                  return (
                    <NavItemTooltip key={item.to} label={item.label}>
                      <NavLink
                        to={item.to}
                        end={item.end}
                        className={clsx(
                          'flex items-center justify-center w-full h-10 rounded-xl text-sm font-medium transition-colors relative',
                          active ? 'bg-white/20 text-white' : 'text-white/90 hover:bg-white/10 hover:text-white'
                        )}
                      >
                        <Icon className="w-5 h-5" strokeWidth={2} />
                        {badge != null && badge > 0 && (
                          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center px-1">
                            {badge > 99 ? '99+' : badge}
                          </span>
                        )}
                      </NavLink>
                    </NavItemTooltip>
                  );
                }

                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={clsx(
                      'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors duration-200',
                      active ? 'bg-white/20 text-white' : 'text-white/90 hover:bg-white/10 hover:text-white'
                    )}
                  >
                    <Icon className="w-5 h-5 flex-shrink-0" strokeWidth={2} />
                    <span className="truncate flex-1">{item.label}</span>
                    {badge != null && badge > 0 && (
                      <span className="flex-shrink-0 min-w-[18px] h-[18px] rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                        {badge > 99 ? '99+' : badge}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </nav>

            {/* User + Sair + Recolher — padrão JAPForm/dashboard */}
            <div className="flex-shrink-0 border-t border-white/10 py-3 px-2 space-y-0.5">
              {user && (
                <div
                  className={clsx(
                    'flex items-center gap-3 px-3 py-2.5 rounded-xl text-white/90',
                    collapsed && 'justify-center'
                  )}
                >
                  <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center flex-shrink-0">
                    <User className="w-4 h-4" strokeWidth={2} />
                  </div>
                  {!collapsed && (
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate">{user.name ?? 'Usuário'}</p>
                      <p className="text-[11px] text-white/50 truncate">{user.email ?? ''}</p>
                    </div>
                  )}
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  clearAuth();
                  toast.success('Sessão encerrada');
                  window.location.href = '/';
                }}
                className={clsx(
                  'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-white/85 hover:bg-white/10 hover:text-white transition-colors',
                  collapsed && 'justify-center'
                )}
                title={collapsed ? 'Sair' : undefined}
              >
                <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center flex-shrink-0">
                  <LogOut className="w-4 h-4" strokeWidth={2} />
                </div>
                {!collapsed && <span className="truncate">Sair</span>}
              </button>
              <button
                type="button"
                onClick={() => setCollapsed((c) => !c)}
                aria-label={collapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
                className={clsx(
                  'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-white/70 hover:bg-white/10 hover:text-white transition-colors',
                  collapsed && 'justify-center'
                )}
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
    </>
  );
}
