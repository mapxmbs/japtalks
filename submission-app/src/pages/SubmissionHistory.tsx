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
import clsx from 'clsx'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '../contexts/AuthContext'
import { DesignTokens, redirectTo } from '@japhub/shared'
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
} from 'lucide-react'

type StatusFilterValue = 'all' | 'pending' | 'approved' | 'rejected'

const StatsCard = ({ stats, activeStatus, onStatusClick }: { stats: any; activeStatus: StatusFilterValue; onStatusClick: (status: StatusFilterValue) => void }) => {
  if (!stats) return null

  const statsConfig = [
    { label: 'Total', value: stats.total, icon: ClipboardList, bgColor: 'bg-japhub-gray-light', textColor: 'text-japhub-text', status: 'all' as const },
    { label: 'Pendentes', value: stats.pending, icon: Clock, bgColor: 'bg-japhub-gray-light', textColor: 'text-japhub-text', status: 'pending' as const },
    { label: 'Aprovadas', value: stats.approved, icon: CheckCircle, bgColor: 'bg-emerald-50', textColor: 'text-emerald-700', status: 'approved' as const },
    { label: 'Rejeitadas', value: stats.rejected, icon: XCircle, bgColor: 'bg-red-50', textColor: 'text-red-700', status: 'rejected' as const },
  ]

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
      {statsConfig.map((stat, index) => {
        const Icon = stat.icon
        const isActive = activeStatus === stat.status
        return (
          <button
            type="button"
            key={stat.label}
            onClick={() => onStatusClick(stat.status)}
            className={`w-full text-left bg-[#ffffff] rounded-xl border border-gray-200 shadow-card p-3 sm:p-4 hover:shadow-md transition-all duration-200 cursor-pointer ${
              isActive ? 'border-japhub-gray-dark ring-2 ring-japhub-gray-dark/20' : 'hover:border-japhub-gray-dark/30'
            }`}
            style={{ animationDelay: `${index * 100}ms` }}
          >
            <div className="flex items-center gap-3">
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${stat.bgColor} border border-gray-200`}>
                <Icon className={`w-4 h-4 ${stat.textColor}`} strokeWidth={2} />
              </div>
              <div className="min-w-0">
                <div className={clsx(DesignTokens.typography.valueSmall, 'tabular-nums leading-tight text-japhub-text')}>
                  {stat.value}
                </div>
                <div
                  className={clsx(
                    DesignTokens.typography.mainHeaderSubtitle,
                    'mt-0.5 text-japhub-gray-medium',
                  )}
                >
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
  const navigate = useNavigate()
  const { user, isLoading: authLoading } = useAuth()
  const [showFilters, setShowFilters] = useState(false)
  const [selectedSubmission, setSelectedSubmission] = useState<FormSubmission | null>(null)
  const [showDetails, setShowDetails] = useState(false)
  const [downloadingPdf, setDownloadingPdf] = useState(false)
  const [detailFormFields, setDetailFormFields] = useState<Array<{ id: string; type: any; label: string; required: boolean; helpText?: string; options?: string[] }>>([])
  const [loadingFormFields, setLoadingFormFields] = useState(false)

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
    pagination,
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

  const handleViewDetails = async (submission: FormSubmission) => {
    setSelectedSubmission(submission)
    setDetailFormFields([])
    setShowDetails(true)
    if (submission.formId) {
      setLoadingFormFields(true)
      try {
        const form = await formApi.getForm(submission.formId)
        const fields = form?.formSchema?.fields?.map((f: any) => ({
          id: f.id,
          type: f.type,
          label: f.label || f.id,
          required: f.required ?? false,
          helpText: f.helpText,
          options: f.options,
        })) ?? []
        setDetailFormFields(fields)
      } catch (_) {
        // silencioso: campos ficarão vazios e o fallback de ID será usado
      } finally {
        setLoadingFormFields(false)
      }
    }
  }

  const handleCloseDetails = () => {
    setShowDetails(false)
    setSelectedSubmission(null)
  }

  const handleResubmit = (submission: FormSubmission) => {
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
      let formFields: Array<{ id: string; label: string; type?: string; subFields?: Array<{ id: string; label: string }> }> = []
      try {
        const form = await formApi.getForm(fullSubmission.formId)
        formFields = form?.formSchema?.fields?.map((f) => ({
          id: f.id,
          label: f.label || f.id,
          type: f.type,
          subFields: f.properties?.subFields?.map((sf) => ({ id: sf.id, label: sf.label })),
        })) ?? []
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
          <h2 className={clsx(DesignTokens.typography.pageTitle, 'mb-3 text-japhub-text')}>Acesso Restrito</h2>
          <p className={clsx(DesignTokens.typography.body, 'mb-8 text-neutral-600')}>
            Você precisa estar logado para acessar o histórico de submissões.
          </p>
          <button
            type="button"
            onClick={() => redirectTo.login()}
            className="inline-flex items-center gap-2 btn btn-primary px-6 py-3"
          >
            Fazer Login
          </button>
        </div>
      </div>
    )
  }

  return (
    <AppLayout
      headerTitle="Histórico de Submissões"
      headerSubtitle="Visualize e acompanhe o status de todas as suas respostas enviadas"
    >
      <div className="flex-1 overflow-auto">
        <div className="min-h-full bg-japhub-gray-light">
          <TouchGestures
            onPullToRefresh={refreshSubmissions}
            enablePullToRefresh={true}
          >
            <div className="pt-0 px-6 pb-6 lg:px-8 lg:pb-8 xl:px-10">
              {/* Stats Cards — clicáveis como filtro por status */}
              <StatsCard
                stats={stats}
                activeStatus={filters.status || 'all'}
                onStatusClick={setStatusFilter}
              />

              {/* Barra de Busca e Ordenação */}
              <div className="bg-[#ffffff] rounded-xl border border-gray-200 shadow-card p-4 mb-6">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-japhub-gray-medium" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => handleSearch(e.target.value)}
                  placeholder="Buscar por formulário..."
                  className={clsx(
                    DesignTokens.typography.body,
                    'input-with-icon-left input-with-icon-right w-full rounded-xl border border-gray-200 bg-japhub-gray-light/50 py-3 pr-4 text-japhub-text outline-none transition-all focus:border-japhub-gray-dark/40 focus:bg-white focus:ring-2 focus:ring-japhub-gray-dark/10',
                  )}
                />
                {searchQuery && (
                  <button
                    onClick={handleSearchClear}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-japhub-gray-medium hover:text-japhub-text"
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
                  <h3 className={clsx(DesignTokens.typography.sectionTitle, 'mb-1 text-danger-900')}>
                    Erro ao carregar histórico
                  </h3>
                  <p className={clsx(DesignTokens.typography.bodySmall, 'mb-4 text-danger-700')}>{error}</p>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={clearError}
                      className={clsx(
                        DesignTokens.typography.label,
                        'rounded-lg px-4 py-2 text-danger-700 transition-colors hover:bg-danger-100',
                      )}
                    >
                      Fechar
                    </button>
                    <button
                      type="button"
                      onClick={retry}
                      className={clsx(
                        DesignTokens.typography.label,
                        'rounded-lg bg-danger-600 px-4 py-2 text-white transition-colors hover:bg-danger-700',
                      )}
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
                <p className={clsx(DesignTokens.typography.bodySmall, 'font-medium text-japhub-text')}>Carregando</p>
              </div>
            </div>
          )}

          {/* Empty State — mensagem conforme filtro de status ou busca */}
          {isEmpty && !isLoading && (
            <div className="bg-[#ffffff] rounded-xl border border-gray-200 shadow-card p-6 lg:p-8 text-center">
              <div className="w-16 h-16 bg-japhub-gray-light rounded-xl flex items-center justify-center mx-auto mb-5 border border-gray-200">
                <FileText className="w-8 h-8 text-japhub-gray-medium" strokeWidth={2} />
              </div>
              <h3 className={clsx(DesignTokens.typography.sectionTitle, 'mb-1 text-japhub-text')}>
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
              <p className={clsx(DesignTokens.typography.bodySmall, 'mx-auto mb-6 max-w-md text-japhub-gray-medium')}>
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
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-gray-200 bg-white text-japhub-text font-medium hover:bg-japhub-gray-light transition-colors"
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
                isLoading={isLoading}
                isLoadingMore={isLoadingMore}
                variant="cards"
              />

              {/* Paginação */}
              {submissions.length > 0 && (
                <div className="mt-8">
                  <Pagination
                    currentPage={pagination.page}
                    totalPages={pagination.totalPages}
                    totalItems={pagination.total}
                    itemsPerPage={pagination.limit}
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
                <span className={clsx(DesignTokens.typography.bodySmall, 'font-medium')}>Carregando mais...</span>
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
            formFields={detailFormFields}
            isLoadingFormFields={loadingFormFields}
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
          onHome={() => navigate('/')}
          isSearching={!!searchQuery}
          isFiltering={showFilters}
          isRefreshing={isRefreshing}
        />
    </AppLayout>
  )
}

export default SubmissionHistory