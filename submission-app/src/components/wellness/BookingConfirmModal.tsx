import React from 'react'
import clsx from 'clsx'
import { DesignTokens } from '@japhub/shared'
import { X, Calendar, Clock, MapPin, Sparkles } from 'lucide-react'
import type { SlotData } from '../../services/wellnessApi'

interface BookingConfirmModalProps {
  slot: SlotData
  loading: boolean
  onConfirm: () => void
  onCancel: () => void
}

const SERVICE_LABELS: Record<string, string> = {
  fisioterapia: 'Fisioterapia',
  relaxamento: 'Relaxamento',
}

function formatDateLabel(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  const date = new Date(y!, m! - 1, d)
  return date.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
}

export const BookingConfirmModal: React.FC<BookingConfirmModalProps> = ({
  slot,
  loading,
  onConfirm,
  onCancel,
}) => {
  return (
    <div className={DesignTokens.modal.overlay} onClick={onCancel}>
      <div
        className={clsx(DesignTokens.modal.container, '!max-w-md')}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={clsx(DesignTokens.modal.header, 'bg-zinc-900 relative')}>
          <button
            onClick={onCancel}
            className="absolute top-4 right-4 p-1 rounded-lg bg-white/15 hover:bg-white/25 transition-colors"
          >
            <X className="w-4 h-4 text-white" />
          </button>
          <div className="flex items-center gap-3">
            <div className={clsx(DesignTokens.projectOverview.statIconWrap, 'w-10 h-10 bg-white/15')}>
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className={clsx(DesignTokens.typography.modalTitle, '!text-white')}>Confirmar Agendamento</h2>
              <p className="text-sm text-zinc-400">Espaço Bem Estar</p>
            </div>
          </div>
        </div>

        <div className={DesignTokens.modal.body}>
          <div className={clsx(DesignTokens.bg.secondary, 'rounded-xl p-4 space-y-3')}>
            <div className="flex items-center gap-3">
              <Calendar className="w-4 h-4 text-zinc-400" />
              <span className={clsx(DesignTokens.typography.label, 'capitalize')}>
                {formatDateLabel(slot.date)}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Clock className="w-4 h-4 text-zinc-400" />
              <span className={DesignTokens.typography.bodySmall}>
                {slot.startTime} – {slot.endTime} ({slot.durationMinutes} min)
              </span>
            </div>
            <div className="flex items-center gap-3">
              <MapPin className="w-4 h-4 text-zinc-400" />
              <span className={DesignTokens.typography.bodySmall}>Unidade {slot.location}</span>
            </div>
            <div className="flex items-center gap-3">
              <Sparkles className="w-4 h-4 text-zinc-400" />
              <span className={clsx(DesignTokens.typography.bodySmall, 'font-medium')}>
                {SERVICE_LABELS[slot.serviceType] ?? slot.serviceType}
              </span>
            </div>
          </div>

          <p className={clsx(DesignTokens.typography.bodySmall, 'mt-4 leading-relaxed !text-zinc-500')}>
            Ao confirmar, o horário será reservado para você e um evento será criado no seu Google Calendar.
            Limite: 1 agendamento por semana.
          </p>
        </div>

        <div className={DesignTokens.modal.footer}>
          <button
            onClick={onCancel}
            disabled={loading}
            className={clsx(DesignTokens.button.secondary, 'flex-1 disabled:opacity-50')}
          >
            Cancelar
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className={clsx(DesignTokens.button.primary, 'flex-1 disabled:opacity-50')}
          >
            {loading ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Agendando...
              </>
            ) : (
              'Confirmar'
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
