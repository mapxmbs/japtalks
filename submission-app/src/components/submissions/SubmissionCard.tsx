/**
 * Card de Submissão - Design Moderno
 * 
 * Visual estilo JotForm com status colorido
 * - Badge de status com cores distintas
 * - Informações do formulário
 * - Ações contextuais
 * - Animações suaves
 */

import React from 'react'
import { Calendar, User, FileText, Eye, RotateCcw, Download, Clock, CheckCircle, XCircle, ChevronRight } from 'lucide-react'
import { FormSubmission } from '../../types/form'
import { SubmissionStatusWithInfo } from './SubmissionStatus'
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

// Configuração de status — Pendente na paleta JAPHub (cinza); Aprovado/Rejeitado semânticos
const statusConfig = {
  pending: {
    label: 'Pendente',
    icon: Clock,
    color: '#3E3F40',
    bgColor: 'bg-japhub-gray-light',
    textColor: 'text-japhub-gray-dark',
    borderColor: 'border-gray-200'
  },
  approved: {
    label: 'Aprovado',
    icon: CheckCircle,
    color: '#10b981',
    bgColor: 'bg-success-50',
    textColor: 'text-success-700',
    borderColor: 'border-success-200'
  },
  rejected: {
    label: 'Rejeitado',
    icon: XCircle,
    color: '#ef4444',
    bgColor: 'bg-danger-50',
    textColor: 'text-danger-700',
    borderColor: 'border-danger-200'
  },
  draft: {
    label: 'Rascunho',
    icon: Clock,
    color: '#6b7280',
    bgColor: 'bg-gray-50',
    textColor: 'text-gray-600',
    borderColor: 'border-gray-200'
  }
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
      year: 'numeric'
    })
  }

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const status = (statusConfig as Record<string, typeof statusConfig.pending>)[submission.status] || statusConfig.pending
  const StatusIcon = status.icon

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
    <div 
      className={`group bg-white rounded-2xl border border-gray-200 shadow-sm transition-all duration-200 hover:shadow-md cursor-pointer overflow-hidden ${className}`}
      onClick={() => onViewDetails?.(submission)}
    >
      <div className="px-5 py-4">
        <div className="flex items-start gap-3">
          <div 
            className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 border border-gray-200/80 ${status.bgColor}`}
          >
            <StatusIcon className={`w-6 h-6 ${status.textColor}`} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 mb-1">
              <h3 className="text-base font-semibold text-japhub-black line-clamp-1 leading-snug">
                {submission.form?.title ?? `Formulário ${submission.formId}`}
              </h3>
              <span className={`flex-shrink-0 px-2 py-0.5 rounded-lg text-xs font-medium ${status.bgColor} ${status.textColor}`}>
                {status.label}
              </span>
            </div>
            <div className="flex items-center gap-4 text-xs text-japhub-gray-medium">
              <div className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                <span>{formatDate(submission.createdAt)}</span>
              </div>
              <div className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                <span>{formatTime(submission.createdAt)}</span>
              </div>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-japhub-gray-medium flex-shrink-0" />
        </div>
      </div>
    </div>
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
    <div 
      className={`group bg-white rounded-2xl border border-gray-200 shadow-sm transition-all duration-200 hover:shadow-md overflow-hidden ${className}`}
    >
      {/* Faixa fina de status no topo */}
      <div 
        className="h-0.5"
        style={{ backgroundColor: status.color }}
      />
      
      <div className="px-5 py-4">
        <div className="flex items-start gap-3">
          {/* Ícone — padrão da central (12x12, ícone 6x6) */}
          <div 
            className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 border border-gray-200/80 ${status.bgColor}`}
          >
            <FileText className={`w-6 h-6 ${status.textColor}`} />
          </div>
          
          {/* Conteúdo */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 mb-1.5">
              <h3 className="text-base font-semibold text-japhub-black line-clamp-1 leading-snug">
                {submission.form?.title ?? `Formulário ${submission.formId}`}
              </h3>
              <span 
                className={`flex-shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-medium ${status.bgColor} ${status.textColor}`}
              >
                <StatusIcon className="w-3 h-3" />
                {status.label}
              </span>
            </div>
            
            {submission.form?.description && (
              <p className="text-sm text-japhub-gray-medium line-clamp-1 mb-2">
                {submission.form?.description}
              </p>
            )}
            
            {/* Metadados — tipografia e cores do app */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-0 text-xs text-japhub-gray-medium">
              <div className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 flex-shrink-0" />
                <span>{formatDate(submission.createdAt)}</span>
              </div>
              <div className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 flex-shrink-0" />
                <span>{formatTime(submission.createdAt)}</span>
              </div>
              {submission.submitter?.name && (
                <div className="flex items-center gap-1">
                  <User className="w-3.5 h-3.5 flex-shrink-0" />
                  <span className="truncate max-w-28">{submission.submitter.name}</span>
                </div>
              )}
            </div>
          </div>
        </div>
        
        {/* Ações — botões compactos, cores JAPHub */}
        <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
          <div className="flex items-center gap-2">
            {onViewDetails && (
              <button
                onClick={() => onViewDetails(submission)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-japhub-gray-dark bg-japhub-gray-light border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Ver Detalhes</span>
              </button>
            )}
            {onDownload && (
              <button
                onClick={() => onDownload(submission)}
                className="inline-flex items-center justify-center p-1.5 text-japhub-gray-medium hover:text-japhub-gray-dark hover:bg-japhub-gray-light rounded-lg border border-transparent hover:border-gray-200 transition-colors"
                title="Download PDF"
              >
                <Download className="w-4 h-4" />
              </button>
            )}
          </div>
          
          {submission.status === 'pending' && onResubmit && (
            <button
              onClick={() => onResubmit(submission)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-japhub-white bg-japhub-gray-dark hover:bg-japhub-black border border-japhub-gray-dark rounded-lg transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reenviar</span>
            </button>
          )}
        </div>
      </div>
    </div>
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
