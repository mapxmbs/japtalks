import React, { useState, useEffect } from 'react'
import { X, Plus, Trash2, Check, Zap, Calendar, Hash, Type, ToggleLeft } from 'lucide-react'

export type FilterOperator = 'contains' | 'equals' | 'startsWith' | 'endsWith' | 'greaterThan' | 'lessThan' | 'between' | 'isEmpty' | 'isNotEmpty'

export interface ColumnFilter {
  id: string
  columnKey: string
  columnLabel: string
  operator: FilterOperator
  value: string
  value2?: string
}

interface Column {
  id: string
  label: string
  key: string
  type?: string
  visible?: boolean
}

interface FilterPanelProps {
  isOpen: boolean
  onClose: () => void
  columns: Column[]
  activeFilters: ColumnFilter[]
  onApplyFilters: (filters: ColumnFilter[]) => void
  onClearAll: () => void
}

const OPERATOR_LABELS: Record<FilterOperator, string> = {
  contains: 'Contém',
  equals: 'É igual a',
  startsWith: 'Começa com',
  endsWith: 'Termina com',
  greaterThan: 'Maior que',
  lessThan: 'Menor que',
  between: 'Entre',
  isEmpty: 'Está vazio',
  isNotEmpty: 'Não está vazio'
}

const getOperatorsByType = (type?: string): FilterOperator[] => {
  if (type === 'number') {
    return ['equals', 'greaterThan', 'lessThan', 'between', 'isEmpty', 'isNotEmpty']
  }
  if (type === 'date') {
    return ['equals', 'greaterThan', 'lessThan', 'between', 'isEmpty', 'isNotEmpty']
  }
  if (type === 'status' || type === 'select') {
    return ['equals', 'isEmpty', 'isNotEmpty']
  }
  return ['contains', 'equals', 'startsWith', 'endsWith', 'isEmpty', 'isNotEmpty']
}

export const FilterPanel: React.FC<FilterPanelProps> = ({
  isOpen,
  onClose,
  columns,
  activeFilters,
  onApplyFilters,
  onClearAll
}) => {
  const [localFilters, setLocalFilters] = useState<ColumnFilter[]>(activeFilters)
  const [showQuickFilters, setShowQuickFilters] = useState(true)

  useEffect(() => {
    setLocalFilters(activeFilters)
  }, [activeFilters])

  if (!isOpen) return null

  const addFilter = () => {
    const firstColumn = columns[0]
    if (!firstColumn) return

    const newFilter: ColumnFilter = {
      id: `filter-${Date.now()}`,
      columnKey: firstColumn.key,
      columnLabel: firstColumn.label,
      operator: 'contains',
      value: ''
    }
    setLocalFilters([...localFilters, newFilter])
  }

  const removeFilter = (id: string) => {
    setLocalFilters(localFilters.filter(f => f.id !== id))
  }

  const updateFilter = (id: string, updates: Partial<ColumnFilter>) => {
    setLocalFilters(localFilters.map(f => 
      f.id === id ? { ...f, ...updates } : f
    ))
  }

  const handleColumnChange = (id: string, columnKey: string) => {
    const column = columns.find(c => c.key === columnKey)
    if (!column) return

    const operators = getOperatorsByType(column.type)
    updateFilter(id, {
      columnKey,
      columnLabel: column.label,
      operator: operators[0],
      value: '',
      value2: undefined
    })
  }

  const handleApply = () => {
    const validFilters = localFilters.filter(f => {
      if (f.operator === 'isEmpty' || f.operator === 'isNotEmpty') {
        return true
      }
      if (f.operator === 'between') {
        return f.value && f.value2
      }
      return f.value
    })
    
    onApplyFilters(validFilters)
    onClose()
  }

  const handleClearAll = () => {
    setLocalFilters([])
    onClearAll()
    onClose()
  }

  const getColumnIcon = (type?: string) => {
    switch (type) {
      case 'number':
        return <Hash className="w-4 h-4 text-blue-500" />
      case 'date':
        return <Calendar className="w-4 h-4 text-green-500" />
      case 'status':
      case 'select':
        return <ToggleLeft className="w-4 h-4 text-purple-500" />
      default:
        return <Type className="w-4 h-4 text-gray-500" />
    }
  }

  return (
    <div className="fixed inset-0 z-50 overflow-hidden" onClick={onClose}>
      <div className="absolute inset-0 bg-gray-600 bg-opacity-50 transition-opacity" />
      
      <div className="absolute inset-y-0 right-0 max-w-md w-full bg-white shadow-xl flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                Filtros Avançados
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                {localFilters.length === 0 
                  ? 'Nenhum filtro ativo'
                  : `${localFilters.length} filtro(s) configurado(s)`
                }
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {localFilters.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-sm text-gray-500 mb-4">
                Nenhum filtro adicionado ainda.
              </p>
              <button
                onClick={addFilter}
                className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
              >
                <Plus className="w-4 h-4 mr-2" />
                Adicionar Primeiro Filtro
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {localFilters.map((filter, index) => {
                const column = columns.find(c => c.key === filter.columnKey)
                const operators = getOperatorsByType(column?.type)
                const needsValue = filter.operator !== 'isEmpty' && filter.operator !== 'isNotEmpty'
                const needsTwoValues = filter.operator === 'between'

                return (
                  <div key={filter.id} className="p-4 border-2 border-gray-200 rounded-lg bg-white hover:border-blue-300 transition-colors">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center space-x-2">
                        {getColumnIcon(column?.type)}
                        <span className="text-xs font-semibold text-gray-700">
                          Filtro #{index + 1}
                        </span>
                      </div>
                      <button
                        onClick={() => removeFilter(filter.id)}
                        className="text-gray-400 hover:text-red-600 hover:bg-red-50 rounded p-1 transition-all"
                        title="Remover filtro"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="space-y-2">
                      <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wide">
                        🎯 Campo
                      </label>
                      <select
                        value={filter.columnKey}
                        onChange={(e) => handleColumnChange(filter.id, e.target.value)}
                        className="block w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                      >
                        {columns.map(col => (
                          <option key={col.id} value={col.key}>
                            {col.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-2 mt-3">
                      <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wide">
                        ⚙️ Condição
                      </label>
                      <select
                        value={filter.operator}
                        onChange={(e) => updateFilter(filter.id, { operator: e.target.value as FilterOperator })}
                        className="block w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                      >
                        {operators.map(op => (
                          <option key={op} value={op}>
                            {OPERATOR_LABELS[op]}
                          </option>
                        ))}
                      </select>
                    </div>

                    {needsValue && (
                      <div className="space-y-2 mt-3">
                        <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wide">
                          📝 {needsTwoValues ? 'Valor Inicial' : 'Valor'}
                        </label>
                        <input
                          type={column?.type === 'number' ? 'number' : column?.type === 'date' ? 'date' : 'text'}
                          value={filter.value}
                          onChange={(e) => updateFilter(filter.id, { value: e.target.value })}
                          placeholder="Digite o valor..."
                          className="block w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                    )}

                    {needsTwoValues && (
                      <div className="space-y-2 mt-3">
                        <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wide">
                          📝 Valor Final
                        </label>
                        <input
                          type={column?.type === 'number' ? 'number' : column?.type === 'date' ? 'date' : 'text'}
                          value={filter.value2 || ''}
                          onChange={(e) => updateFilter(filter.id, { value2: e.target.value })}
                          placeholder="Digite o valor final..."
                          className="block w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}

          {localFilters.length > 0 && (
            <button
              onClick={addFilter}
              className="mt-4 w-full inline-flex items-center justify-center px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:border-blue-500 hover:bg-blue-50 hover:text-blue-600 transition-all"
            >
              <Plus className="w-5 h-5 mr-2" />
              Adicionar Outro Filtro
            </button>
          )}
        </div>

        <div className="px-6 py-4 border-t border-gray-200 bg-gradient-to-r from-gray-50 to-gray-100">
          <div className="flex items-center justify-between space-x-3">
            <button
              onClick={handleClearAll}
              className="inline-flex items-center px-4 py-2 border border-red-300 rounded-lg text-sm font-medium text-red-700 bg-white hover:bg-red-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={localFilters.length === 0}
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Limpar Tudo
            </button>
            
            <div className="flex items-center space-x-2">
              <button
                onClick={onClose}
                className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleApply}
                className="inline-flex items-center px-5 py-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 transition-all transform hover:scale-105"
              >
                <Check className="w-4 h-4 mr-2" />
                Aplicar {localFilters.length > 0 ? `${localFilters.length} Filtro${localFilters.length > 1 ? 's' : ''}` : 'Filtros'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

