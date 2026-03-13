import React, { useState } from 'react'
import { Sidebar } from './Sidebar'
import { User } from '../../types/auth'
import { icons } from '../../config/icons'

const SLOGAN_TEXT = 'Tradição que guia, inovação que acelera'

/** Footer padrão (slogan) — mesmo em sistema_admin e dashboard-app; não usado em home/login. */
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
        <div className="flex-1 min-h-0 overflow-y-auto main-scroll-clean" data-main-content>
          {children}
        </div>
        <SloganFooter />
      </div>
    </div>
  )
}
