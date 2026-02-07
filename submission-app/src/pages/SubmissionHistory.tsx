/**
 * Página de Histórico de Submissões - Design Moderno
 * 
 * Visual estilo JotForm com cards organizados por status
 * - Stats cards com gradientes e ícones
 * - Lista de submissões com visual moderno
 * - Filtros e busca elegantes
 * - 100% responsivo
 */

import React, { useState } from 'react'
import { Link } from 'react-router-dom'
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
import { 
  ClipboardList, 
  Clock, 
  CheckCircle, 
  XCircle, 
  Search, 
  Filter, 
  RefreshCw,
  Home,
  FileText,
  Sparkles,
  AlertCircle,
  ChevronLeft,
  ArrowUpDown,
  TrendingUp
} from 'lucide-react'

const StatsCard = ({ stats }: { stats: any }) => {
  if (!stats) return null

  const statsConfig = [
    {
      label: 'Total',
      value: stats.total,
      icon: ClipboardList,
      color: '#6366f1',
      bgColor: 'bg-primary-50',
      textColor: 'text-primary-600'
    },
    {
      label: 'Pendentes',
      value: stats.pending,
      icon: Clock,
      color: '#f59e0b',
      bgColor: 'bg-warning-50',
      textColor: 'text-warning-600'
    },
    {
      label: 'Aprovadas',
      value: stats.approved,
      icon: CheckCircle,
      color: '#10b981',
      bgColor: 'bg-success-50',
      textColor: 'text-success-600'
    },
    {
      label: 'Rejeitadas',
      value: stats.rejected,
      icon: XCircle,
      color: '#ef4444',
      bgColor: 'bg-danger-50',
      textColor: 'text-danger-600'
    }
  ]

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      {statsConfig.map((stat, index) => {
        const Icon = stat.icon
        return (
          <div 
            key={stat.label}
            className="relative bg-white rounded-2xl border border-neutral-200 p-4 sm:p-5 overflow-hidden group hover:shadow-lg transition-all duration-300 animate-fade-in"
            style={{ animationDelay: `${index * 100}ms` }}
          >
            {/* Background decoration */}
            <div 
              className="absolute -top-6 -right-6 w-20 h-20 rounded-full opacity-10 transition-transform group-hover:scale-150"
              style={{ backgroundColor: stat.color }}
            />
            
            <div className="relative flex items-center gap-4">
              <div 
                className={`w-12 h-12 rounded-xl flex items-center justify-center ${stat.bgColor}`}
              >
                <Icon className={`w-6 h-6 ${stat.textColor}`} />
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-bold text-neutral-900">
                  {stat.value}
                </div>
                <div className="text-sm text-neutral-500">{stat.label}</div>
              </div>
            </div>
          </div>
        )
      })}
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
      <div className="min-h-screen bg-gradient-to-br from-neutral-50 via-white to-primary-50/30 flex items-center justify-center p-4">
        <div className="text-center max-w-md">
          <div className="w-20 h-20 bg-warning-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <AlertCircle className="w-10 h-10 text-warning-600" />
          </div>
          <h2 className="text-2xl font-bold text-neutral-900 mb-3">Acesso Restrito</h2>
          <p className="text-neutral-600 mb-8">
            Você precisa estar logado para acessar o histórico de submissões.
          </p>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 btn btn-primary px-6 py-3"
          >
            Fazer Login
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-neutral-50 via-white to-primary-50/30">
      {/* Header fixo moderno */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-neutral-200/50">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            {/* Voltar */}
            <Link 
              to="/" 
              className="flex items-center gap-2 text-neutral-600 hover:text-neutral-900 transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
              <span className="hidden sm:inline text-sm font-medium">Formulários</span>
            </Link>
            
            {/* Título */}
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
                <ClipboardList className="w-4 h-4 text-white" />
              </div>
              <span className="font-semibold text-neutral-900">Meu Histórico</span>
            </div>
            
            {/* Ações */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`p-2 rounded-lg transition-all ${
                  showFilters 
                    ? 'bg-primary-100 text-primary-600' 
                    : 'text-neutral-500 hover:bg-neutral-100'
                }`}
                title="Filtros"
              >
                <Filter className="w-5 h-5" />
              </button>
              <button
                onClick={refreshSubmissions}
                disabled={isRefreshing}
                className="p-2 rounded-lg text-neutral-500 hover:bg-neutral-100 transition-all disabled:opacity-50"
                title="Atualizar"
              >
                <RefreshCw className={`w-5 h-5 ${isRefreshing ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>
        </div>
      </header>

      <TouchGestures
        onPullToRefresh={refreshSubmissions}
        enablePullToRefresh={true}
      >
        {/* Hero Section */}
        <div className="relative overflow-hidden">
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute -top-24 -right-24 w-96 h-96 bg-primary-100 rounded-full blur-3xl opacity-50" />
          </div>
          
          <div className="relative max-w-6xl mx-auto px-4 py-8 sm:py-12">
            <div className="text-center mb-8">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary-100 text-primary-700 rounded-full text-sm font-medium mb-4">
                <TrendingUp className="w-4 h-4" />
                <span>Acompanhe suas submissões</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold text-neutral-900 mb-3">
                Histórico de Submissões
              </h1>
              <p className="text-neutral-600 max-w-lg mx-auto">
                Visualize e acompanhe o status de todas as suas respostas enviadas
              </p>
            </div>
            
            {/* Stats Cards */}
            <StatsCard stats={stats} />
          </div>
        </div>

        {/* Conteúdo Principal */}
        <div className="max-w-6xl mx-auto px-4 pb-24 sm:pb-8">
          {/* Barra de Busca e Ordenação */}
          <div className="bg-white rounded-2xl border border-neutral-200 p-4 mb-6 shadow-sm">
            <div className="flex flex-col sm:flex-row gap-4">
              {/* Busca */}
              <div className="flex-1 relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => handleSearch(e.target.value)}
                  placeholder="Buscar por formulário..."
                  className="w-full pl-12 pr-4 py-3 bg-neutral-50 border-2 border-neutral-200 rounded-xl focus:bg-white focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 outline-none transition-all"
                />
                {searchQuery && (
                  <button
                    onClick={handleSearchClear}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
                  >
                    ✕
                  </button>
                )}
              </div>
              
              {/* Ordenação */}
              <div className="sm:w-56">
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

          {/* Filtros Avançados */}
          {showFilters && (
            <div className="mb-6 animate-fade-in">
              <SubmissionFilters
                filters={filters}
                onFiltersChange={applyFilters}
                onSearch={search}
                searchQuery={searchQuery}
                isCollapsible={false}
                defaultCollapsed={false}
              />
            </div>
          )}

          {/* Estados de Erro */}
          {hasError && (
            <div className="bg-danger-50 border-2 border-danger-200 rounded-2xl p-6 mb-6 animate-fade-in">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-danger-100 rounded-xl flex items-center justify-center flex-shrink-0">
                  <AlertCircle className="w-6 h-6 text-danger-600" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-danger-900 mb-1">Erro ao carregar histórico</h3>
                  <p className="text-sm text-danger-700 mb-4">{error}</p>
                  <div className="flex gap-3">
                    <button
                      onClick={clearError}
                      className="px-4 py-2 text-sm font-medium text-danger-700 hover:bg-danger-100 rounded-lg transition-colors"
                    >
                      Fechar
                    </button>
                    <button
                      onClick={retry}
                      className="px-4 py-2 text-sm font-medium bg-danger-600 text-white rounded-lg hover:bg-danger-700 transition-colors"
                    >
                      Tentar Novamente
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Loading State */}
          {isLoading && !isRefreshing && (
            <div className="flex justify-center py-16">
              <div className="text-center">
                <div className="relative">
                  <div className="w-16 h-16 border-4 border-primary-200 rounded-full animate-spin border-t-primary-600 mx-auto" />
                  <Sparkles className="w-6 h-6 text-primary-600 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                </div>
                <p className="text-neutral-600 mt-4 font-medium">Carregando submissões...</p>
              </div>
            </div>
          )}

          {/* Empty State */}
          {isEmpty && !isLoading && (
            <div className="bg-white rounded-3xl border border-neutral-200 p-8 sm:p-12 text-center">
              <div className="w-24 h-24 bg-neutral-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <FileText className="w-12 h-12 text-neutral-300" />
              </div>
              <h3 className="text-xl font-semibold text-neutral-900 mb-2">
                {searchQuery ? 'Nenhuma submissão encontrada' : 'Sem submissões ainda'}
              </h3>
              <p className="text-neutral-500 mb-8 max-w-md mx-auto">
                {searchQuery 
                  ? `Não encontramos resultados para "${searchQuery}"`
                  : 'Você ainda não enviou nenhum formulário. Comece agora!'
                }
              </p>
              {searchQuery ? (
                <button
                  onClick={handleSearchClear}
                  className="btn btn-outline px-6 py-3"
                >
                  Limpar busca
                </button>
              ) : (
                <Link to="/" className="btn btn-primary px-6 py-3 inline-flex items-center gap-2">
                  <FileText className="w-5 h-5" />
                  Ver Formulários
                </Link>
              )}
            </div>
          )}

          {/* Lista de Submissões */}
          {!isEmpty && !isLoading && (
            <div className="space-y-4">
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
                <div className="mt-8">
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
                </div>
              )}
            </div>
          )}

          {/* Loading More */}
          {isLoadingMore && (
            <div className="flex justify-center py-6">
              <div className="flex items-center gap-3 text-neutral-600">
                <div className="w-5 h-5 border-2 border-primary-200 rounded-full animate-spin border-t-primary-600" />
                <span className="text-sm font-medium">Carregando mais...</span>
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
            console.log('Abrir modal de ordenação')
          }}
          onRefresh={refreshSubmissions}
          onHome={() => window.location.href = '/'}
          isSearching={!!searchQuery}
          isFiltering={showFilters}
          isRefreshing={isRefreshing}
        />
      </TouchGestures>
    </div>
  )
}

export default SubmissionHistory