import React from 'react'
import { X } from 'lucide-react'

export type BadgeVariant = 
  | 'primary' 
  | 'success' 
  | 'warning' 
  | 'danger' 
  | 'info' 
  | 'neutral'

export type BadgeSize = 'sm' | 'md' | 'lg'

interface BadgeProps {
  children: React.ReactNode
  variant?: BadgeVariant
  size?: BadgeSize
  solid?: boolean
  removable?: boolean
  onRemove?: () => void
  className?: string
  icon?: React.ReactNode
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'neutral',
  size = 'md',
  solid = false,
  removable = false,
  onRemove,
  className = '',
  icon
}) => {
  const baseClasses = 'inline-flex items-center gap-1.5 rounded-full font-semibold transition-all duration-200'
  
  const sizeClasses = {
    sm: 'px-2 py-0.5 text-sm',
    md: 'px-2.5 py-0.5 text-sm',
    lg: 'px-3 py-1 text-base',
  }
  
  const variantClasses = solid
    ? {
        primary: 'bg-primary-600 text-white hover:bg-primary-700',
        success: 'bg-success-600 text-white hover:bg-success-700',
        warning: 'bg-warning-600 text-white hover:bg-warning-700',
        danger: 'bg-danger-600 text-white hover:bg-danger-700',
        info: 'bg-info-600 text-white hover:bg-info-700',
        neutral: 'bg-neutral-600 text-white hover:bg-neutral-700'
      }
    : {
        primary: 'bg-primary-100 text-primary-700 ring-1 ring-inset ring-primary-700/10 hover:bg-primary-200',
        success: 'bg-success-100 text-success-700 ring-1 ring-inset ring-success-700/10 hover:bg-success-200',
        warning: 'bg-warning-100 text-warning-700 ring-1 ring-inset ring-warning-700/10 hover:bg-warning-200',
        danger: 'bg-danger-100 text-danger-700 ring-1 ring-inset ring-danger-700/10 hover:bg-danger-200',
        info: 'bg-info-100 text-info-700 ring-1 ring-inset ring-info-700/10 hover:bg-info-200',
        neutral: 'bg-neutral-100 text-neutral-700 ring-1 ring-inset ring-neutral-700/10 hover:bg-neutral-200'
      }

  const classes = `${baseClasses} ${sizeClasses[size]} ${variantClasses[variant]} ${className}`

  return (
    <span className={classes}>
      {icon && <span className="flex items-center">{icon}</span>}
      <span>{children}</span>
      {removable && (
        <button
          onClick={onRemove}
          className="flex items-center hover:opacity-70 transition-opacity focus:outline-none"
          aria-label="Remover badge"
        >
          <X className="w-3 h-3" />
        </button>
      )}
    </span>
  )
}

// Badge com dot indicator
interface BadgeDotProps extends Omit<BadgeProps, 'icon'> {
  pulse?: boolean
}

export const BadgeDot: React.FC<BadgeDotProps> = ({
  children,
  variant = 'neutral',
  pulse = false,
  ...props
}) => {
  const dotColors = {
    primary: 'bg-primary-600',
    success: 'bg-success-600',
    warning: 'bg-warning-600',
    danger: 'bg-danger-600',
    info: 'bg-info-600',
    neutral: 'bg-neutral-600'
  }

  const dot = (
    <span className="flex items-center">
      <span 
        className={`w-1.5 h-1.5 rounded-full ${dotColors[variant]} ${pulse ? 'animate-pulse' : ''}`}
      />
    </span>
  )

  return <Badge {...props} variant={variant} icon={dot}>{children}</Badge>
}

// Badge com contador
interface BadgeCountProps extends Omit<BadgeProps, 'children'> {
  count: number
  max?: number
  showZero?: boolean
}

export const BadgeCount: React.FC<BadgeCountProps> = ({
  count,
  max = 99,
  showZero = false,
  variant = 'primary',
  solid = true,
  ...props
}) => {
  if (count === 0 && !showZero) return null
  
  const displayCount = count > max ? `${max}+` : count.toString()

  return (
    <Badge {...props} variant={variant} solid={solid}>
      {displayCount}
    </Badge>
  )
}

// Badge com status
export type StatusType = 'online' | 'offline' | 'busy' | 'away'

interface BadgeStatusProps {
  status: StatusType
  showText?: boolean
  size?: BadgeSize
  className?: string
}

export const BadgeStatus: React.FC<BadgeStatusProps> = ({
  status,
  showText = true,
  size = 'md',
  className = ''
}) => {
  const statusConfig = {
    online: {
      variant: 'success' as BadgeVariant,
      text: 'Online',
      pulse: true
    },
    offline: {
      variant: 'neutral' as BadgeVariant,
      text: 'Offline',
      pulse: false
    },
    busy: {
      variant: 'danger' as BadgeVariant,
      text: 'Ocupado',
      pulse: true
    },
    away: {
      variant: 'warning' as BadgeVariant,
      text: 'Ausente',
      pulse: false
    }
  }

  const config = statusConfig[status]

  return showText ? (
    <BadgeDot
      variant={config.variant}
      pulse={config.pulse}
      size={size}
      className={className}
    >
      {config.text}
    </BadgeDot>
  ) : (
    <span 
      className={`relative inline-flex h-3 w-3 ${className}`}
      title={config.text}
    >
      {config.pulse && (
        <span className={`animate-ping absolute inline-flex h-full w-full rounded-full bg-${config.variant}-400 opacity-75`} />
      )}
      <span className={`relative inline-flex rounded-full h-3 w-3 bg-${config.variant}-600`} />
    </span>
  )
}

export default Badge


