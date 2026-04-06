import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import ReactDOM from 'react-dom'
import { useVirtualizer } from '@tanstack/react-virtual'
import { useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { usePermissions } from '../contexts/PermissionContext'
import { InboxItem } from '../components/inbox/InboxItem'
import { SubmissionDetails } from '../components/inbox/SubmissionDetails'
import { ApprovalModal, ApprovalModalMode } from '../components/inbox/ApprovalModal'
import { LoadingSpinner, ErrorToast, useErrorToast, ApiError, ErrorType, redirectTo, DesignTokens, PageToolbar } from '@japhub/shared'
import clsx from 'clsx'
import { DashboardLayout } from '../components/layout/DashboardLayout'
import { PageHeader } from '../components/layout/PageHeader'
import { PageTransition } from '../components/ui'
import { FormSubmission } from '../types/form'
import { dashboardApi } from '../services/dashboardApi'
import { requiresApproval } from '../utils/approvalHelpers'
import { useSubmissionStream } from '../hooks/useSubmissionStream'
import { toast } from 'react-hot-toast'
import {
  Inbox,
  CheckCircle,
  XCircle,
  RefreshCw,
  ChevronDown,
  Star,
  MailOpen,
  Eye,
  Clock,
  ArrowUpDown,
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
  const [sortDropdownPos, setSortDropdownPos] = useState({ top: 0, right: 0 })
  const [selectedSubmission, setSelectedSubmission] = useState<FormSubmission | null>(null)

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [starredIds, setStarredIds] = useState<Set<string>>(new Set())

  const [mobileDetailOpen, setMobileDetailOpen] = useState(false)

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
  const sortDropdownRef = useRef<HTMLButtonElement>(null)
  const sortMenuRef = useRef<HTMLDivElement>(null)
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
    if (!showSortDropdown) return
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node
      if (
        sortDropdownRef.current && !sortDropdownRef.current.contains(target) &&
        sortMenuRef.current && !sortMenuRef.current.contains(target)
      ) {
        setShowSortDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [showSortDropdown])

  useEffect(() => {
    if (showSortDropdown && sortDropdownRef.current) {
      const rect = sortDropdownRef.current.getBoundingClientRect()
      setSortDropdownPos({ top: rect.bottom + 6, right: window.innerWidth - rect.right })
    }
  }, [showSortDropdown])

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
    onReconnected: silentReloadInbox,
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

  const LIST_TOP_SPACING = 16

  // Virtualização: renderiza apenas os itens visíveis na viewport
  const virtualizer = useVirtualizer({
    count: filteredAndSortedSubmissions.length,
    getScrollElement: () => listContainerRef.current,
    estimateSize: () => 68,
    overscan: 8,
  })

  const toolbarFilters = useMemo(() => {
    const filters: { id: string; label: string; icon: any }[] = [
      { id: 'all', label: `Todos (${stats.total})`, icon: Inbox },
    ]
    if (stats.hasApprovalWorkflow) {
      filters.push({ id: 'pending', label: `Pendentes (${stats.pending})`, icon: Clock })
    }
    if (stats.hasApprovalWorkflow && stats.approved > 0) {
      filters.push({ id: 'approved', label: `Aprovados (${stats.approved})`, icon: CheckCircle })
    }
    if (stats.hasApprovalWorkflow && stats.rejected > 0) {
      filters.push({ id: 'rejected', label: `Rejeitados (${stats.rejected})`, icon: XCircle })
    }
    if (stats.starred > 0) {
      filters.push({ id: 'starred', label: `Favoritos (${stats.starred})`, icon: Star })
    }
    return filters
  }, [stats])

  const inboxHeader = (
    <PageHeader
      variant="screen"
      title={selectedForm && formId ? selectedForm.title : 'Inbox'}
      description={selectedForm && formId ? `Envios do formulário ${selectedForm.title}` : 'Envios pendentes de aprovação'}
    />
  )

  if (authLoading || isLoading) {
    return (
      <PageTransition>
      <DashboardLayout
        user={user ?? null}
        fullWidthContent
        header={
          <PageHeader variant="screen" title="Inbox" description="Envios pendentes de aprovação" />
        }
      >
        <div className="flex flex-1 items-center justify-center py-24">
          <LoadingSpinner />
        </div>
      </DashboardLayout>
      </PageTransition>
    )
  }

  const sortDropdownCustomAction = (
    <div className="flex-shrink-0">
      <button
        ref={sortDropdownRef}
        type="button"
        onClick={() => setShowSortDropdown(!showSortDropdown)}
        className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}
      >
        <ArrowUpDown className="w-4 h-4 text-zinc-600" />
        <span className="hidden sm:inline">{sortLabel}</span>
        <ChevronDown className="w-3 h-3 text-zinc-600" />
      </button>
      {showSortDropdown && ReactDOM.createPortal(
        <div
          ref={sortMenuRef}
          className="fixed bg-white rounded-xl shadow-2xl py-1.5 min-w-[180px]"
          style={{ top: sortDropdownPos.top, right: sortDropdownPos.right, zIndex: 9999 }}
        >
          {([
            { value: 'recent' as SortBy, label: 'Mais recentes' },
            { value: 'oldest' as SortBy, label: 'Mais antigos' },
            { value: 'submitter' as SortBy, label: 'Por nome' },
          ]).map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => { setSortBy(opt.value); setShowSortDropdown(false) }}
              className={clsx(
                'w-full text-left px-4 py-2 text-sm',
                sortBy === opt.value
                  ? 'bg-zinc-900 text-white font-semibold'
                  : 'text-zinc-900 hover:bg-zinc-50'
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>,
        document.body
      )}
    </div>
  )

  return (
    <PageTransition>
    <DashboardLayout user={user} fullWidthContent header={inboxHeader}>
      <PageToolbar
        filters={toolbarFilters}
        activeFilter={filterStatus}
        onFilterChange={(id) => setFilterStatus(id as FilterStatus)}
        customActions={sortDropdownCustomAction}
        searchPlaceholder="Pesquisar por nome, email ou formulário..."
        searchValue={searchInput}
        onSearchChange={setSearchInput}
      />

      <div className="flex flex-1 min-h-0 flex-col mt-2">
        <div className="flex flex-1 min-h-0 rounded-2xl border border-gray-200 overflow-hidden bg-white shadow-xl">
          {/* Painel esquerdo — lista de submissoes */}
          <div
            className={clsx(
              'w-full lg:w-[380px] xl:w-[420px] flex flex-col flex-shrink-0 border-r border-gray-200',
              mobileDetailOpen ? 'hidden lg:flex' : 'flex'
            )}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 flex-shrink-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-zinc-900">
                  {filteredAndSortedSubmissions.length} envio{filteredAndSortedSubmissions.length !== 1 ? 's' : ''}
                </span>
                {stats.unread > 0 && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold bg-zinc-900 text-white">
                    {stats.unread} nova{stats.unread > 1 ? 's' : ''}
                  </span>
                )}
              </div>
              {stats.unread > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive, '!h-8 !px-2.5 !text-xs')}
                >
                  <MailOpen className="w-3.5 h-3.5" />
                  Marcar lidas
                </button>
              )}
            </div>

            {selectedIds.size > 0 && (
              <div className="px-4 py-2 bg-zinc-50 border-b border-gray-100 flex items-center justify-between flex-shrink-0 flex-wrap gap-y-1">
                <div className="flex items-center gap-2 text-sm">
                  <button type="button" onClick={handleSelectAll} className="font-semibold text-zinc-900 hover:underline">
                    {selectedIds.size === filteredAndSortedSubmissions.length ? 'Desmarcar' : 'Selecionar todos'}
                  </button>
                  <span className="text-zinc-500">{selectedIds.size} selecionado{selectedIds.size > 1 ? 's' : ''}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleOpenApproval('bulk-approve')}
                    className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillActive, '!h-8 !px-3')}
                  >
                    <CheckCircle className="w-3.5 h-3.5" />
                    Aprovar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenApproval('bulk-reject')}
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-sm font-medium bg-red-600 text-white hover:bg-red-700 shadow-sm transition-[background-color,color,box-shadow,transform] duration-200 active:scale-[0.98] outline-none ring-0"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Rejeitar
                  </button>
                </div>
              </div>
            )}

            <div ref={listContainerRef} className="flex-1 overflow-y-auto main-scroll-clean bg-zinc-50/30 px-4 lg:px-5">
              {filteredAndSortedSubmissions.length === 0 ? (
                <div className="mt-8 p-8 bg-white rounded-xl shadow-sm text-center">
                  <div className="w-14 h-14 rounded-xl bg-zinc-100 flex items-center justify-center mx-auto mb-4">
                    <Inbox className="w-7 h-7 text-zinc-900" strokeWidth={2} />
                  </div>
                  <p className="text-base font-semibold text-zinc-900 mb-1">Nenhuma submissão</p>
                  <p className="text-sm text-zinc-500">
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

              {hasNextPage && (
                <div ref={sentinelRef} className="py-4 flex justify-center">
                  {isLoadingMore && (
                    <div className="flex items-center gap-2 text-sm text-zinc-900">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      Carregando mais...
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Painel direito — detalhes da submissao */}
          <div
            className={clsx(
              'flex-1 flex flex-col min-w-0',
              mobileDetailOpen ? 'flex' : 'hidden lg:flex'
            )}
          >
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
              <div className="flex-1 flex items-center justify-center p-8 bg-zinc-50/30">
                <div className="text-center max-w-sm bg-white rounded-xl p-8 shadow-sm">
                  <div className="w-14 h-14 rounded-xl bg-zinc-100 flex items-center justify-center mx-auto mb-4">
                    <Eye className="w-7 h-7 text-zinc-900" strokeWidth={2} />
                  </div>
                  <h3 className="text-base font-semibold text-zinc-900 mb-1">
                    Selecione uma submissão
                  </h3>
                  <p className="text-sm text-zinc-500">
                    Escolha um envio da lista para visualizar os detalhes completos
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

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
    </DashboardLayout>
    </PageTransition>
  )
}

