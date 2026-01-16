import React from 'react'
import { Sparkles } from 'lucide-react'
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
    <div className="relative">
      {/* Background decoration */}
      <div className="absolute inset-0 bg-gray-50 rounded-3xl -z-10" />
      
      <div className="relative bg-white rounded-3xl border-2 border-gray-200 p-8 lg:p-10 shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          {/* Left side - Greeting */}
          <div className="flex items-start gap-5">
            <div className="relative">
              <div className="w-16 h-16 lg:w-20 lg:h-20 rounded-2xl bg-japhub-gray-dark flex items-center justify-center shadow-lg">
                <Sparkles className="w-8 h-8 lg:w-10 lg:h-10 text-white" />
              </div>
              <div className="absolute -top-1 -right-1 w-6 h-6 bg-green-500 rounded-full border-4 border-white shadow-md" />
            </div>
            
            <div>
              <h1 className="text-4xl lg:text-5xl font-extrabold text-gray-900 mb-2">
                Olá, <span className="text-japhub-gray-dark">{firstName}</span>! 👋
              </h1>
              <p className="text-lg lg:text-xl text-gray-600 font-medium">
                Bem-vindo ao seu centro de controle de formulários
              </p>
            </div>
          </div>

          {/* Right side - Quick insight */}
          <div className="flex gap-4">
            <div className="bg-gray-50 rounded-2xl p-5 border-2 border-gray-200 min-w-[140px]">
              <div className="text-3xl font-bold text-japhub-gray-dark mb-1">{stats.totalForms}</div>
              <div className="text-sm font-semibold text-gray-600">Formulários</div>
            </div>
            <div className="bg-gray-50 rounded-2xl p-5 border-2 border-gray-200 min-w-[140px]">
              <div className="text-3xl font-bold text-japhub-gray-dark mb-1">{stats.totalSubmissions}</div>
              <div className="text-sm font-semibold text-gray-600">Respostas</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
