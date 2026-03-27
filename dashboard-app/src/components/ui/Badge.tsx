import React from 'react'
import { LucideIcon } from 'lucide-react'
import clsx from 'clsx'

export type BadgeVariant = 'neutral' | 'success' | 'error' | 'info' | 'warning'
export type BadgeSize = 'sm' | 'md' | 'lg'

interface BadgeProps {
  variant?: BadgeVariant
  size?: BadgeSize
  children: React.ReactNode
  icon?: LucideIcon
  className?: string
}

const variantClasses: Record<BadgeVariant, string> = {
  neutral: 'bg-zinc-100 text-zinc-700',
  success: 'bg-emerald-100 text-emerald-700',
  error: 'bg-red-100 text-red-700',
  info: 'bg-blue-100 text-blue-700',
  warning: 'bg-amber-100 text-amber-700',
}

const sizeClasses: Record<BadgeSize, { container: string; icon: string }> = {
  sm: { container: 'px-2 py-0.5 text-xs', icon: 'w-3 h-3' },
  md: { container: 'px-2.5 py-1 text-xs', icon: 'w-3.5 h-3.5' },
  lg: { container: 'px-3 py-1.5 text-sm', icon: 'w-4 h-4' },
}

export const Badge: React.FC<BadgeProps> = ({
  variant = 'neutral',
  size = 'md',
  children,
  icon: Icon,
  className = '',
}) => {
  const sc = sizeClasses[size]

  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 rounded-full font-medium',
        variantClasses[variant],
        sc.container,
        className,
      )}
    >
      {Icon && <Icon className={sc.icon} />}
      {children}
    </span>
  )
}
