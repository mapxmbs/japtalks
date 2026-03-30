import React from 'react'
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
      onClick={isAvailable ? onClick : undefined}
      disabled={!isAvailable}
      className={`
        w-full text-left rounded-xl border px-3 py-2.5 transition-all duration-200
        ${isAvailable
          ? 'border-emerald-200 bg-emerald-50 hover:bg-emerald-100 hover:border-emerald-300 hover:shadow-md cursor-pointer'
          : isBookedByUser
            ? 'border-blue-200 bg-blue-50 cursor-default'
            : isUnavailable
              ? 'border-gray-100 bg-gray-50/50 cursor-not-allowed opacity-40'
              : 'border-gray-200 bg-gray-50 cursor-not-allowed opacity-70'
        }
      `}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold">
          <Clock className="w-3.5 h-3.5 flex-shrink-0" />
          <span>{slot.startTime} - {slot.endTime}</span>
        </div>
        {isAvailable && (
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 bg-emerald-100 px-1.5 py-0.5 rounded">
            Disponível
          </span>
        )}
        {isBookedByUser && (
          <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-blue-600 bg-blue-100 px-1.5 py-0.5 rounded">
            <Check className="w-3 h-3" /> Seu
          </span>
        )}
        {isBooked && (
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 bg-gray-200 px-1.5 py-0.5 rounded">
            Ocupado
          </span>
        )}
        {isUnavailable && (
          <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">
            Indisponível
          </span>
        )}
      </div>
      <div className="mt-1.5 flex items-center gap-3 text-[11px] text-gray-600">
        <span className="font-medium">{SERVICE_LABELS[slot.serviceType] ?? slot.serviceType}</span>
        <span className="flex items-center gap-1">
          <MapPin className="w-3 h-3" />
          {slot.location}
        </span>
        <span>{slot.durationMinutes}min</span>
      </div>
      {isBooked && slot.booking && (
        <div className="mt-1 flex items-center gap-1 text-[11px] text-gray-500">
          <User className="w-3 h-3" />
          <span>{slot.booking.userName}</span>
        </div>
      )}
      {isBookedByUser && slot.booking && (
        <div className="mt-1 flex items-center gap-1 text-[11px] text-blue-600">
          <User className="w-3 h-3" />
          <span>Agendado por você</span>
        </div>
      )}
    </button>
  )
}
