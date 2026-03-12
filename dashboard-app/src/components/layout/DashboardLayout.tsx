import React from 'react'
import { Sidebar } from '../dashboard/Sidebar'
import { User } from '../../types/auth'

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
      className={`flex min-w-0 ${
        fullHeight ? 'min-h-screen h-screen' : 'min-h-screen'
      } bg-japhub-gray-light`}
    >
      <div className="flex-shrink-0">
        <Sidebar user={user} />
      </div>
      <main
        className={`
          flex-1 min-w-0 overflow-auto
          ${fullWidthContent ? 'max-w-none' : 'max-w-[1440px] mx-auto'}
          px-4 sm:px-6 lg:px-8 py-6 lg:py-8
        `}
      >
        {children}
      </main>
    </div>
  )
}
