import React, { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Clock, Menu, FileText, Table2, Megaphone, Heart } from 'lucide-react'
import clsx from 'clsx'
import {
  redirectTo,
  DesignTokens,
  HubSidebarBrandPanel,
  HubShellSidebarFooter,
  hubSidebarNavSectionLabelClass,
  hubSidebarNavItemClass,
} from '@japhub/shared'
import { icons } from '../../config/icons'
import { useGetWithConfig } from '../../hooks/useApiWithConfig'

const SIDEBAR_COLLAPSED_KEY = 'japhub-submission-sidebar-collapsed'

interface SidebarProps {
  /** Controla abertura no mobile (quando fornecido, o layout controla; senão usa estado interno). */
  isOpen?: boolean
  onToggle?: (open: boolean) => void
}

interface PinnedForm {
  id: string
  title: string
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen: controlledOpen, onToggle }) => {
  const location = useLocation()
  const [internalOpen, setInternalOpen] = useState(false)
  const { data: pinnedForms } = useGetWithConfig<PinnedForm[]>('/public/pinned-forms', { immediate: true })
  const isMobileMenuOpen = controlledOpen !== undefined ? controlledOpen : internalOpen
  const setMobileMenuOpen = onToggle ?? setInternalOpen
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

  const handleReturnToApps = () => {
    redirectTo.apps('submission')
  }

  const toggleCollapsed = () => setCollapsed((c) => !c)

  return (
    <>
      {/* No mobile, botão de menu só aparece se o layout não controlar (ex.: quando não há header); quando controlado, o header tem o botão */}
      {onToggle == null && (
        <div className="lg:hidden fixed top-4 left-4 z-50">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!isMobileMenuOpen)}
            className={clsx(
              'p-3 hover:bg-japhub-gray-light',
              DesignTokens.japhub.card.baseBordered,
              DesignTokens.animation.transition,
            )}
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
          lg:translate-x-0 lg:relative lg:z-10 lg:h-full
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
          {/* Textura Japurabilidade no fundo cinza da sidebar */}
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
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className={hubSidebarNavItemClass({ collapsed, active: location.pathname === '/' })}
            >
              <FileText className="w-6 h-6 flex-shrink-0" strokeWidth={2} />
              {!collapsed && <span className="truncate">Formulários</span>}
            </Link>
            <Link
              to="/history"
              onClick={() => setMobileMenuOpen(false)}
              className={hubSidebarNavItemClass({ collapsed, active: location.pathname === '/history' })}
            >
              <Clock className="w-6 h-6 flex-shrink-0" strokeWidth={2} />
              {!collapsed && <span className="truncate">Histórico</span>}
            </Link>
            <Link
              to="/my-tables"
              onClick={() => setMobileMenuOpen(false)}
              className={hubSidebarNavItemClass({ collapsed, active: location.pathname === '/my-tables' })}
            >
              <Table2 className="w-6 h-6 flex-shrink-0" strokeWidth={2} />
              {!collapsed && <span className="truncate">Minhas Tabelas</span>}
            </Link>

            {!collapsed && <p className={clsx(hubSidebarNavSectionLabelClass(false), 'pt-2')}>Bem Estar</p>}
            {collapsed && <div className="my-2 mx-3 border-t border-white/10" />}
            <Link
              to="/wellness"
              onClick={() => setMobileMenuOpen(false)}
              className={hubSidebarNavItemClass({ collapsed, active: location.pathname === '/wellness' })}
              title={collapsed ? 'Espaço Bem Estar' : undefined}
            >
              <Heart className="w-6 h-6 flex-shrink-0" strokeWidth={2} />
              {!collapsed && <span className="truncate">Espaço Bem Estar</span>}
            </Link>

            {pinnedForms && pinnedForms.filter((f) => !/bem[\s\-]*estar/i.test(f.title)).length > 0 && (
              <>
                {!collapsed && (
                  <p className={clsx(hubSidebarNavSectionLabelClass(false), 'pt-2')}>Canais</p>
                )}
                {collapsed && <div className="my-2 mx-3 border-t border-white/10" />}
                {pinnedForms.filter((f) => !/bem[\s\-]*estar/i.test(f.title)).map((form) => (
                  <Link
                    key={form.id}
                    to={`/form/${form.id}`}
                    onClick={() => setMobileMenuOpen(false)}
                    className={hubSidebarNavItemClass({
                      collapsed,
                      active: location.pathname === `/form/${form.id}`,
                    })}
                    title={collapsed ? form.title : undefined}
                  >
                    <Megaphone className="w-6 h-6 flex-shrink-0" strokeWidth={2} />
                    {!collapsed && <span className="truncate">{form.title}</span>}
                  </Link>
                ))}
              </>
            )}
          </nav>

          <HubShellSidebarFooter
            collapsed={collapsed}
            showBackButton={false}
            onToggleCollapsed={toggleCollapsed}
          />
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
