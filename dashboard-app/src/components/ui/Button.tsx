import React from 'react'
import { LucideIcon, Loader2 } from 'lucide-react'
import { motion } from 'framer-motion'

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
  // Cores por variante com gradientes
  const variantColors = {
    primary: {
      bg: 'linear-gradient(135deg, #3E3F40 0%, #2A2B2C 100%)',
      hoverBg: 'linear-gradient(135deg, #1F2937 0%, #111827 100%)',
      text: '#FFFFFF',
      shadow: '0 10px 25px -5px rgba(62, 63, 64, 0.3)',
      focusRing: '#3E3F40',
    },
    success: {
      bg: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
      hoverBg: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
      text: '#FFFFFF',
      shadow: '0 10px 25px -5px rgba(16, 185, 129, 0.4)',
      focusRing: '#10B981',
    },
    error: {
      bg: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)',
      hoverBg: 'linear-gradient(135deg, #DC2626 0%, #B91C1C 100%)',
      text: '#FFFFFF',
      shadow: '0 10px 25px -5px rgba(239, 68, 68, 0.4)',
      focusRing: '#EF4444',
    },
    info: {
      bg: 'linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)',
      hoverBg: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
      text: '#FFFFFF',
      shadow: '0 10px 25px -5px rgba(59, 130, 246, 0.4)',
      focusRing: '#3B82F6',
    },
    outline: {
      bg: 'transparent',
      hoverBg: 'linear-gradient(135deg, #F9FAFB 0%, #F3F4F6 100%)',
      text: '#1F2937',
      border: '#D1D5DB',
      hoverBorder: '#9CA3AF',
      shadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
      focusRing: '#9CA3AF',
    },
    ghost: {
      bg: 'transparent',
      hoverBg: 'linear-gradient(135deg, #F9FAFB 0%, #F3F4F6 100%)',
      text: '#1F2937',
      shadow: '0 2px 4px -1px rgba(0, 0, 0, 0.05)',
      focusRing: '#F3F4F6',
    },
  }

  // Estilos de tamanho
  const sizeStyles = {
    sm: {
      container: 'px-3 py-1.5 text-xs',
      icon: 'w-3.5 h-3.5',
    },
    md: {
      container: 'px-4 py-2.5 text-sm',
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
    background: colors.bg,
    color: colors.text,
    boxShadow: colors.shadow,
    ...(variant === 'outline' && { 
      borderColor: (colors as any).border || '', 
      borderWidth: '2px',
      background: colors.bg 
    }),
  }

  return (
    <motion.button
      type={type}
      onClick={onClick}
      disabled={isDisabled}
      className={`
        inline-flex items-center justify-center gap-2
        rounded-xl font-bold
        transition-all duration-300
        focus:outline-none focus:ring-2 focus:ring-offset-2
        disabled:opacity-50 disabled:cursor-not-allowed
        relative overflow-hidden
        ${variant === 'outline' ? 'border-2' : ''}
        ${sizeStyles[size].container}
        ${className}
      `}
      style={buttonStyle}
      whileHover={!isDisabled ? { 
        scale: 1.03,
        background: colors.hoverBg,
        boxShadow: variant !== 'ghost' ? colors.shadow : undefined,
      } : {}}
      whileTap={!isDisabled ? { scale: 0.97 } : {}}
      transition={{ duration: 0.2 }}
    >
      {/* Shine effect on hover */}
      {variant !== 'outline' && variant !== 'ghost' && (
        <motion.div
          className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
          initial={{ x: '-100%' }}
          whileHover={{ x: '100%' }}
          transition={{ duration: 0.6 }}
        />
      )}
      <span className="relative z-10 flex items-center gap-2">
        {loading && (
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          >
            <Loader2 className={sizeStyles[size].icon} />
          </motion.div>
        )}
        {!loading && Icon && iconPosition === 'left' && (
          <Icon className={sizeStyles[size].icon} />
        )}
        {children}
        {!loading && Icon && iconPosition === 'right' && (
          <Icon className={sizeStyles[size].icon} />
        )}
      </span>
    </motion.button>
  )
}


