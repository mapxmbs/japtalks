/**
 * DirectSidebar — Sidebar para páginas de acesso direto (/table/:formId, /inbox/:formId).
 * Réplica fiel da sidebar do submission-app, colapsada por padrão.
 * Links apontam para o submission-app (Formulários, Histórico, Minhas Tabelas)
 * e para rotas internas do dashboard-app (Tabela, Inbox do form atual).
 */

import React, { useState, useEffect } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import {
  Clock,
  Menu,
  ChevronLeft,
  ChevronRight,
  FileText,
  Table2,
  Inbox,
} from 'lucide-react'
import clsx from 'clsx'
import {
  redirectTo,
  APP_CONFIG,
  DesignTokens,
  HubSidebarBrandPanel,
  hubSidebarNavSectionLabelClass,
  hubSidebarNavItemClass,
} from '@japhub/shared'
import { icons } from '../../config/icons'

const SIDEBAR_COLLAPSED_KEY = 'japhub-direct-sidebar-collapsed'

interface DirectSidebarProps {
  isOpen?: boolean
  onToggle?: (open: boolean) => void
  /** Força sidebar a iniciar colapsada (padrão: true) */
  defaultCollapsed?: boolean
}

export const DirectSidebar: React.FC<DirectSidebarProps> = ({
  isOpen: controlledOpen,
  onToggle,
  defaultCollapsed = true,
}) => {
  const location = useLocation()
  const { formId } = useParams<{ formId: string }>()
  const [internalOpen, setInternalOpen] = useState(false)
  const isMobileMenuOpen = controlledOpen !== undefined ? controlledOpen : internalOpen
  const setMobileMenuOpen = onToggle ?? setInternalOpen
  const [collapsed, setCollapsed] = useState(() => {
    try {
      const saved = localStorage.getItem(SIDEBAR_COLLAPSED_KEY)
      return saved !== null ? saved === 'true' : defaultCollapsed
    } catch {
      return defaultCollapsed
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(collapsed))
    } catch {}
  }, [collapsed])

  const submissionBase = APP_CONFIG.SUBMISSION_URL?.replace(/\/$/, '') || ''

  const handleReturnToApps = () => redirectTo.apps('submission')
  const toggleCollapsed = () => setCollapsed((c) => !c)

  const isTableActive = location.pathname.startsWith('/table/')
  const isInboxActive = location.pathname.startsWith('/inbox/')

  return (
    <>
      {onToggle == null && (
        <div className="lg:hidden fixed top-4 right-4 z-50">
          <button
            onClick={() => setMobileMenuOpen(!isMobileMenuOpen)}
            className="p-3 rounded-xl bg-white border border-gray-200 shadow-card hover:bg-japhub-gray-light transition-colors"
            aria-label="Abrir menu"
          >
            <Menu className="w-5 h-5 text-japhub-text" />
          </button>
        </div>
      )}

      <aside
        className={`
          fixed inset-y-0 left-0 z-40 flex flex-col h-screen transform transition-[width] duration-200 ease-out
          ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
          lg:translate-x-0 lg:static lg:h-full
          ${collapsed ? 'w-[4.5rem]' : 'w-72'}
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
              brandLogoAlt="JAPForm"
              title="JAPForm"
              subtitle="Formulários"
              onReturnToApps={handleReturnToApps}
            />

            <nav
              className={clsx(
                'sidebar-nav-scroll flex-1 min-h-0 space-y-0.5 overflow-x-hidden overflow-y-auto',
                DesignTokens.spacing.py,
                DesignTokens.spacing.pxSmall
              )}
            >
              {!collapsed && <p className={hubSidebarNavSectionLabelClass(false)}>JAPForm</p>}
              <a
                href={submissionBase || '/'}
                className={hubSidebarNavItemClass({ collapsed, active: false })}
              >
                <FileText className="w-6 h-6 flex-shrink-0" strokeWidth={2} />
                {!collapsed && <span className="truncate">Formulários</span>}
              </a>
              <a
                href={`${submissionBase}/history`}
                className={hubSidebarNavItemClass({ collapsed, active: false })}
              >
                <Clock className="w-6 h-6 flex-shrink-0" strokeWidth={2} />
                {!collapsed && <span className="truncate">Histórico</span>}
              </a>
              <a
                href={`${submissionBase}/my-tables`}
                className={hubSidebarNavItemClass({ collapsed, active: false })}
              >
                <Table2 className="w-6 h-6 flex-shrink-0" strokeWidth={2} />
                {!collapsed && <span className="truncate">Minhas Tabelas</span>}
              </a>

              {formId && (
                <>
                  {!collapsed && (
                    <p className={clsx(hubSidebarNavSectionLabelClass(false), 'pt-2')}>Tabela atual</p>
                  )}
                  {collapsed && <div className="border-t border-white/10 my-2" />}
                  <Link
                    to={`/table/${formId}`}
                    onClick={() => setMobileMenuOpen(false)}
                    className={hubSidebarNavItemClass({ collapsed, active: isTableActive })}
                  >
                    <Table2 className="w-6 h-6 flex-shrink-0" strokeWidth={2} />
                    {!collapsed && <span className="truncate">Tabela</span>}
                  </Link>
                  <Link
                    to={`/inbox/${formId}`}
                    onClick={() => setMobileMenuOpen(false)}
                    className={hubSidebarNavItemClass({ collapsed, active: isInboxActive })}
                  >
                    <Inbox className="w-6 h-6 flex-shrink-0" strokeWidth={2} />
                    {!collapsed && <span className="truncate">Inbox</span>}
                  </Link>
                </>
              )}
            </nav>

            <div
              className={clsx(
                'flex-shrink-0 space-y-0.5 border-t border-white/10',
                DesignTokens.spacing.py,
                DesignTokens.spacing.pxSmall
              )}
            >
              <button
                onClick={toggleCollapsed}
                aria-label={collapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
                className={clsx(hubSidebarNavItemClass({ collapsed, active: false }), 'text-white/70')}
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

      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-japhub-sidebar/60 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}
    </>
  )
}
