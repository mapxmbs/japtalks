/**
 * Navegação mobile otimizada
 * Bottom navigation para ações principais
 * Swipe gestures para navegação
 * Touch-friendly buttons
 */

import React from 'react'
import { Search, Filter, SortAsc, RefreshCw, Home } from 'lucide-react'
import { Button } from '../ui/Button'

interface MobileNavigationProps {
  onSearch: () => void
  onFilter: () => void
  onSort: () => void
  onRefresh: () => void
  onHome: () => void
  isSearching?: boolean
  isFiltering?: boolean
  isRefreshing?: boolean
  className?: string
}

export const MobileNavigation: React.FC<MobileNavigationProps> = ({
  onSearch,
  onFilter,
  onSort,
  onRefresh,
  onHome,
  isSearching = false,
  isFiltering = false,
  isRefreshing = false,
  className = ''
}) => {
  return (
    <div className={`fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-40 sm:hidden ${className}`}>
      <div className="flex items-center justify-around py-2 px-4">
        {/* Home */}
        <Button
          variant="ghost"
          size="sm"
          onClick={onHome}
          className="flex flex-col items-center space-y-1 p-2 touch-manipulation"
          aria-label="Início"
        >
          <Home className="w-5 h-5" />
          <span className="text-xs">Início</span>
        </Button>

        {/* Search */}
        <Button
          variant="ghost"
          size="sm"
          onClick={onSearch}
          className={`flex flex-col items-center space-y-1 p-2 touch-manipulation ${
            isSearching ? 'text-blue-600 bg-blue-50' : ''
          }`}
          aria-label="Buscar"
        >
          <Search className="w-5 h-5" />
          <span className="text-xs">Buscar</span>
        </Button>

        {/* Filter */}
        <Button
          variant="ghost"
          size="sm"
          onClick={onFilter}
          className={`flex flex-col items-center space-y-1 p-2 touch-manipulation ${
            isFiltering ? 'text-blue-600 bg-blue-50' : ''
          }`}
          aria-label="Filtros"
        >
          <Filter className="w-5 h-5" />
          <span className="text-xs">Filtros</span>
        </Button>

        {/* Sort */}
        <Button
          variant="ghost"
          size="sm"
          onClick={onSort}
          className="flex flex-col items-center space-y-1 p-2 touch-manipulation"
          aria-label="Ordenar"
        >
          <SortAsc className="w-5 h-5" />
          <span className="text-xs">Ordenar</span>
        </Button>

        {/* Refresh */}
        <Button
          variant="ghost"
          size="sm"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="flex flex-col items-center space-y-1 p-2 touch-manipulation"
          aria-label="Atualizar"
        >
          <RefreshCw className={`w-5 h-5 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span className="text-xs">Atualizar</span>
        </Button>
      </div>
    </div>
  )
}

export default MobileNavigation
