import React from 'react'
import clsx from 'clsx'
import { DesignTokens } from '@japhub/shared'
import { Clock, MapPin, User, Check } from 'lucide-react'
import type { SlotData } from '../../services/wellnessApi'

interface SlotCardProps {
  slot: SlotData
  onClick?: () => void
}

const SERVICE_LABELS: Record<string, string> = {
  fisioterapia: 'Fisioterapia',
  relaxamento: 'Relaxamento',
}

export const SlotCard: React.FC<SlotCardProps> = ({ slot, onClick }) => {
  const isAvailable = slot.status === 'available'
  const isBookedByUser = slot.status === 'booked_by_user'
  const isBooked = slot.status === 'booked'
  const isUnavailable = slot.status === 'unavailable'

  return (
    <button
      type="button"
      onClick={isAvailable ? onClick : undefined}
      disabled={!isAvailable}
      className={clsx(
        'group relative flex w-full flex-col overflow-hidden rounded-2xl text-left transition-all duration-200',
        'min-h-[5.5rem] border-0 shadow-sm',
        isAvailable &&
          'bg-white ring-1 ring-zinc-200 hover:-translate-y-0.5 hover:shadow-md hover:ring-zinc-900/20 cursor-pointer',
        isBookedByUser && 'cursor-default bg-zinc-100/80 ring-1 ring-zinc-200/80',
        isUnavailable && 'cursor-not-allowed bg-zinc-50 opacity-50 ring-1 ring-zinc-100',
        isBooked && 'cursor-not-allowed bg-zinc-50/90 opacity-80 ring-1 ring-zinc-200/60',
      )}
    >
      {isAvailable && (
        <span
          className="absolute left-0 top-0 h-full w-1 rounded-l-2xl bg-zinc-900"
          aria-hidden
        />
      )}

      <div className="flex flex-1 flex-col justify-between gap-2 pl-3.5 pr-3 py-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-100 text-zinc-700">
              <Clock className="h-4 w-4" />
            </span>
            <div>
              <p className={clsx(DesignTokens.typography.label, 'tabular-nums leading-tight')}>
                {slot.startTime} – {slot.endTime}
              </p>
              <p className={clsx(DesignTokens.typography.bodySmall, 'mt-0.5')}>
                {slot.durationMinutes} min · {SERVICE_LABELS[slot.serviceType] ?? slot.serviceType}
              </p>
            </div>
          </div>
          {isAvailable && (
            <span
              className={clsx(
                DesignTokens.typography.onDarkSurface,
                'shrink-0 rounded-full bg-zinc-900 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide',
              )}
            >
              Livre
            </span>
          )}
          {isBookedByUser && (
            <span className={clsx(DesignTokens.typography.label, 'flex shrink-0 items-center gap-1 rounded-full bg-zinc-200 px-2 py-0.5 text-[10px] uppercase tracking-wide')}>
              <Check className="h-3 w-3" /> Você
            </span>
          )}
          {isBooked && (
            <span className={clsx(DesignTokens.typography.bodySmall, 'shrink-0 rounded-full bg-zinc-200 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide !text-zinc-600')}>
              Ocupado
            </span>
          )}
          {isUnavailable && (
            <span className={clsx(DesignTokens.typography.bodySmall, 'shrink-0 rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide !text-zinc-400')}>
              —
            </span>
          )}
        </div>

        <div className={clsx(DesignTokens.typography.bodySmall, 'flex items-center gap-1.5')}>
          <MapPin className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
          {slot.location}
        </div>

        {isBooked && slot.booking && (
          <div className={clsx(DesignTokens.typography.bodySmall, 'flex items-center gap-1 border-t border-zinc-200/80 pt-2')}>
            <User className="h-3.5 w-3.5 text-zinc-400" />
            <span className="truncate">{slot.booking.userName}</span>
          </div>
        )}
        {isBookedByUser && slot.booking && (
          <div className={clsx(DesignTokens.typography.bodySmall, 'flex items-center gap-1 border-t border-zinc-200/80 pt-2 font-medium')}>
            <User className="h-3.5 w-3.5 text-zinc-500" />
            Seu agendamento
          </div>
        )}
      </div>
    </button>
  )
}
