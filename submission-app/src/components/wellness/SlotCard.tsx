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
        'min-h-[6.25rem] border shadow-md sm:min-h-[6.5rem]',
        isAvailable &&
          'cursor-pointer border-emerald-200/90 bg-emerald-50/90 ring-1 ring-emerald-200/80 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-lg hover:ring-emerald-400/50',
        isBookedByUser &&
          'cursor-default border-emerald-300 bg-emerald-100/90 ring-1 ring-emerald-300/70',
        isBooked &&
          'cursor-not-allowed border-red-200/90 bg-red-50/95 opacity-95 ring-1 ring-red-200/80',
        isUnavailable &&
          'cursor-not-allowed border-red-100 bg-red-50/60 opacity-75 ring-1 ring-red-100',
      )}
    >
      {isAvailable && (
        <span
          className="absolute left-0 top-0 h-full w-1 rounded-l-2xl bg-emerald-600"
          aria-hidden
        />
      )}
      {(isBooked || isUnavailable) && (
        <span
          className="absolute left-0 top-0 h-full w-1 rounded-l-2xl bg-red-600"
          aria-hidden
        />
      )}
      {isBookedByUser && (
        <span
          className="absolute left-0 top-0 h-full w-1 rounded-l-2xl bg-emerald-700"
          aria-hidden
        />
      )}

      <div className="flex flex-1 flex-col justify-between gap-2 pl-3.5 pr-3 py-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span
              className={clsx(
                'flex h-9 w-9 items-center justify-center rounded-lg',
                isAvailable && 'bg-emerald-100 text-emerald-800',
                isBookedByUser && 'bg-emerald-200/80 text-emerald-900',
                (isBooked || isUnavailable) && 'bg-red-100 text-red-800',
              )}
            >
              <Clock className="h-4 w-4" strokeWidth={2} />
            </span>
            <div>
              <p className={clsx(DesignTokens.typography.label, 'tabular-nums text-sm font-semibold leading-tight text-zinc-900')}>
                {slot.startTime} – {slot.endTime}
              </p>
              <p className={clsx(DesignTokens.typography.bodySmall, 'mt-0.5 text-zinc-600')}>
                {slot.durationMinutes} min · {SERVICE_LABELS[slot.serviceType] ?? slot.serviceType}
              </p>
            </div>
          </div>
          {isAvailable && (
            <span className="shrink-0 rounded-full bg-emerald-600 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
              Livre
            </span>
          )}
          {isBookedByUser && (
            <span className="flex shrink-0 items-center gap-1 rounded-full bg-emerald-700 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
              <Check className="h-3 w-3" strokeWidth={2.5} /> Você
            </span>
          )}
          {isBooked && (
            <span className="shrink-0 rounded-full bg-red-600 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
              Ocupado
            </span>
          )}
          {isUnavailable && (
            <span className="shrink-0 rounded-full bg-red-500/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
              Indisponível
            </span>
          )}
        </div>

        <div className={clsx(DesignTokens.typography.bodySmall, 'flex items-center gap-1.5 text-zinc-600')}>
          <MapPin className="h-3.5 w-3.5 shrink-0 text-zinc-500" strokeWidth={2} />
          {slot.location}
        </div>

        {isBooked && slot.booking && (
          <div className={clsx(DesignTokens.typography.bodySmall, 'flex items-center gap-1 border-t border-red-200/70 pt-2 text-zinc-700')}>
            <User className="h-3.5 w-3.5 text-red-600/80" strokeWidth={2} />
            <span className="truncate">{slot.booking.userName}</span>
          </div>
        )}
        {isBookedByUser && slot.booking && (
          <div className={clsx(DesignTokens.typography.bodySmall, 'flex items-center gap-1 border-t border-emerald-300/60 pt-2 font-medium text-emerald-950')}>
            <User className="h-3.5 w-3.5 text-emerald-800" strokeWidth={2} />
            Seu agendamento
          </div>
        )}
      </div>
    </button>
  )
}
