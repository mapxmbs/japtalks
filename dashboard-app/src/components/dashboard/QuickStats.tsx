import React from 'react'
import { Link } from 'react-router-dom'
import { FileText, BarChart3, TrendingUp, Clock } from 'lucide-react'
import { StatsCard } from '../ui/StatsCard'

interface QuickStatsProps {
  stats: {
    totalForms: number
    totalSubmissions: number
    responsesToday: number
    pendingReviews: number
    approvedRecent: number
    newToday: number
  }
}

export const QuickStats: React.FC<QuickStatsProps> = ({ stats }) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <Link to="/stats/forms" className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-offset-2 rounded-xl">
        <StatsCard
          icon={FileText}
          label="Total de Formulários"
          value={stats.totalForms}
          variant="neutral"
        />
      </Link>
      <Link to="/stats/responses" className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-offset-2 rounded-xl">
        <StatsCard
          icon={BarChart3}
          label="Total de Respostas"
          value={stats.totalSubmissions}
          variant="neutral"
        />
      </Link>
      <Link to="/stats/today" className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-offset-2 rounded-xl">
        <StatsCard
          icon={TrendingUp}
          label="Respostas Hoje"
          value={stats.responsesToday}
          variant="neutral"
        />
      </Link>
      <Link to="/stats/pending" className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-offset-2 rounded-xl">
        <StatsCard
          icon={Clock}
          label="Pendentes"
          value={stats.pendingReviews}
          variant="neutral"
        />
      </Link>
    </div>
  )
}
