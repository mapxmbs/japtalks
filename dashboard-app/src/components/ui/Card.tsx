import React from 'react'
import { LucideIcon } from 'lucide-react'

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
    neutral: '#3E3F40',
    success: '#059669',
    error: '#DC2626',
    info: '#2563EB',
  }

  return (
    <div
      onClick={onClick}
      className={`
        bg-white rounded-lg shadow-md
        border-2
        transition-all duration-200
        ${shouldBeClickable ? 'cursor-pointer hover:shadow-xl' : ''}
        ${className}
      `}
      style={{ borderColor: 'transparent' }}
      onMouseEnter={(e) => {
        if (shouldBeClickable) {
          e.currentTarget.style.borderColor = hoverBorderColors[variant]
        }
      }}
      onMouseLeave={(e) => {
        if (shouldBeClickable) {
          e.currentTarget.style.borderColor = 'transparent'
        }
      }}
    >
      {/* Header (se houver título ou ícone) */}
      {(title || Icon) && (
        <div className="flex items-center gap-3 px-6 py-4 border-b" style={{ borderColor: '#827F7F20' }}>
          {Icon && (
            <div className="flex-shrink-0">
              <Icon className="w-5 h-5" style={{ color: '#827F7F' }} />
            </div>
          )}
          {title && (
            <h3 className="text-lg font-semibold" style={{ color: '#000000' }}>
              {title}
            </h3>
          )}
        </div>
      )}

      {/* Content */}
      <div className="p-6">
        {children}
      </div>
    </div>
  )
}


