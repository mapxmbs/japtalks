import React from 'react'

interface CardProps {
  children: React.ReactNode
  className?: string
  /** Fundo do card: 'white' (padrão) ou 'gray' (blocos de informação com contraste) */
  background?: 'white' | 'gray'
  hover?: boolean
  interactive?: boolean
  elevated?: boolean
  gradient?: boolean
  bordered?: boolean
  padding?: 'none' | 'sm' | 'md' | 'lg' | 'xl'
  onClick?: () => void
}

export const Card: React.FC<CardProps> = ({
  children,
  className = '',
  background = 'white',
  hover = false,
  interactive = false,
  elevated = false,
  gradient = false,
  bordered = true,
  padding = 'md',
  onClick
}) => {
  const bgClass = background === 'gray' ? 'bg-japhub-gray-light' : 'bg-white'
  const baseClasses = `rounded-xl ${bgClass} transition-all duration-200`
  
  const borderClasses = bordered ? 'border border-neutral-200' : ''
  
  const shadowClasses = elevated 
    ? 'shadow-md' 
    : 'shadow-sm'
  
  const hoverClasses = hover || interactive
    ? 'hover:shadow-lg hover:-translate-y-0.5 cursor-pointer' 
    : ''
  
  const gradientClasses = gradient 
    ? 'bg-gradient-primary text-white border-0' 
    : ''
  
  const paddingClasses = {
    none: '',
    sm: 'p-3 sm:p-4',
    md: 'p-4 sm:p-6',
    lg: 'p-6 sm:p-8',
    xl: 'p-8 sm:p-10'
  }

  const classes = `
    ${baseClasses} 
    ${borderClasses} 
    ${shadowClasses} 
    ${hoverClasses} 
    ${gradientClasses} 
    ${paddingClasses[padding]} 
    ${className}
  `.trim().replace(/\s+/g, ' ')

  return (
    <div className={classes} onClick={onClick} role={onClick ? 'button' : undefined}>
      {children}
    </div>
  )
}

// Card Header
interface CardHeaderProps {
  children: React.ReactNode
  className?: string
  divider?: boolean
}

export const CardHeader: React.FC<CardHeaderProps> = ({
  children,
  className = '',
  divider = true
}) => {
  const classes = `${divider ? 'border-b border-neutral-200 pb-4 mb-4' : ''} ${className}`
  
  return (
    <div className={classes}>
      {children}
    </div>
  )
}

// Card Title
interface CardTitleProps {
  children: React.ReactNode
  className?: string
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
}

export const CardTitle: React.FC<CardTitleProps> = ({
  children,
  className = '',
  as: Tag = 'h3'
}) => {
  return (
    <Tag className={`text-xl font-bold text-neutral-900 ${className}`}>
      {children}
    </Tag>
  )
}

// Card Description
interface CardDescriptionProps {
  children: React.ReactNode
  className?: string
}

export const CardDescription: React.FC<CardDescriptionProps> = ({
  children,
  className = ''
}) => {
  return (
    <p className={`text-sm text-neutral-600 ${className}`}>
      {children}
    </p>
  )
}

// Card Footer
interface CardFooterProps {
  children: React.ReactNode
  className?: string
  divider?: boolean
}

export const CardFooter: React.FC<CardFooterProps> = ({
  children,
  className = '',
  divider = true
}) => {
  const classes = `${divider ? 'border-t border-neutral-200 pt-4 mt-4' : ''} ${className}`
  
  return (
    <div className={classes}>
      {children}
    </div>
  )
}

// Card Stats (para métricas e estatísticas)
interface CardStatsProps {
  label: string
  value: string | number
  icon?: React.ReactNode
  trend?: 'up' | 'down' | 'neutral'
  trendValue?: string
  className?: string
}

export const CardStats: React.FC<CardStatsProps> = ({
  label,
  value,
  icon,
  trend,
  trendValue,
  className = ''
}) => {
  const trendColors = {
    up: 'text-success-600',
    down: 'text-danger-600',
    neutral: 'text-neutral-600'
  }

  return (
    <Card className={className} padding="md" elevated>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-neutral-600 mb-1">{label}</p>
          <p className="text-3xl font-bold text-neutral-900">{value}</p>
          {trend && trendValue && (
            <p className={`text-sm font-medium mt-2 ${trend ? trendColors[trend] : ''}`}>
              {trend === 'up' ? '↑' : trend === 'down' ? '↓' : '→'} {trendValue}
            </p>
          )}
        </div>
        {icon && (
          <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-primary-100 text-primary-600">
            {icon}
          </div>
        )}
      </div>
    </Card>
  )
}

export default Card

