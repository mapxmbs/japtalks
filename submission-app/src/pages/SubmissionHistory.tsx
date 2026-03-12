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
import toast from 'react-hot-toast'
import { useAuth } from '../contexts/AuthContext'
import { generateSubmissionPdf } from '../utils/submissionPdf'
import { formApi } from '../services/formApi'
import { AppLayout } from '../components/layout/AppLayout'
import { Loading } from '../components/layout/Loading'
import { useSubmissionHistory } from '../hooks/useSubmissionHistory'
// Componentes da Fase 2
import { SubmissionList } from '../components/submissions/SubmissionList'
import { SubmissionFilters } from '../components/submissions/SubmissionFilters'
import { SubmissionDetails } from '../components/submissions/SubmissionDetails'
import { useSearchHistory } from '../components/submissions/SearchBar'
import { SortOptions, useSortOptions } from '../components/submissions/SortOptions'
import { Pagination } from '../components/submissions/Pagination'
import { MobileNavigation } from '../components/submissions/MobileNavigation'
import { TouchGestures } from '../components/submissions/TouchGestures'
import { FormSubmission } from '../types/form'
import { icons } from '../config/icons'
import { 
  ClipboardList, 
  Clock, 
  CheckCircle, 
  XCircle, 
  Search, 
  Filter, 
  RefreshCw,
  FileText,
  AlertCircle,
  TrendingUp
} from 'lucide-react'

type StatusFilterValue = 'all' | 'pending' | 'approved' | 'rejected'

const StatsCard = ({ stats, activeStatus, onStatusClick }: { stats: any; activeStatus: StatusFilterValue; onStatusClick: (status: StatusFilterValue) => void }) => {
  if (!stats) return null

  const statsConfig = [
    { label: 'Total', value: stats.total, icon: ClipboardList, bgColor: 'bg-japhub-gray-light', textColor: 'text-japhub-gray-dark', status: 'all' as const },
    { label: 'Pendentes', value: stats.pending, icon: Clock, bgColor: 'bg-japhub-gray-light', textColor: 'text-japhub-gray-dark', status: 'pending' as const },
    { label: 'Aprovadas', value: stats.approved, icon: CheckCircle, bgColor: 'bg-emerald-50', textColor: 'text-emerald-700', status: 'approved' as const },
    { label: 'Rejeitadas', value: stats.rejected, icon: XCircle, bgColor: 'bg-red-50', textColor: 'text-red-700', status: 'rejected' as const },
  ]

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      {statsConfig.map((stat, index) => {
        const Icon = stat.icon
        const isActive = activeStatus === stat.status
        return (
          <button
            type="button"
            key={stat.label}
            onClick={() => onStatusClick(stat.status)}
            className={`w-full text-left bg-white rounded-xl border border-gray-200 shadow-sm p-5 hover:shadow-md transition-all duration-200 cursor-pointer ${
              isActive ? 'border-japhub-gray-dark ring-2 ring-japhub-gray-dark/20' : 'hover:border-japhub-gray-dark/30'
            }`}
            style={{ animationDelay: `${index * 100}ms` }}
          >
            <div className="flex items-center gap-4">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${stat.bgColor} border border-gray-200`}>
                <Icon className={`w-5 h-5 ${stat.textColor}`} strokeWidth={2} />
              </div>
              <div>
                <div className="text-3xl font-bold text-japhub-black tabular-nums">
                  {stat.value}
                </div>
                <div className="text-xs font-semibold text-japhub-gray-medium uppercase tracking-wide">
                  {stat.label}
                </div>
              </div>
            </div>
          </button>
        )
      })}
    </div>
  )
}

export const SubmissionHistory: React.FC = () => {
  const { user, isLoading: authLoading } = useAuth()
  const [showFilters, setShowFilters] = useState(false)
  const [selectedSubmission, setSelectedSubmission] = useState<FormSubmission | null>(null)
  const [showDetails, setShowDetails] = useState(false)
  const [downloadingPdf, setDownloadingPdf] = useState(false)

  // Hook de busca
  const { addSearch } = useSearchHistory()
  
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
    setStatusFilter,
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

  const handleDownload = async (submission: FormSubmission) => {
    setDownloadingPdf(true)
    try {
      let fullSubmission: FormSubmission
      try {
        const response = await formApi.getSubmission(submission.id)
        fullSubmission =
          response && typeof (response as any).data === 'object' && (response as any).data?.id
            ? ((response as any).data as FormSubmission)
            : (response as FormSubmission)
      } catch (apiErr: any) {
        console.warn('[PDF] API da submissão falhou, usando dados do modal:', apiErr?.message)
        fullSubmission = submission
      }
      if (!fullSubmission?.id) {
        throw new Error('Dados da submissão não disponíveis')
      }
      let formFields: Array<{ id: string; label: string }> = []
      try {
        const form = await formApi.getForm(fullSubmission.formId)
        formFields = form?.formSchema?.fields?.map((f) => ({ id: f.id, label: f.label || f.id })) ?? []
      } catch (_) {}
      const logoUrl =
        typeof window !== 'undefined'
          ? (icons.logoJaphub.startsWith('http') ? icons.logoJaphub : `${window.location.origin}${icons.logoJaphub}`)
          : undefined
      const textureUrl =
        typeof window !== 'undefined'
          ? (icons.circuloJapurabilidade.startsWith('http')
              ? icons.circuloJapurabilidade
              : `${window.location.origin}${icons.circuloJapurabilidade}`)
          : undefined
      await generateSubmissionPdf(fullSubmission, { logoUrl, textureUrl, formFields })
      toast.success('PDF baixado com sucesso')
    } catch (err: any) {
      console.error('[PDF] Erro ao gerar PDF:', err?.message, err)
      toast.error(err?.message || 'Não foi possível gerar o PDF. Tente novamente.')
    } finally {
      setDownloadingPdf(false)
    }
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

  // Tela de transição até o usuário/permissões estarem prontos (evita sidebar com delay)
  if (authLoading) {
    return <Loading />
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-japhub-gray-light flex items-center justify-center p-4">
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
    <AppLayout user={user}>
      <div className="flex-1 overflow-auto">
        <div className="relative min-h-full bg-japhub-gray-light">
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `
                linear-gradient(135deg, rgba(62,63,64,0.04) 0%, transparent 45%),
                linear-gradient(225deg, rgba(240,239,238,0.9) 0%, transparent 40%),
                radial-gradient(ellipse 80% 50% at 80% 0%, rgba(62,63,64,0.05) 0%, transparent 50%)
              `,
            }}
          />
          <TouchGestures
            onPullToRefresh={refreshSubmissions}
            enablePullToRefresh={true}
          >
            <div className="relative p-6 lg:p-8 xl:p-10">
              {/* Hero — padrão JAPHub: ícone 10x10, título e subtítulo */}
              <div className="mb-8">
                <div className="flex items-center gap-4 mb-2">
                  <div className="w-10 h-10 rounded-xl bg-japhub-gray-dark flex items-center justify-center flex-shrink-0">
                    <ClipboardList className="w-5 h-5 text-white" strokeWidth={2} />
                  </div>
                  <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-japhub-black tracking-tight">
                      Histórico de Submissões
                    </h1>
                    <p className="text-base text-japhub-gray-medium mt-0.5">
                      Visualize e acompanhe o status de todas as suas respostas enviadas
                    </p>
                  </div>
                </div>
              </div>

              {/* Stats Cards — clicáveis como filtro por status */}
              <StatsCard
                stats={stats}
                activeStatus={filters.status || 'all'}
                onStatusClick={setStatusFilter}
              />

              {/* Barra de Busca e Ordenação */}
              <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 mb-6">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-japhub-gray-medium" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => handleSearch(e.target.value)}
                  placeholder="Buscar por formulário..."
                  className="w-full pl-12 pr-4 py-3 bg-japhub-gray-light/50 border border-gray-200 rounded-xl focus:bg-white focus:border-japhub-gray-dark/40 focus:ring-2 focus:ring-japhub-gray-dark/10 outline-none transition-all text-japhub-black"
                />
                {searchQuery && (
                  <button
                    onClick={handleSearchClear}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-japhub-gray-medium hover:text-japhub-black"
                  >
                    ✕
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2 sm:w-auto">
                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className={`p-2.5 rounded-xl transition-all ${
                    showFilters
                      ? 'bg-japhub-gray-dark text-white'
                      : 'text-japhub-gray-medium hover:bg-japhub-gray-light border border-gray-200'
                  }`}
                  title="Filtros"
                >
                  <Filter className="w-5 h-5" />
                </button>
                <button
                  onClick={refreshSubmissions}
                  disabled={isRefreshing}
                  className="p-2.5 rounded-xl text-japhub-gray-medium hover:bg-japhub-gray-light border border-gray-200 transition-all disabled:opacity-50"
                  title="Atualizar"
                >
                  <RefreshCw className={`w-5 h-5 ${isRefreshing ? 'animate-spin' : ''}`} />
                </button>
                <div className="sm:w-44">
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
            <div className="bg-danger-50 border border-danger-200 rounded-xl p-6 mb-6 animate-fade-in">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 bg-danger-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  <AlertCircle className="w-5 h-5 text-danger-600" strokeWidth={2} />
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
            <div className="flex items-center justify-center py-16 bg-japhub-gray-light/50 rounded-xl">
              <div className="text-center">
                <img
                  src={icons.logoJaphub}
                  alt=""
                  className="w-14 h-14 mx-auto mb-4 opacity-90 animate-spin"
                  aria-hidden
                />
                <p className="text-japhub-gray-dark text-sm font-medium">Carregando</p>
              </div>
            </div>
          )}

          {/* Empty State — mensagem conforme filtro de status ou busca */}
          {isEmpty && !isLoading && (
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 lg:p-8 text-center">
              <div className="w-16 h-16 bg-japhub-gray-light rounded-xl flex items-center justify-center mx-auto mb-5 border border-gray-200">
                <FileText className="w-8 h-8 text-japhub-gray-medium" strokeWidth={2} />
              </div>
              <h3 className="text-lg font-bold text-japhub-black mb-1">
                {searchQuery
                  ? 'Nenhuma submissão encontrada'
                  : filters.status === 'approved'
                    ? 'Nenhuma submissão aprovada'
                    : filters.status === 'rejected'
                      ? 'Nenhuma submissão rejeitada'
                      : filters.status === 'pending'
                        ? 'Nenhuma submissão pendente'
                        : 'Sem submissões ainda'}
              </h3>
              <p className="text-sm text-japhub-gray-medium mb-6 max-w-md mx-auto">
                {searchQuery
                  ? `Não encontramos resultados para "${searchQuery}". Tente outro termo ou limpe o filtro.`
                  : filters.status && filters.status !== 'all'
                    ? 'Não há submissões com esse status. Clique em "Total" ou em outro card para ver outras.'
                    : 'Você ainda não enviou nenhum formulário. Comece agora!'}
              </p>
              {searchQuery ? (
                <button
                  onClick={handleSearchClear}
                  className="btn btn-outline px-6 py-3"
                >
                  Limpar busca
                </button>
              ) : filters.status && filters.status !== 'all' ? (
                <button
                  onClick={() => setStatusFilter('all')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-gray-200 bg-white text-japhub-gray-dark font-medium hover:bg-japhub-gray-light transition-colors"
                >
                  Ver todas as submissões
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
              <div className="flex items-center gap-3 text-japhub-gray-medium">
                <div className="w-5 h-5 border-2 border-japhub-gray-dark/30 rounded-full animate-spin border-t-japhub-gray-dark" />
                <span className="text-sm font-medium">Carregando mais...</span>
              </div>
            </div>
          )}
            </div>
          </TouchGestures>
        </div>
      </div>

        {/* Modal de Detalhes */}
        {showDetails && selectedSubmission && (
          <SubmissionDetails
            submission={selectedSubmission}
            isOpen={showDetails}
            onClose={handleCloseDetails}
            onResubmit={handleResubmit}
            onDownload={handleDownload}
            isDownloadingPdf={downloadingPdf}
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
    </AppLayout>
  )
}

export default SubmissionHistory