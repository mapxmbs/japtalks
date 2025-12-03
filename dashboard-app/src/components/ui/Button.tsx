import React from 'react'
import { LucideIcon, Loader2 } from 'lucide-react'

export type ButtonVariant = 'primary' | 'success' | 'error' | 'info' | 'outline' | 'ghost'
export type ButtonSize = 'sm' | 'md' | 'lg'

interface ButtonProps {
  /** Variante de estilo do botão */
  variant?: ButtonVariant
  /** Tamanho do botão */
  size?: ButtonSize
  /** Se o botão está em estado de loading */
  loading?: boolean
  /** Se o botão está desabilitado */
  disabled?: boolean
  /** Ícone opcional a ser exibido */
  icon?: LucideIcon
  /** Posição do ícone */
  iconPosition?: 'left' | 'right'
  /** Conteúdo do botão */
  children: React.ReactNode
  /** Callback ao clicar */
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void
  /** Tipo do botão HTML */
  type?: 'button' | 'submit' | 'reset'
  /** Classe CSS adicional */
  className?: string
}

/**
 * Button - Componente de botão contextual do Design System JapHub
 * 
 * Botões seguindo a identidade visual JapHub
 * - Variantes: primary (cinza escuro), success (verde), error (vermelho), info (azul), outline, ghost
 * - Estados: hover, focus, loading, disabled
 * 
 * @example
 * ```tsx
 * <Button variant="success" icon={Check} loading={isSubmitting}>
 *   Aprovar
 * </Button>
 * ```
 */
export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon: Icon,
  iconPosition = 'left',
  children,
  onClick,
  type = 'button',
  className = '',
}) => {
  // Cores por variante
  const variantColors = {
    primary: {
      bg: '#3E3F40',
      text: '#FFFFFF',
      hoverBg: '#000000',
      focusRing: '#3E3F40',
    },
    success: {
      bg: '#059669',
      text: '#FFFFFF',
      hoverBg: '#047857',
      focusRing: '#059669',
    },
    error: {
      bg: '#DC2626',
      text: '#FFFFFF',
      hoverBg: '#B91C1C',
      focusRing: '#DC2626',
    },
    info: {
      bg: '#2563EB',
      text: '#FFFFFF',
      hoverBg: '#1D4ED8',
      focusRing: '#2563EB',
    },
    outline: {
      bg: 'transparent',
      text: '#000000',
      hoverBg: '#F0EFEE',
      border: '#827F7F',
      focusRing: '#827F7F',
    },
    ghost: {
      bg: 'transparent',
      text: '#000000',
      hoverBg: '#F0EFEE',
      focusRing: '#F0EFEE',
    },
  }

  // Estilos de tamanho
  const sizeStyles = {
    sm: {
      container: 'px-3 py-1.5 text-xs',
      icon: 'w-3.5 h-3.5',
    },
    md: {
      container: 'px-4 py-2 text-sm',
      icon: 'w-4 h-4',
    },
    lg: {
      container: 'px-6 py-3 text-base',
      icon: 'w-5 h-5',
    },
  }

  const colors = variantColors[variant]
  const isDisabled = disabled || loading

  const buttonStyle: React.CSSProperties = {
    backgroundColor: colors.bg,
    color: colors.text,
    ...(variant === 'outline' && { borderColor: colors.border, borderWidth: '2px' }),
  }

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={isDisabled}
      className={`
        inline-flex items-center justify-center gap-2
        rounded-lg font-medium
        transition-all duration-200
        focus:outline-none focus:ring-2 focus:ring-offset-2
        disabled:opacity-50 disabled:cursor-not-allowed
        ${variant === 'outline' ? 'border-2' : ''}
        ${sizeStyles[size].container}
        ${className}
      `}
      style={buttonStyle}
      onMouseEnter={(e) => {
        if (!isDisabled) {
          e.currentTarget.style.backgroundColor = colors.hoverBg
        }
      }}
      onMouseLeave={(e) => {
        if (!isDisabled) {
          e.currentTarget.style.backgroundColor = colors.bg
        }
      }}
    >
      {loading && <Loader2 className={`${sizeStyles[size].icon} animate-spin`} />}
      {!loading && Icon && iconPosition === 'left' && (
        <Icon className={sizeStyles[size].icon} />
      )}
      {children}
      {!loading && Icon && iconPosition === 'right' && (
        <Icon className={sizeStyles[size].icon} />
      )}
    </button>
  )
}


