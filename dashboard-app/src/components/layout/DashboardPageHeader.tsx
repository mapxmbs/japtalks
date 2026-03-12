import React from 'react'
import type { LucideIcon } from 'lucide-react'

export interface DashboardPageHeaderProps {
  icon: LucideIcon
  title: string
  description: string
  action?: React.ReactNode
  children?: React.ReactNode
}

export const DashboardPageHeader: React.FC<DashboardPageHeaderProps> = ({
  icon: Icon,
  title,
  description,
  action,
  children,
}) => {
  return (
    <div className="mb-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-japhub-gray-dark flex items-center justify-center flex-shrink-0">
            <Icon className="w-6 h-6 text-white" strokeWidth={2} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-japhub-black tracking-tight">
              {title}
            </h1>
            <p className="mt-1 text-japhub-gray-medium">
              {description}
            </p>
          </div>
        </div>
        {action && (
          <div className="flex items-center flex-shrink-0">
            {action}
          </div>
        )}
      </div>
      {children && <div className="mt-4">{children}</div>}
    </div>
  )
}
