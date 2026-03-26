import React from 'react'
import { LucideIcon } from 'lucide-react'
import { motion } from 'framer-motion'

export type CardVariant = 'neutral' | 'success' | 'error' | 'info'

interface CardProps {
  /** Título opcional do card */
  title?: string
  /** Ícone opcional a ser exibido no header */
  icon?: LucideIcon
  /** Variante de cor do card (afeta borda no hover) */
  variant?: CardVariant
  /** Conteúdo do card */
  children: React.ReactNode
  /** Callback ao clicar no card */
  onClick?: () => void
  /** Se o card é clicável */
  clickable?: boolean
  /** Classe CSS adicional */
  className?: string
}

/**
 * Card - Componente de card base reutilizável do Design System JapHub
 * 
 * Card base com background branco e borda cinza médio
 * - Hover: sombra xl, borda contextual opcional
 * - Variantes afetam a cor da borda no hover
 * 
 * @example
 * ```tsx
 * <Card 
 *   title="Estatísticas" 
 *   icon={BarChart} 
 *   variant="info"
 *   clickable
 *   onClick={() => navigate('/stats')}
 * >
 *   <p>Conteúdo do card</p>
 * </Card>
 * ```
 */
export const Card: React.FC<CardProps> = ({
  title,
  icon: Icon,
  variant = 'neutral',
  children,
  onClick,
  clickable = false,
  className = '',
}) => {
  const shouldBeClickable = clickable || !!onClick

  // Cores de borda no hover baseadas na variante
  const hoverBorderColors = {
    neutral: '#202121',
    success: '#059669',
    error: '#DC2626',
    info: '#2563EB',
  }

  return (
    <motion.div
      onClick={onClick}
      className={`
        relative overflow-hidden
        bg-gradient-to-br from-white via-white to-gray-50/50
        rounded-2xl shadow-lg border
        transition-all duration-300
        ${shouldBeClickable ? 'cursor-pointer' : ''}
        ${className}
      `}
      style={{
        borderColor: '#E5E7EB',
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
      }}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      whileHover={shouldBeClickable ? { 
        y: -6, 
        scale: 1.01,
        boxShadow: `0 20px 25px -5px rgba(0, 0, 0, 0.15), 0 0 0 1px ${hoverBorderColors[variant]}40`,
        borderColor: hoverBorderColors[variant]
      } : {}}
      whileTap={shouldBeClickable ? { scale: 0.99 } : {}}
    >
      {/* Decorative gradient corner */}
      <div 
        className="absolute top-0 right-0 w-40 h-40 opacity-5 blur-3xl"
        style={{ background: `linear-gradient(135deg, ${hoverBorderColors[variant]} 0%, transparent 100%)` }}
      />
      
      {/* Header (se houver título ou ícone) */}
      {(title || Icon) && (
        <div className="relative flex items-center gap-3 px-6 py-5 border-b bg-gradient-to-r from-transparent to-gray-50/30" style={{ borderColor: '#E5E7EB' }}>
          {Icon && (
            <motion.div 
              className="flex-shrink-0 p-2 rounded-lg bg-gradient-to-br from-gray-100 to-gray-50"
              whileHover={{ scale: 1.1, rotate: 5 }}
              transition={{ duration: 0.2 }}
            >
              <Icon className="w-5 h-5" style={{ color: '#4B5563' }} />
            </motion.div>
          )}
          {title && (
            <h3 className="text-base font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
              {title}
            </h3>
          )}
        </div>
      )}

      {/* Content */}
      <div className="p-6">
        {children}
      </div>
    </motion.div>
  )
}


