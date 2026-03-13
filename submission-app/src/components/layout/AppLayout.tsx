import React from 'react'
import { Sidebar } from './Sidebar'
import { User } from '../../types/auth'

interface AppLayoutProps {
  user: User | null
  children: React.ReactNode
}

/**
 * Layout com sidebar (marca JAPForm) + área principal.
 * Usado em Home e Histórico; Login/FormFill/Success ficam full page.
 */
export const AppLayout: React.FC<AppLayoutProps> = ({ user, children }) => {
  return (
    <div className="h-screen min-h-screen bg-japhub-gray-light flex overflow-hidden">
      <Sidebar user={user} />
      <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-y-auto">
        {children}
      </div>
    </div>
  )
}
