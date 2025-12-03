/**
 * Card individual de submissão
 * Status visual com badges coloridos
 * Informações essenciais: formulário, data, status
 * Ações: ver detalhes, reenviar (se pendente)
 * Animações de hover e transições
 */

import React from 'react'
import { Calendar, User, FileText, Eye, RotateCcw, Download } from 'lucide-react'
import { FormSubmission } from '../../types/form'
import { SubmissionStatus, SubmissionStatusWithInfo } from './SubmissionStatus'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { AnimatedWrapper } from '../ui/AnimatedWrapper'

interface SubmissionCardProps {
  submission: FormSubmission
  onViewDetails?: (submission: FormSubmission) => void
  onResubmit?: (submission: FormSubmission) => void
  onDownload?: (submission: FormSubmission) => void
  className?: string
  variant?: 'default' | 'compact' | 'detailed'
}

export const SubmissionCard: React.FC<SubmissionCardProps> = ({
  submission,
  onViewDetails,
  onResubmit,
  onDownload,
  className = '',
  variant = 'default'
}) => {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getStatusActions = () => {
    const actions = []
    
    if (onViewDetails) {
      actions.push(
        <Button
          key="view"
          variant="outline"
          size="sm"
          onClick={() => onViewDetails(submission)}
          className="flex items-center space-x-1"
        >
          <Eye className="w-4 h-4" />
          <span>Ver Detalhes</span>
        </Button>
      )
    }

    if (submission.status === 'pending' && onResubmit) {
      actions.push(
        <Button
          key="resubmit"
          variant="outline"
          size="sm"
          onClick={() => onResubmit(submission)}
          className="flex items-center space-x-1 text-yellow-600 hover:text-yellow-700 hover:border-yellow-300"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reenviar</span>
        </Button>
      )
    }

    if (onDownload) {
      actions.push(
        <Button
          key="download"
          variant="outline"
          size="sm"
          onClick={() => onDownload(submission)}
          className="flex items-center space-x-1"
        >
          <Download className="w-4 h-4" />
          <span>PDF</span>
        </Button>
      )
    }

    return actions
  }

  const renderCompact = () => (
    <Card className={`p-4 hover:shadow-md transition-all duration-200 touch-manipulation ${className}`}>
      <div className="space-y-3">
        {/* Header com título e status */}
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0 pr-3">
            <h3 className="text-base font-semibold text-gray-900 leading-tight mb-1">
              {submission.form?.title ?? `Formulário ${submission.formId}`}
            </h3>
            {submission.form?.description && (
              <p className="text-sm text-gray-600 line-clamp-2 mb-2">
                {submission.form?.description}
              </p>
            )}
          </div>
          <div className="flex-shrink-0">
            <SubmissionStatus status={submission.status} size="sm" />
          </div>
        </div>

        {/* Informações de data e usuário */}
        <div className="flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center space-x-1">
            <Calendar className="w-3 h-3 flex-shrink-0" />
            <span>{formatDate(submission.createdAt)}</span>
          </div>
          <div className="flex items-center space-x-1">
            <User className="w-3 h-3 flex-shrink-0" />
            <span className="truncate max-w-20">{submission.submitter?.name ?? '—'}</span>
          </div>
        </div>

        {/* Botões de ação */}
        <div className="flex items-center justify-between pt-2 border-t border-gray-100">
          <div className="flex items-center space-x-2">
            {onViewDetails && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onViewDetails(submission)}
                className="touch-manipulation flex-1"
              >
                <Eye className="w-4 h-4 mr-1" />
                <span className="hidden sm:inline">Ver Detalhes</span>
                <span className="sm:hidden">Detalhes</span>
              </Button>
            )}
            {onDownload && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onDownload(submission)}
                className="touch-manipulation"
                aria-label="Download"
              >
                <Download className="w-4 h-4" />
              </Button>
            )}
          </div>
          {submission.status === 'pending' && onResubmit && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => onResubmit(submission)}
              className="touch-manipulation"
            >
              <RotateCcw className="w-4 h-4 mr-1" />
              <span className="hidden sm:inline">Reenviar</span>
              <span className="sm:hidden">Reenviar</span>
            </Button>
          )}
        </div>
      </div>
    </Card>
  )

  const renderDetailed = () => (
    <Card className={`p-6 hover:shadow-lg transition-all duration-200 ${className}`}>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <h3 className="text-lg font-semibold text-gray-900 mb-1">
              {submission.form?.title ?? `Formulário ${submission.formId}`}
            </h3>
            {submission.form?.description && (
              <p className="text-gray-600 text-sm mb-2">
                {submission.form?.description}
              </p>
            )}
          </div>
          <SubmissionStatusWithInfo
            status={submission.status}
            approvedBy={submission.approvedBy}
            approvedAt={submission.approvedAt}
            rejectedBy={submission.rejectedBy}
            rejectedAt={submission.rejectedAt}
            comments={submission.comments}
            size="md"
          />
        </div>

        {/* Informações */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-center space-x-2 text-sm text-gray-600">
            <Calendar className="w-4 h-4 text-gray-400" />
            <span>
              <span className="font-medium">Enviado:</span> {formatDate(submission.createdAt)}
            </span>
          </div>
          
          <div className="flex items-center space-x-2 text-sm text-gray-600">
            <User className="w-4 h-4 text-gray-400" />
            <span>
              <span className="font-medium">Por:</span> {submission.submitter?.name ?? '—'}
            </span>
          </div>

          {submission.updatedAt !== submission.createdAt && (
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <FileText className="w-4 h-4 text-gray-400" />
              <span>
                <span className="font-medium">Atualizado:</span> {formatDate(submission.updatedAt)}
              </span>
            </div>
          )}
        </div>

        {/* Comentários se houver */}
        {submission.comments && (
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-sm text-gray-700">
              <span className="font-medium">Comentários:</span> {submission.comments}
            </p>
          </div>
        )}

        {/* Ações */}
        <div className="flex flex-wrap gap-2 pt-2">
          {getStatusActions()}
        </div>
      </div>
    </Card>
  )

  const renderDefault = () => (
    <Card className={`p-4 hover:shadow-md transition-all duration-200 touch-manipulation ${className}`}>
      <div className="space-y-3">
        {/* Header com título e status */}
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0 pr-3">
            <h3 className="text-base font-semibold text-gray-900 leading-tight mb-1">
              {submission.form?.title ?? `Formulário ${submission.formId}`}
            </h3>
            {submission.form?.description && (
              <p className="text-sm text-gray-600 line-clamp-2 mb-2">
                {submission.form?.description}
              </p>
            )}
          </div>
          <div className="flex-shrink-0">
            <SubmissionStatus status={submission.status} size="sm" />
          </div>
        </div>

        {/* Informações de data e usuário */}
        <div className="flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center space-x-1">
            <Calendar className="w-3 h-3 flex-shrink-0" />
            <span>{formatDate(submission.createdAt)}</span>
          </div>
          <div className="flex items-center space-x-1">
            <User className="w-3 h-3 flex-shrink-0" />
            <span className="truncate max-w-20">{submission.submitter?.name ?? '—'}</span>
          </div>
        </div>

        {/* Botões de ação */}
        <div className="flex items-center justify-between pt-2 border-t border-gray-100">
          <div className="flex items-center space-x-2">
            {onViewDetails && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onViewDetails(submission)}
                className="touch-manipulation flex-1"
              >
                <Eye className="w-4 h-4 mr-1" />
                <span className="hidden sm:inline">Ver Detalhes</span>
                <span className="sm:hidden">Detalhes</span>
              </Button>
            )}
            {onDownload && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onDownload(submission)}
                className="touch-manipulation"
                aria-label="Download"
              >
                <Download className="w-4 h-4" />
              </Button>
            )}
          </div>
          {submission.status === 'pending' && onResubmit && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => onResubmit(submission)}
              className="touch-manipulation"
            >
              <RotateCcw className="w-4 h-4 mr-1" />
              <span className="hidden sm:inline">Reenviar</span>
              <span className="sm:hidden">Reenviar</span>
            </Button>
          )}
        </div>
      </div>
    </Card>
  )

  const renderContent = () => {
    switch (variant) {
      case 'compact':
        return renderCompact()
      case 'detailed':
        return renderDetailed()
      default:
        return renderDefault()
    }
  }

  return (
    <AnimatedWrapper type="fadeIn" delay={0}>
      {renderContent()}
    </AnimatedWrapper>
  )
}

// Componente para lista de cards
interface SubmissionCardListProps {
  submissions: FormSubmission[]
  onViewDetails?: (submission: FormSubmission) => void
  onResubmit?: (submission: FormSubmission) => void
  onDownload?: (submission: FormSubmission) => void
  variant?: 'default' | 'compact' | 'detailed'
  className?: string
}

export const SubmissionCardList: React.FC<SubmissionCardListProps> = ({
  submissions,
  onViewDetails,
  onResubmit,
  onDownload,
  variant = 'default',
  className = ''
}) => {
  if (submissions.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-gray-500 text-6xl mb-4">📋</div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">
          Nenhuma submissão encontrada
        </h3>
        <p className="text-gray-500">
          Você ainda não fez nenhuma submissão ou não há submissões que correspondam aos filtros aplicados.
        </p>
      </div>
    )
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {submissions.map((submission) => (
        <SubmissionCard
          key={submission.id}
          submission={submission}
          onViewDetails={onViewDetails}
          onResubmit={onResubmit}
          onDownload={onDownload}
          variant={variant}
        />
      ))}
    </div>
  )
}

export default SubmissionCard
