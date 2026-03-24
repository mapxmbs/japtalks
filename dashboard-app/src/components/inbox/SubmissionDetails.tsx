import React, { useMemo, useState, useEffect, useCallback } from 'react'
import { FormSubmission, ApprovalHistoryEntry } from '../../types/form'
import { mapSubmissionDataToLabels, MappedField } from '../../utils/fieldMapping'
import { requiresApproval } from '../../utils/approvalHelpers'
import { SubmissionAttachments } from './SubmissionAttachments'
import { dashboardApi, FieldChange, SubmissionCommentResponse } from '../../services/dashboardApi'
import {
  Clock,
  CheckCircle,
  XCircle,
  ArrowLeft,
  Calendar,
  FileText,
  MessageSquare,
  Shield,
  History,
  ArrowRight,
  Loader2,
  X,
  PenLine,
  Download,
  Send,
} from 'lucide-react'
import toast from 'react-hot-toast'

interface SubmissionDetailsProps {
  submission: FormSubmission
  currentUserEmail?: string
  onApprove: (id: string) => void
  onReject: (id: string) => void
  onBack?: () => void
  showBackButton?: boolean
}

const AVATAR_COLORS = [
  'bg-japhub-gray-dark', 'bg-purple-500', 'bg-pink-500', 'bg-emerald-500',
  'bg-amber-500', 'bg-indigo-500', 'bg-rose-500', 'bg-teal-500',
]

function getAvatarColor(name: string) {
  return AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length]
}

function getInitials(name: string) {
  const parts = name.trim().split(' ')
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  return name.substring(0, 2).toUpperCase()
}

function formatDate(dateString: string | undefined | null, options?: Intl.DateTimeFormatOptions) {
  if (!dateString) return '-'
  try {
    const date = new Date(dateString)
    if (isNaN(date.getTime())) return '-'
    return date.toLocaleDateString('pt-BR', options || {
      day: '2-digit', month: 'short', year: 'numeric',
    })
  } catch {
    return '-'
  }
}

function isTagField(label: string) {
  const lower = label.toLowerCase()
  return ['status', 'prioridade', 'impacto', 'unidade', 'categoria', 'tipo', 'rota', 'motorista', 'vendedor', 'responsavel'].some((k) => lower.includes(k))
}

function isDateValue(val: any) {
  try {
    const date = new Date(val)
    return (
      !isNaN(date.getTime()) &&
      (String(val).match(/^\d{4}-\d{2}-\d{2}/) !== null || String(val).match(/^\d{2}\/\d{2}\/\d{4}/) !== null)
    )
  } catch {
    return false
  }
}

// ── FieldChangesModal ─────────────────────────────────────────────────────────

const FieldChangesModal: React.FC<{
  submissionId: string
  onClose: () => void
  formSchema?: any
}> = ({ submissionId, onClose, formSchema }) => {
  const [changes, setChanges] = useState<FieldChange[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    dashboardApi.getSubmissionChanges(submissionId)
      .then(setChanges)
      .finally(() => setLoading(false))
  }, [submissionId])

  // Mapeia key do campo para label legível usando o formSchema
  const fieldLabel = useCallback((key: string): string => {
    const fields: any[] = formSchema?.fields ?? []
    const found = fields.find((f: any) => f.name === key || f.key === key || f.id === key)
    return found?.label || found?.name || key
  }, [formSchema])

  const formatValue = (val: any): string => {
    if (val === null || val === undefined || val === '') return '—'
    if (typeof val === 'boolean') return val ? 'Sim' : 'Não'
    if (typeof val === 'object') return JSON.stringify(val)
    return String(val)
  }

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString('pt-BR', {
      day: '2-digit', month: 'short', year: 'numeric',
    })

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg mx-4 max-h-[80vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-violet-50 flex items-center justify-center">
              <History className="w-4 h-4 text-violet-600" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-japhub-text">Histórico de alterações</h3>
              <p className="text-[11px] text-gray-400">Edições feitas na tabela após o envio</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-5 h-5 text-gray-400 animate-spin" />
            </div>
          ) : changes.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
              <PenLine className="w-8 h-8 text-gray-200 mb-3" />
              <p className="text-sm font-medium text-gray-500">Nenhuma alteração registrada</p>
              <p className="text-xs text-gray-400 mt-1">Edições feitas na tabela aparecerão aqui</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {changes.map((change) => (
                <div key={change.id} className="px-5 py-3.5 hover:bg-gray-50/50 transition-colors">
                  <div className="flex items-start justify-between gap-3 mb-1.5">
                    <span className="text-xs font-semibold text-gray-700 bg-gray-100 px-2 py-0.5 rounded-md">
                      {fieldLabel(change.field)}
                    </span>
                    <span className="text-[11px] text-gray-400 flex-shrink-0">{formatDate(change.changedAt)}</span>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-gray-500 bg-red-50 px-2 py-0.5 rounded line-through max-w-[160px] truncate" title={formatValue(change.oldValue)}>
                      {formatValue(change.oldValue)}
                    </span>
                    <ArrowRight className="w-3 h-3 text-gray-300 flex-shrink-0" />
                    <span className="text-xs text-gray-800 bg-emerald-50 px-2 py-0.5 rounded max-w-[160px] truncate font-medium" title={formatValue(change.newValue)}>
                      {formatValue(change.newValue)}
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-400 mt-1.5">por {change.changedBy}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Main ──────────────────────────────────────────────────────────────────────

export const SubmissionDetails: React.FC<SubmissionDetailsProps> = ({
  submission,
  currentUserEmail,
  onApprove,
  onReject,
  onBack,
  showBackButton = false,
}) => {
  const [showChanges, setShowChanges] = useState(false)
  const [pdfLoading, setPdfLoading] = useState(false)
  const [comments, setComments] = useState<SubmissionCommentResponse[]>([])
  const [commentText, setCommentText] = useState('')
  const [isCommentOpen, setIsCommentOpen] = useState(false)
  const [isSendingComment, setIsSendingComment] = useState(false)
  const needsApproval = requiresApproval(submission.form)

  useEffect(() => {
    setComments([])
    setIsCommentOpen(false)
    setCommentText('')
    dashboardApi.getSubmissionComments(submission.id).then(setComments).catch(() => {})
  }, [submission.id])

  const handleSendComment = useCallback(async () => {
    if (!commentText.trim() || isSendingComment) return
    setIsSendingComment(true)
    try {
      const newComment = await dashboardApi.addSubmissionComment(submission.id, commentText.trim())
      setComments((prev) => [...prev, newComment])
      setCommentText('')
      toast.success('Comentário adicionado', { duration: 2000 })
    } catch {
      toast.error('Erro ao adicionar comentário')
    } finally {
      setIsSendingComment(false)
    }
  }, [commentText, submission.id, isSendingComment])

  const { dataFields, fileFields } = useMemo(() => {
    if (!submission.submissionData) return { dataFields: [] as MappedField[], fileFields: [] as MappedField[] }
    const all = mapSubmissionDataToLabels(submission.submissionData, submission.form)
    const data: MappedField[] = []
    const files: MappedField[] = []
    for (const f of all) {
      if (f.fieldType === 'file') files.push(f)
      else data.push(f)
    }
    return { dataFields: data, fileFields: files }
  }, [submission.submissionData, submission.form])

  const userName = submission.submitter?.name || 'Sem nome'
  const userEmail = submission.submitter?.email || ''
  const formTitle = submission.form?.title || 'Formulário'

  const handleDownloadPdf = useCallback(async () => {
    setPdfLoading(true)
    try {
      const { generateSubmissionPdfFromRow } = await import('../../utils/submissionPdf')
      const columns = dataFields.map((f) => ({
        id: f.fieldId,
        label: f.label,
        key: f.fieldId,
        type: (f.fieldType || 'text') as any,
        width: 150,
        pinned: false,
        visible: true,
        sortable: false,
        editable: false,
      }))
      const row: Record<string, any> = { id: submission.id }
      for (const f of dataFields) row[f.fieldId] = f.value
      for (const f of fileFields) row[f.fieldId] = f.value

      await generateSubmissionPdfFromRow({
        row: row as any,
        columns,
        formTitle,
        submitter: userName,
        submitterEmail: userEmail,
        submittedAt: submission.submittedAt || submission.createdAt,
        status: needsApproval ? submission.status : undefined,
      })
    } catch (err: any) {
      if (err?.message?.includes('dynamically imported module') || err?.message?.includes('Failed to fetch')) {
        window.location.reload()
        return
      }
      toast.error('Erro ao gerar PDF')
      console.error('Erro ao gerar PDF:', err)
    } finally {
      setPdfLoading(false)
    }
  }, [submission, dataFields, fileFields, formTitle, userName, userEmail, needsApproval])

  return (
    <div className="flex flex-col h-full">
      {/* ── Header do painel de detalhes (fundo branco, texto cinza escuro) ───── */}
      <div className="flex-shrink-0 border-b border-gray-200 bg-white min-h-[96px] flex flex-col">
        {/* Top bar: voltar + id + ações */}
        <div className="flex items-center justify-between px-3 lg:px-4 h-8 flex-shrink-0">
          <div className="flex items-center gap-2">
            {showBackButton && (
              <button
                onClick={onBack}
                className="flex items-center justify-center p-2 rounded-lg text-japhub-text hover:bg-gray-200 transition-colors lg:hidden"
                title="Voltar"
                aria-label="Voltar"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <span className="text-[11px] text-japhub-text font-mono">#{submission.id.slice(0, 8)}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadPdf}
              disabled={pdfLoading}
              className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium text-japhub-gray-dark bg-gray-100 hover:bg-gray-200 border border-gray-200 rounded-md transition-colors disabled:opacity-50"
              title="Baixar PDF"
            >
              <Download className="w-3 h-3" />
              {pdfLoading ? 'Gerando...' : 'PDF'}
            </button>
            <button
              onClick={() => setIsCommentOpen((v) => !v)}
              className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded-md transition-colors border ${
                isCommentOpen
                  ? 'text-blue-800 bg-blue-100 border-blue-200'
                  : 'text-japhub-gray-dark bg-gray-100 hover:bg-gray-200 border-gray-200'
              }`}
              title="Comentar"
            >
              <MessageSquare className="w-3 h-3" />
              Comentar
              {comments.length > 0 && (
                <span className="ml-0.5 bg-blue-600 text-white text-[9px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                  {comments.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setShowChanges(true)}
              className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium text-violet-800 bg-violet-100 hover:bg-violet-200 border border-violet-200 rounded-md transition-colors"
              title="Ver alterações feitas na tabela"
            >
              <History className="w-3 h-3" />
              Histórico
            </button>
            {submission.status === 'pending' && needsApproval && (
              <>
                <button
                  onClick={() => onReject(submission.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-red-600 hover:bg-red-500 rounded-lg shadow-sm transition-colors"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  Rejeitar
                </button>
                <button
                  onClick={() => onApprove(submission.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg shadow-sm transition-colors"
                >
                  <CheckCircle className="w-3.5 h-3.5" />
                  Aprovar
                </button>
              </>
            )}
          </div>
        </div>

        {/* Título e infos do envio */}
        <div className="px-3 lg:px-4 pb-1.5 pt-0">
          <div className="flex items-start gap-1.5">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-white font-semibold text-[10px] flex-shrink-0 ${getAvatarColor(userName)}`}>
              {getInitials(userName)}
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-xs font-semibold text-japhub-text leading-tight">{userName}</h2>
              <div className="flex items-center gap-1.5 mt-0.5 flex-wrap text-japhub-text text-[10px]">
                {userEmail && <span className="text-xs">{userEmail}</span>}
                <span className="text-xs text-japhub-gray-medium">·</span>
                <span className="text-xs">{formTitle}</span>
                <span className="text-xs text-japhub-gray-medium">·</span>
                <span className="text-xs text-japhub-text">
                  {formatDate(submission.submittedAt || submission.createdAt, {
                    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
                  })}
                </span>
              </div>
            </div>
            {needsApproval && <StatusPill status={submission.status} dark={false} />}
          </div>
        </div>

        <ApprovalProgressBanner submission={submission} needsApproval={needsApproval} currentUserEmail={currentUserEmail} />
      </div>

      {/* ── Scrollable Content ───────────────────────────── */}
      <div className="flex-1 overflow-y-auto min-h-0">
        <div className="max-w-3xl mx-auto px-4 lg:px-6 py-6 space-y-6">
          {/* Data Fields */}
          {dataFields.length > 0 && (
            <section>
              <SectionHeader icon={<FileText className="w-3.5 h-3.5" />} title="Dados da submissão" />
              <div className="bg-white rounded-xl border-2 border-gray-200 overflow-hidden divide-y divide-gray-200">
                {dataFields.map(({ fieldId, label, value, fieldType }) => (
                  <div key={fieldId} className="px-4 py-3 flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-4">
                    <label className="text-xs font-semibold text-japhub-gray-medium uppercase tracking-wide sm:w-44 sm:flex-shrink-0 sm:pt-0.5">
                      {label}
                    </label>
                    <div className="flex-1 min-w-0">
                      {(fieldType === 'repeater' || (Array.isArray(value) && value.length > 0 && typeof value[0] === 'object' && value[0] !== null)) && Array.isArray(value) && value.length > 0 ? (() => {
                        const nonEmpty = value.filter((r: any) => Object.values(r).some((v: any) => v != null && v !== ''))
                        if (nonEmpty.length === 0) return <span className="text-gray-300 italic">Não preenchido</span>
                        const keys = Object.keys(nonEmpty[0])
                        const sfLabelMap: Record<string, string> = {}
                        const formField = submission.form?.formSchema?.fields?.find((f: any) => f.id === fieldId || f.name === fieldId)
                        const subFields: Array<{ id: string; label: string }> = (formField as any)?.properties?.subFields || []
                        subFields.forEach((sf: any) => { sfLabelMap[sf.id] = sf.label })
                        return (
                          <div className="overflow-x-auto rounded-lg border border-gray-200">
                            <table className="min-w-full text-sm">
                              <thead>
                                <tr className="bg-japhub-gray-light">
                                  {keys.map((key) => (
                                    <th key={key} className="px-3 py-2 text-left text-[10px] font-semibold text-japhub-gray-medium uppercase tracking-wide border-b border-gray-200">
                                      {sfLabelMap[key] || key}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {nonEmpty.map((row: Record<string, any>, i: number) => (
                                  <tr key={i} className="border-b border-gray-100 last:border-0">
                                    {keys.map((k, ci) => (
                                      <td key={ci} className="px-3 py-2 text-japhub-text">
                                        {row[k] != null && row[k] !== '' ? String(row[k]) : <span className="text-gray-300">—</span>}
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )
                      })() : isTagField(label) ? (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-blue-50 text-japhub-text border border-blue-100">
                          {String(value).toUpperCase()}
                        </span>
                      ) : (label.toLowerCase().includes('data') || label.toLowerCase().includes('date')) && isDateValue(value) ? (
                        <p className="text-sm text-japhub-text">
                          {formatDate(String(value), { day: '2-digit', month: 'long', year: 'numeric' })}
                        </p>
                      ) : (
                        <p className="text-sm text-japhub-text whitespace-pre-wrap leading-relaxed break-words">
                          {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Attachments */}
          {fileFields.length > 0 && (
            <section>
              <SubmissionAttachments fileFields={fileFields} />
            </section>
          )}

          {/* Comments Section */}
          {(isCommentOpen || comments.length > 0) && (
            <CommentsSection
              comments={comments}
              commentText={commentText}
              onCommentTextChange={setCommentText}
              onSend={handleSendComment}
              isSending={isSendingComment}
              isOpen={isCommentOpen}
            />
          )}

          {/* Review Section */}
          {needsApproval && <ReviewSection submission={submission} />}
        </div>
      </div>

      {/* Modal de histórico de alterações */}
      {showChanges && (
        <FieldChangesModal
          submissionId={submission.id}
          formSchema={submission.form?.formSchema}
          onClose={() => setShowChanges(false)}
        />
      )}
    </div>
  )
}

/* ── Sub-components ──────────────────────────────────────── */

function SectionHeader({ icon, title, dark }: { icon: React.ReactNode; title: string; dark?: boolean }) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <span className={dark ? 'text-white/60' : 'text-japhub-gray-medium'}>{icon}</span>
      <h3 className={`text-xs font-semibold uppercase tracking-wider ${dark ? 'text-white/80' : 'text-japhub-gray-dark'}`}>{title}</h3>
    </div>
  )
}

function StatusPill({ status, dark }: { status: string; dark?: boolean }) {
  const configs: Record<string, { label: string; cls: string; darkCls: string; icon: typeof Clock }> = {
    pending: { label: 'Pendente', cls: 'bg-amber-50 text-amber-700 border-amber-200', darkCls: 'bg-amber-500/20 text-amber-200 border-amber-400/40', icon: Clock },
    approved: { label: 'Aprovado', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', darkCls: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40', icon: CheckCircle },
    rejected: { label: 'Rejeitado', cls: 'bg-red-50 text-red-700 border-red-200', darkCls: 'bg-red-500/20 text-red-200 border-red-400/40', icon: XCircle },
  }
  const cfg = configs[status]
  if (!cfg) return null
  const Icon = cfg.icon
  const pillCls = dark ? cfg.darkCls : cfg.cls

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border flex-shrink-0 ${pillCls}`}>
      <Icon className="w-3 h-3" />
      {cfg.label}
    </span>
  )
}

function ApprovalProgressBanner({
  submission,
  needsApproval,
  currentUserEmail,
}: {
  submission: FormSubmission
  needsApproval: boolean
  currentUserEmail?: string
}) {
  if (!needsApproval || submission.status !== 'pending') return null

  const workflow = submission.form?.approvalWorkflow
  const approvalType = workflow?.approvalType || 'single'
  if (approvalType === 'single') return null

  const historyCount = submission.approvalHistory?.filter(e => e.action === 'approved').length || 0
  const totalRequired = approvalType === 'multiple'
    ? (workflow?.minimumApprovals || workflow?.approvers?.length || 1)
    : (workflow?.approvers?.length || 1)

  return (
    <div className="px-3 lg:px-4 py-1 bg-amber-50 border-t border-amber-200 flex items-center gap-1.5">
      <div className="flex-1 min-w-0">
        <p className="text-[11px] font-medium text-amber-800">
          {approvalType === 'multiple' ? 'Aprovação múltipla' : 'Aprovação sequencial'} — {historyCount} de {totalRequired} concluída{historyCount !== 1 ? 's' : ''}
        </p>
      </div>
      <div className="w-24 flex-shrink-0">
        <div className="h-1.5 bg-amber-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-amber-500 rounded-full transition-all"
            style={{ width: `${Math.min(100, (historyCount / totalRequired) * 100)}%` }}
          />
        </div>
      </div>
    </div>
  )
}

function CommentsSection({
  comments,
  commentText,
  onCommentTextChange,
  onSend,
  isSending,
  isOpen,
}: {
  comments: SubmissionCommentResponse[]
  commentText: string
  onCommentTextChange: (v: string) => void
  onSend: () => void
  isSending: boolean
  isOpen: boolean
}) {
  return (
    <section>
      <div className="flex items-center gap-2 mb-3">
        <span className="text-japhub-gray-medium"><MessageSquare className="w-3.5 h-3.5" /></span>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-japhub-gray-dark">Comentários</h3>
        {comments.length > 0 && (
          <span className="text-[10px] font-bold text-blue-600 bg-blue-50 border border-blue-100 rounded-full px-2 py-0.5 leading-none">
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
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-white font-semibold text-[10px] flex-shrink-0 mt-0.5 ${avatarColor}`}>
                    {getInitials(c.user.name || 'U')}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-japhub-text">{c.user.name}</span>
                      <span className="text-[10px] text-gray-400">
                        {formatDate(c.createdAt, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-sm text-japhub-text mt-1 leading-relaxed whitespace-pre-wrap">{c.text}</p>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {comments.length === 0 && !isOpen && (
          <div className="px-4 py-8 text-center">
            <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-2.5">
              <MessageSquare className="w-5 h-5 text-gray-300" />
            </div>
            <p className="text-xs text-gray-400">Nenhum comentário ainda</p>
            <p className="text-[10px] text-gray-300 mt-0.5">Clique em "Comentar" para iniciar</p>
          </div>
        )}

        {isOpen && (
          <div className={`px-3 py-3 bg-gray-50 ${comments.length > 0 ? 'border-t border-gray-200' : ''}`}>
            <div className="flex items-end gap-2">
              <textarea
                value={commentText}
                onChange={(e) => onCommentTextChange(e.target.value)}
                placeholder="Escreva um comentário..."
                rows={2}
                className="flex-1 px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm text-japhub-text placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 resize-none transition-all"
                disabled={isSending}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) onSend()
                }}
              />
              <button
                onClick={onSend}
                disabled={isSending || !commentText.trim()}
                className="flex-shrink-0 w-9 h-9 flex items-center justify-center text-white bg-blue-600 hover:bg-blue-500 rounded-lg shadow-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none"
                title="Enviar (Ctrl+Enter)"
              >
                {isSending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </button>
            </div>
            <p className="text-[10px] text-gray-400 mt-1.5 ml-1">Ctrl+Enter para enviar</p>
          </div>
        )}
      </div>
    </section>
  )
}

function ReviewSection({ submission }: { submission: FormSubmission }) {
  const reviewer =
    submission.status === 'rejected' ? (submission.rejector || submission.approver) : submission.approver
  const reviewDate =
    submission.status === 'rejected'
      ? (submission.rejectedAt || submission.reviewedAt || submission.approvedAt)
      : (submission.approvedAt || submission.reviewedAt)

  const hasReview =
    reviewDate || reviewer || submission.comments || submission.reviewNotes ||
    (submission.approvalHistory && submission.approvalHistory.length > 0)

  if (!hasReview) return null

  return (
    <section>
      <SectionHeader icon={<Shield className="w-3.5 h-3.5" />} title="Revisão" />
      <div className="space-y-3">
        {/* Approval history timeline */}
        {submission.approvalHistory && submission.approvalHistory.length > 0 && (
          <ApprovalTimeline history={submission.approvalHistory} />
        )}

        {/* Final reviewer info */}
        {reviewer && (
          <div className="flex items-center gap-3 bg-white rounded-xl px-4 py-3 border border-gray-200">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-semibold text-xs flex-shrink-0 ${getAvatarColor(reviewer.name || 'R')}`}>
              {getInitials(reviewer.name || 'Revisor')}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-japhub-text">{reviewer.name}</p>
              {reviewer.email && <p className="text-xs text-japhub-gray-medium">{reviewer.email}</p>}
            </div>
            <span className={`ml-auto text-xs font-semibold px-2 py-0.5 rounded-full ${
              submission.status === 'approved' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
            }`}>
              {submission.status === 'approved' ? 'Aprovou' : 'Rejeitou'}
            </span>
          </div>
        )}

        {reviewDate && (
          <div className="bg-white rounded-xl px-4 py-3 border border-gray-200">
            <div className="flex items-center gap-2 text-xs text-japhub-gray-medium mb-1">
              <Calendar className="w-3 h-3" />
              <span className="font-semibold uppercase tracking-wide">
                {submission.status === 'approved' ? 'Aprovado em' : 'Rejeitado em'}
              </span>
            </div>
            <p className="text-sm text-japhub-text">
              {formatDate(reviewDate, { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
          </div>
        )}

        {(submission.comments || submission.reviewNotes) && (
          <div className="bg-white rounded-xl px-4 py-3 border border-gray-200">
            <div className="flex items-center gap-2 text-xs text-japhub-gray-medium mb-1.5">
              <MessageSquare className="w-3 h-3" />
              <span className="font-semibold uppercase tracking-wide">Observação</span>
            </div>
            <p className="text-sm text-japhub-text whitespace-pre-wrap leading-relaxed">
              {submission.comments || submission.reviewNotes}
            </p>
          </div>
        )}
      </div>
    </section>
  )
}

function ApprovalTimeline({ history }: { history: ApprovalHistoryEntry[] }) {
  return (
    <div className="relative">
      {/* Vertical connector line */}
      <div className="absolute left-[15px] top-4 bottom-4 w-px bg-gray-200" />

      <div className="space-y-0">
        {history.map((entry, idx) => (
          <div key={idx} className="relative flex items-start gap-3 py-2.5">
            <div className={`relative z-10 w-[30px] h-[30px] rounded-full flex items-center justify-center flex-shrink-0 border-2 ${
              entry.action === 'approved'
                ? 'bg-emerald-50 border-emerald-200'
                : 'bg-red-50 border-red-200'
            }`}>
              {entry.action === 'approved' ? (
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <XCircle className="w-3.5 h-3.5 text-red-600" />
              )}
            </div>
            <div className="flex-1 min-w-0 pt-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-medium text-japhub-text">{entry.userName}</span>
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                  entry.action === 'approved' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                }`}>
                  {entry.action === 'approved' ? 'APROVOU' : 'REJEITOU'}
                </span>
                {entry.stepOrder !== undefined && (
                  <span className="text-[10px] text-gray-400 font-medium">Etapa {entry.stepOrder}</span>
                )}
              </div>
              {entry.comments && (
                <p className="text-xs text-japhub-gray-medium mt-0.5 leading-relaxed">{entry.comments}</p>
              )}
              <p className="text-[10px] text-gray-400 mt-0.5">
                {formatDate(entry.timestamp, { day: '2-digit', month: '2-digit', year: 'numeric' })}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
