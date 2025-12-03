import React, { useState } from 'react'
import { 
  Clock, 
  CheckCircle, 
  XCircle,
  Calendar,
  ChevronDown,
  ChevronUp,
  Star
} from 'lucide-react'
import { FormSubmission } from '../../types/form'
import { mapSubmissionDataToLabels } from '../../utils/fieldMapping'

interface InboxItemProps {
  submission: FormSubmission
  isSelected?: boolean
  onSelect?: (id: string) => void
  onToggleStar?: (id: string) => void
  isStarred?: boolean
}

// Utility function to generate avatar color based on name
const getAvatarColor = (name: string) => {
  const colors = [
    'bg-blue-500',
    'bg-purple-500',
    'bg-pink-500',
    'bg-green-500',
    'bg-yellow-500',
    'bg-indigo-500',
    'bg-red-500',
    'bg-teal-500',
  ]
  const index = name.charCodeAt(0) % colors.length
  return colors[index]
}

// Utility function to get initials from name
const getInitials = (name: string) => {
  const parts = name.trim().split(' ')
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  }
  return name.substring(0, 2).toUpperCase()
}

export const InboxItem: React.FC<InboxItemProps> = ({
  submission,
  isSelected = false,
  onSelect,
  onToggleStar,
  isStarred = false
}) => {
  const [isExpanded, setIsExpanded] = useState(false)

  const formatDate = (dateString: string | undefined | null) => {
    if (!dateString) return '-'
    
    try {
      const date = new Date(dateString)
      
      // Verificar se a data é válida
      if (isNaN(date.getTime())) {
        console.warn('Data inválida recebida:', dateString)
        return '-'
      }
      
      const now = new Date()
      const diffMs = now.getTime() - date.getTime()
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
      const diffDays = Math.floor(diffHours / 24)

      if (diffHours < 1) {
        const diffMins = Math.floor(diffMs / (1000 * 60))
        return `há ${diffMins} minuto(s)`
      } else if (diffHours < 24) {
        return `há ${diffHours} hora(s)`
      } else if (diffDays < 7) {
        return `há ${diffDays} dia(s)`
      } else {
        return date.toLocaleDateString('pt-BR', {
          day: '2-digit',
          month: 'short',
          year: 'numeric'
        })
      }
    } catch (error) {
      console.error('Erro ao formatar data:', error, dateString)
      return '-'
    }
  }

  const getStatusBadge = () => {
    const requiresApproval = submission.form?.approvalWorkflow?.requiresApproval === true
    
    // Se não requer aprovação, não mostrar badge
    if (!requiresApproval) {
      return null
    }
    
    const statusConfig = {
      pending: { 
        label: 'Pendente', 
        icon: Clock,
        className: 'bg-gradient-to-r from-amber-100 to-yellow-100 text-amber-800 border-amber-300 shadow-sm'
      },
      approved: { 
        label: 'Aprovado', 
        icon: CheckCircle,
        className: 'bg-gradient-to-r from-green-100 to-emerald-100 text-green-800 border-green-300 shadow-sm'
      },
      rejected: { 
        label: 'Rejeitado', 
        icon: XCircle,
        className: 'bg-gradient-to-r from-red-100 to-rose-100 text-red-800 border-red-300 shadow-sm'
      }
    }
    
    const config = statusConfig[submission.status as keyof typeof statusConfig]
    if (!config) return null
    
    const Icon = config.icon

    return (
      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${config.className}`}>
        <Icon className="w-3.5 h-3.5 mr-1.5" />
        {config.label}
      </span>
    )
  }

  const requiresApproval = submission.form?.approvalWorkflow?.requiresApproval === true
  const isPending = submission.status === 'pending' && requiresApproval
  const isNew = (submission as any).isNew === true
  const userName = submission.submitter?.name || 'Sem nome'
  const avatarColor = getAvatarColor(userName)
  const initials = getInitials(userName)

  return (
    <div className={`bg-white rounded-lg shadow-sm border transition-all duration-200 relative ${
      isSelected ? 'border-blue-400 shadow-md ring-2 ring-blue-100' : 
      isPending ? 'border-amber-200 hover:shadow-md' : 'border-gray-200 hover:shadow-md'
    } ${isNew ? 'bg-blue-50/30' : ''}`}>
      {/* Indicador de Não Lida */}
      {isNew && (
        <div className="absolute top-2 left-2 w-2.5 h-2.5 bg-blue-600 rounded-full shadow-md animate-pulse" />
      )}

      {/* Header do Item */}
      <div className="p-4 lg:p-5">
        <div className="flex items-start gap-3">
          {/* Checkbox de Seleção */}
          <div className="flex items-center pt-1">
            <input
              type="checkbox"
              checked={isSelected}
              onChange={(e) => {
                e.stopPropagation()
                onSelect?.(submission.id)
              }}
              className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 focus:ring-2 cursor-pointer transition-colors"
            />
          </div>

          {/* Avatar com Iniciais */}
          <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 text-white font-semibold text-sm shadow-md ${avatarColor}`}>
            {initials}
          </div>

          {/* Informações */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 mb-2">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className={`text-base font-semibold ${isNew ? 'text-blue-900' : 'text-gray-900'}`}>
                  {userName}
                </h3>
                {getStatusBadge()}
                {isNew && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-600 text-white">
                    Nova
                  </span>
                )}
              </div>
              
              {/* Botão de Favoritar */}
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  onToggleStar?.(submission.id)
                }}
                className={`p-1 rounded transition-colors ${
                  isStarred ? 'text-yellow-500 hover:text-yellow-600' : 'text-gray-300 hover:text-yellow-500'
                }`}
              >
                <Star className={`w-4 h-4 ${isStarred ? 'fill-current' : ''}`} />
              </button>
            </div>

            <div className="text-sm text-gray-700 mb-2 font-medium">
              {submission.form?.title || 'Formulário'}
            </div>

            <div className="flex items-center gap-3 text-xs text-gray-500">
              <span>{submission.submitter?.email || 'N/A'}</span>
              <span>•</span>
              <div className="flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {formatDate(submission.submittedAt)}
              </div>
            </div>

            {submission.form?.description && (
              <p className="text-sm text-gray-600 mt-2 line-clamp-2">
                {submission.form.description}
              </p>
            )}
          </div>

          {/* Botão de Expandir */}
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0"
          >
            {isExpanded ? (
              <ChevronUp className="w-4 h-4 text-gray-500" />
            ) : (
              <ChevronDown className="w-4 h-4 text-gray-500" />
            )}
          </button>
        </div>

        {/* Dados Expandidos */}
        {isExpanded && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <h4 className="text-sm font-medium text-gray-900 mb-3">Dados da Submissão</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {mapSubmissionDataToLabels(submission.submissionData, submission.form).map(({ fieldId, label, value }) => (
                <div key={fieldId} className="bg-gray-50 rounded-lg p-3">
                  <dt className="text-xs font-medium text-gray-600 mb-1">{label}</dt>
                  <dd className="text-sm text-gray-900">{String(value)}</dd>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  )
}

