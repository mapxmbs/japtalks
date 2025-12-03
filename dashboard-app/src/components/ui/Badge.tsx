import React from 'react'
import { LucideIcon } from 'lucide-react'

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
  // Cores por variante
  const variantColors = {
    neutral: { bg: '#3E3F40', text: '#FFFFFF' },
    success: { bg: '#059669', text: '#FFFFFF' },
    error: { bg: '#DC2626', text: '#FFFFFF' },
    info: { bg: '#2563EB', text: '#FFFFFF' },
    warning: { bg: '#F59E0B', text: '#FFFFFF' },
  }

  // Estilos de tamanho
  const sizeStyles = {
    sm: {
      container: 'px-2 py-0.5 text-xs',
      icon: 'w-3 h-3',
    },
    md: {
      container: 'px-2.5 py-0.5 text-xs',
      icon: 'w-3.5 h-3.5',
    },
    lg: {
      container: 'px-3 py-1 text-sm',
      icon: 'w-4 h-4',
    },
  }

  const colors = variantColors[variant]
  const sizeClass = sizeStyles[size]

  return (
    <span
      className={`
        inline-flex items-center gap-1
        rounded-full font-medium
        ${sizeClass.container}
        ${className}
      `}
      style={{
        backgroundColor: colors.bg,
        color: colors.text,
      }}
    >
      {Icon && <Icon className={sizeClass.icon} />}
      {children}
    </span>
  )
}


