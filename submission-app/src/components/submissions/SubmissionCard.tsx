/**
 * Card de Submissão - Design Moderno
 * 
 * Visual estilo JotForm com status colorido
 * - Badge de status com cores distintas
 * - Informações do formulário
 * - Ações contextuais
 * - Animações suaves
 */

import React, { useRef } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import clsx from 'clsx'
import { DesignTokens } from '@japhub/shared'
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

// Configuração de status — Pendente amarelo; Aprovado verde; Rejeitado vermelho
const statusConfig = {
  pending: {
    label: 'Pendente',
    icon: Clock,
    color: '#d97706',
    bgColor: 'bg-amber-50',
    textColor: 'text-amber-800',
    borderColor: 'border-amber-200'
  },
  approved: {
    label: 'Aprovado',
    icon: CheckCircle,
    color: '#059669',
    bgColor: 'bg-emerald-50',
    textColor: 'text-emerald-700',
    borderColor: 'border-emerald-200'
  },
  rejected: {
    label: 'Rejeitado',
    icon: XCircle,
    color: '#dc2626',
    bgColor: 'bg-red-50',
    textColor: 'text-red-700',
    borderColor: 'border-red-200'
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
      className={`group bg-[#ffffff] rounded-2xl border border-gray-200 shadow-card transition-all duration-200 hover:shadow-md cursor-pointer overflow-hidden ${className}`}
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
              <h3 className={clsx(DesignTokens.typography.pageSubtitle, 'line-clamp-1 leading-snug text-japhub-black')}>
                {submission.form?.title ?? `Formulário ${submission.formId}`}
              </h3>
              <span className={clsx(DesignTokens.typography.label, 'flex-shrink-0 rounded-lg px-2 py-0.5', status.bgColor, status.textColor)}>
                {status.label}
              </span>
            </div>
            <div className={clsx(DesignTokens.typography.bodySmall, 'flex items-center gap-4 text-japhub-gray-medium')}>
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
            <h3 className={clsx(DesignTokens.typography.sectionTitle, 'mb-1 text-japhub-text')}>
              {submission.form?.title ?? `Formulário ${submission.formId}`}
            </h3>
            {submission.form?.description && (
              <p className={clsx(DesignTokens.typography.bodySmall, 'mb-2 text-japhub-gray-medium')}>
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
          <div className={clsx(DesignTokens.typography.bodySmall, 'flex items-center space-x-2 text-gray-600')}>
            <Calendar className="w-4 h-4 text-gray-400" />
            <span>
              <span className="font-medium">Enviado:</span> {formatDate(submission.createdAt)}
            </span>
          </div>

          <div className={clsx(DesignTokens.typography.bodySmall, 'flex items-center space-x-2 text-gray-600')}>
            <User className="w-4 h-4 text-gray-400" />
            <span>
              <span className="font-medium">Por:</span> {submission.submitter?.name ?? '—'}
            </span>
          </div>

          {submission.updatedAt !== submission.createdAt && (
            <div className={clsx(DesignTokens.typography.bodySmall, 'flex items-center space-x-2 text-gray-600')}>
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
            <p className={clsx(DesignTokens.typography.bodySmall, 'text-gray-700')}>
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
      className={`group bg-[#ffffff] rounded-xl border border-gray-200 shadow-card transition-all duration-200 hover:shadow-md overflow-hidden flex ${className}`}
    >
      {/* Barra lateral de status (estilo aba) */}
      <div 
        className="w-1 flex-shrink-0"
        style={{ backgroundColor: status.color }}
      />
      
      <div className="flex-1 min-w-0 px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          {/* Ícone compacto */}
          <div 
            className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 border border-gray-200/80 ${status.bgColor}`}
          >
            <FileText className={`w-5 h-5 ${status.textColor}`} />
          </div>
          
          {/* Conteúdo — título + meta */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
              <h3 className={clsx(DesignTokens.typography.pageSubtitle, 'line-clamp-1 leading-snug text-japhub-text')}>
                {submission.form?.title ?? `Formulário ${submission.formId}`}
              </h3>
            </div>
            
            {/* Metadados em linha: data · hora · responsável */}
            <div className={clsx(DesignTokens.typography.bodySmall, 'mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0 text-japhub-gray-medium')}>
              <span className="flex items-center gap-1">
                <Calendar className="w-3 h-3 flex-shrink-0" />
                {formatDate(submission.createdAt)}
              </span>
              <span className="text-gray-300">·</span>
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3 flex-shrink-0" />
                {formatTime(submission.createdAt)}
              </span>
              {submission.submitter?.name && (
                <>
                  <span className="text-gray-300">·</span>
                  <span className="flex items-center gap-1 truncate max-w-24">
                    <User className="w-3 h-3 flex-shrink-0" />
                    {submission.submitter.name}
                  </span>
                </>
              )}
            </div>
          </div>
          
          {/* Status — centralizado verticalmente na linha */}
          <span
            className={clsx(
              DesignTokens.typography.label,
              'inline-flex flex-shrink-0 items-center gap-1 self-center rounded-md px-2.5 py-1',
              status.bgColor,
              status.textColor,
            )}
          >
            <StatusIcon className="w-3 h-3" />
            {status.label}
          </span>
          
          {/* Ações — inline em desktop, podem wrap em mobile */}
          <div className="flex items-center gap-1.5 flex-shrink-0 w-full sm:w-auto sm:pl-0">
            {onViewDetails && (
              <button
                onClick={(e) => { e.stopPropagation(); onViewDetails(submission); }}
                className={clsx(
                  DesignTokens.typography.label,
                  'inline-flex items-center gap-1 rounded-md border border-gray-300 bg-gray-200 px-2.5 py-1.5 text-japhub-text transition-colors hover:border-gray-400 hover:bg-gray-300',
                )}
              >
                <Eye className="w-3 h-3" />
                <span>Ver Detalhes</span>
              </button>
            )}
            {onDownload && (
              <button
                onClick={(e) => { e.stopPropagation(); onDownload(submission); }}
                className="inline-flex items-center justify-center p-1.5 text-japhub-gray-medium hover:text-japhub-gray-dark hover:bg-japhub-gray-light rounded-md border border-transparent hover:border-gray-200 transition-colors"
                title="Download PDF"
              >
                <Download className="w-3.5 h-3.5" />
              </button>
            )}
            {submission.status === 'pending' && onResubmit && (
              <button
                onClick={(e) => { e.stopPropagation(); onResubmit(submission); }}
                className={clsx(
                  DesignTokens.typography.label,
                  'inline-flex items-center gap-1 rounded-md border border-japhub-gray-dark bg-japhub-gray-dark px-2.5 py-1.5 text-japhub-white transition-colors hover:bg-japhub-black',
                )}
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reenviar</span>
              </button>
            )}
          </div>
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
  const parentRef = useRef<HTMLDivElement>(null)
  const CARD_GAP = 8

  const rowVirtualizer = useVirtualizer({
    count: submissions.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => (variant === 'compact' ? 72 : 88) + CARD_GAP,
    overscan: 8,
  })

  if (submissions.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-japhub-gray-medium text-6xl mb-4">📋</div>
        <h3 className="text-lg font-medium text-japhub-text mb-2">
          Nenhuma submissão encontrada
        </h3>
        <p className="text-japhub-gray-medium">
          Você ainda não fez nenhuma submissão ou não há submissões que correspondam aos filtros aplicados.
        </p>
      </div>
    )
  }

  return (
    <div
      ref={parentRef}
      className={`overflow-auto ${className}`}
      style={{ maxHeight: '80vh' }}
    >
      <div
        style={{
          height: rowVirtualizer.getTotalSize(),
          width: '100%',
          position: 'relative',
        }}
      >
        {rowVirtualizer.getVirtualItems().map((virtualItem) => {
          const submission = submissions[virtualItem.index]
          if (!submission) return null
          return (
            <div
              key={submission.id}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                transform: `translateY(${virtualItem.start}px)`,
                paddingBottom: CARD_GAP,
              }}
              ref={rowVirtualizer.measureElement}
              data-index={virtualItem.index}
            >
              <SubmissionCard
                submission={submission}
                onViewDetails={onViewDetails}
                onResubmit={onResubmit}
                onDownload={onDownload}
                variant={variant}
              />
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default SubmissionCard
