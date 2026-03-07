import React, { useMemo } from 'react'
import { FormSubmission, ApprovalHistoryEntry } from '../../types/form'
import { mapSubmissionDataToLabels, MappedField } from '../../utils/fieldMapping'
import { requiresApproval } from '../../utils/approvalHelpers'
import { SubmissionAttachments } from './SubmissionAttachments'
import {
  Clock,
  CheckCircle,
  XCircle,
  ArrowLeft,
  Calendar,
  FileText,
  MessageSquare,
  Shield,
} from 'lucide-react'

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
      day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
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

export const SubmissionDetails: React.FC<SubmissionDetailsProps> = ({
  submission,
  currentUserEmail,
  onApprove,
  onReject,
  onBack,
  showBackButton = false,
}) => {
  const needsApproval = requiresApproval(submission.form)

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

  return (
    <div className="flex flex-col h-full">
      {/* ── Header ──────────────────────────────────────── */}
      <div className="bg-white border-b border-gray-200/80 flex-shrink-0">
        {/* Top bar with back + actions */}
        <div className="flex items-center justify-between px-4 lg:px-6 h-12">
          <div className="flex items-center gap-2">
            {showBackButton && (
              <button
                onClick={onBack}
                className="flex items-center gap-1.5 text-sm text-japhub-gray-medium hover:text-japhub-black transition-colors lg:hidden"
              >
                <ArrowLeft className="w-4 h-4" />
                Voltar
              </button>
            )}
            <span className="text-xs text-gray-400 font-mono">#{submission.id.slice(0, 8)}</span>
          </div>

          {submission.status === 'pending' && needsApproval && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => onReject(submission.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-colors"
              >
                <XCircle className="w-3.5 h-3.5" />
                Rejeitar
              </button>
              <button
                onClick={() => onApprove(submission.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm transition-colors"
              >
                <CheckCircle className="w-3.5 h-3.5" />
                Aprovar
              </button>
            </div>
          )}
        </div>

        {/* Submission title area */}
        <div className="px-4 lg:px-6 pb-4">
          <div className="flex items-start gap-3">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold text-sm flex-shrink-0 ${getAvatarColor(userName)}`}>
              {getInitials(userName)}
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-semibold text-japhub-black leading-snug">{userName}</h2>
              <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                {userEmail && <span className="text-xs text-japhub-gray-medium">{userEmail}</span>}
                <span className="text-xs text-gray-400">·</span>
                <span className="text-xs text-japhub-gray-medium">{formTitle}</span>
                <span className="text-xs text-gray-400">·</span>
                <span className="text-xs text-gray-400">
                  {formatDate(submission.submittedAt || submission.createdAt, {
                    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
                  })}
                </span>
              </div>
            </div>
            {needsApproval && <StatusPill status={submission.status} />}
          </div>
        </div>

        {/* Approval progress banner (for multi/sequential) */}
        <ApprovalProgressBanner submission={submission} needsApproval={needsApproval} currentUserEmail={currentUserEmail} />
      </div>

      {/* ── Scrollable Content ───────────────────────────── */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto px-4 lg:px-6 py-6 space-y-6">
          {/* Data Fields */}
          {dataFields.length > 0 && (
            <section>
              <SectionHeader icon={<FileText className="w-3.5 h-3.5" />} title="Dados da submissão" />
              <div className="bg-white rounded-xl border border-gray-200 overflow-hidden divide-y divide-gray-100">
                {dataFields.map(({ fieldId, label, value, fieldType }) => (
                  <div key={fieldId} className="px-4 py-3 flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-4">
                    <label className="text-xs font-semibold text-japhub-gray-medium uppercase tracking-wide sm:w-44 sm:flex-shrink-0 sm:pt-0.5">
                      {label}
                    </label>
                    <div className="flex-1 min-w-0">
                      {isTagField(label) ? (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-blue-50 text-japhub-gray-dark border border-blue-100">
                          {String(value).toUpperCase()}
                        </span>
                      ) : (label.toLowerCase().includes('data') || label.toLowerCase().includes('date')) && isDateValue(value) ? (
                        <p className="text-sm text-japhub-black">
                          {formatDate(String(value), { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </p>
                      ) : (
                        <p className="text-sm text-japhub-black whitespace-pre-wrap leading-relaxed break-words">
                          {String(value)}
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

          {/* Review Section */}
          {needsApproval && <ReviewSection submission={submission} />}
        </div>
      </div>
    </div>
  )
}

/* ── Sub-components ──────────────────────────────────────── */

function SectionHeader({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <span className="text-gray-400">{icon}</span>
      <h3 className="text-xs font-semibold text-japhub-gray-medium uppercase tracking-wider">{title}</h3>
    </div>
  )
}

function StatusPill({ status }: { status: string }) {
  const configs: Record<string, { label: string; cls: string; icon: typeof Clock }> = {
    pending: { label: 'Pendente', cls: 'bg-amber-50 text-amber-700 border-amber-200', icon: Clock },
    approved: { label: 'Aprovado', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle },
    rejected: { label: 'Rejeitado', cls: 'bg-red-50 text-red-700 border-red-200', icon: XCircle },
  }
  const cfg = configs[status]
  if (!cfg) return null
  const Icon = cfg.icon

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border flex-shrink-0 ${cfg.cls}`}>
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
    <div className="px-4 lg:px-6 py-2.5 bg-amber-50/50 border-t border-amber-100 flex items-center gap-3">
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium text-amber-800">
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
              <p className="text-sm font-medium text-japhub-black">{reviewer.name}</p>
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
            <p className="text-sm text-japhub-black">
              {formatDate(reviewDate, { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>
        )}

        {(submission.comments || submission.reviewNotes) && (
          <div className="bg-white rounded-xl px-4 py-3 border border-gray-200">
            <div className="flex items-center gap-2 text-xs text-japhub-gray-medium mb-1.5">
              <MessageSquare className="w-3 h-3" />
              <span className="font-semibold uppercase tracking-wide">Observação</span>
            </div>
            <p className="text-sm text-japhub-black whitespace-pre-wrap leading-relaxed">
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
                <span className="text-sm font-medium text-japhub-black">{entry.userName}</span>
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
                {formatDate(entry.timestamp, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
