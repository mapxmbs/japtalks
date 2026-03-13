import React from 'react'
import { LucideIcon, TrendingUp, TrendingDown, ArrowUpRight } from 'lucide-react'
import { motion } from 'framer-motion'

export type StatsCardVariant = 'neutral' | 'success' | 'error' | 'info'

interface StatsCardProps {
  icon: LucideIcon
  label: string
  value: string | number
  variant?: StatsCardVariant
  className?: string
  trend?: 'up' | 'down' | null
  trendValue?: string
  index?: number
}

export const StatsCard: React.FC<StatsCardProps> = ({
  icon: Icon,
  label,
  value,
  variant = 'neutral',
  className = '',
  trend,
  trendValue,
  index = 0,
}) => {
  /* Design system Japurá: 95% grayscale, ícones sólidos sem gradiente */
  const variantConfig = {
    neutral: {
      iconBg: 'bg-japhub-gray-dark',
      iconColor: 'text-white',
      accent: 'text-japhub-gray-dark',
      cornerHex: '#3E3F40',
    },
    success: {
      iconBg: 'bg-japhub-gray-dark',
      iconColor: 'text-white',
      accent: 'text-japhub-gray-dark',
      cornerHex: '#3E3F40',
    },
    error: {
      iconBg: 'bg-accent-error',
      iconColor: 'text-white',
      accent: 'text-accent-error',
      cornerHex: '#DC2626',
    },
    info: {
      iconBg: 'bg-japhub-gray-dark',
      iconColor: 'text-white',
      accent: 'text-japhub-gray-dark',
      cornerHex: '#3E3F40',
    },
  }

  const config = variantConfig[variant]

  return (
    <motion.div
      className={`
        group relative overflow-hidden rounded-xl bg-white border border-gray-200 shadow-sm
        transition-shadow duration-200
        hover:shadow-md
        ${className}
      `}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: index * 0.05, ease: [0.4, 0, 0.2, 1] }}
      whileHover={{ y: -2, transition: { duration: 0.2 } }}
    >
      {/* Decorative corner — design system 95% grayscale, sutil */}
      <div
        className="absolute top-0 right-0 w-24 h-24 opacity-[0.04] blur-2xl z-0 rounded-full"
        style={{ background: config.cornerHex }}
      />

      <div className="relative z-10 p-5">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div
            className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${config.iconBg} ${config.iconColor}`}
          >
            <Icon className="w-5 h-5" strokeWidth={2} stroke="currentColor" />
          </div>

          {trend && trendValue && (
            <motion.div
              className={`
                flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border
                ${trend === 'up'
                  ? 'bg-success-50 text-success-700 border-success-200'
                  : 'bg-danger-50 text-danger-600 border-danger-200'
                }
              `}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 + index * 0.1, type: 'spring' }}
            >
              {trend === 'up' ? (
                <TrendingUp className="w-3.5 h-3.5" />
              ) : (
                <TrendingDown className="w-3.5 h-3.5" />
              )}
              <span>{trendValue}</span>
            </motion.div>
          )}
        </div>

        <div className="mb-2">
          <p className="text-display-sm text-japhub-black font-bold tracking-tight tabular-nums leading-tight">
            {typeof value === 'number' ? value.toLocaleString('pt-BR') : value}
          </p>
        </div>
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold text-japhub-gray-medium uppercase tracking-wide">
            {label}
          </p>
          <span className={config.accent}>
            <ArrowUpRight className="w-4 h-4" strokeWidth={2} />
          </span>
        </div>
      </div>
    </motion.div>
  )
}
