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
  const variantConfig = {
    neutral: {
      iconBg: '#3E3F40',
      accent: 'text-japhub-gray-dark',
      bg: 'linear-gradient(135deg, #F9FAFB 0%, #F3F4F6 100%)',
      border: 'linear-gradient(135deg, #E5E7EB 0%, #D1D5DB 100%)',
      borderColor: '#E5E7EB',
    },
    success: {
      iconBg: '#059669',
      accent: 'text-emerald-600',
      bg: 'linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 100%)',
      border: 'linear-gradient(135deg, #A7F3D0 0%, #6EE7B7 100%)',
      borderColor: '#A7F3D0',
    },
    error: {
      iconBg: '#DC2626',
      accent: 'text-red-600',
      bg: 'linear-gradient(135deg, #FEF2F2 0%, #FEE2E2 100%)',
      border: 'linear-gradient(135deg, #FECACA 0%, #FCA5A5 100%)',
      borderColor: '#FECACA',
    },
    info: {
      iconBg: '#2563EB',
      accent: 'text-japhub-gray-dark',
      bg: 'linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)',
      border: 'linear-gradient(135deg, #BFDBFE 0%, #93C5FD 100%)',
      borderColor: '#BFDBFE',
    },
  }

  const config = variantConfig[variant]

  return (
    <motion.div
      className={`
        group relative overflow-hidden rounded-2xl bg-white border border-gray-200 shadow-sm
        transition-shadow duration-300
        ${className}
      `}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ 
        duration: 0.4, 
        delay: index * 0.1,
        type: "spring",
        stiffness: 100
      }}
      whileHover={{ 
        y: -6, 
        scale: 1.02,
        boxShadow: `0 20px 40px -12px rgba(0, 0, 0, 0.12), 0 0 0 1px ${config.borderColor}40`
      }}
    >
      {/* Gradient overlay on hover */}
      <motion.div 
        className="absolute inset-0 opacity-0 z-[1]"
        style={{ background: config.bg }}
        whileHover={{ opacity: 0.4 }}
        transition={{ duration: 0.3 }}
      />
      
      {/* Decorative corner accent */}
      <div 
        className="absolute top-0 right-0 w-32 h-32 opacity-5 blur-3xl z-[1] rounded-full"
        style={{ background: config.iconBg }}
      />
      
      <div className="relative z-10 p-5">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <motion.div 
            className="w-10 h-10 rounded-xl flex items-center justify-center relative"
            style={{ background: config.iconBg }}
            whileHover={{ scale: 1.05 }}
            transition={{ type: "spring", stiffness: 300 }}
          >
            <Icon className="w-5 h-5 text-white relative z-10" strokeWidth={2} />
          </motion.div>
          
          {trend && trendValue && (
            <motion.div 
              className={`
                flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold
                backdrop-blur-sm
                ${trend === 'up' 
                  ? 'bg-gradient-to-r from-emerald-100 to-green-100 text-emerald-700 border border-emerald-200/50 shadow-sm' 
                  : 'bg-gradient-to-r from-red-100 to-rose-100 text-red-700 border border-red-200/50 shadow-sm'
                }
              `}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 + index * 0.1, type: "spring" }}
              whileHover={{ scale: 1.05 }}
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

        {/* Value */}
        <motion.div 
          className="mb-2"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 + index * 0.1 }}
        >
          <p className="text-3xl font-bold text-japhub-black tracking-tight">
            {value.toLocaleString('pt-BR')}
          </p>
        </motion.div>
        
        {/* Label */}
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold text-japhub-gray-medium uppercase tracking-wide">
            {label}
          </p>
          <motion.div
            initial={{ opacity: 0, x: -5 }}
            whileHover={{ opacity: 1, x: 5, scale: 1.1 }}
            transition={{ duration: 0.2 }}
            className={config.accent}
          >
            <ArrowUpRight className="w-4 h-4" strokeWidth={2} />
          </motion.div>
        </div>
      </div>
    </motion.div>
  )
}
