import React, { useRef, useCallback } from 'react'
import { Search, Filter, Calendar, User, X } from 'lucide-react'
import clsx from 'clsx'
import { DesignTokens } from '@japhub/shared'

interface SubmissionFiltersProps {
  filters: {
    status: string
    sector: string
    search?: string
    dateRange: {
      start: string
      end: string
    }
  }
  onFiltersChange: (filters: any) => void
}

export const SubmissionFilters: React.FC<SubmissionFiltersProps> = ({
  filters,
  onFiltersChange
}) => {
  const [isExpanded, setIsExpanded] = React.useState(false)
  const [searchInput, setSearchInput] = React.useState(filters.search || '')
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const handleFilterChange = (key: string, value: any) => {
    onFiltersChange({
      ...filters,
      [key]: value
    })
  }

  const handleSearchChange = useCallback((value: string) => {
    setSearchInput(value)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      onFiltersChange((prev: any) => ({ ...prev, search: value }))
    }, 400)
  }, [onFiltersChange])

  const handleDateRangeChange = (key: string, value: string) => {
    onFiltersChange({
      ...filters,
      dateRange: {
        ...filters.dateRange,
        [key]: value
      }
    })
  }

  const clearFilters = () => {
    setSearchInput('')
    onFiltersChange({
      status: '',
      sector: '',
      search: '',
      dateRange: {
        start: '',
        end: ''
      }
    })
  }

  const hasActiveFilters = filters.status || filters.sector || filters.search || filters.dateRange.start || filters.dateRange.end

  return (
    <div className="card p-4">
      {/* Buscar pessoa */}
      <div className="mb-4">
        <label className="form-label text-sm font-medium text-japhub-gray-dark mb-1.5 block">Buscar pessoa</label>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Nome ou e-mail..."
            className="input pl-10 w-full"
          />
          {searchInput && (
            <button
              onClick={() => handleSearchChange('')}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <Filter className="w-5 h-5 text-japhub-gray-medium" />
          <h3 className="text-xl font-medium text-japhub-text">
            Filtros
          </h3>
          {hasActiveFilters && (
            <span className="badge badge-primary">
              {[filters.status, filters.sector, filters.search, filters.dateRange.start, filters.dateRange.end]
                .filter(Boolean).length} ativo(s)
            </span>
          )}
        </div>
        <div className="flex items-center space-x-2">
          {hasActiveFilters && (
            <button
              onClick={clearFilters}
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

      {isExpanded && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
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

          {/* Setor */}
          <div className="form-field">
            <label className="form-label">Setor</label>
            <select
              value={filters.sector}
              onChange={(e) => handleFilterChange('sector', e.target.value)}
              className="input"
            >
              <option value="">Todos os setores</option>
              <option value="ti">TI</option>
              <option value="rh">RH</option>
              <option value="financeiro">Financeiro</option>
              <option value="vendas">Vendas</option>
              <option value="marketing">Marketing</option>
            </select>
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
      <div className="flex items-center space-x-2 mt-4">
        <span className="text-sm text-japhub-gray-medium">Filtros rápidos:</span>
        <button
          onClick={() => handleFilterChange('status', 'pending')}
          className={clsx(
            filters.status === 'pending'
              ? DesignTokens.button.primary
              : DesignTokens.button.secondary,
            'text-sm px-3 py-1.5'
          )}
        >
          Pendentes
        </button>
        <button
          onClick={() => handleFilterChange('status', 'approved')}
          className={clsx(
            filters.status === 'approved'
              ? DesignTokens.button.primary
              : DesignTokens.button.secondary,
            'text-sm px-3 py-1.5'
          )}
        >
          Aprovadas
        </button>
        <button
          onClick={() => handleFilterChange('status', 'rejected')}
          className={clsx(
            filters.status === 'rejected'
              ? DesignTokens.button.danger
              : DesignTokens.button.secondary,
            'text-sm px-3 py-1.5'
          )}
        >
          Rejeitadas
        </button>
        <button
          onClick={() => {
            const today = new Date().toISOString().split('T')[0]
            handleDateRangeChange('start', today)
            handleDateRangeChange('end', today)
          }}
          className={clsx(DesignTokens.button.secondary, 'text-sm px-3 py-1.5')}
        >
          Hoje
        </button>
        <button
          onClick={() => {
            const today = new Date()
            const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)
            handleDateRangeChange('start', weekAgo.toISOString().split('T')[0])
            handleDateRangeChange('end', today.toISOString().split('T')[0])
          }}
          className={clsx(DesignTokens.button.secondary, 'text-sm px-3 py-1.5')}
        >
          Última semana
        </button>
      </div>
    </div>
  )
}
