import React from 'react'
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

/**
 * QuickStats - Grid de estatísticas rápidas usando StatsCard do Design System
 * Refatorado para usar a nova paleta de cores JapHub
 */
export const QuickStats: React.FC<QuickStatsProps> = ({ stats }) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 md:gap-6 mb-6 md:mb-8">
      <StatsCard
        icon={FileText}
        label="Total de Formulários"
        value={stats.totalForms}
        variant="neutral"
      />
      
      <StatsCard
        icon={BarChart3}
        label="Total de Respostas"
        value={stats.totalSubmissions}
        variant="success"
      />
      
      <StatsCard
        icon={TrendingUp}
        label="Respostas Hoje"
        value={stats.responsesToday}
        variant="info"
      />
      
      <StatsCard
        icon={Clock}
        label="Pendentes"
        value={stats.pendingReviews}
        variant="neutral"
      />
    </div>
  )
}
