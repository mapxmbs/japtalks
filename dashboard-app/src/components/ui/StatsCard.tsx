import React from 'react'
import { LucideIcon } from 'lucide-react'

export type StatsCardVariant = 'neutral' | 'success' | 'error' | 'info'

interface StatsCardProps {
  /** Ícone a ser exibido no card */
  icon: LucideIcon
  /** Label descritivo da estatística */
  label: string
  /** Valor numérico ou string da estatística */
  value: string | number
  /** Variante de cor do card (95% neutro, 5% contextual) */
  variant?: StatsCardVariant
  /** Classe CSS adicional */
  className?: string
}

/**
 * StatsCard - Componente de card de estatísticas do Design System JapHub
 * 
 * Segue a identidade visual híbrida: 95% tons de cinza + 5% acentos contextuais
 * 
 * @example
 * ```tsx
 * <StatsCard
 *   icon={FileText}
 *   label="Total de Formulários"
 *   value={42}
 *   variant="neutral"
 * />
 * ```
 */
export const StatsCard: React.FC<StatsCardProps> = ({
  icon: Icon,
  label,
  value,
  variant = 'neutral',
  className = '',
}) => {
  // Cores baseadas na variante
  const variantStyles = {
    neutral: {
      iconBg: '#3E3F40',
      labelColor: '#827F7F',
      valueColor: '#000000',
    },
    success: {
      iconBg: '#059669',
      labelColor: '#827F7F',
      valueColor: '#000000',
    },
    error: {
      iconBg: '#DC2626',
      labelColor: '#827F7F',
      valueColor: '#000000',
    },
    info: {
      iconBg: '#2563EB',
      labelColor: '#827F7F',
      valueColor: '#000000',
    },
  }

  const styles = variantStyles[variant]

  return (
    <div
      className={`
        rounded-lg shadow-md p-6 
        border bg-white
        hover:shadow-lg 
        transition-all duration-200
        ${className}
      `}
      style={{ borderColor: '#827F7F30' }}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center">
          {/* Ícone */}
          <div
            className="flex-shrink-0 rounded-lg p-3 shadow-md"
            style={{ backgroundColor: styles.iconBg }}
          >
            <Icon className="h-7 w-7 text-white" />
          </div>

          {/* Conteúdo */}
          <div className="ml-4">
            <p className="text-sm font-medium" style={{ color: styles.labelColor }}>
              {label}
            </p>
            <p className="text-3xl font-bold" style={{ color: styles.valueColor }}>
              {value}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}


