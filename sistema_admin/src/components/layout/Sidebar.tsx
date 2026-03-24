import React from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Shield,
  Settings,
  Menu,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  Building2,
} from 'lucide-react';
import { useSidebar } from '../../contexts/SidebarContext';
import clsx from 'clsx';
import {
  redirectTo,
  DesignTokens,
  HubSidebarBrandPanel,
  hubSidebarNavSectionLabelClass,
  hubSidebarNavItemClass,
} from '@japhub/shared';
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
  const location = useLocation();
  const navigate = useNavigate();
  const { sidebarCollapsed, setSidebarCollapsed } = useSidebar();
  const collapsed = sidebarCollapsed;

  const isOnDashboard = location.pathname === '/dashboard' || location.pathname === '/' || location.pathname === '';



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

          lg:relative lg:translate-x-0 lg:z-[20]

        `}

      >

        <div

          className="relative flex flex-col h-full min-h-0 w-full flex-shrink-0 bg-japhub-sidebar shadow-xl"

          style={{
            borderRight: '1px solid rgba(255,255,255,0.12)',
            backgroundColor: '#202121',
            overflow: 'visible',
          }}

        >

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

            <HubSidebarBrandPanel

              collapsed={collapsed}

              brandLogoSrc={icons.logoJaphub}

              brandLogoAlt="Sistema Admin"

              title="Sistema Admin"

              subtitle="Administração"

              onReturnToApps={handleReturnToApps}

            />



            <nav
              className={clsx(
                'sidebar-nav-scroll flex-1 min-h-0 space-y-0.5 overflow-x-hidden overflow-y-auto',
                DesignTokens.spacing.py,
                DesignTokens.spacing.pxSmall
              )}
            >

              {!collapsed && <p className={hubSidebarNavSectionLabelClass(false)}>Admin</p>}

              {ADMIN_MENU_ITEMS.map((item) => {

                const Icon = item.icon;

                return (

                  <NavLink

                    key={item.name}

                    to={item.href}

                    end={item.href === '/dashboard'}

                    onClick={() => onToggle(false)}

                    title={collapsed ? item.name : undefined}

                    className={({ isActive }) => hubSidebarNavItemClass({ collapsed, active: isActive })}

                  >

                    <Icon className="w-6 h-6 flex-shrink-0" strokeWidth={2} />

                    {!collapsed && <span className="flex-1 truncate">{item.name}</span>}

                  </NavLink>

                );

              })}

            </nav>



            <div
              className={clsx(
                'flex-shrink-0 space-y-0.5',
                DesignTokens.spacing.py,
                DesignTokens.spacing.pxSmall
              )}
            >
              {!isOnDashboard && (
                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  className={clsx(
                    'w-full flex items-center',
                    DesignTokens.border.radius,
                    'text-base font-medium text-white/85 hover:bg-white/10',
                    DesignTokens.text.white,
                    DesignTokens.animation.transition,
                    DesignTokens.spacing.pyMedium,
                    'focus:outline-none focus-visible:outline-none',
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

                onClick={toggleCollapsed}

                aria-label={collapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}

                className={clsx(

                  hubSidebarNavItemClass({ collapsed, active: false }),

                  'text-white/70'

                )}

              >

                <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center flex-shrink-0">

                  {collapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}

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

