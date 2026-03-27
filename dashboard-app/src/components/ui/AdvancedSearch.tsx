import React, { useState } from 'react'
import { Search, Filter, X, Calendar, User, FileText } from 'lucide-react'
import clsx from 'clsx'
import { DesignTokens } from '@japhub/shared'

export interface SearchFilters {
  query: string
  status: string
  dateRange: {
    start: string
    end: string
  }
  submitter: string
  formType: string
}

interface AdvancedSearchProps {
  onSearch: (filters: SearchFilters) => void
  onClear: () => void
  isLoading?: boolean
}

export const AdvancedSearch: React.FC<AdvancedSearchProps> = ({
  onSearch,
  onClear,
  isLoading = false
}) => {
  const [isExpanded, setIsExpanded] = useState(false)
  const [filters, setFilters] = useState<SearchFilters>({
    query: '',
    status: '',
    dateRange: {
      start: '',
      end: ''
    },
    submitter: '',
    formType: ''
  })

  const handleFilterChange = (key: keyof SearchFilters, value: any) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }))
  }

  const handleDateRangeChange = (key: keyof SearchFilters['dateRange'], value: string) => {
    setFilters(prev => ({
      ...prev,
      dateRange: {
        ...prev.dateRange,
        [key]: value
      }
    }))
  }

  const handleSearch = () => {
    onSearch(filters)
  }

  const handleClear = () => {
    setFilters({
      query: '',
      status: '',
      dateRange: {
        start: '',
        end: ''
      },
      submitter: '',
      formType: ''
    })
    onClear()
  }

  const hasActiveFilters = filters.query || filters.status || filters.dateRange.start || 
                          filters.dateRange.end || filters.submitter || filters.formType

  const quickFilters = [
    { label: 'Hoje', onClick: () => {
      const today = new Date().toISOString().split('T')[0]
      handleDateRangeChange('start', today)
      handleDateRangeChange('end', today)
    }},
    { label: 'Esta semana', onClick: () => {
      const today = new Date()
      const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)
      handleDateRangeChange('start', weekAgo.toISOString().split('T')[0])
      handleDateRangeChange('end', today.toISOString().split('T')[0])
    }},
    { label: 'Este mês', onClick: () => {
      const today = new Date()
      const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000)
      handleDateRangeChange('start', monthAgo.toISOString().split('T')[0])
      handleDateRangeChange('end', today.toISOString().split('T')[0])
    }}
  ]

  return (
    <div className="card p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <Search className="w-5 h-5 text-japhub-gray-medium" />
          <h3 className="text-xl font-medium text-japhub-text">
            Busca Avançada
          </h3>
          {hasActiveFilters && (
            <span className="badge badge-primary">
              Filtros ativos
            </span>
          )}
        </div>
        <div className="flex items-center space-x-2">
          {hasActiveFilters && (
            <button
              onClick={handleClear}
              className={clsx(DesignTokens.button.ghost, 'text-sm')}
            >
              <X className="w-4 h-4" />
              <span>Limpar</span>
            </button>
          )}
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className={clsx(DesignTokens.button.secondary, 'text-sm')}
          >
            <Filter className="w-4 h-4" />
            <span>{isExpanded ? 'Recolher' : 'Expandir'}</span>
          </button>
        </div>
      </div>

      {/* Busca rápida */}
      <div className="flex items-center space-x-4 mb-4">
        <div className="flex-1 relative">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-4 h-4 text-japhub-text pointer-events-none" aria-hidden />
          <input
            type="text"
            placeholder="Buscar por título, descrição, submetido por..."
            value={filters.query}
            onChange={(e) => handleFilterChange('query', e.target.value)}
            className="input input-with-icon-left w-full"
            onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
          />
        </div>
        <button
          onClick={handleSearch}
          disabled={isLoading}
          className={clsx(DesignTokens.button.primary, 'disabled:opacity-50')}
        >
          <Search className="w-4 h-4" />
          <span>{isLoading ? 'Buscando...' : 'Buscar'}</span>
        </button>
      </div>

      {/* Filtros expandidos */}
      {isExpanded && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
          {/* Status */}
          <div className="form-field">
            <label className="form-label">Status</label>
            <select
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
              className="input"
            >
              <option value="">Todos os status</option>
              <option value="pending">Pendente</option>
              <option value="approved">Aprovada</option>
              <option value="rejected">Rejeitada</option>
            </select>
          </div>

          {/* Tipo de Formulário */}
          <div className="form-field">
            <label className="form-label">Tipo de Formulário</label>
            <select
              value={filters.formType}
              onChange={(e) => handleFilterChange('formType', e.target.value)}
              className="input"
            >
              <option value="">Todos os tipos</option>
              <option value="solicitacao">Solicitação</option>
              <option value="relatorio">Relatório</option>
              <option value="formulario">Formulário</option>
              <option value="documento">Documento</option>
            </select>
          </div>

          {/* Submetido por */}
          <div className="form-field">
            <label className="form-label">Submetido por</label>
            <div className="relative">
              <User className="absolute left-4 top-1/2 transform -translate-y-1/2 w-4 h-4 text-japhub-text pointer-events-none" aria-hidden />
              <input
                type="text"
                placeholder="Nome ou email"
                value={filters.submitter}
                onChange={(e) => handleFilterChange('submitter', e.target.value)}
                className="input input-with-icon-left"
              />
            </div>
          </div>

          {/* Data Início */}
          <div className="form-field">
            <label className="form-label">Data Início</label>
            <div className="relative">
              <Calendar className="absolute left-4 top-1/2 transform -translate-y-1/2 w-4 h-4 text-japhub-text pointer-events-none" aria-hidden />
              <input
                type="date"
                value={filters.dateRange.start}
                onChange={(e) => handleDateRangeChange('start', e.target.value)}
                className="input input-with-icon-left"
              />
            </div>
          </div>

          {/* Data Fim */}
          <div className="form-field">
            <label className="form-label">Data Fim</label>
            <div className="relative">
              <Calendar className="absolute left-4 top-1/2 transform -translate-y-1/2 w-4 h-4 text-japhub-text pointer-events-none" aria-hidden />
              <input
                type="date"
                value={filters.dateRange.end}
                onChange={(e) => handleDateRangeChange('end', e.target.value)}
                className="input input-with-icon-left"
              />
            </div>
          </div>
        </div>
      )}

      {/* Filtros rápidos */}
      <div className="flex items-center space-x-2">
        <span className="text-sm text-japhub-gray-medium">Filtros rápidos:</span>
        {quickFilters.map((filter, index) => (
          <button
            key={index}
            onClick={filter.onClick}
            className={clsx(DesignTokens.button.secondary, 'text-sm px-3 py-1.5')}
          >
            {filter.label}
          </button>
        ))}
      </div>
    </div>
  )
}

