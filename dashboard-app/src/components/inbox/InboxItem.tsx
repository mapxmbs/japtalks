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
}

const AVATAR_COLORS = [
  'bg-japhub-gray-dark', 'bg-primary-600', 'bg-success-600', 'bg-accent-info',
  'bg-amber-500', 'bg-primary-700', 'bg-success-700', 'bg-japhub-gray-dark',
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
}) => {
  const [isExpanded, setIsExpanded] = useState(false)

  const hasApproval = submission.form?.approvalWorkflow?.requiresApproval === true
  const isNew = submission.isNew === true
  const userName = submission.submitter?.name || 'Sem nome'
  const formTitle = submission.form?.title || 'Formulário'

  const mapped = isExpanded ? mapSubmissionDataToLabels(submission.submissionData, submission.form) : []
  const dataFields = mapped.filter((f) => f.fieldType !== 'file')
  const fileCount = isExpanded
    ? mapped.filter((f) => f.fieldType === 'file').reduce((acc, f) => acc + extractFileIds(f.value).length, 0)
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
      className={`group relative px-4 py-3 cursor-pointer transition-all duration-200 rounded-xl border-l-4 bg-white border border-gray-200/80 ${
        isActive
          ? 'border-l-japhub-gray-dark shadow-md hover:shadow-lg'
          : isSelected
          ? 'border-l-primary-500 shadow-sm hover:shadow-md'
          : isNew
          ? 'border-l-accent-info shadow-sm hover:shadow-md'
          : 'border-l-transparent hover:shadow-md hover:border-gray-300'
      }`}
      onClick={onClick}
    >
      <div className="flex items-start gap-3">
        {/* Checkbox */}
        <div className="flex items-center pt-1 flex-shrink-0">
          <input
            type="checkbox"
            checked={isSelected}
            onChange={(e) => { e.stopPropagation(); onSelect?.(submission.id) }}
            className="w-4 h-4 rounded border-2 border-gray-200 text-japhub-gray-dark focus:ring-2 focus:ring-japhub-gray-dark/20 cursor-pointer"
          />
        </div>

        {/* Avatar */}
        <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 text-white font-semibold text-xs shadow-sm ${getAvatarColor(userName)}`}>
          {getInitials(userName)}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-0.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className={`text-sm truncate ${isNew ? 'font-bold text-japhub-black' : 'font-medium text-japhub-black'}`}>
                {userName}
              </span>
              {isNew && (
                <span className="flex-shrink-0 w-1.5 h-1.5 rounded-full bg-japhub-gray-dark" />
              )}
            </div>
            <span className="text-[11px] text-gray-400 flex-shrink-0 tabular-nums">
              {formatRelativeDate(submission.submittedAt || submission.createdAt)}
            </span>
          </div>

          <p className={`text-xs mb-1 truncate ${isNew ? 'font-semibold text-japhub-gray-dark' : 'text-japhub-gray-medium'}`}>
            {formTitle}
          </p>

          <div className="flex items-center gap-2 flex-wrap">
            {status && StatusIcon && (
              <span className={`badge ${status.badgeClass} inline-flex items-center gap-1`}>
                <StatusIcon className="w-3 h-3" />
                {status.label}
              </span>
            )}
            <span className="text-xs text-japhub-gray-medium truncate">{submission.submitter?.email}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 flex-shrink-0 pt-0.5">
          <button
            onClick={(e) => { e.stopPropagation(); onToggleStar?.(submission.id) }}
            className={`p-1.5 rounded-lg transition-colors ${
              isStarred ? 'text-amber-500' : 'text-japhub-gray-medium opacity-0 group-hover:opacity-100'
            } hover:text-amber-500 hover:bg-amber-50`}
          >
            <Star className={`w-4 h-4 ${isStarred ? 'fill-current' : ''}`} />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); setIsExpanded(!isExpanded) }}
            className="p-1.5 text-japhub-gray-medium hover:text-japhub-gray-dark hover:bg-japhub-gray-light rounded-lg transition-colors opacity-0 group-hover:opacity-100"
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Expanded Preview */}
      {isExpanded && (
        <div className="mt-3 ml-[58px]" onClick={(e) => e.stopPropagation()}>
          <div className="card rounded-xl p-4 space-y-2.5 bg-japhub-gray-light border-gray-200">
            {dataFields.slice(0, 6).map(({ fieldId, label, value }) => (
              <div key={fieldId} className="flex gap-2 text-sm">
                <span className="text-xs font-semibold text-japhub-gray-medium flex-shrink-0 w-28 truncate">{label}</span>
                <span className="text-japhub-black truncate">{String(value)}</span>
              </div>
            ))}
            {dataFields.length > 6 && (
              <p className="text-xs text-japhub-gray-medium">+{dataFields.length - 6} campos...</p>
            )}
            {fileCount > 0 && (
              <div className="flex items-center gap-2 text-xs text-japhub-gray-medium pt-2 border-t border-gray-200">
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
