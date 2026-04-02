import React, { useState } from 'react'
import clsx from 'clsx'
import { DesignTokens } from '@japhub/shared'
import { Calendar, Clock, MapPin, Sparkles, CheckCircle, XCircle } from 'lucide-react'
import type { BookingData } from '../../services/wellnessApi'

interface MyBookingCardProps {
  booking: BookingData
  onCancel?: (bookingId: string) => Promise<void>
}

const SERVICE_LABELS: Record<string, string> = {
  fisioterapia: 'Fisioterapia',
  relaxamento: 'Relaxamento',
}

function formatDateLabel(dateStr: string): string {
  const raw = dateStr.includes('T') ? dateStr.split('T')[0]! : dateStr
  const [y, m, d] = raw.split('-').map(Number)
  const date = new Date(y!, m! - 1, d)
  return date.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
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
    <div className={clsx(DesignTokens.card.base, 'border-0 bg-zinc-50 p-5')}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className={clsx(DesignTokens.projectOverview.statIconWrap, 'w-10 h-10 bg-emerald-100')}>
            <CheckCircle className="w-5 h-5 text-emerald-600" />
          </div>
          <div>
            <h3 className={DesignTokens.typography.label}>Seu agendamento desta semana</h3>
            <p className={DesignTokens.projectOverview.statLabel}>Você já possui um horário reservado</p>
          </div>
        </div>
        {canCancel && !showConfirm && (
          <button
            onClick={() => setShowConfirm(true)}
            className={clsx(DesignTokens.button.ghost, 'text-sm !text-red-600 hover:!bg-red-50')}
          >
            <XCircle className="w-3.5 h-3.5" />
            Cancelar
          </button>
        )}
      </div>

      {showConfirm && (
        <div className={clsx(DesignTokens.card.base, 'border-0 bg-red-50 p-3 mb-4 flex items-center justify-between gap-3')}>
          <p className={clsx(DesignTokens.typography.bodySmall, 'font-medium !text-red-700')}>
            Tem certeza que deseja cancelar este agendamento?
          </p>
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={() => setShowConfirm(false)}
              disabled={cancelling}
              className={clsx(DesignTokens.button.ghost, 'text-sm')}
            >
              Não
            </button>
            <button
              onClick={handleCancel}
              disabled={cancelling}
              className={clsx(DesignTokens.button.danger, 'text-sm disabled:opacity-50')}
            >
              {cancelling ? 'Cancelando...' : 'Sim, cancelar'}
            </button>
          </div>
        </div>
      )}

      <div className={clsx(DesignTokens.card.base, DesignTokens.card.padding, 'space-y-2.5')}>
        <div className="flex items-center gap-3">
          <Calendar className="w-4 h-4 text-zinc-400" />
          <span className={clsx(DesignTokens.typography.label, 'capitalize')}>
            {formatDateLabel(booking.date)}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <Clock className="w-4 h-4 text-zinc-400" />
          <span className={DesignTokens.typography.bodySmall}>
            {booking.startTime} – {booking.endTime} ({booking.durationMinutes} min)
          </span>
        </div>
        <div className="flex items-center gap-3">
          <MapPin className="w-4 h-4 text-zinc-400" />
          <span className={DesignTokens.typography.bodySmall}>Unidade {booking.location}</span>
        </div>
        <div className="flex items-center gap-3">
          <Sparkles className="w-4 h-4 text-zinc-400" />
          <span className={clsx(DesignTokens.typography.bodySmall, 'font-medium')}>
            {SERVICE_LABELS[booking.serviceType] ?? booking.serviceType}
          </span>
        </div>
      </div>
    </div>
  )
}
