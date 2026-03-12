import React from 'react'
import { Sidebar } from './Sidebar'
import { User } from '../../types/auth'
import { icons } from '../../config/icons'

interface AppLayoutProps {
  user: User | null
  children: React.ReactNode
}

/**
 * Layout com sidebar (marca JAPForm) + área principal + footer com slogan.
 * Usado em Home e Histórico; Login/FormFill/Success ficam full page.
 */
export const AppLayout: React.FC<AppLayoutProps> = ({ user, children }) => {
  return (
    <div className="h-screen min-h-screen bg-japhub-gray-light flex overflow-hidden">
      <Sidebar user={user} />
      <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
        <div className="flex-1 min-h-0 overflow-y-auto" data-main-content>
          {children}
        </div>
        <footer
          className="flex-shrink-0 py-5 flex items-center justify-center border-t border-gray-200/60 bg-japhub-gray-light"
          aria-label="Rodapé"
        >
          <img
            src={icons.sloganHorizontal}
            alt="Tradição que guia, inovação que acelera"
            className="h-10 w-auto max-w-[320px] object-contain opacity-90"
            loading="lazy"
          />
        </footer>
      </div>
    </div>
  )
}
