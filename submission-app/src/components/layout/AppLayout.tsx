import React, { useState } from 'react'
import { Sidebar } from './Sidebar'
import { AppHeader } from './AppHeader'
import { User } from '../../types/auth'
import { icons } from '../../config/icons'

const SLOGAN_TEXT = 'Tradição que guia, inovação que acelera'

/** Footer padrão (slogan) — mesmo padrão sistema_admin / dashboard-app. */
const SloganFooter: React.FC = () => {
  const [imgError, setImgError] = useState(false)
  return (
    <footer className="flex-shrink-0 border-t bg-japhub-gray-light px-4 sm:px-6 lg:px-8 xl:px-10 py-2 sm:py-3 shadow-[0_-2px_8px_rgba(0,0,0,0.04)]" style={{ borderTopWidth: '1px', borderTopColor: 'rgba(32, 33, 33, 0.2)' }}>
      <div className="max-w-screen-2xl mx-auto flex justify-center">
        {imgError ? (
          <p className="text-sm font-medium text-japhub-gray-medium tracking-wide">{SLOGAN_TEXT}</p>
        ) : (
          <img
            src={icons.sloganHorizontal}
            alt={SLOGAN_TEXT}
            className="h-8 sm:h-11 w-auto max-w-[240px] sm:max-w-[300px] object-contain object-center opacity-90"
            loading="lazy"
            onError={() => setImgError(true)}
          />
        )}
      </div>
    </footer>
  )
}

export interface AppLayoutProps {
  user: User | null
  children: React.ReactNode
  /** Título do header (se omitido, usa "Olá, {nome}"). */
  headerTitle?: string
  /** Subtítulo do header (ex.: "Formulários disponíveis"). */
  headerSubtitle?: string
}

/**
 * Layout padrão (como Sistema Admin): Sidebar + main (Header + conteúdo) + Footer.
 * Usado em Home e Histórico; Login/FormFill/Success ficam full page.
 */
export const AppLayout: React.FC<AppLayoutProps> = ({ user, children, headerTitle, headerSubtitle }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="flex min-h-screen h-screen overflow-hidden bg-japhub-gray-light sm:[--header-height:120px] lg:[--header-height:140px]" style={{ ['--header-height' as string]: '72px' }}>
      <Sidebar user={user} isOpen={sidebarOpen} onToggle={setSidebarOpen} />
      <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
        <main className="flex-1 min-h-0 overflow-x-hidden overflow-y-auto bg-japhub-gray-light main-scroll-clean" data-main-content>
          <AppHeader title={headerTitle} subtitle={headerSubtitle} onMenuClick={() => setSidebarOpen(!sidebarOpen)} />
          <div className="main-container pt-3 pb-6 lg:pt-4 lg:pb-8 px-3 sm:px-6 lg:px-8 xl:px-10">
            {children}
          </div>
        </main>
        <SloganFooter />
      </div>
    </div>
  )
}
