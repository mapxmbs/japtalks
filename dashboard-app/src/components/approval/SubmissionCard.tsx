import React, { useState } from 'react'
import { 
  CheckCircle, 
  XCircle, 
  Clock, 
  User, 
  Calendar,
  FileText,
  MessageSquare,
  Eye,
  MoreVertical
} from 'lucide-react'
import { FormSubmission } from '../../types/form'
import clsx from 'clsx'
import { DesignTokens, mapSubmissionDataToLabels } from '@japhub/shared'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

interface SubmissionCardProps {
  submission: FormSubmission
  onApproval: (submissionId: string, approved: boolean, comments?: string) => void
}

const SubmissionCardComponent: React.FC<SubmissionCardProps> = ({ 
  submission, 
  onApproval 
}) => {
  const [isExpanded, setIsExpanded] = useState(false)
  const [isApproving, setIsApproving] = useState(false)
  const [comments, setComments] = useState('')
  const [showComments, setShowComments] = useState(false)

  const formatDate = (dateString: string | undefined | null) => {
    if (!dateString) return '-'
    
    try {
      const date = new Date(dateString)
      
      // Verificar se a data é válida
      if (isNaN(date.getTime())) {
        console.warn('Data inválida recebida:', dateString)
        return '-'
      }
      
      return format(date, 'dd/MM/yyyy HH:mm', { locale: ptBR })
    } catch (error) {
      console.error('Erro ao formatar data:', error, dateString)
      return '-'
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
        return 'bg-green-50 border-green-200 text-green-800'
      case 'rejected':
        return 'bg-red-50 border-red-200 text-red-800'
      case 'pending':
      default:
        return 'bg-yellow-50 border-yellow-200 text-yellow-800'
    }
  }

  const handleApproval = async (approved: boolean) => {
    try {
      setIsApproving(true)
      await onApproval(submission.id, approved, comments || undefined)
      setComments('')
      setShowComments(false)
    } catch (error) {
      console.error('Erro ao processar aprovação:', error)
    } finally {
      setIsApproving(false)
    }
  }

  // Verificar se o formulário requer aprovação
  const requiresApproval = submission.form?.approvalWorkflow?.requiresApproval === true
  
  // Verificar se deve mostrar botões de ação
  const showApprovalActions = submission.status === 'pending' && requiresApproval

  return (
    <div className="rounded-2xl border border-gray-200 bg-white shadow-sm p-6 hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-japhub-gray-dark flex items-center justify-center flex-shrink-0">
              <FileText className="w-5 h-5 text-white" strokeWidth={2} />
            </div>
            <h3 className="text-base font-bold text-japhub-text tracking-tight">
              {submission.form?.title || 'N/A'}
            </h3>
            <span className={`badge ${getStatusColor(submission.status)}`}>
              {submission.status === 'pending' ? 'Pendente' : 
               submission.status === 'approved' ? 'Aprovada' : 'Rejeitada'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div className="flex items-center space-x-2 text-sm text-japhub-gray-medium">
              <User className="w-4 h-4" />
              <span>{submission.submitter?.name || submission.submittedBy}</span>
            </div>
            <div className="flex items-center space-x-2 text-sm text-japhub-gray-medium">
              <Calendar className="w-4 h-4" />
              <span>{formatDate(submission.submittedAt)}</span>
            </div>
          </div>

          {submission.form?.description && (
            <p className="text-sm text-japhub-gray-medium mb-4">
              {submission.form.description}
            </p>
          )}

          {/* Dados da submissão */}
          {isExpanded && (
            <div className="mt-4 p-4 bg-japhub-gray-light rounded-lg">
              <h4 className="text-sm font-medium text-japhub-text mb-3">
                Dados da Submissão
              </h4>
              <div className="space-y-2">
                {mapSubmissionDataToLabels(submission.submissionData, submission.form as any).map(({ fieldId, label, value }) => (
                  <div key={fieldId} className="flex justify-between text-sm">
                    <span className="font-medium text-japhub-gray-medium">
                      {label}:
                    </span>
                    <span className="text-japhub-text">{String(value)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Comentários */}
          {showComments && (
            <div className="mt-4">
              <label className="block text-sm font-medium text-japhub-text mb-2">
                Comentários (opcional)
              </label>
              <textarea
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                className="input w-full h-20 resize-none"
                placeholder="Adicione comentários sobre a aprovação..."
              />
            </div>
          )}
        </div>

        <div className="flex items-center space-x-2 ml-4">
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-2 text-gray-400 hover:text-japhub-gray-medium transition-colors"
            title={isExpanded ? 'Recolher' : 'Expandir'}
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            onClick={() => setShowComments(!showComments)}
            className="p-2 text-gray-400 hover:text-japhub-gray-medium transition-colors"
            title="Adicionar comentários"
          >
            <MessageSquare className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Mensagem se o formulário não requer aprovação */}
      {submission.status === 'pending' && !requiresApproval && (
        <div className="mt-6 pt-4 border-t border-gray-200">
          <div className="flex items-center space-x-2 text-sm text-japhub-gray-medium bg-blue-50 p-3 rounded-lg">
            <FileText className="w-4 h-4 text-japhub-text" />
            <span>Este formulário não requer aprovação manual</span>
          </div>
        </div>
      )}

      {/* Ações de aprovação - apenas se formulário requer aprovação */}
      {showApprovalActions && (
        <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-200">
          <div className="flex items-center space-x-3">
            <button
              onClick={() => handleApproval(true)}
              disabled={isApproving}
              className={clsx(DesignTokens.button.primary, 'disabled:opacity-50')}
            >
              <CheckCircle className="w-4 h-4" />
              <span>Aprovar</span>
            </button>
            <button
              onClick={() => handleApproval(false)}
              disabled={isApproving}
              className={clsx(DesignTokens.button.danger, 'disabled:opacity-50')}
            >
              <XCircle className="w-4 h-4" />
              <span>Rejeitar</span>
            </button>
          </div>

          {isApproving && (
            <div className="flex items-center space-x-2 text-sm text-japhub-gray-medium">
              <div className="loading-spinner"></div>
              <span>Processando...</span>
            </div>
          )}
        </div>
      )}

      {/* Badge de aprovação configurada */}
      {requiresApproval && submission.status === 'pending' && (
        <div className="mt-2">
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-medium bg-purple-100 text-purple-800">
            <CheckCircle className="w-3 h-3 mr-1" />
            Requer Aprovação
          </span>
        </div>
      )}

      {/* Status de aprovação */}
      {submission.status !== 'pending' && (
        <div className="mt-4 pt-4 border-t border-gray-200">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center space-x-2">
              <span className="text-japhub-gray-medium">
                {submission.status === 'approved' ? 'Aprovada por' : 'Rejeitada por'}:
              </span>
              <span className="font-medium text-japhub-text">
                {submission.approvedBy || 'Sistema'}
              </span>
            </div>
            {submission.approvedAt && (
              <span className="text-japhub-gray-medium">
                {formatDate(submission.approvedAt)}
              </span>
            )}
          </div>
          {submission.comments && (
            <div className="mt-2 p-3 bg-japhub-gray-light rounded-lg">
              <p className="text-sm text-japhub-text">
                <strong>Comentários:</strong> {submission.comments}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export const SubmissionCard = React.memo(SubmissionCardComponent)
