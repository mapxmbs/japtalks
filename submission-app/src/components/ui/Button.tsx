import React from 'react'
import { Loader2 } from 'lucide-react'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'outline' | 'outline-primary' | 'ghost' | 'gradient'
  size?: 'sm' | 'md' | 'lg' | 'xl'
  isLoading?: boolean
  children: React.ReactNode
  fullWidth?: boolean
  icon?: React.ReactNode
  iconPosition?: 'left' | 'right'
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  children,
  className = '',
  disabled,
  fullWidth = false,
  icon,
  iconPosition = 'left',
  ...props
}) => {
  const baseClasses =
    'inline-flex items-center justify-center rounded-lg font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 disabled:pointer-events-none shadow-sm active:scale-95'
  
  const variantClasses = {
    primary: 'bg-primary-600 text-white hover:bg-primary-700 hover:shadow-md active:bg-primary-800',
    secondary: 'bg-neutral-200 text-japhub-text hover:bg-neutral-300 hover:shadow-md active:bg-neutral-400',
    success: 'bg-success-600 text-white hover:bg-success-700 hover:shadow-md active:bg-success-800',
    danger: 'bg-danger-600 text-white hover:bg-danger-700 hover:shadow-md active:bg-danger-800',
    warning: 'bg-warning-600 text-white hover:bg-warning-700 hover:shadow-md active:bg-warning-800',
    info: 'bg-info-600 text-white hover:bg-info-700 hover:shadow-md active:bg-info-800',
    outline: 'border-2 border-neutral-300 bg-transparent text-neutral-700 hover:bg-neutral-50 hover:border-neutral-400 active:bg-neutral-100 shadow-none',
    'outline-primary': 'border-2 border-primary-600 bg-transparent text-primary-600 hover:bg-primary-50 hover:border-primary-700 active:bg-primary-100 shadow-none',
    ghost: 'bg-transparent text-neutral-700 hover:bg-neutral-100 active:bg-neutral-200 shadow-none',
    gradient: 'bg-gradient-primary text-white hover:shadow-lg hover:shadow-primary-500/30'
  }
  
  const sizeClasses = {
    sm: 'px-3 py-1.5 text-sm font-medium gap-1.5',
    md: 'px-4 py-2 text-base font-medium gap-2',
    lg: 'px-6 py-3 text-base font-medium gap-2',
    xl: 'px-8 py-4 text-base font-medium gap-3',
  }

  const widthClass = fullWidth ? 'w-full' : ''

  const classes = `${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${widthClass} ${className}`

  const iconSize = size === 'sm' ? 'w-3 h-3' : size === 'lg' || size === 'xl' ? 'w-5 h-5' : 'w-4 h-4'

  return (
    <button
      className={classes}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <>
          <Loader2 className={`${iconSize} animate-spin`} />
          <span>Carregando...</span>
        </>
      ) : (
        <>
          {icon && iconPosition === 'left' && (
            <span className={`flex items-center ${iconSize}`}>{icon}</span>
          )}
          {children}
          {icon && iconPosition === 'right' && (
            <span className={`flex items-center ${iconSize}`}>{icon}</span>
          )}
        </>
      )}
    </button>
  )
}

// Grupo de botões
interface ButtonGroupProps {
  children: React.ReactNode
  orientation?: 'horizontal' | 'vertical'
  className?: string
}

export const ButtonGroup: React.FC<ButtonGroupProps> = ({
  children,
  orientation = 'horizontal',
  className = ''
}) => {
  const baseClasses = 'inline-flex rounded-lg shadow-sm'
  const orientationClasses = orientation === 'horizontal' 
    ? 'flex-row divide-x divide-neutral-200' 
    : 'flex-col divide-y divide-neutral-200'

  return (
    <div className={`${baseClasses} ${orientationClasses} ${className}`}>
      {children}
    </div>
  )
}

export default Button

