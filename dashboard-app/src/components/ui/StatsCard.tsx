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
      iconBg: 'linear-gradient(135deg, #3E3F40 0%, #2A2B2C 100%)',
      iconGlow: 'rgba(62, 63, 64, 0.3)',
      accent: 'text-japhub-gray-dark',
      bg: 'linear-gradient(135deg, #F9FAFB 0%, #F3F4F6 100%)',
      border: 'linear-gradient(135deg, #E5E7EB 0%, #D1D5DB 100%)',
      borderColor: '#E5E7EB',
    },
    success: {
      iconBg: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
      iconGlow: 'rgba(16, 185, 129, 0.4)',
      accent: 'text-emerald-600',
      bg: 'linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 100%)',
      border: 'linear-gradient(135deg, #A7F3D0 0%, #6EE7B7 100%)',
      borderColor: '#A7F3D0',
    },
    error: {
      iconBg: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)',
      iconGlow: 'rgba(239, 68, 68, 0.4)',
      accent: 'text-red-600',
      bg: 'linear-gradient(135deg, #FEF2F2 0%, #FEE2E2 100%)',
      border: 'linear-gradient(135deg, #FECACA 0%, #FCA5A5 100%)',
      borderColor: '#FECACA',
    },
    info: {
      iconBg: 'linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)',
      iconGlow: 'rgba(59, 130, 246, 0.4)',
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
        group relative overflow-hidden rounded-3xl bg-white border
        shadow-lg
        ${className}
      `}
      style={{
        borderColor: config.borderColor,
        background: 'linear-gradient(135deg, #FFFFFF 0%, #FAFBFC 100%)',
      }}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ 
        duration: 0.4, 
        delay: index * 0.1,
        type: "spring",
        stiffness: 100
      }}
      whileHover={{ 
        y: -12, 
        scale: 1.03,
        boxShadow: `0 25px 50px -12px rgba(0, 0, 0, 0.15), 0 0 0 1px ${config.borderColor}40`
      }}
    >
      {/* Gradient overlay on hover */}
      <motion.div 
        className="absolute inset-0 opacity-0"
        style={{ background: config.bg }}
        whileHover={{ opacity: 0.4 }}
        transition={{ duration: 0.3 }}
      />
      
      {/* Decorative corner accent */}
      <div 
        className="absolute top-0 right-0 w-32 h-32 opacity-5 blur-3xl"
        style={{ background: config.iconBg }}
      />
      
      <div className="relative p-7">
        {/* Header */}
        <div className="flex items-start justify-between mb-5">
          <motion.div 
            className="w-16 h-16 rounded-2xl flex items-center justify-center shadow-xl relative overflow-hidden"
            style={{ 
              background: config.iconBg,
              boxShadow: `0 10px 25px -5px ${config.iconGlow}, 0 0 20px -5px ${config.iconGlow}`
            }}
            whileHover={{ scale: 1.15, rotate: 5 }}
            transition={{ type: "spring", stiffness: 300 }}
          >
            {/* Shine effect */}
            <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent" />
            <Icon className="w-8 h-8 text-white relative z-10 drop-shadow-lg" />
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
          className="mb-3"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 + index * 0.1 }}
        >
          <p className="text-5xl font-black text-japhub-black mb-1 tracking-tight bg-gradient-to-br from-gray-900 to-gray-700 bg-clip-text text-transparent">
            {value.toLocaleString('pt-BR')}
          </p>
        </motion.div>
        
        {/* Label */}
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-japhub-gray-medium uppercase tracking-wide">
            {label}
          </p>
          <motion.div
            initial={{ opacity: 0, x: -5 }}
            whileHover={{ opacity: 1, x: 5, scale: 1.1 }}
            transition={{ duration: 0.2 }}
            className={config.accent}
          >
            <ArrowUpRight className="w-5 h-5" />
          </motion.div>
        </div>
      </div>
    </motion.div>
  )
}
