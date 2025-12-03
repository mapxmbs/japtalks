/**
 * Opções de ordenação
 * Data (mais recente, mais antiga)
 * Status (alfabético)
 * Formulário (alfabético)
 * Indicador visual da ordenação ativa
 */

import React, { useState } from 'react'
import { ArrowUpDown, ArrowUp, ArrowDown, Calendar, FileText, CheckCircle, XCircle, Clock } from 'lucide-react'
import { Button } from '../ui/Button'

export type SortField = 'createdAt' | 'updatedAt' | 'status' | 'formTitle' | 'submitterName'
export type SortDirection = 'asc' | 'desc'

export interface SortOption {
  field: SortField
  direction: SortDirection
  label: string
  icon: React.ReactNode
}

interface SortOptionsProps {
  currentSort: SortOption
  onSortChange: (sort: SortOption) => void
  className?: string
  variant?: 'dropdown' | 'buttons' | 'compact'
  size?: 'sm' | 'md' | 'lg'
  showLabel?: boolean
}

const SORT_OPTIONS: SortOption[] = [
  {
    field: 'createdAt',
    direction: 'desc',
    label: 'Data (mais recente)',
    icon: <Calendar className="w-4 h-4" />
  },
  {
    field: 'createdAt',
    direction: 'asc',
    label: 'Data (mais antiga)',
    icon: <Calendar className="w-4 h-4" />
  },
  {
    field: 'updatedAt',
    direction: 'desc',
    label: 'Última atualização',
    icon: <ArrowUpDown className="w-4 h-4" />
  },
  {
    field: 'status',
    direction: 'asc',
    label: 'Status (A-Z)',
    icon: <CheckCircle className="w-4 h-4" />
  },
  {
    field: 'status',
    direction: 'desc',
    label: 'Status (Z-A)',
    icon: <XCircle className="w-4 h-4" />
  },
  {
    field: 'formTitle',
    direction: 'asc',
    label: 'Formulário (A-Z)',
    icon: <FileText className="w-4 h-4" />
  },
  {
    field: 'formTitle',
    direction: 'desc',
    label: 'Formulário (Z-A)',
    icon: <FileText className="w-4 h-4" />
  },
  {
    field: 'submitterName',
    direction: 'asc',
    label: 'Submetido por (A-Z)',
    icon: <Clock className="w-4 h-4" />
  },
  {
    field: 'submitterName',
    direction: 'desc',
    label: 'Submetido por (Z-A)',
    icon: <Clock className="w-4 h-4" />
  }
]

// Removido - não usado

const getDirectionIcon = (direction: SortDirection) => {
  return direction === 'asc' ? 
    <ArrowUp className="w-3 h-3" /> : 
    <ArrowDown className="w-3 h-3" />
}

export const SortOptions: React.FC<SortOptionsProps> = ({
  currentSort,
  onSortChange,
  className = '',
  variant = 'dropdown',
  size = 'md',
  showLabel = true
}) => {
  const [isOpen, setIsOpen] = useState(false)

  // Removido - não usado

  const buttonSizeClasses = {
    sm: 'px-2 py-1 text-xs',
    md: 'px-3 py-2 text-sm',
    lg: 'px-4 py-3 text-base'
  }

  const handleSortChange = (sort: SortOption) => {
    onSortChange(sort)
    setIsOpen(false)
  }

  const renderDropdown = () => (
    <div className="relative">
      <Button
        variant="outline"
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center space-x-2 ${buttonSizeClasses[size]} ${className}`}
      >
        {currentSort.icon}
        {showLabel && <span>{currentSort.label}</span>}
        {getDirectionIcon(currentSort.direction)}
      </Button>

      {isOpen && (
        <>
          {/* Overlay para fechar dropdown */}
          <div 
            className="fixed inset-0 z-10" 
            onClick={() => setIsOpen(false)}
          />
          
          {/* Dropdown */}
          <div className="absolute right-0 mt-1 w-64 bg-white border border-gray-200 rounded-lg shadow-lg z-20">
            <div className="py-1">
              {SORT_OPTIONS.map((option) => {
                const isSelected = 
                  option.field === currentSort.field && 
                  option.direction === currentSort.direction

                return (
                  <button
                    key={`${option.field}-${option.direction}`}
                    onClick={() => handleSortChange(option)}
                    className={`
                      w-full px-4 py-3 text-left flex items-center space-x-3
                      transition-colors duration-150
                      ${isSelected 
                        ? 'bg-blue-50 text-blue-700' 
                        : 'hover:bg-gray-50 text-gray-700'
                      }
                    `}
                  >
                    <div className="flex-shrink-0">
                      {option.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">
                        {option.label}
                      </div>
                    </div>
                    {isSelected && (
                      <div className="flex-shrink-0 text-blue-600">
                        <CheckCircle className="w-4 h-4" />
                      </div>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        </>
      )}
    </div>
  )

  const renderButtons = () => (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {SORT_OPTIONS.slice(0, 6).map((option) => {
        const isSelected = 
          option.field === currentSort.field && 
          option.direction === currentSort.direction

        return (
          <Button
            key={`${option.field}-${option.direction}`}
            variant={isSelected ? 'primary' : 'outline'}
            size={size}
            onClick={() => onSortChange(option)}
            className="flex items-center space-x-2"
          >
            {option.icon}
            <span>{option.label}</span>
            {getDirectionIcon(option.direction)}
          </Button>
        )
      })}
    </div>
  )

  const renderCompact = () => (
    <div className={`flex items-center space-x-2 ${className}`}>
      {showLabel && (
        <span className="text-sm text-gray-600">Ordenar:</span>
      )}
      <Button
        variant="outline"
        size={size}
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-1"
      >
        {currentSort.icon}
        <span className="hidden sm:inline">{currentSort.label}</span>
        <span className="sm:hidden">Ordenar</span>
        {getDirectionIcon(currentSort.direction)}
      </Button>

      {isOpen && (
        <>
          <div 
            className="fixed inset-0 z-10" 
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute right-0 mt-1 w-56 bg-white border border-gray-200 rounded-lg shadow-lg z-20">
            <div className="py-1">
              {SORT_OPTIONS.slice(0, 4).map((option) => {
                const isSelected = 
                  option.field === currentSort.field && 
                  option.direction === currentSort.direction

                return (
                  <button
                    key={`${option.field}-${option.direction}`}
                    onClick={() => handleSortChange(option)}
                    className={`
                      w-full px-3 py-2 text-left flex items-center space-x-2 text-sm
                      transition-colors duration-150
                      ${isSelected 
                        ? 'bg-blue-50 text-blue-700' 
                        : 'hover:bg-gray-50 text-gray-700'
                      }
                    `}
                  >
                    {option.icon}
                    <span className="truncate">{option.label}</span>
                    {isSelected && <CheckCircle className="w-3 h-3 ml-auto" />}
                  </button>
                )
              })}
            </div>
          </div>
        </>
      )}
    </div>
  )

  switch (variant) {
    case 'buttons':
      return renderButtons()
    case 'compact':
      return renderCompact()
    default:
      return renderDropdown()
  }
}

// Hook para gerenciar ordenação
export const useSortOptions = (initialSort: SortOption = SORT_OPTIONS[0]) => {
  const [currentSort, setCurrentSort] = useState<SortOption>(initialSort)

  const handleSortChange = (sort: SortOption) => {
    setCurrentSort(sort)
  }

  const resetSort = () => {
    setCurrentSort(SORT_OPTIONS[0])
  }

  const getSortFunction = () => {
    return (a: any, b: any) => {
      let aValue = a[currentSort.field]
      let bValue = b[currentSort.field]

      // Tratamento especial para datas
      if (currentSort.field === 'createdAt' || currentSort.field === 'updatedAt') {
        aValue = new Date(aValue).getTime()
        bValue = new Date(bValue).getTime()
      }

      // Tratamento especial para strings
      if (typeof aValue === 'string' && typeof bValue === 'string') {
        aValue = aValue.toLowerCase()
        bValue = bValue.toLowerCase()
      }

      if (currentSort.direction === 'asc') {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0
      } else {
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0
      }
    }
  }

  return {
    currentSort,
    handleSortChange,
    resetSort,
    getSortFunction
  }
}

// Componente para indicador de ordenação ativa
export const SortIndicator: React.FC<{
  sort: SortOption
  className?: string
}> = ({ sort, className = '' }) => (
  <div className={`flex items-center space-x-1 text-sm text-gray-600 ${className}`}>
    {sort.icon}
    <span>{sort.label}</span>
    {getDirectionIcon(sort.direction)}
  </div>
)

export default SortOptions
