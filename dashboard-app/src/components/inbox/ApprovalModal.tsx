import React, { useState, useEffect } from 'react'
import { Modal } from '../ui/Modal'
import { CheckCircle, XCircle, AlertTriangle, Loader2 } from 'lucide-react'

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
  const [touched, setTouched] = useState(false)

  useEffect(() => {
    if (!isOpen) { setComment(''); setTouched(false) }
  }, [isOpen])

  const isApprove = mode === 'approve' || mode === 'bulk-approve'
  const isBulk = mode === 'bulk-approve' || mode === 'bulk-reject'

  const config = isApprove
    ? {
        icon: CheckCircle,
        accentColor: '#059669',
        bgLight: 'bg-emerald-50',
        borderColor: 'border-emerald-200',
        textColor: 'text-emerald-700',
        hoverBg: 'hover:bg-emerald-700',
        btnBg: 'bg-emerald-600',
        title: isBulk ? `Aprovar ${count} submissão(ões)` : 'Aprovar submissão',
        description: isBulk
          ? `Tem certeza que deseja aprovar ${count} submissão(ões) selecionada(s)?`
          : 'Confirme a aprovação desta submissão. Adicione uma observação opcional.',
        inputLabel: 'Observação (opcional)',
        inputPlaceholder: 'Ex: Documentação conferida e aprovada...',
        confirmLabel: 'Confirmar aprovação',
      }
    : {
        icon: XCircle,
        accentColor: '#DC2626',
        bgLight: 'bg-red-50',
        borderColor: 'border-red-200',
        textColor: 'text-red-700',
        hoverBg: 'hover:bg-red-700',
        btnBg: 'bg-red-600',
        title: isBulk ? `Rejeitar ${count} submissão(ões)` : 'Rejeitar submissão',
        description: isBulk
          ? `Tem certeza que deseja rejeitar ${count} submissão(ões) selecionada(s)?`
          : 'Informe o motivo da rejeição para que o solicitante possa ser notificado.',
        inputLabel: 'Motivo da rejeição',
        inputPlaceholder: 'Ex: Dados incompletos, favor preencher o campo X...',
        confirmLabel: 'Confirmar rejeição',
      }

  const Icon = config.icon

  return (
    <Modal isOpen={isOpen} onClose={isLoading ? () => {} : onClose} title="" size="sm">
      <div className="pb-1">
        {/* Header */}
        <div className="flex items-center gap-3 mb-5">
          <div className={`w-10 h-10 rounded-xl ${config.bgLight} ${config.borderColor} border flex items-center justify-center flex-shrink-0`}>
            <Icon className={`w-5 h-5 ${config.textColor}`} />
          </div>
          <div>
            <h3 className="text-base font-semibold text-japhub-text">{config.title}</h3>
            {!isBulk && submissionName && (
              <p className="text-sm text-japhub-gray-medium mt-0.5">{submissionName}</p>
            )}
          </div>
        </div>

        <p className="text-sm text-japhub-gray-medium leading-relaxed mb-4">{config.description}</p>

        {/* Warning for bulk reject */}
        {mode === 'bulk-reject' && (
          <div className="flex items-start gap-2.5 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2.5 mb-4">
            <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-amber-700 leading-relaxed">
              Apenas submissões com aprovação configurada serão afetadas. Esta ação não pode ser desfeita.
            </p>
          </div>
        )}

        {/* Comment textarea */}
        <div className="mb-5">
          <label className="block text-sm font-semibold text-japhub-text mb-1.5">
            {config.inputLabel}
            {!isApprove && <span className="text-red-500 ml-0.5">*</span>}
          </label>
          <textarea
            value={comment}
            onChange={(e) => { setComment(e.target.value); setTouched(true) }}
            onBlur={() => setTouched(true)}
            placeholder={config.inputPlaceholder}
            rows={3}
            className={`w-full px-3 py-2.5 bg-japhub-gray-light border rounded-lg text-sm text-japhub-text placeholder-gray-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus-visible:border-zinc-400 resize-none transition-all ${
              !isApprove && touched && !comment.trim() ? 'border-red-300 bg-red-50' : 'border-gray-200'
            }`}
            autoFocus={!isApprove}
            disabled={isLoading}
          />
          {!isApprove && touched && !comment.trim() && (
            <p className="text-sm text-red-600 mt-1">Informe o motivo da rejeição.</p>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            disabled={isLoading}
            className="px-4 py-2 text-sm font-medium text-japhub-text bg-white border border-gray-200 rounded-lg hover:bg-japhub-gray-light transition-colors disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            onClick={() => {
              if (!isApprove && !comment.trim()) { setTouched(true); return }
              onConfirm(comment)
            }}
            disabled={isLoading || (!isApprove && !comment.trim())}
            className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded-lg shadow-sm transition-all disabled:opacity-60 disabled:cursor-not-allowed ${config.btnBg} ${config.hoverBg}`}
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Icon className="w-4 h-4" />
            )}
            {isLoading ? 'Processando...' : config.confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  )
}
