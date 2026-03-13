import React, { useState } from 'react'
import { Sidebar } from '../dashboard/Sidebar'
import { User } from '../../types/auth'
import { icons } from '../../config/icons'

const SLOGAN_TEXT = 'Tradição que guia, inovação que acelera'

/** Footer padronizado — mesmo padrão de sistema_admin e submission-app (formulários pro usuário). */
const SloganFooter: React.FC = () => {
  const [imgError, setImgError] = useState(false)
  return (
    <footer className="flex-shrink-0 border-t border-gray-200/60 bg-japhub-gray-light px-6 lg:px-8 xl:px-10 py-6">
      <div className="max-w-screen-2xl mx-auto flex justify-center">
        {imgError ? (
          <p className="text-sm font-medium text-japhub-gray-medium tracking-wide">{SLOGAN_TEXT}</p>
        ) : (
          <img
            src={icons.sloganHorizontal}
            alt={SLOGAN_TEXT}
            className="h-12 w-auto max-w-[320px] object-contain object-center opacity-90"
            loading="lazy"
            onError={() => setImgError(true)}
          />
        )}
      </div>
    </footer>
  )
}

export interface DashboardLayoutProps {
  user: User | null
  children: React.ReactNode
  /** Layout ocupa altura total da viewport (ex.: home do dashboard). */
  fullHeight?: boolean
  /** Conteúdo pode usar largura total, sem max-width (ex.: Inbox, tabelas, builder). */
  fullWidthContent?: boolean
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  user,
  children,
  fullHeight = false,
  fullWidthContent = false,
}) => {
  return (
    <div
      className={`flex min-w-0 flex-col min-h-screen h-screen bg-japhub-gray-light overflow-hidden`}
    >
      <div className="flex flex-1 min-w-0 min-h-0">
        <Sidebar user={user} />
        {/* Conteúdo com margem à esquerda para a sidebar fixa (--sidebar-width definida pela Sidebar) */}
        <main
          className={`
            flex-1 min-w-0 flex flex-col min-h-0
            ml-0 lg:ml-[var(--sidebar-width,18rem)]
            ${fullWidthContent ? 'max-w-none' : 'max-w-[1440px] mx-auto'}
          `}
        >
          <div className={`flex-1 min-h-0 overflow-auto px-6 lg:px-8 xl:px-10 py-6 lg:py-8 main-scroll-clean`}>
            {children}
          </div>
          <SloganFooter />
        </main>
      </div>
    </div>
  )
}
