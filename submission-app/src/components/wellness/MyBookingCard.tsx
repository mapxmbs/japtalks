import React, { useState } from 'react'
import clsx from 'clsx'
import { DesignTokens } from '@japhub/shared'
import { Calendar, Clock, MapPin, Sparkles, CheckCircle2, X } from 'lucide-react'
import type { BookingData } from '../../services/wellnessApi'

interface MyBookingCardProps {
  booking: BookingData
  onCancel?: (bookingId: string) => Promise<void>
}

const SERVICE_LABELS: Record<string, string> = {
  fisioterapia: 'Fisioterapia',
  relaxamento: 'Relaxamento',
}

function formatDateShort(dateStr: string): string {
  const raw = dateStr.includes('T') ? dateStr.split('T')[0]! : dateStr
  const [y, m, d] = raw.split('-').map(Number)
  const date = new Date(y!, m! - 1, d)
  return date.toLocaleDateString('pt-BR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
}

function isSessionInPast(booking: BookingData): boolean {
  const raw = booking.date.includes('T') ? booking.date.split('T')[0]! : booking.date
  const sessionDateTime = new Date(`${raw}T${booking.startTime}:00`)
  return new Date() >= sessionDateTime
}

export const MyBookingCard: React.FC<MyBookingCardProps> = ({ booking, onCancel }) => {
  const [cancelling, setCancelling] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const canCancel = onCancel && !isSessionInPast(booking)

  const handleCancel = async () => {
    if (!onCancel) return
    setCancelling(true)
    try {
      await onCancel(booking.id)
    } finally {
      setCancelling(false)
      setShowConfirm(false)
    }
  }

  return (
    <section
      className={clsx(
        'overflow-hidden rounded-2xl bg-white shadow-dashboard-container ring-1 ring-zinc-900/5',
      )}
    >
      <div className="flex flex-col gap-4 border-b border-zinc-100 bg-zinc-50/80 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-zinc-900 ring-2 ring-zinc-900/10">
            <CheckCircle2 className="h-5 w-5" strokeWidth={2} />
          </div>
          <div>
            <p className={DesignTokens.typography.cardTitle}>Sua reserva nesta semana</p>
            <p className={clsx(DesignTokens.typography.cardSubtitle, 'mt-0.5')}>
              {SERVICE_LABELS[booking.serviceType] ?? booking.serviceType} · Unidade {booking.location}
            </p>
          </div>
        </div>
        {canCancel && !showConfirm && (
          <button
            type="button"
            onClick={() => setShowConfirm(true)}
            className={clsx(
              DesignTokens.button.secondary,
              '!min-h-[2.5rem] self-start sm:self-center !text-red-600 hover:!bg-red-50',
            )}
          >
            <X className="h-4 w-4" />
            Cancelar reserva
          </button>
        )}
      </div>

      {showConfirm && (
        <div className="flex flex-col gap-3 border-b border-red-100 bg-red-50/90 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className={clsx(DesignTokens.typography.bodySmall, 'font-medium !text-red-800')}>
            Cancelar este agendamento? Esta ação não pode ser desfeita aqui.
          </p>
          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              onClick={() => setShowConfirm(false)}
              disabled={cancelling}
              className={clsx(DesignTokens.button.secondary, '!min-h-10')}
            >
              Voltar
            </button>
            <button
              type="button"
              onClick={handleCancel}
              disabled={cancelling}
              className={clsx(DesignTokens.button.danger, '!min-h-10 disabled:opacity-50')}
            >
              {cancelling ? 'Cancelando…' : 'Confirmar cancelamento'}
            </button>
          </div>
        </div>
      )}

      <div className="grid gap-4 px-5 py-5 sm:grid-cols-3">
        <div className="flex items-start gap-3">
          <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
          <div>
            <p className={clsx(DesignTokens.typography.bodySmall, 'text-zinc-500')}>Data</p>
            <p className={clsx(DesignTokens.typography.label, 'capitalize')}>{formatDateShort(booking.date)}</p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <Clock className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
          <div>
            <p className={clsx(DesignTokens.typography.bodySmall, 'text-zinc-500')}>Horário</p>
            <p className={DesignTokens.typography.label}>
              {booking.startTime} – {booking.endTime}
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
          <div>
            <p className={clsx(DesignTokens.typography.bodySmall, 'text-zinc-500')}>Local</p>
            <p className={DesignTokens.typography.label}>{booking.location}</p>
          </div>
        </div>
        <div className="flex items-start gap-3 sm:col-span-3">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
          <div>
            <p className={clsx(DesignTokens.typography.bodySmall, 'text-zinc-500')}>Modalidade</p>
            <p className={DesignTokens.typography.label}>
              {SERVICE_LABELS[booking.serviceType] ?? booking.serviceType} · {booking.durationMinutes} min
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
