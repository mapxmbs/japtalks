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

// Configuração de status
const statusConfig = {
  pending: {
    label: 'Pendente',
    icon: Clock,
    color: '#f59e0b',
    bgColor: 'bg-warning-50',
    textColor: 'text-warning-700',
    borderColor: 'border-warning-200'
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
      className={`group bg-white rounded-2xl border-2 transition-all duration-300 hover:shadow-lg cursor-pointer overflow-hidden ${status.borderColor} ${className}`}
      onClick={() => onViewDetails?.(submission)}
    >
      <div className="p-4 sm:p-5">
        <div className="flex items-start gap-4">
          {/* Ícone do Status */}
          <div 
            className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${status.bgColor}`}
          >
            <StatusIcon className={`w-6 h-6 ${status.textColor}`} />
          </div>
          
          {/* Conteúdo */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 mb-2">
              <h3 className="font-semibold text-neutral-900 line-clamp-1 group-hover:text-primary-600 transition-colors">
                {submission.form?.title ?? `Formulário ${submission.formId}`}
              </h3>
              <span className={`flex-shrink-0 px-2.5 py-1 rounded-full text-xs font-medium ${status.bgColor} ${status.textColor}`}>
                {status.label}
              </span>
            </div>
            
            <div className="flex items-center gap-4 text-sm text-neutral-500">
              <div className="flex items-center gap-1">
                <Calendar className="w-4 h-4" />
                <span>{formatDate(submission.createdAt)}</span>
              </div>
              <div className="flex items-center gap-1">
                <Clock className="w-4 h-4" />
                <span>{formatTime(submission.createdAt)}</span>
              </div>
            </div>
          </div>
          
          {/* Seta */}
          <ChevronRight className="w-5 h-5 text-neutral-300 group-hover:text-primary-500 group-hover:translate-x-1 transition-all flex-shrink-0" />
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
      className={`group bg-white rounded-2xl border-2 border-neutral-200 transition-all duration-300 hover:shadow-xl hover:border-transparent overflow-hidden ${className}`}
    >
      {/* Barra de status colorida no topo */}
      <div 
        className="h-1"
        style={{ backgroundColor: status.color }}
      />
      
      <div className="p-5 sm:p-6">
        <div className="flex items-start gap-4">
          {/* Ícone do Formulário */}
          <div 
            className={`w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0 transition-transform group-hover:scale-105 ${status.bgColor}`}
          >
            <FileText className={`w-7 h-7 ${status.textColor}`} />
          </div>
          
          {/* Conteúdo Principal */}
          <div className="flex-1 min-w-0">
            {/* Título e Badge */}
            <div className="flex items-start justify-between gap-3 mb-2">
              <h3 className="text-lg font-semibold text-neutral-900 line-clamp-1 group-hover:text-primary-600 transition-colors">
                {submission.form?.title ?? `Formulário ${submission.formId}`}
              </h3>
              <span 
                className={`flex-shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold ${status.bgColor} ${status.textColor}`}
              >
                <StatusIcon className="w-3.5 h-3.5" />
                {status.label}
              </span>
            </div>
            
            {/* Descrição */}
            {submission.form?.description && (
              <p className="text-sm text-neutral-500 line-clamp-1 mb-3">
                {submission.form?.description}
              </p>
            )}
            
            {/* Metadados */}
            <div className="flex flex-wrap items-center gap-4 text-sm text-neutral-500">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4" />
                <span>{formatDate(submission.createdAt)}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="w-4 h-4" />
                <span>{formatTime(submission.createdAt)}</span>
              </div>
              {submission.submitter?.name && (
                <div className="flex items-center gap-1.5">
                  <User className="w-4 h-4" />
                  <span className="truncate max-w-32">{submission.submitter.name}</span>
                </div>
              )}
            </div>
          </div>
        </div>
        
        {/* Ações */}
        <div className="flex items-center justify-between mt-5 pt-4 border-t border-neutral-100">
          <div className="flex items-center gap-2">
            {onViewDetails && (
              <button
                onClick={() => onViewDetails(submission)}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-xl transition-colors"
              >
                <Eye className="w-4 h-4" />
                <span>Ver Detalhes</span>
              </button>
            )}
            {onDownload && (
              <button
                onClick={() => onDownload(submission)}
                className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-neutral-500 hover:text-neutral-700 hover:bg-neutral-100 rounded-xl transition-colors"
                title="Download PDF"
              >
                <Download className="w-4 h-4" />
              </button>
            )}
          </div>
          
          {submission.status === 'pending' && onResubmit && (
            <button
              onClick={() => onResubmit(submission)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-warning-500 hover:bg-warning-600 rounded-xl transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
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
