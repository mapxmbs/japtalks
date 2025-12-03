/**
 * Página principal do histórico de submissões
 * Layout responsivo com header, filtros e lista
 * Integração com useSubmissionHistory hook
 * Estados de loading, erro e vazio
 * Navegação mobile-friendly
 */

import React, { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useSubmissionHistory } from '../hooks/useSubmissionHistory'
import { LoadingSpinner } from '@japhub/shared'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { AnimatedWrapper } from '../components/ui/AnimatedWrapper'

// Componentes da Fase 2
import { SubmissionList } from '../components/submissions/SubmissionList'
import { SubmissionFilters } from '../components/submissions/SubmissionFilters'
import { SubmissionDetails } from '../components/submissions/SubmissionDetails'
import { SearchBar, useSearchHistory } from '../components/submissions/SearchBar'
import { SortOptions, useSortOptions } from '../components/submissions/SortOptions'
import { Pagination } from '../components/submissions/Pagination'
import { MobileNavigation } from '../components/submissions/MobileNavigation'
import { TouchGestures } from '../components/submissions/TouchGestures'
import { FormSubmission } from '../types/form'

const StatsCard = ({ stats }: { stats: any }) => {
  if (!stats) return null

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-4 sm:mb-6">
      <Card className="p-3 sm:p-4 text-center">
        <div className="text-xl sm:text-2xl font-bold text-blue-600">{stats.total}</div>
        <div className="text-xs sm:text-sm text-gray-500">Total</div>
      </Card>
      <Card className="p-3 sm:p-4 text-center">
        <div className="text-xl sm:text-2xl font-bold text-yellow-600">{stats.pending}</div>
        <div className="text-xs sm:text-sm text-gray-500">Pendentes</div>
      </Card>
      <Card className="p-3 sm:p-4 text-center">
        <div className="text-xl sm:text-2xl font-bold text-green-600">{stats.approved}</div>
        <div className="text-xs sm:text-sm text-gray-500">Aprovadas</div>
      </Card>
      <Card className="p-3 sm:p-4 text-center">
        <div className="text-xl sm:text-2xl font-bold text-red-600">{stats.rejected}</div>
        <div className="text-xs sm:text-sm text-gray-500">Rejeitadas</div>
      </Card>
    </div>
  )
}

export const SubmissionHistory: React.FC = () => {
  const { user } = useAuth()
  const [showFilters, setShowFilters] = useState(false)
  const [selectedSubmission, setSelectedSubmission] = useState<FormSubmission | null>(null)
  const [showDetails, setShowDetails] = useState(false)

  // Hook de busca
  const { recentSearches, addSearch } = useSearchHistory()
  
  // Hook de ordenação
  const { handleSortChange: handleSortChangeFromHook } = useSortOptions()

  const {
    // Estados
    submissions,
    stats,
    isLoading,
    isRefreshing,
    isLoadingMore,
    error,
    filters,
    searchQuery,
    hasMore,
    isEmpty,
    hasError,
    sortOption,
    
    // Ações
    applyFilters,
    search,
    clearSearch,
    setSortOption,
    loadMore,
    refreshSubmissions,
    clearError,
    retry,
    goToPage,
    setPageSize
  } = useSubmissionHistory({
    userId: user?.id || '',
    autoFetch: true
  })

  const handleViewDetails = (submission: FormSubmission) => {
    setSelectedSubmission(submission)
    setShowDetails(true)
  }

  const handleCloseDetails = () => {
    setShowDetails(false)
    setSelectedSubmission(null)
  }

  const handleResubmit = (submission: FormSubmission) => {
    // Implementar lógica de reenvio
    console.log('Reenviar submissão:', submission.id)
  }

  const handleDownload = (submission: FormSubmission) => {
    // Implementar lógica de download
    console.log('Download submissão:', submission.id)
  }

  // Handlers para novos componentes
  const handleSearch = (query: string) => {
    search(query)
    if (query.trim()) {
      addSearch(query)
    }
  }

  const handleSearchClear = () => {
    clearSearch()
  }

  const handleSortChange = (sort: any) => {
    setSortOption(sort)
    handleSortChangeFromHook(sort)
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center">
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-4">Acesso Negado</h2>
          <p className="text-sm sm:text-base text-gray-600">Você precisa estar logado para acessar o histórico de submissões.</p>
        </div>
      </div>
    )
  }

  return (
    <AnimatedWrapper type="fadeIn">
      <TouchGestures
        onPullToRefresh={refreshSubmissions}
        enablePullToRefresh={true}
        className="min-h-screen bg-gray-50"
      >
        {/* Header Mobile Otimizado */}
        <div className="bg-white shadow-sm border-b sticky top-0 z-40">
          <div className="px-3 sm:px-4 lg:px-6">
            {/* Header Principal */}
            <div className="flex items-center justify-between py-4">
              <div className="flex-1 min-w-0">
                <h1 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900 truncate">
                  Histórico de Submissões
                </h1>
                <p className="text-xs sm:text-sm text-gray-600 hidden sm:block">
                  Visualize e gerencie todas as suas submissões
                </p>
              </div>
              
              {/* Botões de Ação Mobile */}
              <div className="flex items-center space-x-2 ml-3">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setShowFilters(!showFilters)}
                  className="hidden sm:flex items-center space-x-1"
                >
                  <span>{showFilters ? 'Ocultar' : 'Mostrar'} Filtros</span>
                </Button>
                
                <Button 
                  variant="outline"
                  size="sm"
                  onClick={() => setShowFilters(!showFilters)}
                  className="sm:hidden"
                  aria-label="Filtros"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                  </svg>
                </Button>
                
                <Button 
                  onClick={refreshSubmissions}
                  disabled={isRefreshing}
                  size="sm"
                  className="hidden sm:flex"
                >
                  {isRefreshing ? 'Atualizando...' : 'Atualizar'}
                </Button>
                
                <Button 
                  onClick={refreshSubmissions}
                  disabled={isRefreshing}
                  size="sm"
                  className="sm:hidden"
                  aria-label="Atualizar"
                >
                  <svg className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                </Button>
              </div>
            </div>

            {/* Barra de Busca Mobile */}
            <div className="pb-4 sm:hidden">
              <SearchBar
                value={searchQuery}
                onChange={handleSearch}
                onClear={handleSearchClear}
                placeholder="Buscar submissões..."
                recentSearches={recentSearches}
                showQuickFilters={false}
                showRecentSearches={true}
                size="sm"
              />
            </div>
          </div>
        </div>

        {/* Conteúdo Principal */}
        <div className="px-3 sm:px-4 lg:px-6 py-4 sm:py-6 pb-20 sm:pb-6">
          {/* Estatísticas */}
          <StatsCard stats={stats} />

          {/* Barra de Busca Desktop */}
          <div className="hidden sm:block mb-6">
            <div className="flex flex-col lg:flex-row gap-4">
              {/* Busca */}
              <div className="flex-1">
                <SearchBar
                  value={searchQuery}
                  onChange={handleSearch}
                  onClear={handleSearchClear}
                  placeholder="Buscar submissões..."
                  recentSearches={recentSearches}
                  showQuickFilters={true}
                  showRecentSearches={true}
                  size="md"
                />
              </div>
              
              {/* Ordenação */}
              <div className="lg:w-64">
                <SortOptions
                  currentSort={sortOption}
                  onSortChange={handleSortChange}
                  variant="dropdown"
                  size="md"
                  showLabel={true}
                />
              </div>
            </div>
          </div>

          {/* Ordenação Mobile */}
          <div className="sm:hidden mb-4">
            <SortOptions
              currentSort={sortOption}
              onSortChange={handleSortChange}
              variant="buttons"
              size="sm"
              showLabel={false}
            />
          </div>

          {/* Filtros */}
          <SubmissionFilters
            filters={filters}
            onFiltersChange={applyFilters}
            onSearch={search}
            searchQuery={searchQuery}
            isCollapsible={true}
            defaultCollapsed={!showFilters}
          />

          {/* Estados de Erro */}
          {hasError && (
            <Card className="p-4 sm:p-6 mb-4 sm:mb-6 border-red-200 bg-red-50">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0">
                <div className="flex items-start sm:items-center">
                  <div className="text-red-600 mr-3 text-lg">⚠️</div>
                  <div>
                    <h3 className="text-red-800 font-medium text-sm sm:text-base">Erro ao carregar histórico</h3>
                    <p className="text-red-600 text-xs sm:text-sm mt-1">{error}</p>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2">
                  <Button variant="outline" size="sm" onClick={clearError} className="w-full sm:w-auto">
                    Fechar
                  </Button>
                  <Button size="sm" onClick={retry} className="w-full sm:w-auto">
                    Tentar Novamente
                  </Button>
                </div>
              </div>
            </Card>
          )}

          {/* Loading State */}
          {isLoading && !isRefreshing && (
            <div className="flex justify-center py-8 sm:py-12">
              <div className="text-center">
                <LoadingSpinner size="lg" />
                <p className="text-gray-600 text-sm mt-4">Carregando submissões...</p>
              </div>
            </div>
          )}

          {/* Empty State */}
          {isEmpty && !isLoading && (
            <Card className="p-6 sm:p-8 text-center">
              <div className="text-4xl sm:text-6xl mb-4">📋</div>
              <h3 className="text-lg sm:text-xl font-semibold text-gray-800 mb-2">
                Nenhuma submissão encontrada
              </h3>
              <p className="text-gray-600 text-sm sm:text-base mb-6 max-w-md mx-auto">
                Você ainda não fez nenhuma submissão. Comece preenchendo um formulário!
              </p>
              <Button 
                onClick={() => window.location.href = '/'}
                className="w-full sm:w-auto"
              >
                Ver Formulários
              </Button>
            </Card>
          )}

          {/* Lista de Submissões */}
          {!isEmpty && !isLoading && (
            <div className="space-y-4 sm:space-y-6">
              <SubmissionList
                submissions={submissions}
                onViewDetails={handleViewDetails}
                onResubmit={handleResubmit}
                onDownload={handleDownload}
                isLoading={isLoading}
                isLoadingMore={isLoadingMore}
                variant="cards"
              />

              {/* Paginação */}
              {submissions.length > 0 && (
                <Pagination
                  currentPage={1}
                  totalPages={Math.ceil(submissions.length / 10)}
                  totalItems={submissions.length}
                  itemsPerPage={10}
                  onPageChange={goToPage}
                  onLoadMore={loadMore}
                  isLoading={isLoading}
                  isLoadingMore={isLoadingMore}
                  hasMore={hasMore}
                  variant="auto"
                  showInfo={true}
                  showPageSize={false}
                  pageSizeOptions={[10, 20, 50]}
                  onPageSizeChange={setPageSize}
                />
              )}
            </div>
          )}

          {/* Loading More */}
          {isLoadingMore && (
            <div className="flex justify-center py-4">
              <div className="flex items-center space-x-2 text-gray-600">
                <LoadingSpinner size="sm" />
                <span className="text-sm">Carregando mais...</span>
              </div>
            </div>
          )}
        </div>

        {/* Modal de Detalhes */}
        {showDetails && selectedSubmission && (
          <SubmissionDetails
            submission={selectedSubmission}
            isOpen={showDetails}
            onClose={handleCloseDetails}
            onResubmit={handleResubmit}
            onDownload={handleDownload}
          />
        )}

        {/* Navegação Mobile */}
        <MobileNavigation
          onSearch={() => {
            const searchInput = document.querySelector('input[placeholder*="Buscar"]') as HTMLInputElement
            searchInput?.focus()
          }}
          onFilter={() => setShowFilters(!showFilters)}
          onSort={() => {
            // Implementar modal de ordenação mobile
            console.log('Abrir modal de ordenação')
          }}
          onRefresh={refreshSubmissions}
          onHome={() => window.location.href = '/'}
          isSearching={!!searchQuery}
          isFiltering={showFilters}
          isRefreshing={isRefreshing}
        />
      </TouchGestures>
    </AnimatedWrapper>
  )
}

export default SubmissionHistory