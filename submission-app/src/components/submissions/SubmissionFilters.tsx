/**
 * Filtros avançados para submissões
 * Status: dropdown com múltipla seleção
 * Data: date picker com range
 * Formulário: busca com autocomplete
 * Busca: input de texto em tempo real
 * Mobile: filtros colapsáveis
 */

import React, { useState, useEffect } from 'react'
import { Calendar, Search, Filter, X, ChevronDown, ChevronUp } from 'lucide-react'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { FilterChips, useFilterChips } from './FilterChips'

export interface SubmissionFiltersData {
  status?: 'pending' | 'approved' | 'rejected' | 'all'
  dateRange?: {
    start: string
    end: string
  }
  formId?: string
  search?: string
}

interface SubmissionFiltersProps {
  filters: SubmissionFiltersData
  onFiltersChange: (filters: SubmissionFiltersData) => void
  onSearch: (query: string) => void
  searchQuery: string
  availableForms?: Array<{ id: string; title: string }>
  className?: string
  isCollapsible?: boolean
  defaultCollapsed?: boolean
}

export const SubmissionFilters: React.FC<SubmissionFiltersProps> = ({
  filters,
  onFiltersChange,
  onSearch,
  searchQuery,
  availableForms = [],
  className = '',
  isCollapsible = true,
  defaultCollapsed = false
}) => {
  const [isCollapsed, setIsCollapsed] = useState(defaultCollapsed)
  const [searchInput, setSearchInput] = useState(searchQuery)
  const [showFormSuggestions, setShowFormSuggestions] = useState(false)

  const { chips, clearAllFilters } = useFilterChips(filters, onFiltersChange)

  // Debounce para busca
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== searchQuery) {
        onSearch(searchInput)
      }
    }, 300)

    return () => clearTimeout(timer)
  }, [searchInput, searchQuery, onSearch])

  const handleStatusChange = (status: string) => {
    onFiltersChange({ ...filters, status: status as any })
  }

  const handleDateRangeChange = (field: 'start' | 'end', value: string) => {
    onFiltersChange({
      ...filters,
      dateRange: {
        start: filters.dateRange?.start || '',
        end: filters.dateRange?.end || '',
        [field]: value
      }
    })
  }

  const handleFormChange = (formId: string) => {
    onFiltersChange({ ...filters, formId: formId || undefined })
    setShowFormSuggestions(false)
  }

  const handleSearchChange = (value: string) => {
    setSearchInput(value)
  }

  const clearSearch = () => {
    setSearchInput('')
    onSearch('')
  }

  const filteredForms = availableForms.filter(form =>
    form.title.toLowerCase().includes(searchInput.toLowerCase())
  )

  const renderSearchSection = () => (
    <div className="space-y-4">
      {/* Barra de busca */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Buscar submissões
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-gray-400" />
          </div>
          <input
            type="text"
            placeholder="Digite o nome do formulário ou dados..."
            value={searchInput}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="block w-full pl-10 pr-10 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          {searchInput && (
            <button
              onClick={clearSearch}
              className="absolute inset-y-0 right-0 pr-3 flex items-center"
            >
              <X className="h-4 w-4 text-gray-400 hover:text-gray-600" />
            </button>
          )}
        </div>
      </div>

      {/* Filtros */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Filtro de Status */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Status
          </label>
          <select
            value={filters.status || 'all'}
            onChange={(e) => handleStatusChange(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="all">Todos os status</option>
            <option value="pending">Pendente</option>
            <option value="approved">Aprovado</option>
            <option value="rejected">Rejeitado</option>
          </select>
        </div>

        {/* Filtro de Data Início */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Data Início
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Calendar className="h-4 w-4 text-gray-400" />
            </div>
            <input
              type="date"
              value={filters.dateRange?.start || ''}
              onChange={(e) => handleDateRangeChange('start', e.target.value)}
              className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Filtro de Data Fim */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Data Fim
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Calendar className="h-4 w-4 text-gray-400" />
            </div>
            <input
              type="date"
              value={filters.dateRange?.end || ''}
              onChange={(e) => handleDateRangeChange('end', e.target.value)}
              className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>
      </div>

      {/* Filtro de Formulário */}
      {availableForms.length > 0 && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Formulário
          </label>
          <div className="relative">
            <input
              type="text"
              placeholder="Digite o nome do formulário..."
              value={filters.formId ? availableForms.find(f => f.id === filters.formId)?.title || '' : ''}
              onChange={(e) => {
                const form = availableForms.find(f => f.title.toLowerCase().includes(e.target.value.toLowerCase()))
                if (form) {
                  handleFormChange(form.id)
                } else {
                  handleFormChange('')
                }
              }}
              onFocus={() => setShowFormSuggestions(true)}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            {showFormSuggestions && filteredForms.length > 0 && (
              <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
                {filteredForms.map((form) => (
                  <button
                    key={form.id}
                    onClick={() => handleFormChange(form.id)}
                    className="w-full text-left px-4 py-2 hover:bg-gray-100 focus:bg-gray-100 focus:outline-none"
                  >
                    {form.title}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )

  const renderContent = () => (
    <Card className="p-4">
      <div className="space-y-4">
        {/* Header com chips */}
        <div className="flex flex-col space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-medium text-japhub-text flex items-center">
              <Filter className="w-5 h-5 mr-2" />
              Filtros
            </h3>
            {chips.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={clearAllFilters}
                className="text-gray-600"
              >
                Limpar Todos
              </Button>
            )}
          </div>
          
          {/* Chips de filtros ativos */}
          <FilterChips
            chips={chips}
            onClearAll={clearAllFilters}
            showCount={true}
          />
        </div>

        {/* Seção de filtros */}
        {renderSearchSection()}
      </div>
    </Card>
  )

  if (!isCollapsible) {
    return <div className={className}>{renderContent()}</div>
  }

  return (
    <div className={className}>
      {/* Botão toggle para mobile */}
      <div className="md:hidden mb-4">
        <Button
          variant="outline"
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="w-full flex items-center justify-between"
        >
          <span className="flex items-center">
            <Filter className="w-4 h-4 mr-2" />
            Filtros {chips.length > 0 && `(${chips.length})`}
          </span>
          {isCollapsed ? (
            <ChevronDown className="w-4 h-4" />
          ) : (
            <ChevronUp className="w-4 h-4" />
          )}
        </Button>
      </div>

      {/* Conteúdo dos filtros */}
      <div className={`${isCollapsed ? 'hidden md:block' : 'block'}`}>
        {renderContent()}
      </div>
    </div>
  )
}

// Componente compacto para uso em headers
export const SubmissionFiltersCompact: React.FC<{
  filters: SubmissionFiltersData
  onFiltersChange: (filters: SubmissionFiltersData) => void
  onSearch: (query: string) => void
  searchQuery: string
  className?: string
}> = ({ filters, onFiltersChange, onSearch, searchQuery, className = '' }) => {
  const [searchInput, setSearchInput] = useState(searchQuery)

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== searchQuery) {
        onSearch(searchInput)
      }
    }, 300)

    return () => clearTimeout(timer)
  }, [searchInput, searchQuery, onSearch])

  return (
    <div className={`flex items-center space-x-4 ${className}`}>
      {/* Busca rápida */}
      <div className="flex-1 max-w-md">
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-gray-400" />
          </div>
          <input
            type="text"
            placeholder="Buscar submissões..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Status rápido */}
      <select
        value={filters.status || 'all'}
        onChange={(e) => onFiltersChange({ ...filters, status: e.target.value as any })}
        className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
      >
        <option value="all">Todos</option>
        <option value="pending">Pendente</option>
        <option value="approved">Aprovado</option>
        <option value="rejected">Rejeitado</option>
      </select>
    </div>
  )
}

export default SubmissionFilters

