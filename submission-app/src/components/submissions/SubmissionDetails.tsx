/**
 * Modal ou página de detalhes
 * Dados completos da submissão
 * Respostas formatadas do formulário
 * Histórico de aprovação (se aplicável)
 * Ações: reenviar, cancelar, download PDF
 */

import React, { useState } from 'react'
import clsx from 'clsx'
import { DesignTokens } from '@japhub/shared'
import {
  Calendar,
  User, 
  FileText, 
  Download, 
  RotateCcw, 
  XCircle,
  CheckCircle,
  Clock,
  MessageSquare,
  ArrowLeft
} from 'lucide-react'
import { FormSubmission, FormFieldType } from '../../types/form'
import { SubmissionStatusWithInfo } from './SubmissionStatus'
import { SubmissionResponses } from './SubmissionResponses'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { Modal } from '../ui/Modal'
import { AnimatedWrapper } from '../ui/AnimatedWrapper'

interface SubmissionDetailsProps {
  submission: FormSubmission
  isOpen: boolean
  onClose: () => void
  onResubmit?: (submission: FormSubmission) => void
  onCancel?: (submission: FormSubmission) => void
  onDownload?: (submission: FormSubmission) => void
  isDownloadingPdf?: boolean
  formFields?: Array<{
    id: string
    type: FormFieldType
    label: string
    required: boolean
    helpText?: string
    options?: string[]
  }>
  isLoadingFormFields?: boolean
  className?: string
  variant?: 'modal' | 'page'
}

export const SubmissionDetails: React.FC<SubmissionDetailsProps> = ({
  submission,
  isOpen,
  onClose,
  onResubmit,
  onCancel,
  onDownload,
  isDownloadingPdf = false,
  formFields = [],
  isLoadingFormFields = false,
  className = '',
  variant = 'modal'
}) => {
  const [activeTab, setActiveTab] = useState<'details' | 'responses' | 'history'>('details')

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved':
        return <CheckCircle className="w-5 h-5 text-green-500" />
      case 'rejected':
        return <XCircle className="w-5 h-5 text-red-500" />
      case 'pending':
        return <Clock className="w-5 h-5 text-japhub-gray-dark" />
      default:
        return <FileText className="w-5 h-5 text-gray-500" />
    }
  }

  const renderHeader = () => (
    <div className="space-y-4 mb-6">
      {/* Título e status */}
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0 pr-3">
          <div className="flex items-center space-x-2 mb-2">
            {getStatusIcon(submission.status)}
            <h2 className={clsx(DesignTokens.typography.sectionTitle, 'leading-tight text-gray-900')}>
              {submission.form?.title ?? `Formulário ${submission.formId}`}
            </h2>
          </div>
          {submission.form?.description && (
            <p className={clsx(DesignTokens.typography.bodySmall, 'mb-3 line-clamp-2 text-gray-600')}>
              {submission.form?.description}
            </p>
          )}
        </div>
        <div className="flex-shrink-0">
          <SubmissionStatusWithInfo
            status={submission.status}
            approvedBy={submission.approvedBy}
            approvedAt={submission.approvedAt}
            rejectedBy={submission.rejectedBy}
            rejectedAt={submission.rejectedAt}
            comments={submission.comments}
            size="sm"
          />
        </div>
      </div>

      {/* Informações de data e usuário */}
      <div className={clsx('space-y-2 text-gray-500', DesignTokens.typography.bodySmall)}>
        <div className="flex items-center space-x-1">
          <Calendar className="w-4 h-4 flex-shrink-0" />
          <span>Enviado em {formatDate(submission.createdAt)}</span>
        </div>
        <div className="flex items-center space-x-1">
          <User className="w-4 h-4 flex-shrink-0" />
          <span>por {submission.submitter?.name ?? '—'}</span>
        </div>
      </div>
    </div>
  )

  const renderTabs = () => (
    <div className="border-b border-gray-200 mb-6">
      <nav className="-mb-px flex space-x-2 sm:space-x-8 overflow-x-auto">
        {[
          { id: 'details', label: 'Detalhes', icon: FileText, shortLabel: 'Detalhes' },
          { id: 'responses', label: 'Respostas', icon: MessageSquare, shortLabel: 'Respostas' },
          { id: 'history', label: 'Histórico', icon: Clock, shortLabel: 'Histórico' }
        ].map((tab) => {
          const Icon = tab.icon
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={clsx(
                DesignTokens.typography.label,
                'flex items-center space-x-1 whitespace-nowrap border-b-2 py-2 px-2 sm:space-x-2 sm:px-1',
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700',
              )}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              <span className="hidden sm:inline">{tab.label}</span>
              <span className="sm:hidden">{tab.shortLabel}</span>
            </button>
          )
        })}
      </nav>
    </div>
  )

  const renderDetailsTab = () => (
    <div className="space-y-6">
      {/* Informações básicas — fundo cinza para contraste com o branco do modal */}
      <Card background="gray" className="p-6 border border-gray-200">
        <h3 className={clsx(DesignTokens.typography.sectionTitle, 'mb-4 text-japhub-black')}>
          Informações da Submissão
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div>
              <label className={clsx(DesignTokens.typography.label, 'text-japhub-gray-medium')}>ID da Submissão</label>
              <p className={clsx(DesignTokens.typography.bodySmall, 'font-mono text-japhub-black')}>{submission.id}</p>
            </div>
            <div>
              <label className={clsx(DesignTokens.typography.label, 'text-japhub-gray-medium')}>Formulário</label>
              <p className={clsx(DesignTokens.typography.bodySmall, 'text-japhub-black')}>
                {submission.form?.title ?? `Formulário ${submission.formId}`}
              </p>
            </div>
            <div>
              <label className={clsx(DesignTokens.typography.label, 'text-japhub-gray-medium')}>Status</label>
              <div className="mt-1">
                <SubmissionStatusWithInfo
                  status={submission.status}
                  approvedBy={submission.approvedBy}
                  approvedAt={submission.approvedAt}
                  rejectedBy={submission.rejectedBy}
                  rejectedAt={submission.rejectedAt}
                  comments={submission.comments}
                  size="sm"
                />
              </div>
            </div>
          </div>
          
          <div className="space-y-4">
            <div>
              <label className={clsx(DesignTokens.typography.label, 'text-japhub-gray-medium')}>Data de Envio</label>
              <p className={clsx(DesignTokens.typography.bodySmall, 'text-japhub-black')}>
                {formatDate(submission.createdAt)}
              </p>
            </div>
            <div>
              <label className={clsx(DesignTokens.typography.label, 'text-japhub-gray-medium')}>Última Atualização</label>
              <p className={clsx(DesignTokens.typography.bodySmall, 'text-japhub-black')}>
                {formatDate(submission.updatedAt)}
              </p>
            </div>
            <div>
              <label className={clsx(DesignTokens.typography.label, 'text-japhub-gray-medium')}>Submetido por</label>
              <p className={clsx(DesignTokens.typography.bodySmall, 'text-japhub-black')}>
                {submission.submitter?.name ?? '—'}
              </p>
              <p className={clsx(DesignTokens.typography.bodySmall, 'text-japhub-gray-medium')}>
                {submission.submitter?.email ?? '—'}
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* Aprovação/Rejeição — bloco branco para intercalar */}
      {(submission.status === 'approved' || submission.status === 'rejected') && (
        <Card className="p-6">
          <h3 className={clsx(DesignTokens.typography.sectionTitle, 'mb-4 text-gray-900')}>
            {submission.status === 'approved' ? 'Aprovação' : 'Rejeição'}
          </h3>
          <div className="space-y-4">
            {submission.approvedBy && (
              <div>
                <label className={clsx(DesignTokens.typography.label, 'text-gray-500')}>
                  {submission.status === 'approved' ? 'Aprovado por' : 'Rejeitado por'}
                </label>
                <p className={clsx(DesignTokens.typography.bodySmall, 'text-gray-900')}>{submission.approvedBy}</p>
              </div>
            )}
            {(submission.approvedAt || submission.rejectedAt) && (
              <div>
                <label className={clsx(DesignTokens.typography.label, 'text-gray-500')}>Data</label>
                <p className={clsx(DesignTokens.typography.bodySmall, 'text-gray-900')}>
                  {formatDate(submission.approvedAt || submission.rejectedAt || '')}
                </p>
              </div>
            )}
            {submission.comments && (
              <div>
                <label className={clsx(DesignTokens.typography.label, 'text-gray-500')}>Comentários</label>
                <p className={clsx(DesignTokens.typography.bodySmall, 'mt-1 rounded-lg bg-gray-50 p-3 text-gray-900')}>
                  {submission.comments}
                </p>
              </div>
            )}
          </div>
        </Card>
      )}
    </div>
  )

  const renderResponsesTab = () => (
    <Card background="gray" className="p-6 border border-gray-200">
      <h3 className={clsx(DesignTokens.typography.sectionTitle, 'mb-4 text-japhub-black')}>Respostas do Formulário</h3>
      {isLoadingFormFields ? (
        <div className="flex items-center gap-3 py-6 text-japhub-gray-medium">
          <div className="w-5 h-5 border-2 border-japhub-gray-dark/30 rounded-full animate-spin border-t-japhub-gray-dark flex-shrink-0" />
          <span className={clsx(DesignTokens.typography.bodySmall, 'font-medium')}>Carregando perguntas...</span>
        </div>
      ) : (
        <SubmissionResponses
          responses={submission.submissionData}
          formFields={formFields}
          showValidation={false}
        />
      )}
    </Card>
  )

  const renderHistoryTab = () => (
    <Card background="gray" className="p-6 border border-gray-200">
      <h3 className={clsx(DesignTokens.typography.sectionTitle, 'mb-4 text-japhub-black')}>Histórico de Alterações</h3>
      <div className="space-y-4">
        {/* Criação */}
        <div className="flex items-start space-x-3">
          <div className="flex-shrink-0">
            <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
              <FileText className="w-4 h-4 text-blue-600" />
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <p className={clsx(DesignTokens.typography.label, 'text-gray-900')}>Submissão criada</p>
            <p className={clsx(DesignTokens.typography.bodySmall, 'text-gray-500')}>
              por {submission.submitter?.name ?? '—'} em {formatDate(submission.createdAt)}
            </p>
          </div>
        </div>

        {/* Atualização */}
        {submission.updatedAt !== submission.createdAt && (
          <div className="flex items-start space-x-3">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-japhub-gray-light rounded-full flex items-center justify-center">
                <Clock className="w-4 h-4 text-japhub-gray-dark" />
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <p className={clsx(DesignTokens.typography.label, 'text-gray-900')}>Submissão atualizada</p>
              <p className={clsx(DesignTokens.typography.bodySmall, 'text-gray-500')}>
                em {formatDate(submission.updatedAt)}
              </p>
            </div>
          </div>
        )}

        {/* Aprovação/Rejeição */}
        {(submission.status === 'approved' || submission.status === 'rejected') && (
          <div className="flex items-start space-x-3">
            <div className="flex-shrink-0">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                submission.status === 'approved' ? 'bg-green-100' : 'bg-red-100'
              }`}>
                {submission.status === 'approved' ? (
                  <CheckCircle className="w-4 h-4 text-green-600" />
                ) : (
                  <XCircle className="w-4 h-4 text-red-600" />
                )}
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <p className={clsx(DesignTokens.typography.label, 'text-gray-900')}>
                {submission.status === 'approved' ? 'Submissão aprovada' : 'Submissão rejeitada'}
              </p>
              <p className={clsx(DesignTokens.typography.bodySmall, 'text-gray-500')}>
                {submission.approvedBy && `por ${submission.approvedBy} `}
                em {formatDate(submission.approvedAt || submission.rejectedAt || '')}
              </p>
              {submission.comments && (
                <p className={clsx(DesignTokens.typography.bodySmall, 'mt-1 rounded bg-gray-50 p-2 text-gray-700')}>
                  {submission.comments}
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </Card>
  )

  const renderActions = () => (
    <div className="space-y-3 pt-6 border-t border-gray-200">
      <div className="flex flex-col sm:flex-row gap-3">
        {submission.status === 'pending' && onResubmit && (
          <Button
            onClick={() => onResubmit(submission)}
            className="flex items-center justify-center space-x-2 w-full sm:w-auto"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reenviar Submissão</span>
          </Button>
        )}
        
        {submission.status === 'pending' && onCancel && (
          <Button
            variant="outline"
            onClick={() => onCancel(submission)}
            className="flex items-center justify-center space-x-2 w-full sm:w-auto text-red-600 hover:text-red-700 hover:border-red-300"
          >
            <XCircle className="w-4 h-4" />
            <span>Cancelar Submissão</span>
          </Button>
        )}
        
        {onDownload && (
          <Button
            variant="outline"
            onClick={() => onDownload(submission)}
            disabled={isDownloadingPdf}
            className="flex items-center justify-center space-x-2 w-full sm:w-auto disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <Download className="w-4 h-4" />
            <span>{isDownloadingPdf ? 'Gerando PDF…' : 'Download PDF'}</span>
          </Button>
        )}
      </div>
    </div>
  )

  const renderContent = () => (
    <div className={`space-y-6 ${className}`}>
      {renderHeader()}
      {renderTabs()}
      
      {activeTab === 'details' && renderDetailsTab()}
      {activeTab === 'responses' && renderResponsesTab()}
      {activeTab === 'history' && renderHistoryTab()}
      
      {renderActions()}
    </div>
  )

  if (variant === 'page') {
    return (
      <div className="min-h-screen bg-japhub-gray-light">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-6">
            <Button
              variant="outline"
              onClick={onClose}
              className="flex items-center justify-center p-2"
              title="Voltar"
              aria-label="Voltar"
            >
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </div>
          <AnimatedWrapper type="fadeIn">
            {renderContent()}
          </AnimatedWrapper>
        </div>
      </div>
    )
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="xl"
    >
      <AnimatedWrapper type="fadeIn">
        {renderContent()}
      </AnimatedWrapper>
    </Modal>
  )
}

export default SubmissionDetails
