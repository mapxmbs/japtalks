import React from 'react'
import { LayoutGrid } from 'lucide-react'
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
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm p-6 lg:p-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-japhub-gray-dark flex items-center justify-center flex-shrink-0">
              <LayoutGrid className="w-5 h-5 text-white" strokeWidth={2} />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-japhub-black tracking-tight mb-0.5">
                Olá, <span className="text-japhub-gray-dark">{firstName}</span>
              </h1>
              <p className="text-base text-japhub-gray-medium">
                Centro de controle de formulários
              </p>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="bg-japhub-gray-light rounded-xl px-5 py-4 border border-gray-200 min-w-[120px]">
              <div className="text-2xl font-bold text-japhub-black tabular-nums">{stats.totalForms}</div>
              <div className="text-xs font-semibold text-japhub-gray-medium uppercase tracking-wide">Formulários</div>
            </div>
            <div className="bg-japhub-gray-light rounded-xl px-5 py-4 border border-gray-200 min-w-[120px]">
              <div className="text-2xl font-bold text-japhub-black tabular-nums">{stats.totalSubmissions}</div>
              <div className="text-xs font-semibold text-japhub-gray-medium uppercase tracking-wide">Respostas</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
