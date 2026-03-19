import React, { useState } from 'react'
import { Sidebar } from '../dashboard/Sidebar'
import { User } from '../../types/auth'
import { icons } from '../../config/icons'

const SLOGAN_TEXT = 'Tradição que guia, inovação que acelera'

/** Footer padronizado — mesmo padrão de sistema_admin e submission-app (formulários pro usuário). */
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

export interface DashboardLayoutProps {
  user: User | null
  children: React.ReactNode
  /** Header opcional: renderizado fora da área rolável, com linha e sombra em largura total (como Admin do Sistema). */
  header?: React.ReactNode
  /** Layout ocupa altura total da viewport (ex.: home do dashboard). */
  fullHeight?: boolean
  /** Conteúdo pode usar largura total, sem max-width (ex.: Inbox, tabelas, builder). */
  fullWidthContent?: boolean
}

/**
 * Estrutura igual ao JAPForm (AppLayout): Sidebar + coluna (main rolável + footer fixo).
 * Header rola com o conteúdo; footer fica sempre no rodapé da viewport.
 */
export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  user,
  children,
  header,
  fullHeight = false,
  fullWidthContent = false,
}) => {
  return (
    <div
      className="flex min-h-screen h-screen overflow-hidden bg-japhub-gray-light sm:[--header-height:120px] lg:[--header-height:140px]"
      style={{ ['--header-height' as string]: '72px' }}
    >
      <Sidebar user={user} />
      <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
        <main className="flex-1 min-h-0 overflow-x-hidden overflow-y-auto bg-japhub-gray-light main-scroll-clean">
          {header != null && (
            <div
              className="flex-shrink-0 w-full min-w-0 flex items-center border-b bg-japhub-gray-light shadow-[0_2px_8px_rgba(0,0,0,0.04)] [&_header]:mb-0"
              style={{ borderBottomColor: 'rgba(32, 33, 33, 0.2)', height: 'var(--header-height, 120px)' }}
            >
              <div className={`w-full flex items-center px-4 sm:px-6 lg:px-8 xl:px-10 ${fullWidthContent ? '' : 'max-w-[1440px] mx-auto'}`}>
                {header}
              </div>
            </div>
          )}
          <div className="px-3 sm:px-6 lg:px-8 xl:px-10 pt-3 pb-6 lg:pt-4 lg:pb-8">
            <div className={fullWidthContent ? 'w-full' : 'max-w-[1440px] mx-auto'}>
              {children}
            </div>
          </div>
        </main>
        <SloganFooter />
      </div>
    </div>
  )
}
