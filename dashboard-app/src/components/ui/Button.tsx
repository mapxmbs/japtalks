import React from 'react'
import { LucideIcon, Loader2 } from 'lucide-react'
import clsx from 'clsx'

export type ButtonVariant = 'primary' | 'success' | 'error' | 'info' | 'outline' | 'ghost'
export type ButtonSize = 'sm' | 'md' | 'lg'

interface ButtonProps {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  disabled?: boolean
  icon?: LucideIcon
  iconPosition?: 'left' | 'right'
  children: React.ReactNode
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void
  type?: 'button' | 'submit' | 'reset'
  className?: string
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-japhub-gray-dark text-white hover:bg-japhub-gray-dark/90 shadow-sm',
  success:
    'bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm',
  error:
    'bg-red-600 text-white hover:bg-red-700 shadow-sm',
  info:
    'bg-blue-600 text-white hover:bg-blue-700 shadow-sm',
  outline:
    'bg-white text-zinc-900 border border-zinc-200 hover:bg-zinc-50 shadow-sm',
  ghost:
    'bg-transparent text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900',
}

const sizeStyles: Record<ButtonSize, { container: string; icon: string }> = {
  sm: { container: 'px-3 py-1.5 text-sm', icon: 'w-3.5 h-3.5' },
  md: { container: 'px-4 py-2.5 text-sm', icon: 'w-4 h-4' },
  lg: { container: 'px-6 py-3 text-base', icon: 'w-5 h-5' },
}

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
  const isDisabled = disabled || loading
  const ss = sizeStyles[size]
  const radiusClass = variant === 'ghost' ? 'rounded-lg' : 'rounded-xl'

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={isDisabled}
      className={clsx(
        'inline-flex items-center justify-center gap-2 font-medium transition-colors duration-200',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1',
        'active:scale-[0.98]',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        radiusClass,
        variantClasses[variant],
        ss.container,
        className,
      )}
    >
      {loading && <Loader2 className={clsx(ss.icon, 'animate-spin')} />}
      {!loading && Icon && iconPosition === 'left' && <Icon className={ss.icon} />}
      {children}
      {!loading && Icon && iconPosition === 'right' && <Icon className={ss.icon} />}
    </button>
  )
}
