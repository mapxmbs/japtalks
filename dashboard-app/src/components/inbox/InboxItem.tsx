import React, { useState } from 'react'
import {
  Clock,
  CheckCircle,
  XCircle,
  Calendar,
  ChevronDown,
  ChevronUp,
  Star,
  Paperclip,
} from 'lucide-react'
import { FormSubmission } from '../../types/form'
import { mapSubmissionDataToLabels, extractFileIds } from '../../utils/fieldMapping'

interface InboxItemProps {
  submission: FormSubmission
  isSelected?: boolean
  onSelect?: (id: string) => void
  onToggleStar?: (id: string) => void
  isStarred?: boolean
  isActive?: boolean
  onClick?: () => void
  /** Linhas alternadas: true = fundo cinza claro (zebra) */
  alternateRow?: boolean
}

const AVATAR_COLORS = [
  'bg-zinc-900', 'bg-primary-600', 'bg-success-600', 'bg-accent-info',
  'bg-amber-500', 'bg-primary-700', 'bg-success-700', 'bg-zinc-900',
]

function getAvatarColor(name: string) {
  return AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length]
}

function getInitials(name: string) {
  const parts = name.trim().split(' ')
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  return name.substring(0, 2).toUpperCase()
}

function formatRelativeDate(dateString: string | undefined | null) {
  if (!dateString) return ''
  try {
    const date = new Date(dateString)
    if (isNaN(date.getTime())) return ''
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / (1000 * 60))
    const diffHours = Math.floor(diffMins / 60)
    const diffDays = Math.floor(diffHours / 24)

    if (diffMins < 1) return 'agora'
    if (diffMins < 60) return `${diffMins}min`
    if (diffHours < 24) return `${diffHours}h`
    if (diffDays < 7) return `${diffDays}d`
    return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
  } catch {
    return ''
  }
}

const InboxItemComponent: React.FC<InboxItemProps> = ({
  submission,
  isSelected = false,
  onSelect,
  onToggleStar,
  isStarred = false,
  isActive = false,
  onClick,
  alternateRow = false,
}) => {
  const [isExpanded, setIsExpanded] = useState(false)

  const hasApproval = submission.form?.approvalWorkflow?.requiresApproval === true
  const isNew = submission.isNew === true
  const userName = submission.submitter?.name || 'Sem nome'
  const formTitle = submission.form?.title || 'Formulário'

  const mapped = isExpanded ? mapSubmissionDataToLabels(submission.submissionData, submission.form) : []
  const dataFields = mapped.filter((f) => f.fieldType !== 'file' && !(f.fieldType === 'signature' && typeof f.value === 'object' && f.value?.id))
  const fileCount = isExpanded
    ? mapped.filter((f) => f.fieldType === 'file' || (f.fieldType === 'signature' && typeof f.value === 'object' && f.value?.id)).reduce((acc, f) => acc + extractFileIds(f.value).length, 0)
    : 0

  const statusConfig: Record<string, { label: string; icon: typeof Clock; badgeClass: string }> = {
    pending: { label: 'Pendente', icon: Clock, badgeClass: 'badge-warning' },
    approved: { label: 'Aprovado', icon: CheckCircle, badgeClass: 'badge-success' },
    rejected: { label: 'Rejeitado', icon: XCircle, badgeClass: 'badge-danger' },
  }
  const status = hasApproval ? statusConfig[submission.status] : null
  const StatusIcon = status?.icon

  return (
    <div
      className={`group relative px-3 py-2.5 cursor-pointer transition-[background-color,color,box-shadow,transform] duration-200 rounded-xl border-0 bg-white ${
        isActive
          ? 'ring-2 ring-zinc-900 shadow-md'
          : isSelected
          ? 'ring-2 ring-primary-500 shadow-md'
          : isNew
          ? 'ring-1 ring-zinc-300 shadow-md'
          : 'shadow-sm hover:shadow-md'
      }`}
      onClick={onClick}
    >
      <div className="flex items-start gap-2.5">
        <div className="flex items-center pt-0.5 flex-shrink-0">
          <input
            type="checkbox"
            checked={isSelected}
            onChange={(e) => { e.stopPropagation(); onSelect?.(submission.id) }}
            className="w-3.5 h-3.5 rounded border-2 border-gray-200 text-zinc-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 cursor-pointer"
          />
        </div>

        <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-white font-semibold text-sm ${getAvatarColor(userName)}`}>
          {getInitials(userName)}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-0.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className={`text-sm truncate ${isNew ? 'font-bold text-zinc-900' : 'font-medium text-zinc-900'}`}>
                {userName}
              </span>
              {isNew && (
                <span className="flex-shrink-0 w-1.5 h-1.5 rounded-full bg-zinc-900" />
              )}
            </div>
            <span className="text-sm text-zinc-500 flex-shrink-0 tabular-nums">
              {formatRelativeDate(submission.submittedAt || submission.createdAt)}
            </span>
          </div>

          <p className={`text-sm mb-0.5 truncate ${isNew ? 'font-semibold text-zinc-900' : 'text-zinc-900'}`}>
            {formTitle}
          </p>

          <div className="flex items-center gap-2 flex-wrap">
            {status && StatusIcon && (
              <span className={`badge ${status.badgeClass} inline-flex items-center gap-1 text-sm py-0.5`}>
                <StatusIcon className="w-2.5 h-2.5" />
                {status.label}
              </span>
            )}
            <span className="text-sm text-zinc-500 truncate">{submission.submitter?.email}</span>
          </div>
        </div>

        <div className="flex items-center gap-0.5 flex-shrink-0 pt-0.5">
          <button
            onClick={(e) => { e.stopPropagation(); onToggleStar?.(submission.id) }}
            className={`p-1 rounded-md transition-colors ${
              isStarred ? 'text-amber-500' : 'text-zinc-400 sm:opacity-0 sm:group-hover:opacity-100'
            } hover:text-amber-500 hover:bg-amber-50`}
          >
            <Star className={`w-3.5 h-3.5 ${isStarred ? 'fill-current' : ''}`} />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); setIsExpanded(!isExpanded) }}
            className="p-1 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded-md transition-colors sm:opacity-0 sm:group-hover:opacity-100"
          >
            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Expanded Preview */}
      {isExpanded && (
        <div className="mt-2.5 ml-[46px]" onClick={(e) => e.stopPropagation()}>
          <div className="rounded-lg p-3 space-y-2 bg-zinc-100/80 border border-gray-200">
            {dataFields.slice(0, 6).map(({ fieldId, label, value }) => (
              <div key={fieldId} className="flex gap-2 text-sm">
                <span className="text-sm font-semibold text-zinc-900 flex-shrink-0 w-28 truncate">{label}</span>
                <span className="text-zinc-700 truncate">{String(value)}</span>
              </div>
            ))}
            {dataFields.length > 6 && (
              <p className="text-sm text-zinc-500">+{dataFields.length - 6} campos...</p>
            )}
            {fileCount > 0 && (
              <div className="flex items-center gap-2 text-sm text-zinc-600 pt-2 border-t border-gray-200">
                <Paperclip className="w-3.5 h-3.5" />
                <span>{fileCount} anexo{fileCount > 1 ? 's' : ''}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export const InboxItem = React.memo(InboxItemComponent)
