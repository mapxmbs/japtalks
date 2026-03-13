import React from 'react'
import { Link } from 'react-router-dom'
import { User } from '../../types/auth'
import { icons } from '../../config/icons'

interface HeroSectionProps {
  user: User | null
  stats: {
    totalForms: number
    totalSubmissions: number
    responsesToday: number
  }
}

/** Hero padrão JAPForm: logo Japurabilidade + saudação + subtítulo; stats à direita (clicáveis). */
export const HeroSection: React.FC<HeroSectionProps> = ({ user, stats }) => {
  const userName = user?.name || user?.email || 'Usuário'
  const firstName = userName.split(' ')[0]

  return (
    <div className="flex flex-wrap items-start justify-between gap-6 mb-8">
      <div className="flex items-center gap-4">
        <img
          src={icons.circuloJapurabilidade}
          alt="Japurá"
          className="w-16 h-16 sm:w-20 sm:h-20 flex-shrink-0 object-contain"
        />
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            <span className="text-japhub-gray-dark">Olá,</span>{' '}
            <span className="text-japhub-gray-medium">{firstName}</span>
          </h1>
          <p className="text-base text-japhub-gray-medium mt-0.5">
            Centro de controle de formulários
          </p>
        </div>
      </div>
      <div className="flex gap-4 flex-shrink-0">
        <Link
          to="/stats/forms"
          className="bg-white rounded-xl px-5 py-4 shadow-sm border border-gray-200 min-w-[130px] transition-all duration-200 hover:shadow-md hover:border-japhub-gray-dark/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-offset-2"
        >
          <div className="text-2xl font-bold text-japhub-black tabular-nums">{stats.totalForms}</div>
          <div className="text-xs font-semibold text-japhub-gray-medium uppercase tracking-wide">Formulários</div>
        </Link>
        <Link
          to="/stats/responses"
          className="bg-white rounded-xl px-5 py-4 shadow-sm border border-gray-200 min-w-[130px] transition-all duration-200 hover:shadow-md hover:border-japhub-gray-dark/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-offset-2"
        >
          <div className="text-2xl font-bold text-japhub-black tabular-nums">{stats.totalSubmissions}</div>
          <div className="text-xs font-semibold text-japhub-gray-medium uppercase tracking-wide">Respostas</div>
        </Link>
      </div>
    </div>
  )
}
