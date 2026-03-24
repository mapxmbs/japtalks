import React from 'react'
import { SlotCard } from './SlotCard'
import type { DayData, SlotData } from '../../services/wellnessApi'

interface WeeklyCalendarProps {
  days: DayData[]
  onSlotClick: (slot: SlotData) => void
  loading: boolean
}

function formatColumnDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  const date = new Date(y!, m! - 1, d)
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
}

const LOCATION_COLORS: Record<string, string> = {
  DJALMA: 'from-amber-500 to-orange-500',
  MATRIZ: 'from-violet-500 to-purple-500',
}

export const WeeklyCalendar: React.FC<WeeklyCalendarProps> = ({ days, onSlotClick, loading }) => {
  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="bg-white rounded-2xl border border-gray-100 p-4 animate-pulse">
            <div className="h-6 bg-gray-200 rounded w-24 mb-4" />
            <div className="space-y-3">
              {[0, 1, 2].map((j) => (
                <div key={j} className="h-16 bg-gray-100 rounded-xl" />
              ))}
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (days.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        <p className="text-sm">Nenhum horário disponível nesta semana.</p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {days.map((day) => {
        const mainLocation = day.slots[0]?.location ?? 'DJALMA'
        const mainServiceType = day.slots[0]?.serviceType ?? 'relaxamento'
        const gradientClass = LOCATION_COLORS[mainLocation] ?? 'from-gray-500 to-gray-600'

        return (
          <div
            key={day.date}
            className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden"
          >
            <div className={`bg-gradient-to-r ${gradientClass} px-4 py-3`}>
              <h3 className="text-sm font-bold text-white">{day.dayLabel}</h3>
              <p className="text-xs text-white/80">{formatColumnDate(day.date)}</p>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-[10px] font-semibold text-white/90 bg-white/20 px-2 py-0.5 rounded capitalize">
                  {mainServiceType === 'fisioterapia' ? 'Fisioterapia' : 'Relaxamento'}
                </span>
                <span className="text-[10px] font-semibold text-white/90 bg-white/20 px-2 py-0.5 rounded">
                  {mainLocation}
                </span>
              </div>
            </div>

            <div className="p-3 space-y-2">
              {day.slots.map((slot) => (
                <SlotCard
                  key={`${slot.date}-${slot.startTime}`}
                  slot={slot}
                  onClick={() => onSlotClick(slot)}
                />
              ))}
            </div>

            <div className="px-3 pb-3">
              <div className="text-[10px] text-gray-400 text-center">
                {day.slots.filter((s) => s.status === 'available').length} de {day.slots.length} disponíveis
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
