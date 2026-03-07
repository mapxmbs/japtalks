import React from 'react'
import {
  FormCardSkeletonGrid,
  StatsCardSkeletonGrid,
  TableSkeleton,
  ListSkeleton,
  ChartSkeleton,
  Skeleton,
} from './SkeletonLoader'

interface LoadingStateProps {
  type?: 'form-cards' | 'stats-cards' | 'table' | 'list' | 'chart' | 'custom'
  rows?: number
  cols?: number
  items?: number
  count?: number
  custom?: React.ReactNode
  className?: string
}

export const LoadingState: React.FC<LoadingStateProps> = ({
  type = 'custom',
  rows = 5,
  cols = 5,
  items = 5,
  count = 6,
  custom,
  className = '',
}) => {
  const renderSkeleton = () => {
    switch (type) {
      case 'form-cards':
        return <FormCardSkeletonGrid count={count} />
      case 'stats-cards':
        return <StatsCardSkeletonGrid count={count} />
      case 'table':
        return <TableSkeleton rows={rows} cols={cols} />
      case 'list':
        return <ListSkeleton items={items} />
      case 'chart':
        return <ChartSkeleton />
      case 'custom':
        return custom || (
          <div className="flex items-center justify-center py-12">
            <div className="text-center space-y-4">
              <div className="w-12 h-12 border-4 border-gray-200 border-t-japhub-gray-dark rounded-full animate-spin mx-auto" />
              <p className="text-sm text-japhub-gray-medium">Carregando...</p>
            </div>
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div className={`animate-fade-in ${className}`}>
      {renderSkeleton()}
    </div>
  )
}
