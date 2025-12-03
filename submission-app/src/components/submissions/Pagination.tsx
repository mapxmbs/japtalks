/**
 * Paginação responsiva
 * Mobile: "Carregar mais" infinito
 * Desktop: Números de página
 * Informações: "X de Y resultados"
 * Performance: lazy loading
 */

import React from 'react'
import { ChevronLeft, ChevronRight, MoreHorizontal, Loader2 } from 'lucide-react'
import { Button } from '../ui/Button'

interface PaginationProps {
  currentPage: number
  totalPages: number
  totalItems: number
  itemsPerPage: number
  onPageChange: (page: number) => void
  onLoadMore?: () => void
  isLoading?: boolean
  isLoadingMore?: boolean
  hasMore?: boolean
  variant?: 'numbers' | 'infinite' | 'auto'
  className?: string
  size?: 'sm' | 'md' | 'lg'
  showInfo?: boolean
  showPageSize?: boolean
  pageSizeOptions?: number[]
  onPageSizeChange?: (size: number) => void
}

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  totalItems,
  itemsPerPage,
  onPageChange,
  onLoadMore,
  isLoading = false,
  isLoadingMore = false,
  hasMore = false,
  variant = 'auto',
  className = '',
  size = 'md',
  showInfo = true,
  showPageSize = false,
  pageSizeOptions = [10, 20, 50, 100],
  onPageSizeChange
}) => {
  // Removido - não usado

  const buttonSizeClasses = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base'
  }

  // Determinar variante baseada no tamanho da tela
  const actualVariant = variant === 'auto' 
    ? (window.innerWidth < 768 ? 'infinite' : 'numbers')
    : variant

  // Calcular informações de paginação
  const startItem = (currentPage - 1) * itemsPerPage + 1
  const endItem = Math.min(currentPage * itemsPerPage, totalItems)
  const hasNextPage = currentPage < totalPages
  const hasPrevPage = currentPage > 1

  // Gerar números de página para exibição
  const getPageNumbers = () => {
    const delta = 2
    const range = []
    const rangeWithDots = []

    for (let i = Math.max(2, currentPage - delta); i <= Math.min(totalPages - 1, currentPage + delta); i++) {
      range.push(i)
    }

    if (currentPage - delta > 2) {
      rangeWithDots.push(1, '...')
    } else {
      rangeWithDots.push(1)
    }

    rangeWithDots.push(...range)

    if (currentPage + delta < totalPages - 1) {
      rangeWithDots.push('...', totalPages)
    } else if (totalPages > 1) {
      rangeWithDots.push(totalPages)
    }

    return rangeWithDots
  }

  const renderPageNumbers = () => {
    const pageNumbers = getPageNumbers()

    return pageNumbers.map((page, index) => {
      if (page === '...') {
        return (
          <span
            key={`dots-${index}`}
            className={`flex items-center justify-center ${buttonSizeClasses[size]} text-gray-500`}
          >
            <MoreHorizontal className="w-4 h-4" />
          </span>
        )
      }

      const pageNum = page as number
      const isCurrentPage = pageNum === currentPage

      return (
        <Button
          key={pageNum}
          variant={isCurrentPage ? 'primary' : 'outline'}
          size={size}
          onClick={() => onPageChange(pageNum)}
          disabled={isLoading}
          className={`
            ${buttonSizeClasses[size]} 
            ${isCurrentPage ? 'bg-blue-600 text-white' : ''}
          `}
        >
          {pageNum}
        </Button>
      )
    })
  }

  const renderInfiniteScroll = () => (
    <div className="flex flex-col items-center space-y-3 sm:space-y-4">
      {showInfo && (
        <div className="text-xs sm:text-sm text-gray-600 text-center px-4">
          Mostrando {startItem}-{endItem} de {totalItems} resultados
        </div>
      )}
      
      {hasMore && (
        <Button
          onClick={onLoadMore}
          disabled={isLoadingMore}
          className="w-full sm:w-auto touch-manipulation"
          size={size}
        >
          {isLoadingMore ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              <span>Carregando...</span>
            </>
          ) : (
            <span>Carregar Mais</span>
          )}
        </Button>
      )}
    </div>
  )

  const renderNumberPagination = () => (
    <div className="flex flex-col space-y-4">
      {/* Informações */}
      {showInfo && (
        <div className="flex items-center justify-between text-sm text-gray-600">
          <div>
            Mostrando {startItem}-{endItem} de {totalItems} resultados
          </div>
          {showPageSize && onPageSizeChange && (
            <div className="flex items-center space-x-2">
              <span>Itens por página:</span>
              <select
                value={itemsPerPage}
                onChange={(e) => onPageSizeChange(Number(e.target.value))}
                className="px-2 py-1 border border-gray-300 rounded text-sm"
              >
                {pageSizeOptions.map(size => (
                  <option key={size} value={size}>{size}</option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      {/* Navegação */}
      <div className="flex items-center justify-center space-x-1">
        {/* Botão anterior */}
        <Button
          variant="outline"
          size={size}
          onClick={() => onPageChange(currentPage - 1)}
          disabled={!hasPrevPage || isLoading}
          className={buttonSizeClasses[size]}
        >
          <ChevronLeft className="w-4 h-4" />
        </Button>

        {/* Números de página */}
        {renderPageNumbers()}

        {/* Botão próximo */}
        <Button
          variant="outline"
          size={size}
          onClick={() => onPageChange(currentPage + 1)}
          disabled={!hasNextPage || isLoading}
          className={buttonSizeClasses[size]}
        >
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  )

  // Não renderizar se não há páginas
  if (totalPages <= 1 && !hasMore) {
    return null
  }

  return (
    <div className={`flex justify-center ${className}`}>
      {actualVariant === 'infinite' ? renderInfiniteScroll() : renderNumberPagination()}
    </div>
  )
}

// Componente compacto para uso em headers
export const PaginationCompact: React.FC<Omit<PaginationProps, 'showInfo' | 'showPageSize'>> = (props) => (
  <Pagination
    {...props}
    showInfo={false}
    showPageSize={false}
    size="sm"
  />
)

// Hook para gerenciar paginação
export const usePagination = (
  initialPage: number = 1,
  initialPageSize: number = 10
) => {
  const [currentPage, setCurrentPage] = React.useState(initialPage)
  const [pageSize, setPageSize] = React.useState(initialPageSize)

  const goToPage = (page: number) => {
    setCurrentPage(page)
  }

  const goToNextPage = () => {
    setCurrentPage(prev => prev + 1)
  }

  const goToPrevPage = () => {
    setCurrentPage(prev => Math.max(1, prev - 1))
  }

  const goToFirstPage = () => {
    setCurrentPage(1)
  }

  const goToLastPage = (totalPages: number) => {
    setCurrentPage(totalPages)
  }

  const changePageSize = (newSize: number) => {
    setPageSize(newSize)
    setCurrentPage(1) // Reset para primeira página
  }

  const resetPagination = () => {
    setCurrentPage(1)
    setPageSize(initialPageSize)
  }

  return {
    currentPage,
    pageSize,
    goToPage,
    goToNextPage,
    goToPrevPage,
    goToFirstPage,
    goToLastPage,
    changePageSize,
    resetPagination
  }
}

// Componente para indicador de página atual
export const PageIndicator: React.FC<{
  currentPage: number
  totalPages: number
  className?: string
}> = ({ currentPage, totalPages, className = '' }) => (
  <div className={`text-sm text-gray-600 ${className}`}>
    Página {currentPage} de {totalPages}
  </div>
)

export default Pagination
