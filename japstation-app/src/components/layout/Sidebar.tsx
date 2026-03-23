import { useState, useEffect } from 'react';
import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Home,
  FolderKanban,
  CheckSquare,
  Users,
  BarChart2,
  Settings,
  LayoutGrid,
  LogOut,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
} from 'lucide-react';
import clsx from 'clsx';
import { icons } from '@/config/icons';
import { DesignTokens } from '@/constants/designTokens';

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
      { label: 'Macros', to: '/projetos?filter=macros' },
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
  { to: '/configuracoes', icon: Settings, label: 'Configurações', end: false },
];

interface SidebarProps {
  /** Reservado para badges futuros na navegação */
  unreadNotificationsCount?: number;
}

function NavItemTooltip({
  children,
  label,
  disabled = false,
}: {
  children: React.ReactNode;
  label: string;
  disabled?: boolean;
}) {
  const [show, setShow] = useState(false);
  if (disabled) {
    return <>{children}</>;
  }
  return (
    <div
      className="relative flex items-center justify-center"
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}
    >
      {children}
      {show && (
        <div
          className={clsx('absolute left-full ml-2 z-[100] whitespace-nowrap rounded-md', DesignTokens.bg.dark, 'px-2.5 py-1.5', DesignTokens.typography.bodySmall, 'font-medium', DesignTokens.text.white, 'shadow-lg')}
          role="tooltip"
        >
          {label}
        </div>
      )}
    </div>
  );
}

export function Sidebar(_props: SidebarProps = {}) {
  const location = useLocation();
  const navigate = useNavigate();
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
        className="flex flex-col flex-shrink-0 h-full"
        style={{ 
          width: collapsed ? SIDEBAR_WIDTH_COLLAPSED : SIDEBAR_WIDTH_EXPANDED,
          transition: collapsed ? 'width 200ms ease-out' : 'width 200ms ease-out, opacity 0ms 200ms',
          willChange: 'width',
          overflow: 'visible'
        }}
        aria-label="Navegação principal"
      >
        <div
          className="relative flex flex-col h-full min-h-0 w-full flex-shrink-0 shadow-xl"
          style={{ 
            borderRight: '1px solid rgba(255,255,255,0.12)', 
            backgroundColor: '#202121', 
            overflow: 'visible',
            width: '100%'
          }}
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
                'flex-shrink-0 border-b border-white/10 relative',
                collapsed ? DesignTokens.spacing.px : DesignTokens.spacing.pxLarge
              )}
              style={{ height: 'var(--header-height, 160px)' }}
            >
              {/* Triângulo que aponta para o header - sempre visível, mesma altura em ambos os estados */}
              <div
                className="absolute right-0 pointer-events-none"
                style={{ 
                  top: 'calc(50% - 32px)', // Mesma posição tanto quando expandida quanto retraída
                  transform: 'translateX(100%) translateY(-50%)',
                  zIndex: 50,
                }}
              >
                <div
                  className="w-0 h-0"
                  style={{
                    borderTop: '20px solid transparent',
                    borderBottom: '20px solid transparent',
                    borderLeft: '20px solid #202121',
                    filter: 'drop-shadow(2px 0 2px rgba(0,0,0,0.1))',
                  }}
                  aria-hidden
                />
              </div>
              
              {/* Logo e título - mesma posição vertical em ambos os estados */}
              <div 
                className={clsx('flex items-start', DesignTokens.spacing.gapSmall, 'relative')}
                style={{
                  position: 'absolute',
                  top: '1.75rem',
                  left: collapsed ? '50%' : '1.25rem',
                  transform: collapsed ? 'translateX(-50%)' : 'none',
                  width: collapsed ? 'auto' : 'calc(100% - 2.5rem)',
                }}
              >
                <div className={clsx('w-12 h-12', DesignTokens.border.radiusSmall, 'bg-white/10 flex items-center justify-center flex-shrink-0 overflow-hidden p-1.5')}>
                  <img
                    src={icons.logoJaphub}
                    alt="JAPStation"
                    className="w-full h-full object-contain object-center"
                  />
                </div>
                {!collapsed && (
                  <div 
                    className="min-w-0 flex-1" 
                    style={{ 
                      whiteSpace: 'nowrap',
                      opacity: collapsed ? 0 : 1,
                      transition: 'opacity 0ms',
                    }}
                  >
                    <h1 className={clsx('font-display', DesignTokens.typography.sidebarHeaderTitle, DesignTokens.text.white)}>
                      JAPStation
                    </h1>
                    <p className={clsx(DesignTokens.typography.sidebarHeaderSubtitle, 'text-white/70 mt-0.5')}>
                      Gestão de Projetos
                    </p>
                  </div>
                )}
              </div>
              
              {/* Botão Todos os Apps - mesma posição vertical em ambos os estados */}
              <Link
                to="/"
                className={clsx(
                  'flex items-center', DesignTokens.border.radius, 'bg-white/10 hover:bg-white/20 text-white/90', 'text-base font-medium', DesignTokens.animation.transition, 'border border-white/10 absolute',
                  'focus:outline-none focus-visible:outline-none',
                  'top-[calc(1.75rem+4rem)]',
                  collapsed 
                    ? clsx('h-10', DesignTokens.spacing.px, 'left-1/2 -translate-x-1/2')
                    : clsx('h-auto', DesignTokens.spacing.pyMedium, DesignTokens.spacing.px, 'left-5 right-5')
                )}
                title="Todos os Apps"
                style={{ 
                  minHeight: '40px',
                  width: collapsed ? 'calc(100% - 1.5rem)' : 'auto'
                }}
              >
                <LayoutGrid 
                  className="w-5 h-5 flex-shrink-0" 
                  strokeWidth={2}
                  style={{ 
                    position: 'absolute',
                    left: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    width: '20px',
                    height: '20px'
                  }}
                />
                {!collapsed && <span className="truncate ml-8">Todos os Apps</span>}
              </Link>
            </div>

            {/* Rótulo de seção — padrão JAPForm */}
            {!collapsed && (
              <p className={clsx(DesignTokens.spacing.px, 'pt-4 pb-1', DesignTokens.typography.bodySmall, 'font-medium text-white/60 uppercase tracking-wider')}>
                JAPSTATION
              </p>
            )}
            {collapsed && (
              <div className={clsx(DesignTokens.spacing.px, 'pt-4 pb-1')} style={{ height: '28px' }} aria-hidden />
            )}
            <nav className={clsx('flex-1 min-h-0 overflow-y-auto overflow-x-hidden', DesignTokens.spacing.py, DesignTokens.spacing.pxSmall, 'space-y-0.5 sidebar-nav-scroll')}>
              {NAV_ITEMS.map((item) => {
                const active = isActive(item.to, item.end);
                const Icon = item.icon;
                const badge = item.badge;

                return (
                  <NavItemTooltip key={item.to} label={item.label} disabled={!collapsed}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      className={clsx(
                        'flex items-center w-full', DesignTokens.border.radius, 'text-base font-medium', DesignTokens.animation.transition,
                        DesignTokens.spacing.pyMedium, 'focus:outline-none focus-visible:outline-none',
                        collapsed ? DesignTokens.spacing.px + ' justify-center' : clsx(DesignTokens.spacing.px, DesignTokens.spacing.gapSmall),
                        active ? clsx('bg-white/20', DesignTokens.text.white) : clsx('text-white/90 hover:bg-white/10', DesignTokens.text.white)
                      )}
                      style={{ 
                        minHeight: '40px'
                      }}
                    >
                      <Icon 
                        className="w-6 h-6 flex-shrink-0" 
                        strokeWidth={2}
                      />
                      {!collapsed && (
                        <>
                          <span className="truncate flex-1">{item.label}</span>
                          {badge != null && badge > 0 && (
                            <span className="flex-shrink-0 min-w-[18px] h-[18px] rounded-full bg-red-500 text-white text-xs font-bold flex items-center justify-center">
                              {badge > 99 ? '99+' : badge}
                            </span>
                          )}
                        </>
                      )}
                      {badge != null && badge > 0 && collapsed && (
                        <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] rounded-full bg-red-500 text-white text-xs font-bold flex items-center justify-center px-1">
                          {badge > 99 ? '99+' : badge}
                        </span>
                      )}
                    </NavLink>
                  </NavItemTooltip>
                );
              })}
            </nav>

            {/* Voltar + Recolher — perfil no header */}
            <div className={clsx('flex-shrink-0 border-t border-white/10', DesignTokens.spacing.py, DesignTokens.spacing.pxSmall, 'space-y-0.5')}>
              {(location.pathname !== '/inicio' && location.pathname !== '/') && (
                <button
                  type="button"
                  onClick={() => {
                    // Sempre usa o histórico do navegador: volta à tela anterior de verdade.
                    // window.history.length em SPA é pouco confiável e fazia cair em /inicio sem necessidade.
                    navigate(-1);
                  }}
                  className={clsx(
                    'w-full flex items-center', DesignTokens.border.radius, 'text-base font-medium text-white/85 hover:bg-white/10', DesignTokens.text.white, DesignTokens.animation.transition,
                    DesignTokens.spacing.pyMedium, 'focus:outline-none focus-visible:outline-none',
                    collapsed ? clsx(DesignTokens.spacing.px, 'justify-center') : clsx(DesignTokens.spacing.px, DesignTokens.spacing.gapSmall)
                  )}
                  title={collapsed ? 'Voltar' : undefined}
                  style={{ minHeight: '40px' }}
                >
                  <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center flex-shrink-0">
                    <ArrowLeft className="w-5 h-5" strokeWidth={2} />
                  </div>
                  {!collapsed && <span className="truncate">Voltar</span>}
                </button>
              )}
              <button
                type="button"
                onClick={() => setCollapsed((c) => !c)}
                aria-label={collapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
                className={clsx(
                  'w-full flex items-center', DesignTokens.border.radius, 'text-base font-medium text-white/70 hover:bg-white/10', DesignTokens.text.white, DesignTokens.animation.transition,
                  DesignTokens.spacing.pyMedium, 'focus:outline-none focus-visible:outline-none',
                  collapsed ? clsx(DesignTokens.spacing.px, 'justify-center') : clsx(DesignTokens.spacing.px, DesignTokens.spacing.gapSmall)
                )}
                style={{ minHeight: '40px' }}
              >
                <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center flex-shrink-0">
                  {collapsed ? (
                    <ChevronRight className="w-5 h-5" />
                  ) : (
                    <ChevronLeft className="w-5 h-5" />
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
