/**
 * Chips de filtros ativos
 * Remoção individual de filtros
 * Contador de filtros aplicados
 * Botão "Limpar todos"
 */

import React from 'react'
import { X, Filter } from 'lucide-react'
import { Button } from '../ui/Button'

export interface FilterChip {
  id: string
  label: string
  value: string
  type: 'status' | 'dateRange' | 'form' | 'search'
  onRemove: (id: string) => void
}

interface FilterChipsProps {
  chips: FilterChip[]
  onClearAll: () => void
  className?: string
  showCount?: boolean
  maxVisible?: number
}

export const FilterChips: React.FC<FilterChipsProps> = ({
  chips,
  onClearAll,
  className = '',
  showCount = true,
  maxVisible = 5
}) => {
  if (chips.length === 0) {
    return null
  }

  const visibleChips = chips.slice(0, maxVisible)
  const hiddenCount = chips.length - maxVisible

  const getChipColor = (type: FilterChip['type']) => {
    switch (type) {
      case 'status':
        return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'dateRange':
        return 'bg-green-100 text-green-800 border-green-200'
      case 'form':
        return 'bg-purple-100 text-purple-800 border-purple-200'
      case 'search':
        return 'bg-orange-100 text-orange-800 border-orange-200'
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const getChipIcon = (type: FilterChip['type']) => {
    switch (type) {
      case 'status':
        return '📊'
      case 'dateRange':
        return '📅'
      case 'form':
        return '📋'
      case 'search':
        return '🔍'
      default:
        return '🏷️'
    }
  }

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      {/* Contador de filtros */}
      {showCount && (
        <div className="flex items-center space-x-1 text-sm text-gray-600 mr-2">
          <Filter className="w-4 h-4" />
          <span>{chips.length} filtro{chips.length !== 1 ? 's' : ''}</span>
        </div>
      )}

      {/* Chips visíveis */}
      {visibleChips.map((chip) => (
        <div
          key={chip.id}
          className={`inline-flex items-center space-x-1 px-3 py-1 rounded-full text-sm font-medium border transition-all duration-200 hover:shadow-sm ${getChipColor(chip.type)}`}
        >
          <span className="text-xs">{getChipIcon(chip.type)}</span>
          <span>{chip.label}</span>
          <button
            onClick={() => chip.onRemove(chip.id)}
            className="ml-1 hover:bg-black hover:bg-opacity-10 rounded-full p-0.5 transition-colors duration-150"
            aria-label={`Remover filtro ${chip.label}`}
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      ))}

      {/* Indicador de chips ocultos */}
      {hiddenCount > 0 && (
        <div className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-600 border border-gray-200">
          +{hiddenCount} mais
        </div>
      )}

      {/* Botão limpar todos */}
      {chips.length > 0 && (
        <Button
          variant="outline"
          size="sm"
          onClick={onClearAll}
          className="ml-2 text-gray-600 hover:text-gray-800"
        >
          Limpar Todos
        </Button>
      )}
    </div>
  )
}

// Hook para gerenciar chips de filtros
export const useFilterChips = (
  filters: any,
  onFiltersChange: (filters: any) => void
) => {
  const createChips = (): FilterChip[] => {
    const chips: FilterChip[] = []

    // Status
    if (filters.status && filters.status !== 'all') {
      chips.push({
        id: 'status',
        label: `Status: ${filters.status === 'pending' ? 'Pendente' : filters.status === 'approved' ? 'Aprovado' : 'Rejeitado'}`,
        value: filters.status,
        type: 'status',
        onRemove: () => onFiltersChange({ ...filters, status: 'all' })
      })
    }

    // Data range
    if (filters.dateRange?.start || filters.dateRange?.end) {
      const start = filters.dateRange?.start ? new Date(filters.dateRange.start).toLocaleDateString('pt-BR') : 'início'
      const end = filters.dateRange?.end ? new Date(filters.dateRange.end).toLocaleDateString('pt-BR') : 'fim'
      chips.push({
        id: 'dateRange',
        label: `Período: ${start} - ${end}`,
        value: `${filters.dateRange?.start || ''}-${filters.dateRange?.end || ''}`,
        type: 'dateRange',
        onRemove: () => onFiltersChange({ ...filters, dateRange: undefined })
      })
    }

    // Formulário
    if (filters.formId) {
      chips.push({
        id: 'form',
        label: `Formulário: ${filters.formId}`,
        value: filters.formId,
        type: 'form',
        onRemove: () => onFiltersChange({ ...filters, formId: undefined })
      })
    }

    // Busca
    if (filters.search) {
      chips.push({
        id: 'search',
        label: `Busca: "${filters.search}"`,
        value: filters.search,
        type: 'search',
        onRemove: () => onFiltersChange({ ...filters, search: undefined })
      })
    }

    return chips
  }

  const clearAllFilters = () => {
    onFiltersChange({
      status: 'all',
      dateRange: undefined,
      formId: undefined,
      search: undefined
    })
  }

  return {
    chips: createChips(),
    clearAllFilters
  }
}

export default FilterChips

