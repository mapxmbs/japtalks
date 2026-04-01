import React, { useState, useEffect, type ReactNode } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  Home,
  Inbox,
  Menu,
  Building2,
  MapPin,
  Plus,
  Settings,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Layers,
  LayoutGrid,
  ArrowLeft,
  Table2,
  Heart,
} from 'lucide-react'
import { usePermissions } from '../../contexts/PermissionContext'
import { Permission } from '../../types/permissions'
import clsx from 'clsx'
import { redirectTo, DesignTokens } from '@japhub/shared'
import { icons } from '../../config/icons'

const SIDEBAR_COLLAPSED_KEY = 'japhub-sidebar-collapsed'
const SIDEBAR_W_EXPANDED = 288
const SIDEBAR_W_COLLAPSED = 72

/** Evita voltar para /forms (rota removida) quando o histórico ainda aponta para ela. */
const FORMS_SUBPAGE_BACK = /^\/forms\/[^/]+\/(table|inbox|dashboard)\/?$/i

type NavDef = {
  label: string
  to: string
  icon: typeof Home
  end?: boolean
  permission: null | typeof Permission.MANAGE_APPROVALS | 'view_responses' | 'approve_submissions'
}

const NAV_ITEMS: NavDef[] = [
  { label: 'Dashboard', to: '/', icon: Home, end: true, permission: null },
  { label: 'Criar Formulário', to: '/forms/builder/new', icon: Plus, permission: 'view_responses' },
  { label: 'Gerenciar Formulários', to: '/forms/manage', icon: Settings, permission: 'view_responses' },
  { label: 'Setores', to: '/forms/sectors', icon: Building2, permission: 'view_responses' },
  { label: 'Estados', to: '/forms/states', icon: MapPin, permission: 'view_responses' },
  { label: 'Construtor de Layout', to: '/forms/layout-builder', icon: Layers, permission: 'view_responses' },
  { label: 'Tabelas', to: '/tables', icon: Table2, permission: 'view_responses' },
  { label: 'Inbox', to: '/inbox', icon: Inbox, permission: 'approve_submissions' },
  { label: 'Sistemas de Aprovação', to: '/approvals', icon: CheckCircle, permission: Permission.MANAGE_APPROVALS },
  { label: 'Espaço Bem Estar', to: '/wellness', icon: Heart, permission: 'view_responses' },
]

function NavItemTooltip({
  children,
  label,
  disabled = false,
}: {
  children: ReactNode
  label: string
  disabled?: boolean
}) {
  const [show, setShow] = useState(false)
  if (disabled) {
    return <>{children}</>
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
          className={clsx(
            'absolute left-full z-[100] ml-2 whitespace-nowrap rounded-md px-2.5 py-1.5 shadow-lg',
            DesignTokens.bg.dark,
            DesignTokens.typography.bodySmall,
            'font-medium',
            DesignTokens.text.white,
          )}
          role="tooltip"
        >
          {label}
        </div>
      )}
    </div>
  )
}

/**
 * Sidebar espelhada do JapStation (`japstation-app/.../Sidebar.tsx`): mesmo topo (logo, triângulo, Todos os Apps),
 * NavLink, tooltips ao colapsar, Voltar + Recolher. Mobile mantém drawer.
 */
export const Sidebar: React.FC = () => {
  const { hasPermission } = usePermissions()
  const location = useLocation()
  const navigate = useNavigate()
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

  useEffect(() => {
    const width = collapsed ? `${SIDEBAR_W_COLLAPSED}px` : `${SIDEBAR_W_EXPANDED}px`
    document.documentElement.style.setProperty('--sidebar-width', width)
    return () => {
      document.documentElement.style.removeProperty('--sidebar-width')
    }
  }, [collapsed])

  const toggleCollapsed = () => setCollapsed((c) => !c)

  const handleSidebarBack = () => {
    if (FORMS_SUBPAGE_BACK.test(location.pathname)) {
      navigate('/forms/manage')
      return
    }
    navigate(-1)
  }

  return (
    <>
      <div className="fixed right-4 top-4 z-50 lg:hidden">
        <button
          type="button"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="rounded-xl border border-zinc-200 bg-[#ffffff] p-3 shadow-card transition-colors hover:bg-japhub-gray-light"
          aria-label="Abrir menu"
        >
          <Menu className="h-5 w-5 text-japhub-text" />
        </button>
      </div>

      <aside
        className={clsx(
          'flex h-full min-h-0 flex-shrink-0 flex-col lg:relative lg:z-10',
          'max-lg:fixed max-lg:inset-y-0 max-lg:left-0 max-lg:z-40 max-lg:transition-transform max-lg:duration-200 max-lg:ease-out',
          isMobileMenuOpen ? 'max-lg:translate-x-0' : 'max-lg:-translate-x-full',
        )}
        style={{
          width: collapsed ? SIDEBAR_W_COLLAPSED : SIDEBAR_W_EXPANDED,
          transition: collapsed ? 'width 200ms ease-out' : 'width 200ms ease-out, opacity 0ms 200ms',
          willChange: 'width',
          overflow: 'visible',
        }}
        aria-label="Navegação principal"
      >
        <div
          className="relative flex h-full min-h-0 w-full flex-shrink-0 flex-col shadow-xl"
          style={{
            borderRight: '1px solid rgba(255,255,255,0.12)',
            backgroundColor: '#202121',
            overflow: 'visible',
            width: '100%',
          }}
        >
          <div
            className="pointer-events-none absolute inset-0 z-0"
            aria-hidden
            style={{
              backgroundImage: `url(${icons.circuloJapurabilidade})`,
              backgroundRepeat: 'repeat',
              backgroundSize: '420px',
              opacity: 0.16,
            }}
          />
          <div className="relative z-10 flex h-full min-h-0 flex-col">
            <div
              className={clsx(
                'relative flex-shrink-0 border-b border-white/10',
                collapsed ? DesignTokens.spacing.px : DesignTokens.spacing.pxLarge,
              )}
              style={{ height: 'var(--header-height, 160px)' }}
            >
              <div
                className="pointer-events-none absolute right-0 z-[100]"
                style={{
                  top: 'calc(var(--hub-topbar-strip-height, 96px) / 2)',
                  transform: 'translateX(100%) translateY(-50%)',
                }}
              >
                <div
                  className="h-0 w-0"
                  style={{
                    borderTop: '24px solid transparent',
                    borderBottom: '24px solid transparent',
                    borderLeft: '24px solid #202121',
                    filter: 'drop-shadow(4px 0 6px rgba(0,0,0,0.18))',
                  }}
                  aria-hidden
                />
              </div>

              <div
                className={clsx('relative z-[1] flex items-start', DesignTokens.spacing.gapSmall)}
                style={{
                  position: 'absolute',
                  top: '1.75rem',
                  left: collapsed ? '50%' : '1.25rem',
                  transform: collapsed ? 'translateX(-50%)' : 'none',
                  width: collapsed ? 'auto' : 'calc(100% - 2.5rem)',
                }}
              >
                <div
                  className={clsx(
                    'flex h-12 w-12 flex-shrink-0 items-center justify-center overflow-hidden bg-white/10 p-1.5',
                    DesignTokens.border.radiusSmall,
                  )}
                >
                  <img
                    src={icons.logoJaphub}
                    alt="JAPForm"
                    className="h-full w-full object-contain object-center"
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
                    <h1 className={clsx('truncate', DesignTokens.typography.sidebarHeaderTitle, DesignTokens.text.white)}>
                      JAPForm
                    </h1>
                    <p
                      className={clsx(
                        DesignTokens.typography.sidebarHeaderSubtitle,
                        'mt-0.5 text-white/70',
                      )}
                    >
                      Dashboard
                    </p>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => redirectTo.apps('dashboard')}
                className={clsx(
                  'absolute z-[2] flex items-center border border-white/10 bg-white/10 text-base font-medium text-white/90',
                  DesignTokens.border.radius,
                  DesignTokens.animation.transition,
                  'hover:bg-white/20 focus:outline-none focus-visible:outline-none',
                  'top-[calc(1.75rem+4rem)]',
                  collapsed
                    ? clsx('h-10 min-h-[40px] justify-center px-0', 'left-1/2 w-[calc(100%-1.5rem)] -translate-x-1/2')
                    : clsx('h-auto min-h-[40px]', DesignTokens.spacing.pyMedium, DesignTokens.spacing.px, 'left-5 right-5'),
                )}
                title="Todos os Apps"
              >
                {collapsed ? (
                  <LayoutGrid className="h-5 w-5 flex-shrink-0" strokeWidth={2} aria-hidden />
                ) : (
                  <>
                    <LayoutGrid
                      className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 flex-shrink-0"
                      strokeWidth={2}
                      aria-hidden
                    />
                    <span className="ml-8 truncate">Todos os Apps</span>
                  </>
                )}
              </button>
            </div>

            {!collapsed && (
              <p
                className={clsx(
                  DesignTokens.spacing.px,
                  'pb-1 pt-4',
                  DesignTokens.typography.bodySmall,
                  'font-medium uppercase tracking-wider text-white/60',
                )}
              >
                JAPForm
              </p>
            )}
            {collapsed && (
              <div className={clsx(DesignTokens.spacing.px, 'pb-1 pt-4')} style={{ height: '28px' }} aria-hidden />
            )}

            <nav
              className={clsx(
                'sidebar-nav-scroll min-h-0 flex-1 space-y-0.5 overflow-x-hidden overflow-y-auto',
                DesignTokens.spacing.py,
                DesignTokens.spacing.pxSmall,
              )}
            >
              {NAV_ITEMS.map((item) => {
                if (item.permission && !hasPermission(item.permission)) return null
                const Icon = item.icon
                return (
                  <NavItemTooltip key={item.to} label={item.label} disabled={!collapsed}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      onClick={() => setIsMobileMenuOpen(false)}
                      title={collapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        clsx(
                          'relative flex w-full items-center',
                          DesignTokens.border.radius,
                          'text-base font-medium',
                          DesignTokens.animation.transition,
                          DesignTokens.spacing.pyMedium,
                          'focus:outline-none focus-visible:outline-none',
                          collapsed
                            ? clsx(DesignTokens.spacing.px, 'justify-center')
                            : clsx(DesignTokens.spacing.px, DesignTokens.spacing.gapSmall),
                          isActive
                            ? clsx('bg-white/20', DesignTokens.text.white)
                            : clsx('text-white/90 hover:bg-white/10', DesignTokens.text.white),
                        )
                      }
                      style={{ minHeight: '40px' }}
                    >
                      <Icon className="h-6 w-6 flex-shrink-0" strokeWidth={2} />
                      {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
                    </NavLink>
                  </NavItemTooltip>
                )
              })}
            </nav>

            <div
              className={clsx(
                'flex-shrink-0 space-y-0.5',
                DesignTokens.spacing.py,
                DesignTokens.spacing.pxSmall,
              )}
            >
              {location.pathname !== '/' && (
                <button
                  type="button"
                  onClick={handleSidebarBack}
                  className={clsx(
                    'flex w-full items-center',
                    DesignTokens.border.radius,
                    'text-base font-medium text-white/85 hover:bg-white/10',
                    DesignTokens.text.white,
                    DesignTokens.animation.transition,
                    DesignTokens.spacing.pyMedium,
                    'focus:outline-none focus-visible:outline-none',
                    collapsed
                      ? clsx(DesignTokens.spacing.px, 'justify-center')
                      : clsx(DesignTokens.spacing.px, DesignTokens.spacing.gapSmall),
                  )}
                  title={collapsed ? 'Voltar' : undefined}
                  style={{ minHeight: '40px' }}
                >
                  <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-white/20">
                    <ArrowLeft className="h-5 w-5" strokeWidth={2} />
                  </div>
                  {!collapsed && <span className="truncate">Voltar</span>}
                </button>
              )}
              <button
                type="button"
                onClick={toggleCollapsed}
                aria-label={collapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
                className={clsx(
                  'flex w-full items-center',
                  DesignTokens.border.radius,
                  'text-base font-medium text-white/70 hover:bg-white/10',
                  DesignTokens.text.white,
                  DesignTokens.animation.transition,
                  DesignTokens.spacing.pyMedium,
                  'focus:outline-none focus-visible:outline-none',
                  collapsed
                    ? clsx(DesignTokens.spacing.px, 'justify-center')
                    : clsx(DesignTokens.spacing.px, DesignTokens.spacing.gapSmall),
                )}
                style={{ minHeight: '40px' }}
              >
                <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-white/20">
                  {collapsed ? <ChevronRight className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
                </div>
                {!collapsed && <span>Recolher</span>}
              </button>
            </div>
          </div>
        </div>
      </aside>

      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-japhub-sidebar/60 lg:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
          aria-hidden
        />
      )}
    </>
  )
}
