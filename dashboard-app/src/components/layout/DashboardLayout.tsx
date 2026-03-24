import React, { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { Sidebar } from '../dashboard/Sidebar'
import { User } from '../../types/auth'
import { useAuth } from '../../contexts/AuthContext'
import { DashboardSloganFooter } from './DashboardSloganFooter'
import { Topbar } from './Topbar'

export interface DashboardLayoutProps {
  user: User | null
  children: React.ReactNode
  /** Header da página (PageHeader, etc.). Se omitido, usa Topbar padrão JAPForm como no JapStation. */
  header?: React.ReactNode
  /** Layout ocupa altura total da viewport (ex.: home do dashboard). */
  fullHeight?: boolean
  /** Conteúdo pode usar largura total, sem max-width (ex.: Inbox, tabelas, builder). */
  fullWidthContent?: boolean
}

/**
 * Espelha `japstation-app` `AppShell` + `LayoutWithHeader`: mesma coluna, `--header-height`, main com scroll e reset ao mudar de rota.
 */
export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  user: userProp,
  children,
  header,
  fullWidthContent = false,
}) => {
  const location = useLocation()
  const mainRef = useRef<HTMLElement>(null)
  const { user: authUser } = useAuth()
  const user = userProp ?? authUser

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0, behavior: 'instant' })
  }, [location.pathname])

  const defaultHeader = <Topbar title="JAPForm" subtitle="Dashboard" user={user} />

  const headerContent = header ?? defaultHeader

  return (
    <div
      className="flex h-screen min-h-0 w-full overflow-hidden"
      style={{
        ['--header-height' as string]: '160px',
        ['--hub-topbar-strip-height' as string]: '96px',
      }}
    >
      <Sidebar />
      <div className="relative z-0 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-japhub-gray-light">
        {/* Mesma casca que `LayoutWithHeader` do JapStation: coluna flex + main rolável + footer fixo */}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-japhub-gray-light">
          <main
            ref={mainRef}
            className="main-scroll-clean min-h-0 flex-1 overflow-x-hidden overflow-y-auto bg-japhub-gray-light"
          >
            {/* Markup idêntico ao header do `LayoutWithHeader` do JapStation (não usar HubMainHeaderShell para não divergir). */}
            <div
              className="flex w-full min-w-0 flex-shrink-0 items-start border-b border-black/[0.07] bg-japhub-gray-light shadow-[0_2px_12px_rgba(0,0,0,0.08)]"
              style={{ height: '96px', paddingTop: '1.75rem' }}
            >
              <div className="w-full flex items-start px-6 lg:px-8 xl:px-10 max-w-[1440px] mx-auto">
                {headerContent}
              </div>
            </div>

            <div className="px-6 pb-6 pt-3 lg:px-8 lg:pb-8 lg:pt-4 xl:px-10">
              <div
                className={
                  fullWidthContent ? 'mx-auto w-full min-w-0' : 'mx-auto w-full min-w-0 max-w-[1440px]'
                }
              >
                {children}
              </div>
            </div>
          </main>

          <DashboardSloganFooter />
        </div>
      </div>
    </div>
  )
}
