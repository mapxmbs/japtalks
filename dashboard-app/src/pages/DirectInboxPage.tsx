/**
 * DirectInboxPage - Inbox direto de um formulário via ACL.
 * Rota: /inbox/:formId
 * Layout mínimo para quem tem acesso à tabela mas não ao dashboard.
 * Botões de aprovação/rejeição aparecem apenas para approvers.
 */

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import {
  Loader2,
  AlertTriangle,
  LogIn,
  Inbox,
  ShieldAlert,
  RefreshCw,
  Search,
  CheckCircle,
  XCircle,
  Clock,
  Eye,
  ChevronDown,
  ArrowLeft,
  Shield,
  Table2,
  Calendar,
  MessageSquare,
  Send,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { redirectTo } from '@japhub/shared'
import { tableV2Api, type InboxSubmission, type InboxResponse, type InboxFormField } from '../services/tableV2Api'
import { dashboardApi, type SubmissionCommentResponse } from '../services/dashboardApi'
import { useSubmissionStream } from '../hooks/useSubmissionStream'
import { DirectSidebar } from '../components/layout/DirectSidebar'
import { SubmissionAttachments } from '../components/inbox/SubmissionAttachments'
import { ApprovalModal, type ApprovalModalMode } from '../components/inbox/ApprovalModal'
import type { MappedField } from '../utils/fieldMapping'

type FilterStatus = 'all' | 'pending' | 'approved' | 'rejected'

function formatDate(dateString: string | undefined | null) {
  if (!dateString) return '-'
  try {
    const date = new Date(dateString)
    if (isNaN(date.getTime())) return '-'
    return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  } catch { return '-' }
}

function getInitials(name: string) {
  const parts = name.trim().split(' ')
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  return name.substring(0, 2).toUpperCase()
}

const AVATAR_COLORS = [
  'bg-japhub-gray-dark', 'bg-purple-500', 'bg-pink-500', 'bg-emerald-500',
  'bg-amber-500', 'bg-indigo-500', 'bg-rose-500', 'bg-teal-500',
]

function getAvatarColor(name: string) {
  return AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length]
}

const STATUS_CONFIG: Record<string, { label: string; cls: string; icon: React.ReactNode }> = {
  pending: { label: 'Pendente', cls: 'bg-amber-50 text-amber-700 border-amber-200', icon: <Clock className="w-3 h-3" /> },
  approved: { label: 'Aprovado', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: <CheckCircle className="w-3 h-3" /> },
  rejected: { label: 'Rejeitado', cls: 'bg-red-50 text-red-700 border-red-200', icon: <XCircle className="w-3 h-3" /> },
}

function resolveFields(
  data: Record<string, any> | undefined,
  formFields?: InboxFormField[]
): { dataFields: MappedField[]; fileFields: MappedField[] } {
  if (!data) return { dataFields: [], fileFields: [] }
  const fieldMap = new Map((formFields ?? []).map((f) => [f.id, { label: f.label, type: f.type }]))
  const dataFields: MappedField[] = []
  const fileFields: MappedField[] = []
  const handled = new Set<string>()

  for (const f of formFields ?? []) {
    handled.add(f.id)
    const value = data[f.id]
    if (value === undefined || value === null || value === '') continue
    const mapped: MappedField = { fieldId: f.id, label: f.label || f.id, value, fieldType: f.type || 'text' }
    if (f.type === 'file') fileFields.push(mapped)
    else dataFields.push(mapped)
  }

  for (const [key, value] of Object.entries(data)) {
    if (handled.has(key)) continue
    if (value === undefined || value === null || value === '') continue
    const info = fieldMap.get(key)
    const fieldType = info?.type || 'text'
    const mapped: MappedField = { fieldId: key, label: info?.label || key, value, fieldType }
    if (fieldType === 'file') fileFields.push(mapped)
    else dataFields.push(mapped)
  }

  return { dataFields, fileFields }
}

export const DirectInboxPage: React.FC = () => {
  const { formId } = useParams<{ formId: string }>()
  const { user, isAuthenticated, isLoading: authLoading } = useAuth()

  const [inbox, setInbox] = useState<InboxResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all')
  const [searchText, setSearchText] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [selectedSubmission, setSelectedSubmission] = useState<InboxSubmission | null>(null)
  const [isApproving, setIsApproving] = useState(false)
  const [approvalModal, setApprovalModal] = useState<{ mode: ApprovalModalMode; submissionId?: string; submissionName?: string } | null>(null)
  const [comments, setComments] = useState<SubmissionCommentResponse[]>([])
  const [commentText, setCommentText] = useState('')
  const [isCommentOpen, setIsCommentOpen] = useState(false)
  const [isSendingComment, setIsSendingComment] = useState(false)

  const handleSearchChange = useCallback((text: string) => {
    setSearchInput(text)
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current)
    searchTimerRef.current = setTimeout(() => setSearchText(text), 250)
  }, [])

  useEffect(() => {
    if (selectedSubmission) {
      setComments([])
      setIsCommentOpen(false)
      setCommentText('')
      dashboardApi.getSubmissionComments(selectedSubmission.id).then(setComments).catch(() => {})
    }
  }, [selectedSubmission?.id])

  const handleSendComment = useCallback(async () => {
    if (!commentText.trim() || isSendingComment || !selectedSubmission) return
    setIsSendingComment(true)
    try {
      const newComment = await dashboardApi.addSubmissionComment(selectedSubmission.id, commentText.trim())
      setComments((prev) => [...prev, newComment])
      setCommentText('')
      toast.success('Comentário adicionado', { duration: 2000 })
    } catch {
      toast.error('Erro ao adicionar comentário')
    } finally {
      setIsSendingComment(false)
    }
  }, [commentText, selectedSubmission, isSendingComment])

  useEffect(() => {
    if (authLoading) return
    if (!isAuthenticated) { redirectTo.loginWithRedirect(window.location.href); return }
    if (!formId) return
    loadData()
  }, [isAuthenticated, authLoading, formId])

  const loadData = useCallback(async () => {
    if (!formId) return
    setIsLoading(true)
    setError(null)
    try {
      const data = await tableV2Api.getInbox(formId, { pageSize: 100 })
      setInbox(data)
    } catch (err: any) {
      setError(err.message || 'Erro ao carregar inbox')
    } finally {
      setIsLoading(false)
    }
  }, [formId])

  useEffect(() => {
    if (inbox?.formTitle) {
      document.title = `Inbox - ${inbox.formTitle} - JAPForm`
    }
    return () => { document.title = 'JAPForm Interno - JAPHub' }
  }, [inbox?.formTitle])

  // Real-time: recarregar inbox quando chega nova submissão ou status muda
  const silentReload = useCallback(async () => {
    if (!formId) return
    try {
      const data = await tableV2Api.getInbox(formId, { pageSize: 100 })
      setInbox(data)
      setSelectedSubmission((prev) => {
        if (!prev) return null
        return data.submissions.find((s) => s.id === prev.id) ?? prev
      })
    } catch { /* silencioso */ }
  }, [formId])

  useSubmissionStream({
    formId,
    enabled: !isLoading && !!formId,
    onNew: useCallback((evt: { source?: string }) => {
      if (evt.source === 'table') return
      toast.success('Nova submissão recebida', { duration: 3000 })
      silentReload()
    }, [silentReload]),
    onUpdated: useCallback(() => { silentReload() }, [silentReload]),
    onDeleted: useCallback(() => { silentReload() }, [silentReload]),
    onReconnected: silentReload,
  })

  const handleApprove = useCallback(async (submissionId: string, comments?: string) => {
    setIsApproving(true)
    try {
      await tableV2Api.approveSubmission(submissionId, comments)
      toast.success('Aprovado com sucesso')
      setInbox((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          submissions: prev.submissions.map((s) =>
            s.id === submissionId ? { ...s, status: 'approved', isApproved: true, comments } : s
          ),
        }
      })
      if (selectedSubmission?.id === submissionId) {
        setSelectedSubmission((prev) => prev ? { ...prev, status: 'approved', isApproved: true, comments } : prev)
      }
    } catch (err: any) {
      toast.error(err.message || 'Erro ao aprovar')
    } finally {
      setIsApproving(false)
    }
  }, [selectedSubmission])

  const handleReject = useCallback(async (submissionId: string, comments?: string) => {
    setIsApproving(true)
    try {
      await tableV2Api.rejectSubmission(submissionId, comments)
      toast.success('Rejeitado')
      setInbox((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          submissions: prev.submissions.map((s) =>
            s.id === submissionId ? { ...s, status: 'rejected', isApproved: false, comments } : s
          ),
        }
      })
      if (selectedSubmission?.id === submissionId) {
        setSelectedSubmission((prev) => prev ? { ...prev, status: 'rejected', isApproved: false, comments } : prev)
      }
    } catch (err: any) {
      toast.error(err.message || 'Erro ao rejeitar')
    } finally {
      setIsApproving(false)
    }
  }, [selectedSubmission])

  const handleOpenApproval = useCallback((mode: ApprovalModalMode, submissionId?: string) => {
    const sub = submissionId ? inbox?.submissions.find((s) => s.id === submissionId) : undefined
    setApprovalModal({
      mode,
      submissionId,
      submissionName: sub?.submitter?.name || sub?.submitter?.email,
    })
  }, [inbox])

  const handleModalConfirm = useCallback(async (comment: string) => {
    if (!approvalModal) return
    const { mode, submissionId } = approvalModal
    if (mode === 'approve' && submissionId) {
      await handleApprove(submissionId, comment)
    } else if (mode === 'reject' && submissionId) {
      await handleReject(submissionId, comment)
    }
    setApprovalModal(null)
  }, [approvalModal, handleApprove, handleReject])

  const filteredSubmissions = useMemo(() => {
    if (!inbox) return []
    let list = inbox.submissions
    if (filterStatus !== 'all') list = list.filter((s) => s.status === filterStatus)
    if (searchText.trim()) {
      const q = searchText.toLowerCase()
      list = list.filter(
        (s) =>
          s.submitter?.name?.toLowerCase().includes(q) ||
          s.submitter?.email?.toLowerCase().includes(q) ||
          s.id.toLowerCase().includes(q) ||
          JSON.stringify(s.submissionData).toLowerCase().includes(q)
      )
    }
    return list
  }, [inbox, filterStatus, searchText])

  const stats = useMemo(() => {
    if (!inbox) return { total: 0, pending: 0, approved: 0, rejected: 0 }
    const subs = inbox.submissions
    if (!inbox.requiresApproval) {
      return { total: subs.length, pending: 0, approved: 0, rejected: 0 }
    }
    return {
      total: subs.length,
      pending: subs.filter((s) => s.status === 'pending').length,
      approved: subs.filter((s) => s.status === 'approved').length,
      rejected: subs.filter((s) => s.status === 'rejected').length,
    }
  }, [inbox])

  // ── Auth loading ──────────────────────────────────────────────────────────
  if (authLoading) {
    return (
      <div className="fixed inset-0 z-[100] bg-japhub-gray-light flex items-center justify-center font-sans">
        <div className="text-center">
          <img src={`${(import.meta.env.BASE_URL || '/').replace(/\/$/, '')}/icons/LOGO%20JAPHUB%20SVG.svg`} alt="" className="w-14 h-14 mx-auto mb-4 opacity-90 animate-spin" />
          <p className="text-japhub-text text-sm font-medium">Carregando</p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-japhub-gray-light flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl shadow-gray-200/50 p-8 sm:p-10 max-w-md w-full text-center border border-gray-100" style={{ animation: 'fadeInUp 300ms ease-out' }}>
          <style>{`@keyframes fadeInUp { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }`}</style>
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center mx-auto mb-6 shadow-lg shadow-blue-200">
            <Inbox className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-xl font-bold text-japhub-black mb-2">Acesso ao Inbox</h2>
          <p className="text-sm text-japhub-gray-medium mb-8 leading-relaxed">
            Para acessar este inbox, faça login com sua conta Google{' '}
            <span className="font-medium text-japhub-gray-dark">@japura.com.br</span>
          </p>
          <button onClick={() => redirectTo.loginWithRedirect(window.location.href)} className="inline-flex items-center gap-2.5 px-7 py-3 bg-japhub-gray-dark text-white rounded-xl hover:bg-black transition-all font-semibold text-sm shadow-lg shadow-blue-200 w-full justify-center">
            <LogIn className="w-4.5 h-4.5" />
            Fazer login com Google
          </button>
          <p className="text-sm text-gray-400 mt-5 flex items-center justify-center gap-1">
            <Shield className="w-3 h-3" />
            Acesso seguro via permissão direta
          </p>
        </div>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="fixed inset-0 z-[100] bg-japhub-gray-light flex items-center justify-center font-sans">
        <div className="text-center">
          <img src={`${(import.meta.env.BASE_URL || '/').replace(/\/$/, '')}/icons/LOGO%20JAPHUB%20SVG.svg`} alt="" className="w-14 h-14 mx-auto mb-4 opacity-90 animate-spin" />
          <p className="text-japhub-text text-sm font-medium">Carregando</p>
        </div>
      </div>
    )
  }

  if (error) {
    const isDenied = error.includes('não tem acesso') || error.includes('403') || error.includes('Permissão')
    return (
      <div className="min-h-screen bg-japhub-gray-light flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl shadow-gray-200/50 p-8 sm:p-10 max-w-md w-full text-center border border-gray-100" style={{ animation: 'fadeInUp 300ms ease-out' }}>
          <style>{`@keyframes fadeInUp { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }`}</style>
          <div className="w-16 h-16 rounded-2xl bg-red-50 flex items-center justify-center mx-auto mb-5">
            {isDenied ? <ShieldAlert className="w-8 h-8 text-red-500" /> : <AlertTriangle className="w-8 h-8 text-red-500" />}
          </div>
          <h2 className="text-xl font-bold text-japhub-black mb-2">{isDenied ? 'Acesso negado' : 'Erro ao carregar'}</h2>
          <p className="text-sm text-japhub-gray-medium mb-6 leading-relaxed">{error}</p>
          <button onClick={loadData} className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-japhub-gray-dark rounded-lg hover:bg-black transition-colors shadow-sm shadow-blue-200">
            <RefreshCw className="w-4 h-4" />
            Tentar novamente
          </button>
        </div>
      </div>
    )
  }

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div
      className="flex h-screen overflow-hidden bg-japhub-gray-light"
      style={{ ['--sidebar-brand-height' as string]: '160px' }}
    >
      <DirectSidebar defaultCollapsed />
      <div className="relative z-0 flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
      {/* Header */}
      <div className="flex-shrink-0 bg-white border-b border-gray-200 px-4 sm:px-6">
        <div className="flex items-center justify-between h-12">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center flex-shrink-0 shadow-sm">
              <Inbox className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-semibold text-japhub-black truncate">
                Inbox — {inbox?.formTitle || 'Formulário'}
              </h1>
            </div>
            {inbox?.isApprover && (
              <span className="text-sm font-semibold px-2.5 py-1 rounded-full border bg-emerald-50 text-emerald-700 border-emerald-200 flex items-center gap-1.5 flex-shrink-0">
                <CheckCircle className="w-3 h-3" />
                Aprovador
              </span>
            )}
            {!inbox?.isApprover && (
              <span className="text-sm font-semibold px-2.5 py-1 rounded-full border bg-japhub-gray-light text-japhub-gray-medium border-gray-200 flex items-center gap-1.5 flex-shrink-0">
                <Eye className="w-3 h-3" />
                Visualização
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 flex-shrink-0">
            <Link
              to={`/table/${formId}`}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-japhub-gray-dark transition-colors"
            >
              <Table2 className="w-3.5 h-3.5" />
              Ver Tabela
            </Link>
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <Shield className="w-3 h-3" />
              <span className="hidden sm:inline">{user?.name || user?.email || ''}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-1 min-h-0">
        {/* Sidebar — lista de submissões */}
        <div className={`w-full ${selectedSubmission ? 'hidden lg:flex' : 'flex'} lg:w-[400px] xl:w-[440px] flex-col flex-shrink-0 border-r border-gray-200 bg-white`}>
          {/* Filters */}
          <div className="p-3 space-y-2 border-b border-gray-200 flex-shrink-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <FilterChip active={filterStatus === 'all'} onClick={() => setFilterStatus('all')} count={stats.total}>Todos</FilterChip>
              {inbox?.requiresApproval && stats.pending > 0 && <FilterChip active={filterStatus === 'pending'} onClick={() => setFilterStatus('pending')} count={stats.pending} color="amber">Pendentes</FilterChip>}
              {inbox?.requiresApproval && stats.approved > 0 && <FilterChip active={filterStatus === 'approved'} onClick={() => setFilterStatus('approved')} count={stats.approved} color="emerald">Aprovados</FilterChip>}
              {inbox?.requiresApproval && stats.rejected > 0 && <FilterChip active={filterStatus === 'rejected'} onClick={() => setFilterStatus('rejected')} count={stats.rejected} color="red">Rejeitados</FilterChip>}
              <button onClick={loadData} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors ml-auto" title="Atualizar">
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
              <input
                type="text"
                placeholder="Pesquisar por nome, email..."
                value={searchInput}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="w-full pl-8 pr-3 h-8 text-sm bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus-visible:border-zinc-400 placeholder:text-gray-400"
              />
            </div>
            <p className="text-sm text-gray-500 font-medium">{filteredSubmissions.length} envio{filteredSubmissions.length !== 1 ? 's' : ''}</p>
          </div>

          {/* List */}
          <div className="flex-1 overflow-y-auto">
            {filteredSubmissions.length === 0 ? (
              <div className="p-8 text-center">
                <div className="w-12 h-12 rounded-xl bg-gray-100 flex items-center justify-center mx-auto mb-3">
                  <Inbox className="w-6 h-6 text-gray-400" />
                </div>
                <p className="text-sm font-medium text-gray-500">Nenhuma submissão</p>
                <p className="text-sm text-gray-400 mt-1">{searchText ? 'Tente outros termos' : 'Ainda não há envios'}</p>
              </div>
            ) : (
              filteredSubmissions.map((sub) => {
                const name = sub.submitter?.name || sub.submitter?.email || 'Anônimo'
                const showStatus = inbox?.requiresApproval && STATUS_CONFIG[sub.status]
                const statusCfg = showStatus ? STATUS_CONFIG[sub.status] : null
                const isActive = selectedSubmission?.id === sub.id
                return (
                  <button
                    key={sub.id}
                    onClick={() => setSelectedSubmission(sub)}
                    className={`w-full text-left px-4 py-3 border-b border-gray-100 transition-colors hover:bg-gray-50 ${isActive ? 'bg-blue-50/60 border-l-2 border-l-blue-500' : ''}`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-full bg-japhub-gray-dark flex items-center justify-center flex-shrink-0 text-white text-sm font-bold">
                        {getInitials(name)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-japhub-text truncate">{name}</p>
                          {statusCfg && (
                            <span className={`inline-flex items-center gap-1 text-sm font-semibold px-1.5 py-0.5 rounded-full border ${statusCfg.cls}`}>
                              {statusCfg.icon}
                              {statusCfg.label}
                            </span>
                          )}
                        </div>
                        {sub.submitter?.email && sub.submitter.email !== name && (
                          <p className="text-sm text-gray-400 truncate">{sub.submitter.email}</p>
                        )}
                        <p className="text-sm text-gray-400 mt-0.5 flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {formatDate(sub.submittedAt)}
                        </p>
                      </div>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </div>

        {/* Detail */}
        <div className={`flex-1 flex flex-col min-w-0 ${selectedSubmission ? 'flex' : 'hidden lg:flex'}`}>
          {selectedSubmission ? (
            <div className="flex-1 flex flex-col overflow-hidden">
              {/* Detail header */}
              <div className="flex-shrink-0 px-5 py-3 border-b border-gray-200 bg-white flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <button onClick={() => setSelectedSubmission(null)} className="lg:hidden p-1.5 rounded-lg hover:bg-gray-100 text-gray-500">
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-japhub-text truncate">
                      {selectedSubmission.submitter?.name || selectedSubmission.submitter?.email || 'Anônimo'}
                    </p>
                    <p className="text-sm text-gray-400">{formatDate(selectedSubmission.submittedAt)}</p>
                  </div>
                  {inbox?.requiresApproval && (() => {
                    const cfg = STATUS_CONFIG[selectedSubmission.status] || STATUS_CONFIG.pending
                    return (
                      <span className={`inline-flex items-center gap-1 text-sm font-semibold px-2 py-0.5 rounded-full border ${cfg.cls}`}>
                        {cfg.icon} {cfg.label}
                      </span>
                    )
                  })()}
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    onClick={() => setIsCommentOpen((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition-colors border ${
                      isCommentOpen
                        ? 'text-blue-800 bg-blue-100 border-blue-200'
                        : 'text-japhub-gray-dark bg-gray-100 hover:bg-gray-200 border-gray-200'
                    }`}
                    title="Comentar"
                  >
                    <MessageSquare className="w-4 h-4" />
                    Comentar
                    {comments.length > 0 && (
                      <span className="ml-0.5 bg-blue-600 text-white text-sm font-bold rounded-full w-5 h-5 flex items-center justify-center">
                        {comments.length}
                      </span>
                    )}
                  </button>
                  {inbox?.requiresApproval && inbox?.isApprover && selectedSubmission.status === 'pending' && (
                    <>
                      <button
                        onClick={() => handleOpenApproval('approve', selectedSubmission.id)}
                        disabled={isApproving}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors disabled:opacity-50"
                      >
                        <CheckCircle className="w-4 h-4" />
                        Aprovar
                      </button>
                      <button
                        onClick={() => handleOpenApproval('reject', selectedSubmission.id)}
                        disabled={isApproving}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-red-600 text-white hover:bg-red-700 transition-colors disabled:opacity-50"
                      >
                        <XCircle className="w-4 h-4" />
                        Rejeitar
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Submission data */}
              <div className="flex-1 overflow-y-auto p-5">
                {(() => {
                  const { dataFields, fileFields } = resolveFields(selectedSubmission.submissionData, inbox?.formFields)
                  return (
                    <div className="max-w-2xl mx-auto space-y-4">
                      {dataFields.map(({ fieldId, label, value }) => (
                        <div key={fieldId} className="bg-white rounded-xl border border-gray-200 px-4 py-3">
                          <p className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-1">{label}</p>
                          <p className="text-sm text-japhub-text break-words whitespace-pre-wrap">
                            {typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value ?? '-')}
                          </p>
                        </div>
                      ))}

                      {fileFields.length > 0 && (
                        <SubmissionAttachments fileFields={fileFields} />
                      )}

                      {/* Comentários do sistema */}
                      {(isCommentOpen || comments.length > 0) && (
                        <div>
                          <div className="flex items-center gap-2 mb-3">
                            <span className="text-japhub-gray-medium"><MessageSquare className="w-3.5 h-3.5" /></span>
                            <h3 className="text-sm font-semibold uppercase tracking-wider text-japhub-gray-dark">Comentários</h3>
                            {comments.length > 0 && (
                              <span className="text-sm font-bold text-blue-600 bg-blue-50 border border-blue-100 rounded-full px-2 py-0.5 leading-none">
                                {comments.length}
                              </span>
                            )}
                          </div>

                          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                            {comments.length > 0 && (
                              <div className="divide-y divide-gray-100">
                                {comments.map((c) => {
                                  const avatarColor = getAvatarColor(c.user.name || 'U')
                                  return (
                                    <div key={c.id} className="px-4 py-3 flex items-start gap-3 hover:bg-gray-50/50 transition-colors">
                                      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-white font-semibold text-sm flex-shrink-0 mt-0.5 ${avatarColor}`}>
                                        {getInitials(c.user.name || 'U')}
                                      </div>
                                      <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2">
                                          <span className="text-sm font-semibold text-japhub-text">{c.user.name}</span>
                                          <span className="text-sm text-gray-400">
                                            {formatDate(c.createdAt)}
                                          </span>
                                        </div>
                                        <p className="text-sm text-japhub-text mt-1 leading-relaxed whitespace-pre-wrap">{c.text}</p>
                                      </div>
                                    </div>
                                  )
                                })}
                              </div>
                            )}

                            {comments.length === 0 && !isCommentOpen && (
                              <div className="px-4 py-8 text-center">
                                <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-2.5">
                                  <MessageSquare className="w-5 h-5 text-gray-300" />
                                </div>
                                <p className="text-sm text-gray-400">Nenhum comentário ainda</p>
                                <p className="text-sm text-gray-300 mt-0.5">Clique em "Comentar" para iniciar</p>
                              </div>
                            )}

                            {isCommentOpen && (
                              <div className={`px-3 py-3 bg-gray-50 ${comments.length > 0 ? 'border-t border-gray-200' : ''}`}>
                                <div className="flex items-end gap-2">
                                  <textarea
                                    value={commentText}
                                    onChange={(e) => setCommentText(e.target.value)}
                                    placeholder="Escreva um comentário..."
                                    rows={2}
                                    className="flex-1 px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm text-japhub-text placeholder-gray-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus-visible:border-zinc-400 resize-none transition-all"
                                    disabled={isSendingComment}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) handleSendComment()
                                    }}
                                  />
                                  <button
                                    onClick={handleSendComment}
                                    disabled={isSendingComment || !commentText.trim()}
                                    className="flex-shrink-0 w-9 h-9 flex items-center justify-center text-white bg-blue-600 hover:bg-blue-500 rounded-lg shadow-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none"
                                    title="Enviar (Ctrl+Enter)"
                                  >
                                    {isSendingComment ? (
                                      <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                      <Send className="w-4 h-4" />
                                    )}
                                  </button>
                                </div>
                                <p className="text-sm text-gray-400 mt-1.5 ml-1">Ctrl+Enter para enviar</p>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {selectedSubmission.comments && (
                        <div className="bg-amber-50 rounded-xl border border-amber-200 px-4 py-3">
                          <p className="text-sm font-semibold text-amber-600 uppercase tracking-wide mb-1">Observação da aprovação</p>
                          <p className="text-sm text-amber-800 whitespace-pre-wrap">{selectedSubmission.comments}</p>
                        </div>
                      )}
                    </div>
                  )
                })()}
              </div>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center p-8 bg-gray-50/50">
              <div className="text-center max-w-sm bg-gray-100 rounded-xl border border-gray-200 p-8 shadow-sm">
                <div className="w-14 h-14 rounded-xl bg-gray-200 flex items-center justify-center mx-auto mb-4">
                  <Eye className="w-7 h-7 text-japhub-gray-dark" strokeWidth={2} />
                </div>
                <h3 className="text-base font-semibold text-japhub-gray-dark mb-1">Selecione uma submissão</h3>
                <p className="text-sm text-japhub-gray-medium">Escolha um envio da lista para visualizar os detalhes</p>
              </div>
            </div>
          )}
        </div>
      </div>
      </div>

      {approvalModal && (
        <ApprovalModal
          isOpen={!!approvalModal}
          mode={approvalModal.mode}
          submissionName={approvalModal.submissionName}
          onConfirm={handleModalConfirm}
          onClose={() => setApprovalModal(null)}
          isLoading={isApproving}
        />
      )}
    </div>
  )
}

function FilterChip({
  active, onClick, children, count, color,
}: {
  active: boolean; onClick: () => void; children: React.ReactNode; count: number; color?: string
}) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-sm font-semibold whitespace-nowrap transition-all ${
        active
          ? 'bg-japhub-gray-dark text-white'
          : 'bg-white border border-gray-200 text-japhub-gray-dark hover:border-gray-300'
      }`}
    >
      {children}
      <span className={`px-1.5 py-0.5 rounded text-sm font-bold leading-none ${active ? 'bg-white/25 text-white' : 'bg-japhub-gray-dark/10 text-japhub-gray-dark'}`}>
        {count}
      </span>
    </button>
  )
}
