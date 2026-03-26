import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { usePermissions } from '../contexts/PermissionContext'
import { DashboardLayout } from '../components/layout/DashboardLayout'
import { PageHeader } from '../components/layout/PageHeader'
import { SubmissionCard } from '../components/approval/SubmissionCard'
import { SubmissionFilters } from '../components/approval/SubmissionFilters'
import { ErrorToast, useErrorToast, redirectTo } from '@japhub/shared'
import { PageTransition, ListSkeleton } from '../components/ui'
import { FormSubmission } from '../types/form'
import { approvalApi } from '../services/approvalApi'
import { CheckCircle, Clock, XCircle, FileText, Loader2 } from 'lucide-react'

const PAGE_SIZE = 15

export const ApprovalDashboard: React.FC = () => {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const { hasPermission } = usePermissions()
  const { error: errorToast, showError, dismissError } = useErrorToast()

  const [filters, setFilters] = useState({
    status: 'pending',
    sector: '',
    search: '',
    dateRange: { start: '', end: '' },
  })

  const [submissions, setSubmissions] = useState<FormSubmission[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [hasNextPage, setHasNextPage] = useState(false)
  const [total, setTotal] = useState(0)

  // Refs para os dois painéis de scroll
  const cardsScrollRef = useRef<HTMLDivElement>(null)
  const sentinelRef = useRef<HTMLDivElement>(null)

  const loadPage = useCallback(async (page: number, append = false) => {
    try {
      if (page === 1) setIsLoading(true)
      else setIsLoadingMore(true)

      const result = await approvalApi.getPendingSubmissionsPaged({ ...filters, page, pageSize: PAGE_SIZE })
      setSubmissions((prev) => append ? [...prev, ...result.submissions] : result.submissions)
      setHasNextPage(result.hasNextPage)
      setTotal(result.total)
      setCurrentPage(page)
    } catch (err) {
      showError(err as any)
    } finally {
      setIsLoading(false)
      setIsLoadingMore(false)
    }
  }, [filters, showError])

  // Recarrega do zero quando filtros mudam
  useEffect(() => {
    if (!isAuthenticated) { redirectTo.login(); return }
    if (!hasPermission('approve_submissions')) { navigate('/'); return }
    loadPage(1)
  }, [isAuthenticated, hasPermission, filters, navigate, loadPage])

  // Scroll infinito: sentinel observado no painel de cards
  useEffect(() => {
    const sentinel = sentinelRef.current
    if (!sentinel) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && hasNextPage && !isLoadingMore) {
          loadPage(currentPage + 1, true)
        }
      },
      { root: cardsScrollRef.current, threshold: 0.1 }
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [hasNextPage, isLoadingMore, currentPage, loadPage])

  const handleApproval = useCallback(async (submissionId: string, approved: boolean, comments?: string) => {
    try {
      await approvalApi.approveSubmission(submissionId, approved, comments)
      setSubmissions((prev) => prev.filter((s) => s.id !== submissionId))
      setTotal((prev) => Math.max(0, prev - 1))
    } catch (error: any) {
      showError(error as any)
    }
  }, [showError])

  // Contagens rápidas para o painel de informações
  const counts = useMemo(() => ({
    pending: submissions.filter((s) => s.status === 'pending').length,
    approved: submissions.filter((s) => s.status === 'approved').length,
    rejected: submissions.filter((s) => s.status === 'rejected').length,
  }), [submissions])

  return (
    <PageTransition>
      <DashboardLayout
        user={null}
        fullWidthContent
        header={
          <PageHeader
            variant="screen"
            title="Aprovações"
            description="Revise e aprove os envios pendentes"
          />
        }
      >
        <div className="flex gap-6 min-h-[calc(100vh-14rem)]">
          <aside className="w-72 xl:w-80 flex-shrink-0 space-y-5">
            <div className="grid grid-cols-1 gap-3">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-amber-50 border border-amber-100">
                <div className="w-9 h-9 rounded-lg bg-amber-100 flex items-center justify-center flex-shrink-0">
                  <Clock className="w-4 h-4 text-amber-600" strokeWidth={2} />
                </div>
                <div>
                  <p className="text-sm text-amber-700 font-medium">Pendentes</p>
                  <p className="text-xl font-bold text-amber-900 leading-tight">
                    {isLoading ? '—' : total}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-xl bg-emerald-50 border border-emerald-100">
                <div className="w-9 h-9 rounded-lg bg-emerald-100 flex items-center justify-center flex-shrink-0">
                  <CheckCircle className="w-4 h-4 text-emerald-600" strokeWidth={2} />
                </div>
                <div>
                  <p className="text-sm text-emerald-700 font-medium">Aprovadas</p>
                  <p className="text-xl font-bold text-emerald-900 leading-tight">
                    {isLoading ? '—' : counts.approved}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-xl bg-red-50 border border-red-100">
                <div className="w-9 h-9 rounded-lg bg-red-100 flex items-center justify-center flex-shrink-0">
                  <XCircle className="w-4 h-4 text-red-600" strokeWidth={2} />
                </div>
                <div>
                  <p className="text-sm text-red-700 font-medium">Rejeitadas</p>
                  <p className="text-xl font-bold text-red-900 leading-tight">
                    {isLoading ? '—' : counts.rejected}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-xl bg-zinc-50 border border-zinc-200">
                <div className="w-9 h-9 rounded-lg bg-zinc-100 flex items-center justify-center flex-shrink-0">
                  <FileText className="w-4 h-4 text-zinc-600" strokeWidth={2} />
                </div>
                <div>
                  <p className="text-sm text-zinc-700 font-medium">Exibindo</p>
                  <p className="text-xl font-bold text-zinc-900 leading-tight">
                    {isLoading ? '—' : `${submissions.length} / ${total}`}
                  </p>
                </div>
              </div>
            </div>

            <div>
              <h2 className="text-sm font-semibold text-zinc-700 mb-3">Filtros</h2>
              <SubmissionFilters filters={filters} onFiltersChange={setFilters} />
            </div>
          </aside>

          <div ref={cardsScrollRef} className="flex-1 min-w-0">
            <div className="space-y-4 max-w-3xl">
              {isLoading ? (
                <ListSkeleton items={5} />
              ) : submissions.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                  <div className="w-16 h-16 rounded-2xl bg-zinc-100 flex items-center justify-center mb-4">
                    <FileText className="w-7 h-7 text-zinc-400" strokeWidth={2} />
                  </div>
                  <h3 className="text-base font-semibold text-zinc-900 mb-1">Nenhuma submissão</h3>
                  <p className="text-sm text-zinc-500">Não há envios com os filtros selecionados.</p>
                </div>
              ) : (
                <>
                  {submissions.map((submission) => (
                    <SubmissionCard
                      key={submission.id}
                      submission={submission}
                      onApproval={handleApproval}
                    />
                  ))}

                  {hasNextPage && (
                    <div ref={sentinelRef} className="py-6 flex justify-center">
                      {isLoadingMore && (
                        <div className="flex items-center gap-2 text-sm text-zinc-500">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Carregando mais...
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </DashboardLayout>
      <ErrorToast error={errorToast} onDismiss={dismissError} />
    </PageTransition>
  )
}
