import React from 'react'
import { Home } from 'lucide-react'
import { User } from '../../types/auth'

interface HeroSectionProps {
  user: User | null
  stats: {
    totalForms: number
    totalSubmissions: number
    responsesToday: number
  }
}

export const HeroSection: React.FC<HeroSectionProps> = ({ user, stats }) => {
  const userName = user?.name || user?.email || 'Usuário'
  const firstName = userName.split(' ')[0]

  return (
    <div className="mb-6 md:mb-8">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg" style={{ backgroundColor: '#3E3F40' }}>
          <Home className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="text-2xl md:text-3xl font-bold" style={{ color: '#000000' }}>
            Olá, {firstName}! 👋
          </h1>
          <p className="text-sm md:text-base" style={{ color: '#827F7F' }}>
            Bem-vindo ao seu centro de formulários
          </p>
        </div>
      </div>
    </div>
  )
}
