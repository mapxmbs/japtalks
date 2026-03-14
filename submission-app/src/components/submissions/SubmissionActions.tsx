/**
 * Ações contextuais para submissões
 * Menu de ações por status
 * Confirmações de ações
 * Ações em lote
 * Feedback visual
 */

import React, { useState } from 'react'
import { 
  MoreVertical, 
  Eye, 
  Download, 
  RefreshCw, 
  Trash2, 
  Edit, 
  Copy, 
  Share, 
  Archive,
  AlertTriangle,
  CheckCircle,
  XCircle,
} from 'lucide-react'
import { Button } from '../ui/Button'
import { FormSubmission } from '../../types/form'

interface SubmissionAction {
  id: string
  label: string
  icon: React.ReactNode
  variant?: 'default' | 'destructive' | 'outline'
  disabled?: boolean
  onClick: () => void
  requiresConfirmation?: boolean
  confirmationMessage?: string
}

interface SubmissionActionsProps {
  submission: FormSubmission
  onViewDetails: (submission: FormSubmission) => void
  onDownload: (submission: FormSubmission) => void
  onResubmit: (submission: FormSubmission) => void
  onDelete?: (submission: FormSubmission) => void
  onEdit?: (submission: FormSubmission) => void
  onCopy?: (submission: FormSubmission) => void
  onShare?: (submission: FormSubmission) => void
  onArchive?: (submission: FormSubmission) => void
  onApprove?: (submission: FormSubmission) => void
  onReject?: (submission: FormSubmission) => void
  variant?: 'dropdown' | 'buttons' | 'compact'
  size?: 'sm' | 'md' | 'lg'
  className?: string
  showLabels?: boolean
}

// Componente de confirmação
const ConfirmationDialog: React.FC<{
  isOpen: boolean
  title: string
  message: string
  onConfirm: () => void
  onCancel: () => void
  confirmText?: string
  cancelText?: string
  variant?: 'default' | 'destructive'
}> = ({
  isOpen,
  title,
  message,
  onConfirm,
  onCancel,
  confirmText = 'Confirmar',
  cancelText = 'Cancelar',
  variant = 'default'
}) => {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black bg-opacity-50" onClick={onCancel} />
      <div className="relative bg-white rounded-lg shadow-xl max-w-md w-full p-6">
        <div className="space-y-4">
          <div className="flex items-center space-x-3">
            {variant === 'destructive' ? (
              <AlertTriangle className="w-6 h-6 text-red-500" />
            ) : (
              <AlertTriangle className="w-6 h-6 text-blue-500" />
            )}
            <h3 className="text-lg font-semibold text-japhub-text">{title}</h3>
          </div>
          <p className="text-gray-600 text-sm">{message}</p>
          <div className="flex justify-end space-x-3">
            <Button onClick={onCancel} variant="outline" size="sm">
              {cancelText}
            </Button>
            <Button 
              onClick={onConfirm} 
              variant={variant === 'destructive' ? 'danger' : 'primary'} 
              size="sm"
            >
              {confirmText}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

// Componente de menu dropdown
const ActionsDropdown: React.FC<{
  actions: SubmissionAction[]
  size: 'sm' | 'md' | 'lg'
  showLabels: boolean
}> = ({ actions, size, showLabels }) => {
  const [isOpen, setIsOpen] = useState(false)
  const [confirmAction, setConfirmAction] = useState<SubmissionAction | null>(null)

  const handleActionClick = (action: SubmissionAction) => {
    if (action.requiresConfirmation) {
      setConfirmAction(action)
    } else {
      action.onClick()
      setIsOpen(false)
    }
  }

  const handleConfirm = () => {
    if (confirmAction) {
      confirmAction.onClick()
      setConfirmAction(null)
      setIsOpen(false)
    }
  }

  const handleCancel = () => {
    setConfirmAction(null)
  }

  const sizeClasses = {
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-12 h-12'
  }

  const iconSizes = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6'
  }

  return (
    <>
      <div className="relative">
        <Button
          variant="ghost"
          size={size}
          onClick={() => setIsOpen(!isOpen)}
          className={sizeClasses[size]}
        >
          <MoreVertical className={iconSizes[size]} />
        </Button>

        {isOpen && (
          <>
            <div 
              className="fixed inset-0 z-10" 
              onClick={() => setIsOpen(false)}
            />
            <div className="absolute right-0 mt-1 w-48 bg-white border border-gray-200 rounded-lg shadow-lg z-20">
              <div className="py-1">
                {actions.map((action) => (
                  <button
                    key={action.id}
                    onClick={() => handleActionClick(action)}
                    disabled={action.disabled}
                    className={`
                      w-full px-4 py-3 text-left flex items-center space-x-3
                      transition-colors duration-150
                      ${action.disabled 
                        ? 'text-gray-400 cursor-not-allowed' 
                        : 'hover:bg-gray-50 text-gray-700'
                      }
                      ${action.variant === 'destructive' ? 'text-red-600 hover:bg-red-50' : ''}
                    `}
                  >
                    <div className="flex-shrink-0">
                      {action.icon}
                    </div>
                    {showLabels && (
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium truncate">
                          {action.label}
                        </div>
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      <ConfirmationDialog
        isOpen={!!confirmAction}
        title={confirmAction?.confirmationMessage || 'Confirmar ação'}
        message={confirmAction?.confirmationMessage || 'Tem certeza que deseja realizar esta ação?'}
        onConfirm={handleConfirm}
        onCancel={handleCancel}
        variant={confirmAction?.variant === 'destructive' ? 'destructive' : 'default'}
      />
    </>
  )
}

// Componente de botões inline
const ActionsButtons: React.FC<{
  actions: SubmissionAction[]
  size: 'sm' | 'md' | 'lg'
  showLabels: boolean
}> = ({ actions, size, showLabels }) => {
  const [confirmAction, setConfirmAction] = useState<SubmissionAction | null>(null)

  const handleActionClick = (action: SubmissionAction) => {
    if (action.requiresConfirmation) {
      setConfirmAction(action)
    } else {
      action.onClick()
    }
  }

  const handleConfirm = () => {
    if (confirmAction) {
      confirmAction.onClick()
      setConfirmAction(null)
    }
  }

  const handleCancel = () => {
    setConfirmAction(null)
  }

  return (
    <>
      <div className="flex items-center space-x-2">
        {actions.map((action) => (
          <Button
            key={action.id}
            variant={action.variant === 'destructive' ? 'danger' : action.variant === 'default' ? 'primary' : 'outline'}
            size={size}
            onClick={() => handleActionClick(action)}
            disabled={action.disabled}
            className="flex items-center space-x-2"
          >
            {action.icon}
            {showLabels && <span>{action.label}</span>}
          </Button>
        ))}
      </div>

      <ConfirmationDialog
        isOpen={!!confirmAction}
        title={confirmAction?.confirmationMessage || 'Confirmar ação'}
        message={confirmAction?.confirmationMessage || 'Tem certeza que deseja realizar esta ação?'}
        onConfirm={handleConfirm}
        onCancel={handleCancel}
        variant={confirmAction?.variant === 'destructive' ? 'destructive' : 'default'}
      />
    </>
  )
}

// Componente principal
export const SubmissionActions: React.FC<SubmissionActionsProps> = ({
  submission,
  onViewDetails,
  onDownload,
  onResubmit,
  onDelete,
  onEdit,
  onCopy,
  onShare,
  onArchive,
  onApprove,
  onReject,
  variant = 'dropdown',
  size = 'md',
  className = '',
  showLabels = true
}) => {
  // Gerar ações baseadas no status e permissões
  const getActions = (): SubmissionAction[] => {
    const actions: SubmissionAction[] = [
      {
        id: 'view',
        label: 'Ver Detalhes',
        icon: <Eye className="w-4 h-4" />,
        onClick: () => onViewDetails(submission)
      },
      {
        id: 'download',
        label: 'Download',
        icon: <Download className="w-4 h-4" />,
        onClick: () => onDownload(submission)
      }
    ]

    // Ações específicas por status
    if (submission.status === 'pending') {
      actions.push({
        id: 'resubmit',
        label: 'Reenviar',
        icon: <RefreshCw className="w-4 h-4" />,
        onClick: () => onResubmit(submission)
      })
    }

    // Ações de administração (se disponíveis)
    if (onApprove && submission.status === 'pending') {
      actions.push({
        id: 'approve',
        label: 'Aprovar',
        icon: <CheckCircle className="w-4 h-4" />,
        variant: 'default',
        onClick: () => onApprove(submission),
        requiresConfirmation: true,
        confirmationMessage: 'Tem certeza que deseja aprovar esta submissão?'
      })
    }

    if (onReject && submission.status === 'pending') {
      actions.push({
        id: 'reject',
        label: 'Rejeitar',
        icon: <XCircle className="w-4 h-4" />,
        variant: 'destructive',
        onClick: () => onReject(submission),
        requiresConfirmation: true,
        confirmationMessage: 'Tem certeza que deseja rejeitar esta submissão?'
      })
    }

    // Ações opcionais
    if (onEdit) {
      actions.push({
        id: 'edit',
        label: 'Editar',
        icon: <Edit className="w-4 h-4" />,
        onClick: () => onEdit(submission)
      })
    }

    if (onCopy) {
      actions.push({
        id: 'copy',
        label: 'Copiar',
        icon: <Copy className="w-4 h-4" />,
        onClick: () => onCopy(submission)
      })
    }

    if (onShare) {
      actions.push({
        id: 'share',
        label: 'Compartilhar',
        icon: <Share className="w-4 h-4" />,
        onClick: () => onShare(submission)
      })
    }

    if (onArchive) {
      actions.push({
        id: 'archive',
        label: 'Arquivar',
        icon: <Archive className="w-4 h-4" />,
        onClick: () => onArchive(submission)
      })
    }

    if (onDelete) {
      actions.push({
        id: 'delete',
        label: 'Excluir',
        icon: <Trash2 className="w-4 h-4" />,
        variant: 'destructive',
        onClick: () => onDelete(submission),
        requiresConfirmation: true,
        confirmationMessage: 'Tem certeza que deseja excluir esta submissão? Esta ação não pode ser desfeita.'
      })
    }

    return actions
  }

  const actions = getActions()

  if (actions.length === 0) {
    return null
  }

  return (
    <div className={className}>
      {variant === 'dropdown' ? (
        <ActionsDropdown 
          actions={actions} 
          size={size} 
          showLabels={showLabels} 
        />
      ) : (
        <ActionsButtons 
          actions={actions} 
          size={size} 
          showLabels={showLabels} 
        />
      )}
    </div>
  )
}

// Componente para ações em lote
export const BatchSubmissionActions: React.FC<{
  selectedSubmissions: FormSubmission[]
  onBulkApprove?: (submissions: FormSubmission[]) => void
  onBulkReject?: (submissions: FormSubmission[]) => void
  onBulkDelete?: (submissions: FormSubmission[]) => void
  onBulkDownload?: (submissions: FormSubmission[]) => void
  onBulkArchive?: (submissions: FormSubmission[]) => void
  onClearSelection: () => void
  className?: string
}> = ({
  selectedSubmissions,
  onBulkApprove,
  onBulkReject,
  onBulkDelete,
  onBulkDownload,
  onBulkArchive,
  onClearSelection,
  className = ''
}) => {
  const [confirmAction, setConfirmAction] = useState<{
    action: string
    count: number
    handler: () => void
  } | null>(null)

  const handleBulkAction = (action: string, handler: () => void) => {
    setConfirmAction({
      action,
      count: selectedSubmissions.length,
      handler
    })
  }

  const handleConfirm = () => {
    if (confirmAction) {
      confirmAction.handler()
      setConfirmAction(null)
    }
  }

  const handleCancel = () => {
    setConfirmAction(null)
  }

  if (selectedSubmissions.length === 0) {
    return null
  }

  const pendingSubmissions = selectedSubmissions.filter(s => s.status === 'pending')

  return (
    <>
      <div className={`flex items-center space-x-3 p-4 bg-blue-50 border border-blue-200 rounded-lg ${className}`}>
        <div className="flex-1">
          <span className="text-sm text-blue-800">
            {selectedSubmissions.length} submissão(ões) selecionada(s)
          </span>
        </div>
        <div className="flex items-center space-x-2">
          {onBulkDownload && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => onBulkDownload(selectedSubmissions)}
            >
              <Download className="w-4 h-4 mr-2" />
              Download
            </Button>
          )}
          {onBulkApprove && pendingSubmissions.length > 0 && (
            <Button
              size="sm"
              variant="primary"
              onClick={() => handleBulkAction('aprovar', () => onBulkApprove(pendingSubmissions))}
            >
              <CheckCircle className="w-4 h-4 mr-2" />
              Aprovar ({pendingSubmissions.length})
            </Button>
          )}
          {onBulkReject && pendingSubmissions.length > 0 && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleBulkAction('rejeitar', () => onBulkReject(pendingSubmissions))}
            >
              <XCircle className="w-4 h-4 mr-2" />
              Rejeitar ({pendingSubmissions.length})
            </Button>
          )}
          {onBulkArchive && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleBulkAction('arquivar', () => onBulkArchive(selectedSubmissions))}
            >
              <Archive className="w-4 h-4 mr-2" />
              Arquivar
            </Button>
          )}
          {onBulkDelete && (
            <Button
              size="sm"
              variant="danger"
              onClick={() => handleBulkAction('excluir', () => onBulkDelete(selectedSubmissions))}
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Excluir
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            onClick={onClearSelection}
          >
            Cancelar
          </Button>
        </div>
      </div>

      <ConfirmationDialog
        isOpen={!!confirmAction}
        title={`Confirmar ${confirmAction?.action}`}
        message={`Tem certeza que deseja ${confirmAction?.action} ${confirmAction?.count} submissão(ões)?`}
        onConfirm={handleConfirm}
        onCancel={handleCancel}
        variant={confirmAction?.action === 'excluir' ? 'destructive' : 'default'}
      />
    </>
  )
}

export default SubmissionActions
