import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { usePermissions } from '../contexts/PermissionContext'
import { InboxItem } from '../components/inbox/InboxItem'
import { SubmissionDetails } from '../components/inbox/SubmissionDetails'
import { ApprovalModal, ApprovalModalMode } from '../components/inbox/ApprovalModal'
import { LoadingSpinner, ErrorToast, useErrorToast, ApiError, ErrorType, redirectTo } from '@japhub/shared'
import { DashboardLayout } from '../components/layout/DashboardLayout'
import { PageHeader } from '../components/layout/PageHeader'
import { FormSubmission } from '../types/form'
import { dashboardApi } from '../services/dashboardApi'
import { requiresApproval } from '../utils/approvalHelpers'
import { useSubmissionStream } from '../hooks/useSubmissionStream'
import { toast } from 'react-hot-toast'
import {
  Inbox,
  Search,
  CheckCircle,
  XCircle,
  RefreshCw,
  ChevronDown,
  Star,
  MailOpen,
  SlidersHorizontal,
  Eye,
  Maximize2,
  Minimize2,
} from 'lucide-react'

type FilterStatus = 'pending' | 'all' | 'approved' | 'rejected' | 'starred'
type SortBy = 'recent' | 'oldest' | 'submitter'

interface Form {
  id: string
  title: string
  description?: string
}

export const InboxPage: React.FC = () => {
  const navigate = useNavigate()
  const { formId } = useParams<{ formId?: string }>()
  const { user, isAuthenticated, isLoading: authLoading } = useAuth()
  const { hasPermission } = usePermissions()
  const { error: errorToast, showError, dismissError } = useErrorToast()

  const [submissions, setSubmissions] = useState<FormSubmission[]>([])
  const [forms, setForms] = useState<Form[]>([])
  const [selectedForm, setSelectedForm] = useState<Form | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [searchInput, setSearchInput] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all')
  const [filterFormId, setFilterFormId] = useState<string>(formId || 'all')
  const [sortBy, setSortBy] = useState<SortBy>('recent')
  const [showSortDropdown, setShowSortDropdown] = useState(false)
  const [selectedSubmission, setSelectedSubmission] = useState<FormSubmission | null>(null)

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [starredIds, setStarredIds] = useState<Set<string>>(new Set())

  const [mobileDetailOpen, setMobileDetailOpen] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)

  // Paginação
  const PAGE_SIZE = 50
  const [currentPage, setCurrentPage] = useState(1)
  const [hasNextPage, setHasNextPage] = useState(false)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const listContainerRef = useRef<HTMLDivElement>(null)
  const sentinelRef = useRef<HTMLDivElement>(null)

  const [approvalModal, setApprovalModal] = useState<{
    mode: ApprovalModalMode
    submissionId?: string
    submissionName?: string
  } | null>(null)
  const [isApproving, setIsApproving] = useState(false)

  const saveSelectionTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const sortDropdownRef = useRef<HTMLDivElement>(null)
  // Ref para dar acesso à lista filtrada dentro de callbacks sem criar dependência circular
  const filteredSubmissionsRef = useRef<FormSubmission[]>([])

  useEffect(() => {
    if (authLoading) return
    if (isAuthenticated && hasPermission('approve_submissions')) {
      loadData()
    } else if (!isAuthenticated) {
      redirectTo.login()
    } else if (!hasPermission('approve_submissions')) {
      navigate('/')
    }
  }, [authLoading, isAuthenticated, hasPermission, navigate])

  useEffect(() => {
    if (formId) setFilterFormId(formId)
  }, [formId])

  useEffect(() => {
    const timeout = setTimeout(() => setSearchTerm(searchInput), 300)
    return () => clearTimeout(timeout)
  }, [searchInput])

  useEffect(() => {
    dashboardApi.getSelection()
      .then(({ starredIds: saved }) => { if (saved?.length) setStarredIds(new Set(saved)) })
      .catch(() => {})
  }, [])

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (sortDropdownRef.current && !sortDropdownRef.current.contains(e.target as Node)) {
        setShowSortDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const filterSubmissions = (raw: FormSubmission[]) =>
    raw.filter(
      (s) =>
        s.isTableInsert !== true &&
        s.status !== 'draft' &&
        !(
          (!s.submissionData || Object.keys(s.submissionData).length === 0) &&
          (!s.submittedBy || s.submittedBy === '')
        )
    )

  // Carrega a primeira página (ou recarrega tudo do zero)
  const loadData = async (keepSelectedId?: string) => {
    try {
      setIsLoading(true)
      setCurrentPage(1)

      const [formsData, pageResult] = await Promise.all([
        dashboardApi.getForms(),
        dashboardApi.getSubmissionsPage({ formId, userId: user?.id, page: 1, pageSize: PAGE_SIZE }),
      ])

      setForms(formsData)

      if (formId) {
        const form = formsData.find((f) => f.id === formId)
        setSelectedForm(form || null)
      }

      const filtered = filterSubmissions(pageResult.submissions)
      setSubmissions(filtered)
      setHasNextPage(pageResult.hasNextPage)

      if (keepSelectedId) {
        const updated = filtered.find((s) => s.id === keepSelectedId)
        if (updated) setSelectedSubmission(updated)
      }
    } catch (error) {
      showError(error as any)
    } finally {
      setIsLoading(false)
    }
  }

  // Carrega a próxima página e concatena ao estado atual
  const loadNextPage = useCallback(async () => {
    if (isLoadingMore || !hasNextPage) return
    try {
      setIsLoadingMore(true)
      const nextPage = currentPage + 1
      const pageResult = await dashboardApi.getSubmissionsPage({
        formId,
        userId: user?.id,
        page: nextPage,
        pageSize: PAGE_SIZE,
      })
      const filtered = filterSubmissions(pageResult.submissions)
      setSubmissions((prev) => [...prev, ...filtered])
      setHasNextPage(pageResult.hasNextPage)
      setCurrentPage(nextPage)
    } catch (error) {
      showError(error as any)
    } finally {
      setIsLoadingMore(false)
    }
  }, [isLoadingMore, hasNextPage, currentPage, formId, user?.id])

  // Real-time: quando um formId específico está selecionado, receber eventos em tempo real
  const activeFormId = formId || (filterFormId !== 'all' ? filterFormId : undefined)

  const silentReloadInbox = useCallback(async () => {
    try {
      const pageResult = await dashboardApi.getSubmissionsPage({
        formId: activeFormId,
        userId: user?.id,
        page: 1,
        pageSize: PAGE_SIZE,
      })
      const filtered = filterSubmissions(pageResult.submissions)
      setSubmissions(filtered)
      setHasNextPage(pageResult.hasNextPage)
      setCurrentPage(1)
    } catch { /* silencioso */ }
  }, [activeFormId, user?.id])

  useSubmissionStream({
    formId: activeFormId,
    enabled: !isLoading && !!activeFormId,
    onNew: useCallback((evt: { source?: string }) => {
      if (evt.source === 'table') return
      toast.success('Nova submissão recebida', { duration: 3000 })
      silentReloadInbox()
    }, [silentReloadInbox]),
    onUpdated: useCallback(() => { silentReloadInbox() }, [silentReloadInbox]),
    onDeleted: useCallback(() => { silentReloadInbox() }, [silentReloadInbox]),
  })

  // Scroll infinito: colocado após loadNextPage para evitar referência antes de declaração
  useEffect(() => {
    const sentinel = sentinelRef.current
    if (!sentinel) return
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) loadNextPage() },
      { threshold: 0.1 }
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [loadNextPage])

  const handleApprove = useCallback(async (id: string, comments?: string) => {
    try {
      await dashboardApi.approveSubmission(id, true, comments || undefined)
      toast.success('Submissão aprovada com sucesso!', { duration: 3000, position: 'top-right' })
      const now = new Date().toISOString()
      const approverObj = user ? { id: user.id, name: user.name, email: user.email } : undefined
      const patch = {
        status: 'approved' as const,
        isApproved: true,
        approvedBy: user?.id,
        approvedAt: now,
        reviewedAt: now,
        comments,
        approver: approverObj,
      }
      setSubmissions((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)))
      setSelectedSubmission((prev) => prev?.id === id ? { ...prev, ...patch } : prev)
    } catch (error: any) {
      if (error.message?.includes('permissão') || error.message?.includes('aprovadores')) {
        showError(new ApiError({ message: error.message, userMessage: error.message, type: ErrorType.FORBIDDEN, timestamp: new Date().toISOString() }))
      } else {
        showError(error as any)
      }
    }
  }, [user])

  const handleReject = useCallback(async (id: string, comments?: string) => {
    try {
      await dashboardApi.approveSubmission(id, false, comments || undefined)
      toast.success('Submissão rejeitada', { duration: 3000, position: 'top-right' })
      const now = new Date().toISOString()
      const rejectorObj = user ? { id: user.id, name: user.name, email: user.email } : undefined
      const patch = {
        status: 'rejected' as const,
        isApproved: false,
        rejectedBy: user?.id,
        rejectedAt: now,
        reviewedAt: now,
        comments,
        rejector: rejectorObj,
      }
      setSubmissions((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)))
      setSelectedSubmission((prev) => prev?.id === id ? { ...prev, ...patch } : prev)
    } catch (error: any) {
      if (error.message?.includes('permissão') || error.message?.includes('aprovadores')) {
        showError(new ApiError({ message: error.message, userMessage: error.message, type: ErrorType.FORBIDDEN, timestamp: new Date().toISOString() }))
      } else {
        showError(error as any)
      }
    }
  }, [user])

  const handleViewSubmission = useCallback(async (submission: FormSubmission) => {
    setSelectedSubmission(submission)
    setMobileDetailOpen(true)

    if (submission.isNew && user?.id) {
      try {
        await dashboardApi.markSubmissionAsRead(submission.id, user.id)
        setSubmissions((prev) => prev.map((s) => (s.id === submission.id ? { ...s, isNew: false } : s)))
      } catch {}
    }
  }, [user?.id])

  const handleMarkAllRead = useCallback(async () => {
    const unreadCount = submissions.filter((s) => s.isNew).length
    if (unreadCount === 0) return
    try {
      await dashboardApi.markAllAsRead()
      setSubmissions((prev) => prev.map((s) => ({ ...s, isNew: false })))
      toast.success(`${unreadCount} marcada(s) como lida(s)`, { duration: 2000 })
    } catch (error) {
      showError(error as any)
    }
  }, [submissions, user?.id])

  const handleToggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }, [])

  const handleToggleStar = useCallback((id: string) => {
    setStarredIds((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      if (saveSelectionTimeoutRef.current) clearTimeout(saveSelectionTimeoutRef.current)
      saveSelectionTimeoutRef.current = setTimeout(() => {
        dashboardApi.saveSelection([], Array.from(next)).catch(() => {})
      }, 1000)
      return next
    })
  }, [])

  const executeBulkAction = useCallback(async (approve: boolean, comment?: string) => {
    const toProcess = submissions.filter((s) => selectedIds.has(s.id) && requiresApproval(s.form))
    if (toProcess.length === 0) {
      showError(new ApiError({ message: 'Nenhuma das submissões selecionadas requer aprovação', userMessage: 'Nenhuma das submissões selecionadas requer aprovação', type: ErrorType.VALIDATION_ERROR, timestamp: new Date().toISOString() }))
      return
    }

    const results = await Promise.allSettled(
      toProcess.map((s) => dashboardApi.approveSubmission(s.id, approve, comment || undefined))
    )
    const success = results.filter((r) => r.status === 'fulfilled').length
    const fail = results.filter((r) => r.status === 'rejected').length

    if (fail === 0) toast.success(`${success} ${approve ? 'aprovada(s)' : 'rejeitada(s)'}!`, { duration: 3000 })
    else if (success === 0) toast.error(`Falha ao processar submissões`, { duration: 3000 })
    else toast.success(`${success} processada(s), ${fail} falha(s)`, { duration: 3000 })

    // Atualização otimista para ação em massa
    const newStatus = approve ? ('approved' as const) : ('rejected' as const)
    const processedIds = new Set(toProcess.map((s) => s.id))
    setSubmissions((prev) =>
      prev.map((s) =>
        processedIds.has(s.id) ? { ...s, status: newStatus, isApproved: approve } : s
      )
    )
    setSelectedIds(new Set())
  }, [submissions, selectedIds])

  const handleOpenApproval = useCallback((mode: ApprovalModalMode, submissionId?: string) => {
    const sub = submissionId ? submissions.find((s) => s.id === submissionId) : undefined
    setApprovalModal({
      mode,
      submissionId,
      submissionName: sub?.submitter?.name || sub?.submitter?.email,
    })
  }, [submissions])

  const handleModalConfirm = useCallback(async (comment: string) => {
    if (!approvalModal) return
    setIsApproving(true)
    try {
      const { mode, submissionId } = approvalModal
      if (mode === 'approve' && submissionId) await handleApprove(submissionId, comment)
      else if (mode === 'reject' && submissionId) await handleReject(submissionId, comment)
      else if (mode === 'bulk-approve') await executeBulkAction(true, comment)
      else if (mode === 'bulk-reject') await executeBulkAction(false, comment)
      setApprovalModal(null)
    } finally {
      setIsApproving(false)
    }
  }, [approvalModal, handleApprove, handleReject, executeBulkAction])

  const handleSelectAll = useCallback(() => {
    setSelectedIds((prev) => {
      const allIds = filteredSubmissionsRef.current.map((s) => s.id)
      const allSelected = allIds.length > 0 && allIds.every((id) => prev.has(id))
      return allSelected ? new Set() : new Set(allIds)
    })
  }, [])

  const filteredAndSortedSubmissions = useMemo(() => {
    let filtered = submissions

    if (searchTerm) {
      const q = searchTerm.toLowerCase()
      filtered = filtered.filter(
        (s) =>
          s.submitter?.name?.toLowerCase().includes(q) ||
          s.submitter?.email?.toLowerCase().includes(q) ||
          s.form?.title?.toLowerCase().includes(q) ||
          s.id.toLowerCase().includes(q)
      )
    }

    if (filterStatus === 'starred') {
      filtered = filtered.filter((s) => starredIds.has(s.id))
    } else if (filterStatus === 'pending') {
      filtered = filtered.filter((s) => s.status === 'pending' && requiresApproval(s.form))
    } else if (filterStatus !== 'all') {
      filtered = filtered.filter((s) => s.status === filterStatus)
    }

    if (filterFormId !== 'all') {
      filtered = filtered.filter((s) => s.formId === filterFormId)
    }

    // Pré-computar timestamps para evitar construção de Date dentro do comparador
    if (sortBy === 'recent' || sortBy === 'oldest') {
      const withTs = filtered.map((s) => ({
        s,
        ts: new Date(s.submittedAt || s.createdAt).getTime(),
      }))
      withTs.sort((a, b) => (sortBy === 'oldest' ? a.ts - b.ts : b.ts - a.ts))
      return withTs.map((x) => x.s)
    }

    return [...filtered].sort((a, b) =>
      (a.submitter?.name || '').localeCompare(b.submitter?.name || '')
    )
  }, [submissions, searchTerm, filterStatus, filterFormId, sortBy, starredIds])

  const stats = useMemo(() => {
    // Única iteração sobre submissions para calcular todas as contagens
    let pending = 0, approved = 0, rejected = 0, starred = 0, unread = 0, hasApprovalWorkflow = false
    for (const s of submissions) {
      const needsApproval = requiresApproval(s.form)
      if (needsApproval) {
        hasApprovalWorkflow = true
        if (s.status === 'pending') pending++
        else if (s.status === 'approved') approved++
        else if (s.status === 'rejected') rejected++
      }
      if (starredIds.has(s.id)) starred++
      if (s.isNew === true) unread++
    }
    return { total: submissions.length, pending, approved, rejected, starred, unread, hasApprovalWorkflow }
  }, [submissions, starredIds])

  // Mantém ref sincronizado para uso em callbacks sem dependência circular
  filteredSubmissionsRef.current = filteredAndSortedSubmissions

  const sortLabel = sortBy === 'recent' ? 'Mais recentes' : sortBy === 'oldest' ? 'Mais antigos' : 'Por nome'

  // Espaço fixo entre a linha "21 envios" / "Mais recentes" e o primeiro card (evita estrutura antiga de padding)
  const LIST_TOP_SPACING = 40

  // Virtualização: renderiza apenas os itens visíveis na viewport
  const virtualizer = useVirtualizer({
    count: filteredAndSortedSubmissions.length,
    getScrollElement: () => listContainerRef.current,
    estimateSize: () => 68,
    overscan: 8,
  })

  const inboxHeader = (
    <PageHeader
      variant="screen"
      title={selectedForm && formId ? selectedForm.title : 'Inbox'}
      description={selectedForm && formId ? `Envios do formulário ${selectedForm.title}` : 'Envios pendentes de aprovação'}
    />
  )

  if (authLoading) {
    return (
      <DashboardLayout
        user={user ?? null}
        fullWidthContent
        header={
          <PageHeader variant="screen" title="Inbox" description="Envios pendentes de aprovação" />
        }
      >
        <div className="min-h-screen flex items-center justify-center bg-japhub-gray-light">
          <LoadingSpinner />
        </div>
      </DashboardLayout>
    )
  }

  if (isLoading) {
    return (
      <DashboardLayout
        user={user ?? null}
        fullWidthContent
        header={
          <PageHeader variant="screen" title="Inbox" description="Envios pendentes de aprovação" />
        }
      >
        <div className="min-h-screen flex items-center justify-center bg-japhub-gray-light">
          <LoadingSpinner />
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout user={user} fullWidthContent header={inboxHeader}>
      <div className="min-h-screen flex flex-col bg-japhub-gray-light">
      <main className="flex flex-1 min-h-0 bg-japhub-gray-light p-1 sm:p-2">
        <div
          className={`flex flex-1 min-h-0 flex-col transition-[border-radius] ${
            isFullscreen ? 'fixed inset-0 z-50 p-1 sm:p-2 bg-japhub-gray-light' : ''
          }`}
        >
          <div className="flex flex-1 min-h-0 flex-col rounded-2xl border border-gray-200 overflow-hidden bg-white shadow-xl">
            {/* Barra superior: Todos + Mais recentes à esquerda, expandir à direita */}
            <div className="flex-shrink-0 flex items-center justify-between gap-2 h-11 px-3 border-b border-gray-200 bg-gray-50/80">
              <div className="flex items-center gap-2 min-w-0">
                <FilterChip dark={false} active={filterStatus === 'all'} onClick={() => setFilterStatus('all')} count={stats.total}>
                  Todos
                </FilterChip>
                <div className="relative" ref={sortDropdownRef}>
                  <button
                    onClick={() => setShowSortDropdown(!showSortDropdown)}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold bg-white border border-gray-200 text-japhub-text hover:bg-gray-50 transition-colors"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>{sortLabel}</span>
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                  {showSortDropdown && (
                    <div className="absolute left-0 top-full mt-1 bg-white border border-gray-200 rounded-xl shadow-lg py-1 z-50 min-w-[180px]">
                      {[
                        { value: 'recent' as SortBy, label: 'Mais recentes' },
                        { value: 'oldest' as SortBy, label: 'Mais antigos' },
                        { value: 'submitter' as SortBy, label: 'Por nome' },
                      ].map((opt) => (
                        <button
                          key={opt.value}
                          onClick={() => { setSortBy(opt.value); setShowSortDropdown(false) }}
                          className={`w-full text-left px-4 py-2.5 text-sm transition-colors rounded-lg mx-1 ${
                            sortBy === opt.value ? 'bg-japhub-gray-dark text-white font-semibold' : 'text-japhub-gray-dark hover:bg-japhub-gray-light'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsFullscreen((v) => !v)}
                className="p-1.5 rounded-lg text-japhub-gray-dark hover:bg-gray-200 transition-colors flex-shrink-0"
                title={isFullscreen ? 'Sair da tela cheia' : 'Ampliar (tela cheia)'}
                aria-label={isFullscreen ? 'Sair da tela cheia' : 'Ampliar tela'}
              >
                {isFullscreen ? (
                  <Minimize2 className="w-4 h-4" strokeWidth={2} />
                ) : (
                  <Maximize2 className="w-4 h-4" strokeWidth={2} />
                )}
              </button>
            </div>
            <div className="flex flex-1 flex min-h-0">
        <div
          className={`
            w-full lg:w-[380px] xl:w-[420px] flex flex-col flex-shrink-0 bg-transparent border-r border-gray-200
            ${mobileDetailOpen ? 'hidden lg:flex' : 'flex'}
          `}
        >
          <div className="p-2 lg:px-3 space-y-1.5 flex-shrink-0 border-b border-gray-200 bg-white min-h-[96px] flex flex-col">
            <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto scrollbar-hide pb-0.5">
              {stats.unread > 0 && (
                <button
                  onClick={handleMarkAllRead}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold bg-japhub-gray-dark text-white hover:opacity-90 transition-opacity whitespace-nowrap"
                >
                  <MailOpen className="w-3.5 h-3.5" />
                  Marcar lidas ({stats.unread})
                </button>
              )}
              {stats.hasApprovalWorkflow && (
                <FilterChip dark={false} active={filterStatus === 'pending'} onClick={() => setFilterStatus('pending')} count={stats.pending} accentColor="#F59E0B">
                  Pendentes
                </FilterChip>
              )}
              {stats.hasApprovalWorkflow && stats.approved > 0 && (
                <FilterChip dark={false} active={filterStatus === 'approved'} onClick={() => setFilterStatus('approved')} count={stats.approved} accentColor="#059669">
                  Aprovados
                </FilterChip>
              )}
              {stats.hasApprovalWorkflow && stats.rejected > 0 && (
                <FilterChip dark={false} active={filterStatus === 'rejected'} onClick={() => setFilterStatus('rejected')} count={stats.rejected} accentColor="#DC2626">
                  Rejeitados
                </FilterChip>
              )}
              {stats.starred > 0 && (
                <FilterChip
                  dark={false}
                  active={filterStatus === 'starred'}
                  onClick={() => setFilterStatus('starred')}
                  count={stats.starred}
                  accentColor="#F59E0B"
                  icon={<Star className="w-3 h-3" style={{ fill: filterStatus === 'starred' ? '#F59E0B' : 'none' }} />}
                >
                  Favoritos
                </FilterChip>
              )}
            </div>

            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-japhub-gray-medium pointer-events-none" aria-hidden />
              <input
                type="text"
                placeholder="Pesquisar por nome, email ou formulário..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="block w-full h-8 pl-8 pr-2.5 rounded-md border border-gray-200 bg-gray-50 text-sm text-japhub-gray-dark placeholder:text-japhub-gray-dark focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-gray-300"
              />
            </div>

            <div className="flex items-center gap-1.5 text-sm">
              <span className="font-semibold text-japhub-text">{filteredAndSortedSubmissions.length} envio{filteredAndSortedSubmissions.length !== 1 ? 's' : ''}</span>
              {stats.unread > 0 && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-amber-100 text-amber-800">
                  {stats.unread} nova{stats.unread > 1 ? 's' : ''}
                </span>
              )}
            </div>
          </div>

          {selectedIds.size > 0 && (
            <div className="px-4 py-2.5 bg-gray-50 border-b border-gray-200 flex items-center justify-between flex-shrink-0">
              <div className="flex items-center gap-2 text-sm">
                <button onClick={handleSelectAll} className="font-semibold text-japhub-gray-dark hover:underline">
                  {selectedIds.size === filteredAndSortedSubmissions.length ? 'Desmarcar' : 'Selecionar todos'}
                </button>
                <span className="text-japhub-gray-dark">{selectedIds.size} selecionado{selectedIds.size > 1 ? 's' : ''}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleOpenApproval('bulk-approve')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-success-600 text-white hover:bg-success-700"
                >
                  <CheckCircle className="w-3.5 h-3.5" />
                  Aprovar
                </button>
                <button
                  onClick={() => handleOpenApproval('bulk-reject')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-600 text-white hover:bg-red-700"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  Rejeitar
                </button>
              </div>
            </div>
          )}

          <div ref={listContainerRef} className="flex-1 overflow-y-auto main-scroll-clean bg-gray-50/50 px-6">
            {filteredAndSortedSubmissions.length === 0 ? (
              <div className="mx-4 mt-6 p-8 bg-gray-100 rounded-xl border border-gray-200 text-center">
                <div className="w-12 h-12 rounded-xl bg-gray-200 flex items-center justify-center mx-auto mb-4">
                  <Inbox className="w-6 h-6 text-japhub-gray-dark" strokeWidth={2} />
                </div>
                <p className="text-base font-semibold text-japhub-gray-dark mb-1">Nenhuma submissão</p>
                <p className="text-sm text-japhub-gray-medium">
                  {searchTerm ? 'Tente outros termos de busca' : 'Ainda não há envios para exibir'}
                </p>
              </div>
            ) : (
              <div
                style={{
                  height: virtualizer.getTotalSize() + LIST_TOP_SPACING,
                  position: 'relative',
                }}
              >
                {virtualizer.getVirtualItems().map((virtualItem) => {
                  const submission = filteredAndSortedSubmissions[virtualItem.index]
                  return (
                    <div
                      key={virtualItem.key}
                      data-index={virtualItem.index}
                      ref={virtualizer.measureElement}
                      className="pb-3"
                      style={{
                        position: 'absolute',
                        top: virtualItem.start + LIST_TOP_SPACING,
                        left: 0,
                        width: '100%',
                      }}
                    >
                      <InboxItem
                        submission={submission}
                        isSelected={selectedIds.has(submission.id)}
                        onSelect={handleToggleSelect}
                        onToggleStar={handleToggleStar}
                        isStarred={starredIds.has(submission.id)}
                        isActive={selectedSubmission?.id === submission.id}
                        onClick={() => handleViewSubmission(submission)}
                        alternateRow={virtualItem.index % 2 === 1}
                      />
                    </div>
                  )
                })}
              </div>
            )}

            {/* Sentinel para scroll infinito */}
            {hasNextPage && (
              <div ref={sentinelRef} className="py-4 flex justify-center">
                {isLoadingMore && (
                  <div className="flex items-center gap-2 text-xs text-japhub-gray-dark">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Carregando mais...
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div
          className={`
            flex-1 flex flex-col min-w-0 bg-transparent
            ${mobileDetailOpen ? 'flex' : 'hidden lg:flex'}
          `}
        >
          <div className="flex-1 flex flex-col min-w-0">
          {selectedSubmission ? (
            <SubmissionDetails
              submission={selectedSubmission}
              currentUserEmail={user?.email}
              onApprove={(id) => handleOpenApproval('approve', id)}
              onReject={(id) => handleOpenApproval('reject', id)}
              onBack={() => { setMobileDetailOpen(false); setSelectedSubmission(null) }}
              showBackButton={mobileDetailOpen}
            />
          ) : (
            <div className="flex-1 flex items-center justify-center p-8 bg-gray-50/50">
              <div className="text-center max-w-sm bg-gray-100 rounded-xl border border-gray-200 p-8 shadow-sm">
                <div className="w-14 h-14 rounded-xl bg-gray-200 flex items-center justify-center mx-auto mb-4">
                  <Eye className="w-7 h-7 text-japhub-gray-dark" strokeWidth={2} />
                </div>
                <h3 className="text-base font-semibold text-japhub-gray-dark mb-1">
                  Selecione uma submissão
                </h3>
                <p className="text-sm text-japhub-gray-medium">
                  Escolha um envio da lista para visualizar os detalhes completos
                </p>
              </div>
            </div>
          )}
          </div>
        </div>
            </div>
          </div>
        </div>
      </main>

      <ErrorToast error={errorToast} onDismiss={dismissError} />

      <ApprovalModal
        isOpen={!!approvalModal}
        mode={approvalModal?.mode ?? 'approve'}
        submissionName={approvalModal?.submissionName}
        count={
          approvalModal?.mode === 'bulk-approve' || approvalModal?.mode === 'bulk-reject'
            ? selectedIds.size
            : undefined
        }
        onConfirm={handleModalConfirm}
        onClose={() => !isApproving && setApprovalModal(null)}
        isLoading={isApproving}
      />
      </div>
    </DashboardLayout>
  )
}

/* ── Reusable Components ─────────────────────────────────── */

function FilterChip({
  active,
  onClick,
  children,
  count,
  accentColor,
  icon,
  dark,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
  count: number
  accentColor?: string
  icon?: React.ReactNode
  dark?: boolean
}) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-sm font-semibold whitespace-nowrap transition-all duration-200 ${
        dark
          ? active
            ? 'bg-white text-japhub-gray-dark'
            : 'bg-white/20 border border-white/30 text-white hover:bg-white/30'
          : active
          ? 'bg-japhub-gray-dark text-white'
          : 'bg-white border border-gray-200 text-japhub-gray-dark hover:border-japhub-gray-dark hover:bg-japhub-gray-light'
      }`}
    >
      {icon}
      {children}
      <span
        className={`px-1.5 py-0.5 rounded text-xs font-bold leading-none ${
          dark
            ? active
              ? 'bg-japhub-gray-dark/15 text-japhub-gray-dark'
              : 'bg-white/20 text-white'
            : active
            ? 'bg-white/25 text-white'
            : 'bg-japhub-gray-dark/10 text-japhub-gray-dark'
        }`}
        style={active && accentColor && !dark ? { backgroundColor: accentColor } : active && accentColor && dark ? { backgroundColor: accentColor } : undefined}
      >
        {count}
      </span>
    </button>
  )
}
