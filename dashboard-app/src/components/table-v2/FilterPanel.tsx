/**
 * Painel de filtros inline para a tabela V2.
 * Permite adicionar, editar e remover filtros por coluna.
 */

import React, { useState } from 'react'
import { Plus, X, Trash2, Filter } from 'lucide-react'
import type { TableColumn, ColumnFilter, FilterOperator } from '@japhub/shared'

interface FilterPanelProps {
  columns: TableColumn[]
  filters: ColumnFilter[]
  onFiltersChange: (filters: ColumnFilter[]) => void
  onClose: () => void
}

const OPERATORS: { value: FilterOperator; label: string; needsValue: boolean; needsSecondValue?: boolean }[] = [
  { value: 'contains',    label: 'contém',        needsValue: true },
  { value: 'equals',      label: 'é igual a',     needsValue: true },
  { value: 'startsWith',  label: 'começa com',    needsValue: true },
  { value: 'endsWith',    label: 'termina com',   needsValue: true },
  { value: 'isEmpty',     label: 'está vazio',    needsValue: false },
  { value: 'isNotEmpty',  label: 'não está vazio',needsValue: false },
  { value: 'greaterThan', label: 'maior que',     needsValue: true },
  { value: 'lessThan',    label: 'menor que',     needsValue: true },
  { value: 'between',     label: 'entre',         needsValue: true, needsSecondValue: true },
]

const FilterPanelInner: React.FC<FilterPanelProps> = ({
  columns,
  filters,
  onFiltersChange,
  onClose,
}) => {
  const filterableColumns = columns.filter((c) => c.visible && c.sortable !== false)

  const addFilter = () => {
    const firstCol = filterableColumns[0]
    if (!firstCol) return
    onFiltersChange([
      ...filters,
      { columnId: firstCol.id, operator: 'contains', value: '' },
    ])
  }

  const updateFilter = (index: number, updates: Partial<ColumnFilter>) => {
    const newFilters = filters.map((f, i) => (i === index ? { ...f, ...updates } : f))
    onFiltersChange(newFilters)
  }

  const removeFilter = (index: number) => {
    onFiltersChange(filters.filter((_, i) => i !== index))
  }

  const clearAll = () => {
    onFiltersChange([])
  }

  return (
    <div className="bg-white border-b border-gray-200 px-3 py-2.5 flex-shrink-0" style={{ animation: 'filterSlideIn 150ms ease-out' }}>
      <style>{`
        @keyframes filterSlideIn {
          from { opacity: 0; max-height: 0; padding-top: 0; padding-bottom: 0; }
          to { opacity: 1; max-height: 300px; }
        }
      `}</style>

      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-japhub-gray-medium" />
          <span className="text-sm font-semibold text-japhub-gray-medium uppercase tracking-wider">Filtros</span>
          {filters.length > 0 && (
            <span className="text-sm font-bold bg-blue-100 text-japhub-text px-1.5 py-0.5 rounded-full">
              {filters.length}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          {filters.length > 0 && (
            <button
              className="text-sm text-red-500 hover:text-red-700 font-medium px-2 py-1 rounded hover:bg-red-50 transition-colors"
              onClick={clearAll}
            >
              Limpar tudo
            </button>
          )}
          <button
            className="p-1 rounded hover:bg-japhub-gray-light text-gray-400 hover:text-japhub-gray-medium transition-colors"
            onClick={onClose}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="space-y-0">
        {filters.map((filter, idx) => {
          const col = columns.find((c) => c.id === filter.columnId)
          const operator = OPERATORS.find((o) => o.value === filter.operator)
          const needsValue = operator?.needsValue ?? true

          const isBetween = filter.operator === 'between'
          const inputType = col?.type === 'number' ? 'number'
            : col?.type === 'date' || col?.type === 'datetime' ? 'date'
            : col?.type === 'time' ? 'time'
            : 'text'
          const inputCls = 'px-2.5 py-1.5 text-sm border border-gray-200 rounded-lg bg-japhub-gray-light focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus-visible:border-zinc-400 focus:bg-white transition-all placeholder:text-gray-400'

          const prevFilter = idx > 0 ? filters[idx - 1] : null
          const isSameColumnAsPrev = prevFilter != null && prevFilter.columnId === filter.columnId
          const connectorLabel = isSameColumnAsPrev ? 'ou' : 'e'

          return (
            <React.Fragment key={`${filter.columnId}-${filter.operator}-${idx}`}>
              {idx > 0 && (
                <div className="flex items-center gap-2 py-0.5 pl-2">
                  <span className={`text-sm font-semibold uppercase tracking-wider px-2 py-0.5 rounded ${
                    isSameColumnAsPrev
                      ? 'text-blue-600 bg-blue-50'
                      : 'text-amber-600 bg-amber-50'
                  }`}>
                    {connectorLabel}
                  </span>
                  <div className="flex-1 border-t border-dashed border-gray-200" />
                </div>
              )}
              <div className="flex items-center gap-2 flex-wrap py-0.5">
              {/* Coluna */}
              <select
                className="px-2.5 py-1.5 text-sm border border-gray-200 rounded-lg bg-japhub-gray-light focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus-visible:border-zinc-400 focus:bg-white transition-all min-w-[130px]"
                value={filter.columnId}
                onChange={(e) => updateFilter(idx, { columnId: e.target.value })}
              >
                {filterableColumns.map((c) => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>

              {/* Operador */}
              <select
                className="px-2.5 py-1.5 text-sm border border-gray-200 rounded-lg bg-japhub-gray-light focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus-visible:border-zinc-400 focus:bg-white transition-all min-w-[120px]"
                value={filter.operator}
                onChange={(e) => {
                  const op = e.target.value as FilterOperator
                  updateFilter(idx, {
                    operator: op,
                    valueTo: op !== 'between' ? undefined : filter.valueTo,
                  })
                }}
              >
                {OPERATORS.map((op) => (
                  <option key={op.value} value={op.value}>{op.label}</option>
                ))}
              </select>

              {/* Valor(es) */}
              {needsValue && (
                isBetween ? (
                  /* Entre: dois campos De / Até */
                  <div className="flex items-center gap-1.5 flex-1 min-w-0">
                    <input
                      type={inputType}
                      className={`flex-1 min-w-[80px] max-w-[140px] ${inputCls}`}
                      placeholder="De..."
                      value={filter.value}
                      onChange={(e) => updateFilter(idx, { value: e.target.value })}
                    />
                    <span className="text-sm text-gray-400 flex-shrink-0">e</span>
                    <input
                      type={inputType}
                      className={`flex-1 min-w-[80px] max-w-[140px] ${inputCls}`}
                      placeholder="Até..."
                      value={filter.valueTo ?? ''}
                      onChange={(e) => updateFilter(idx, { valueTo: e.target.value })}
                    />
                  </div>
                ) : col && (col.type === 'select' || col.type === 'status' || col.type === 'radio' || (col.options && col.options.length > 0)) ? (
                  <select
                    className={`flex-1 min-w-[100px] max-w-[200px] ${inputCls}`}
                    value={filter.value}
                    onChange={(e) => updateFilter(idx, { value: e.target.value })}
                  >
                    <option value="">Selecionar...</option>
                    {col.options?.map((opt) => {
                      const statusLabels: Record<string, string> = {
                        pending: 'Pendente', approved: 'Aprovado', rejected: 'Rejeitado',
                      }
                      return (
                        <option key={opt} value={opt}>
                          {col.type === 'status' ? statusLabels[opt] || opt : opt}
                        </option>
                      )
                    })}
                  </select>
                ) : col?.type === 'checkbox' ? (
                  <select
                    className={`flex-1 min-w-[100px] max-w-[200px] ${inputCls}`}
                    value={filter.value}
                    onChange={(e) => updateFilter(idx, { value: e.target.value })}
                  >
                    <option value="">Selecionar...</option>
                    <option value="true">Sim</option>
                    <option value="false">Não</option>
                  </select>
                ) : (
                  <input
                    type={inputType}
                    className={`flex-1 min-w-[100px] max-w-[200px] ${inputCls}`}
                    placeholder="Valor..."
                    value={filter.value}
                    onChange={(e) => updateFilter(idx, { value: e.target.value })}
                  />
                )
              )}

              {/* Remover */}
              <button
                className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors flex-shrink-0"
                onClick={() => removeFilter(idx)}
                title="Remover filtro"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            </React.Fragment>
          )
        })}
      </div>

      {/* Adicionar filtro */}
      <button
        className="flex items-center gap-1.5 mt-2 px-3 py-1.5 text-sm text-japhub-text hover:bg-japhub-gray-light rounded-lg font-medium transition-colors"
        onClick={addFilter}
      >
        <Plus className="w-3.5 h-3.5" />
        Adicionar filtro
      </button>
    </div>
  )
}

export const FilterPanel = React.memo(FilterPanelInner)
FilterPanel.displayName = 'FilterPanel'
