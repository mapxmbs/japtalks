import React from 'react'
import { LucideIcon, TrendingUp, TrendingDown, ArrowUpRight } from 'lucide-react'

export type StatsCardVariant = 'neutral' | 'success' | 'error' | 'info'

interface StatsCardProps {
  icon: LucideIcon
  label: string
  value: string | number
  variant?: StatsCardVariant
  className?: string
  trend?: 'up' | 'down' | null
  trendValue?: string
}

export const StatsCard: React.FC<StatsCardProps> = ({
  icon: Icon,
  label,
  value,
  variant = 'neutral',
  className = '',
  trend,
  trendValue,
}) => {
  const variantConfig = {
    neutral: {
      iconBg: 'bg-japhub-gray-dark',
      accent: 'text-japhub-gray-dark',
      bg: 'bg-gray-50',
      border: 'border-gray-200',
    },
    success: {
      iconBg: 'bg-accent-success',
      accent: 'text-accent-success',
      bg: 'bg-green-50',
      border: 'border-green-200',
    },
    error: {
      iconBg: 'bg-accent-error',
      accent: 'text-accent-error',
      bg: 'bg-red-50',
      border: 'border-red-200',
    },
    info: {
      iconBg: 'bg-accent-info',
      accent: 'text-accent-info',
      bg: 'bg-blue-50',
      border: 'border-blue-200',
    },
  }

  const config = variantConfig[variant]

  return (
    <div
      className={`
        group relative overflow-hidden rounded-2xl bg-white border-2 ${config.border}
        shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1
        ${className}
      `}
    >
      {/* Subtle overlay on hover */}
      <div className="absolute inset-0 bg-gray-50 opacity-0 group-hover:opacity-30 transition-opacity duration-300" />
      
      <div className="relative p-6">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className={`w-14 h-14 rounded-xl ${config.iconBg} flex items-center justify-center shadow-md group-hover:scale-110 transition-transform duration-300`}>
            <Icon className="w-7 h-7 text-white" />
          </div>
          
          {trend && trendValue && (
            <div className={`
              flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold
              ${trend === 'up' 
                ? 'bg-green-100 text-green-700 border border-green-200' 
                : 'bg-red-100 text-red-700 border border-red-200'
              }
            `}>
              {trend === 'up' ? (
                <TrendingUp className="w-3.5 h-3.5" />
              ) : (
                <TrendingDown className="w-3.5 h-3.5" />
              )}
              <span>{trendValue}</span>
            </div>
          )}
        </div>

        {/* Value */}
        <div className="mb-2">
          <p className="text-4xl font-extrabold text-gray-900 mb-1">
            {value.toLocaleString('pt-BR')}
          </p>
        </div>
        
        {/* Label */}
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-gray-600">
            {label}
          </p>
          <ArrowUpRight className={`w-4 h-4 ${config.accent} opacity-0 group-hover:opacity-100 transition-opacity`} />
        </div>
      </div>
    </div>
  )
}
