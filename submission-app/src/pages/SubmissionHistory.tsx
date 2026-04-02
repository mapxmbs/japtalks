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
    { label: 'Total', value: stats.total, icon: ClipboardList, iconBg: 'bg-zinc-100', iconColor: 'text-zinc-700', status: 'all' as const },
    { label: 'Pendentes', value: stats.pending, icon: Clock, iconBg: 'bg-zinc-100', iconColor: 'text-zinc-700', status: 'pending' as const },
    { label: 'Aprovadas', value: stats.approved, icon: CheckCircle, iconBg: 'bg-emerald-50', iconColor: 'text-emerald-600', status: 'approved' as const },
    { label: 'Rejeitadas', value: stats.rejected, icon: XCircle, iconBg: 'bg-red-50', iconColor: 'text-red-600', status: 'rejected' as const },
  ]

  return (
    <div className={clsx(DesignTokens.projectOverview.statGrid, 'mb-6')}>
      {statsConfig.map((stat, index) => {
        const Icon = stat.icon
        const isActive = activeStatus === stat.status
        return (
          <button
            type="button"
            key={stat.label}
            onClick={() => onStatusClick(stat.status)}
            className={clsx(
              DesignTokens.projectOverview.statCard,
              'w-full text-left cursor-pointer',
              isActive
                ? 'ring-2 ring-zinc-900/20 bg-zinc-50'
                : 'hover:bg-zinc-100/80',
            )}
            style={{ animationDelay: `${index * 80}ms` }}
          >
            <div className={clsx(DesignTokens.projectOverview.statIconWrap, stat.iconBg)}>
              <Icon className={clsx('w-4 h-4', stat.iconColor)} strokeWidth={2} />
            </div>
            <div className="min-w-0">
              <div className={clsx(DesignTokens.projectOverview.statValue)}>
                {stat.value}
              </div>
              <div className={clsx(DesignTokens.projectOverview.statLabel)}>
                {stat.label}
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
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-4">
        <div className="text-center max-w-md">
          <div className={clsx(DesignTokens.projectOverview.emptyScope, 'w-20 h-20 mx-auto mb-6 flex items-center justify-center')}>
            <AlertCircle className="w-10 h-10 text-zinc-400" />
          </div>
          <h2 className={clsx(DesignTokens.typography.pageTitle, 'mb-3')}>Acesso Restrito</h2>
          <p className={clsx(DesignTokens.typography.bodySecondary, 'mb-8')}>
            Você precisa estar logado para acessar o histórico de submissões.
          </p>
          <button
            type="button"
            onClick={() => redirectTo.login()}
            className={DesignTokens.button.primary}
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
              <div className={clsx(DesignTokens.card.base, DesignTokens.card.padding, 'mb-6')}>
                <div className={clsx(DesignTokens.projectTab.toolbarWrap, 'pb-0')}>
                  <div className={clsx(DesignTokens.projectTab.searchWrap, 'flex-1 !w-auto')}>
                    <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => handleSearch(e.target.value)}
                      placeholder="Buscar por formulário..."
                      className={clsx(DesignTokens.projectTab.toolbarSearchInput)}
                    />
                    {searchQuery && (
                      <button
                        onClick={handleSearchClear}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 transition-colors"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                  <div className={DesignTokens.projectTab.trailCluster}>
                    <button
                      onClick={() => setShowFilters(!showFilters)}
                      className={clsx(
                        showFilters
                          ? DesignTokens.projectTab.iconBtnPrimary
                          : DesignTokens.projectTab.iconBtn,
                      )}
                      title="Filtros"
                    >
                      <Filter className="w-4 h-4" />
                    </button>
                    <button
                      onClick={refreshSubmissions}
                      disabled={isRefreshing}
                      className={clsx(DesignTokens.projectTab.iconBtn, 'disabled:opacity-50')}
                      title="Atualizar"
                    >
                      <RefreshCw className={clsx('w-4 h-4', isRefreshing && 'animate-spin')} />
                    </button>
                    <div className="w-40">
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
            <div className={clsx(DesignTokens.card.base, 'border-0 bg-red-50 p-6 mb-6 animate-fade-in')}>
              <div className="flex items-start gap-4">
                <div className={clsx(DesignTokens.projectOverview.statIconWrap, 'bg-red-100')}>
                  <AlertCircle className="w-4 h-4 text-red-600" strokeWidth={2} />
                </div>
                <div className="flex-1">
                  <h3 className={clsx(DesignTokens.typography.sectionTitle, 'mb-1 !text-red-900')}>
                    Erro ao carregar histórico
                  </h3>
                  <p className={clsx(DesignTokens.typography.bodySmall, 'mb-4 !text-red-700')}>{error}</p>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={clearError}
                      className={clsx(DesignTokens.button.ghost, '!text-red-700 hover:!bg-red-100')}
                    >
                      Fechar
                    </button>
                    <button
                      type="button"
                      onClick={retry}
                      className={clsx(DesignTokens.button.danger)}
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
            <div className={clsx(DesignTokens.card.base, 'flex items-center justify-center py-16')}>
              <div className="text-center">
                <img
                  src={icons.logoJaphub}
                  alt=""
                  className="w-14 h-14 mx-auto mb-4 opacity-90 animate-spin"
                  aria-hidden
                />
                <p className={clsx(DesignTokens.typography.bodySmall, 'font-medium')}>Carregando</p>
              </div>
            </div>
          )}

          {/* Empty State */}
          {isEmpty && !isLoading && (
            <div className={clsx(DesignTokens.card.base, DesignTokens.card.paddingLarge, 'text-center')}>
              <div className={clsx(DesignTokens.projectOverview.emptyScope, 'w-16 h-16 mx-auto mb-5 flex items-center justify-center')}>
                <FileText className="w-8 h-8 text-zinc-400" strokeWidth={2} />
              </div>
              <h3 className={clsx(DesignTokens.typography.sectionTitle, 'mb-1')}>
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
              <p className={clsx(DesignTokens.typography.bodySmall, 'mx-auto mb-6 max-w-md')}>
                {searchQuery
                  ? `Não encontramos resultados para "${searchQuery}". Tente outro termo ou limpe o filtro.`
                  : filters.status && filters.status !== 'all'
                    ? 'Não há submissões com esse status. Clique em "Total" ou em outro card para ver outras.'
                    : 'Você ainda não enviou nenhum formulário. Comece agora!'}
              </p>
              {searchQuery ? (
                <button
                  onClick={handleSearchClear}
                  className={DesignTokens.button.secondary}
                >
                  Limpar busca
                </button>
              ) : filters.status && filters.status !== 'all' ? (
                <button
                  onClick={() => setStatusFilter('all')}
                  className={DesignTokens.button.secondary}
                >
                  Ver todas as submissões
                </button>
              ) : (
                <Link to="/" className={clsx(DesignTokens.button.primary, 'inline-flex')}>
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
              <div className="flex items-center gap-3 text-zinc-500">
                <div className="w-5 h-5 border-2 border-zinc-300 rounded-full animate-spin border-t-zinc-900" />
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