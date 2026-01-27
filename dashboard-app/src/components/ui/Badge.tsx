import React from 'react'
import { LucideIcon } from 'lucide-react'
import { motion } from 'framer-motion'

export type BadgeVariant = 'neutral' | 'success' | 'error' | 'info' | 'warning'
export type BadgeSize = 'sm' | 'md' | 'lg'

interface BadgeProps {
  /** Variante de cor do badge */
  variant?: BadgeVariant
  /** Tamanho do badge */
  size?: BadgeSize
  /** Conteúdo do badge */
  children: React.ReactNode
  /** Ícone opcional a ser exibido */
  icon?: LucideIcon
  /** Classe CSS adicional */
  className?: string
}

/**
 * Badge - Componente de badge contextual do Design System JapHub
 * 
 * Badges contextuais para status e estados
 * - Variantes: neutral (cinza), success (verde), error (vermelho), info (azul), warning (amarelo)
 * - Tamanhos: sm, md, lg
 * 
 * @example
 * ```tsx
 * <Badge variant="success" size="md" icon={CheckCircle}>
 *   Aprovado
 * </Badge>
 * ```
 */
export const Badge: React.FC<BadgeProps> = ({
  variant = 'neutral',
  size = 'md',
  children,
  icon: Icon,
  className = '',
}) => {
  // Cores por variante com gradientes
  const variantColors = {
    neutral: { 
      bg: 'linear-gradient(135deg, #3E3F40 0%, #2A2B2C 100%)', 
      text: '#FFFFFF',
      shadow: '0 4px 6px -1px rgba(62, 63, 64, 0.3)'
    },
    success: { 
      bg: 'linear-gradient(135deg, #10B981 0%, #059669 100%)', 
      text: '#FFFFFF',
      shadow: '0 4px 6px -1px rgba(16, 185, 129, 0.4)'
    },
    error: { 
      bg: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)', 
      text: '#FFFFFF',
      shadow: '0 4px 6px -1px rgba(239, 68, 68, 0.4)'
    },
    info: { 
      bg: 'linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)', 
      text: '#FFFFFF',
      shadow: '0 4px 6px -1px rgba(59, 130, 246, 0.4)'
    },
    warning: { 
      bg: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)', 
      text: '#FFFFFF',
      shadow: '0 4px 6px -1px rgba(245, 158, 11, 0.4)'
    },
  }

  // Estilos de tamanho
  const sizeStyles = {
    sm: {
      container: 'px-2 py-0.5 text-xs',
      icon: 'w-3 h-3',
    },
    md: {
      container: 'px-2.5 py-1 text-xs',
      icon: 'w-3.5 h-3.5',
    },
    lg: {
      container: 'px-3 py-1.5 text-sm',
      icon: 'w-4 h-4',
    },
  }

  const colors = variantColors[variant]
  const sizeClass = sizeStyles[size]

  return (
    <motion.span
      className={`
        inline-flex items-center gap-1.5
        rounded-full font-bold
        relative overflow-hidden
        ${sizeClass.container}
        ${className}
      `}
      style={{
        background: colors.bg,
        color: colors.text,
        boxShadow: colors.shadow,
      }}
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2, type: "spring" }}
      whileHover={{ scale: 1.08 }}
    >
      {/* Shine effect */}
      <motion.div
        className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent"
        initial={{ x: '-100%' }}
        animate={{ x: '100%' }}
        transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
      />
      <span className="relative z-10 flex items-center gap-1.5">
        {Icon && (
          <motion.div
            initial={{ rotate: -180, scale: 0 }}
            animate={{ rotate: 0, scale: 1 }}
            transition={{ delay: 0.1, type: "spring", stiffness: 200 }}
          >
            <Icon className={sizeClass.icon} />
          </motion.div>
        )}
        {children}
      </span>
    </motion.span>
  )
}


