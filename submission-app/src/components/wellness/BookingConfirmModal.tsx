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
        className={clsx(DesignTokens.modal.container, '!max-w-lg overflow-hidden')}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="wellness-confirm-title"
      >
        <div className={clsx(DesignTokens.modal.header, 'relative flex items-start justify-between gap-4')}>
          <div className="min-w-0 pr-8">
            <p className={clsx(DesignTokens.typography.mainHeaderSubtitle, 'text-zinc-500')}>
              Confirmação
            </p>
            <h2 id="wellness-confirm-title" className={clsx(DesignTokens.typography.modalTitle, 'mt-2')}>
              Revisar horário
            </h2>
            <p className={clsx(DesignTokens.typography.bodySecondary, 'mt-2 max-w-md')}>
              Ao confirmar, a reserva é criada e sincronizada com o seu Google Calendar.
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className={clsx(DesignTokens.button.icon, 'absolute right-4 top-4 shrink-0')}
            aria-label="Fechar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className={DesignTokens.modal.body}>
          <div className="space-y-0 divide-y divide-zinc-100 rounded-xl border border-zinc-100 bg-white">
            <div className="flex items-center gap-3 px-4 py-3">
              <Calendar className="h-4 w-4 shrink-0 text-zinc-400" />
              <div>
                <p className={clsx(DesignTokens.typography.bodySmall, 'text-zinc-500')}>Dia</p>
                <p className={clsx(DesignTokens.typography.label, 'capitalize')}>{formatDateLabel(slot.date)}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 px-4 py-3">
              <Clock className="h-4 w-4 shrink-0 text-zinc-400" />
              <div>
                <p className={clsx(DesignTokens.typography.bodySmall, 'text-zinc-500')}>Horário</p>
                <p className={DesignTokens.typography.label}>
                  {slot.startTime} – {slot.endTime} ({slot.durationMinutes} min)
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 px-4 py-3">
              <MapPin className="h-4 w-4 shrink-0 text-zinc-400" />
              <div>
                <p className={clsx(DesignTokens.typography.bodySmall, 'text-zinc-500')}>Unidade</p>
                <p className={DesignTokens.typography.label}>{slot.location}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 px-4 py-3">
              <Sparkles className="h-4 w-4 shrink-0 text-zinc-400" />
              <div>
                <p className={clsx(DesignTokens.typography.bodySmall, 'text-zinc-500')}>Tipo</p>
                <p className={DesignTokens.typography.label}>
                  {SERVICE_LABELS[slot.serviceType] ?? slot.serviceType}
                </p>
              </div>
            </div>
          </div>

          <p className={clsx(DesignTokens.typography.body, 'mt-4 rounded-lg bg-zinc-50 px-3 py-2 !text-zinc-600')}>
            Limite: <strong className="font-semibold text-zinc-800">1 agendamento por semana</strong> por colaborador.
          </p>
        </div>

        <div className={DesignTokens.modal.footer}>
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className={clsx(DesignTokens.button.secondary, 'flex-1 disabled:opacity-50')}
          >
            Voltar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={clsx(DesignTokens.button.primary, 'flex-1 disabled:opacity-50')}
          >
            {loading ? (
              <>
                <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Reservando…
              </>
            ) : (
              'Confirmar reserva'
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
