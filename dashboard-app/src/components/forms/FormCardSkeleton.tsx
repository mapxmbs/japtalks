import React from 'react'

export const FormCardSkeleton: React.FC = () => {
  return (
    <div className="relative rounded-lg shadow-md border-2 bg-white overflow-hidden animate-pulse" style={{ borderColor: '#827F7F30' }}>
      {/* Content */}
      <div className="p-4">
        {/* Layout em Lista Horizontal skeleton */}
        <div className="flex items-center gap-4">
          {/* Icon skeleton */}
          <div className="flex-shrink-0 w-12 h-12 rounded-lg" style={{ backgroundColor: '#F0EFEE' }} />

          {/* Nome skeleton */}
          <div className="flex-1 min-w-0">
            <div className="h-5 rounded w-3/4 mb-2" style={{ backgroundColor: '#F0EFEE' }} />
            <div className="h-4 rounded w-1/2" style={{ backgroundColor: '#F0EFEE' }} />
          </div>

          {/* Número de Envios skeleton */}
          <div className="flex-shrink-0 text-center px-4">
            <div className="h-8 rounded w-12 mx-auto mb-1" style={{ backgroundColor: '#F0EFEE' }} />
            <div className="h-3 rounded w-10 mx-auto" style={{ backgroundColor: '#F0EFEE' }} />
          </div>

          {/* Data skeleton */}
          <div className="flex-shrink-0 text-center px-4 border-l" style={{ borderColor: '#827F7F30' }}>
            <div className="h-5 rounded w-24" style={{ backgroundColor: '#F0EFEE' }} />
          </div>

          {/* Botões skeleton */}
          <div className="flex-shrink-0 flex items-center gap-2 border-l pl-4" style={{ borderColor: '#827F7F30' }}>
            <div className="h-10 rounded-lg w-24" style={{ backgroundColor: '#F0EFEE' }} />
            <div className="h-10 rounded-lg w-24" style={{ backgroundColor: '#F0EFEE' }} />
          </div>
        </div>
      </div>
    </div>
  )
}

interface FormCardSkeletonGridProps {
  count?: number
}

export const FormCardSkeletonGrid: React.FC<FormCardSkeletonGridProps> = ({ count = 6 }) => {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <FormCardSkeleton key={i} />
      ))}
    </>
  )
}