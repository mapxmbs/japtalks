import React, { useState, useEffect } from 'react'
import { Modal } from '../ui/Modal'
import { CheckCircle, XCircle, AlertTriangle } from 'lucide-react'

export type ApprovalModalMode = 'approve' | 'reject' | 'bulk-approve' | 'bulk-reject'

interface ApprovalModalProps {
  isOpen: boolean
  mode: ApprovalModalMode
  submissionName?: string
  count?: number
  onConfirm: (comment: string) => void
  onClose: () => void
  isLoading?: boolean
}

export const ApprovalModal: React.FC<ApprovalModalProps> = ({
  isOpen,
  mode,
  submissionName,
  count,
  onConfirm,
  onClose,
  isLoading = false,
}) => {
  const [comment, setComment] = useState('')

  useEffect(() => {
    if (!isOpen) setComment('')
  }, [isOpen])

  const isApprove = mode === 'approve' || mode === 'bulk-approve'
  const isBulk = mode === 'bulk-approve' || mode === 'bulk-reject'
  const accentColor = isApprove ? '#059669' : '#DC2626'
  const Icon = isApprove ? CheckCircle : XCircle

  const title = isApprove
    ? isBulk
      ? `Aprovar ${count} submissão(ões)`
      : 'Aprovar submissão'
    : isBulk
    ? `Rejeitar ${count} submissão(ões)`
    : 'Rejeitar submissão'

  const description = isApprove
    ? isBulk
      ? `Você está prestes a aprovar ${count} submissão(ões). Esta ação não pode ser desfeita.`
      : 'Adicione uma observação opcional antes de confirmar a aprovação.'
    : isBulk
    ? `Você está prestes a rejeitar ${count} submissão(ões). Esta ação não pode ser desfeita.`
    : 'Informe o motivo da rejeição para que o solicitante possa ser notificado.'

  return (
    <Modal isOpen={isOpen} onClose={isLoading ? () => {} : onClose} title={title} size="sm">
      <div className="space-y-5">
        {/* Ícone + descrição */}
        <div className="flex items-start gap-4">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5"
            style={{ backgroundColor: `${accentColor}18` }}
          >
            <Icon className="w-5 h-5" style={{ color: accentColor }} />
          </div>
          <div>
            {!isBulk && submissionName && (
              <p className="font-semibold text-gray-900 mb-1">{submissionName}</p>
            )}
            <p className="text-sm text-gray-600 leading-relaxed">{description}</p>
          </div>
        </div>

        {/* Aviso para rejeição em massa */}
        {mode === 'bulk-reject' && (
          <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
            <p className="text-xs text-amber-700">
              Apenas submissões que requerem aprovação serão afetadas.
            </p>
          </div>
        )}

        {/* Textarea de comentário */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            {isApprove ? 'Observação' : 'Motivo da rejeição'}
            {isApprove && (
              <span className="ml-1 text-xs font-normal text-gray-400">(opcional)</span>
            )}
          </label>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder={
              isApprove
                ? 'Ex: Documentação conferida e aprovada...'
                : 'Ex: Dados incompletos, favor preencher o campo X...'
            }
            rows={3}
            className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none transition-colors"
            style={{ backgroundColor: '#F9FAFB' }}
            autoFocus={!isApprove}
            disabled={isLoading}
          />
        </div>

        {/* Botões de ação */}
        <div className="flex items-center justify-end gap-3 pt-1">
          <button
            onClick={onClose}
            disabled={isLoading}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            onClick={() => onConfirm(comment)}
            disabled={isLoading}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded-lg transition-all disabled:opacity-60 disabled:cursor-not-allowed shadow-sm"
            style={{ backgroundColor: isLoading ? '#9CA3AF' : accentColor }}
          >
            <Icon className="w-4 h-4" />
            {isLoading
              ? 'Processando...'
              : isApprove
              ? 'Confirmar aprovação'
              : 'Confirmar rejeição'}
          </button>
        </div>
      </div>
    </Modal>
  )
}
