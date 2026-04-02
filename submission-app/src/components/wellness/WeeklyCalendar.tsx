import React from 'react'
import clsx from 'clsx'
import { DesignTokens } from '@japhub/shared'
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

export const WeeklyCalendar: React.FC<WeeklyCalendarProps> = ({ days, onSlotClick, loading }) => {
  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className={clsx(DesignTokens.card.base, 'p-4 animate-pulse')}>
            <div className="h-5 bg-zinc-200 rounded w-24 mb-1" />
            <div className="h-3 bg-zinc-100 rounded w-16 mb-4" />
            <div className="space-y-3">
              {[0, 1, 2].map((j) => (
                <div key={j} className="h-16 bg-zinc-100 rounded-xl" />
              ))}
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (days.length === 0) {
    return (
      <div className={clsx(DesignTokens.card.base, 'text-center py-12')}>
        <p className={DesignTokens.typography.bodySmall}>Nenhum horário disponível nesta semana.</p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {days.map((day) => {
        const mainLocation = day.slots[0]?.location ?? 'DJALMA'
        const mainServiceType = day.slots[0]?.serviceType ?? 'relaxamento'

        return (
          <div
            key={day.date}
            className={clsx(DesignTokens.card.base, 'overflow-hidden')}
          >
            <div className="bg-zinc-900 px-4 py-3">
              <h3 className={clsx(DesignTokens.typography.label, '!text-white')}>{day.dayLabel}</h3>
              <p className="text-xs text-zinc-400 mt-0.5">{formatColumnDate(day.date)}</p>
              <div className="flex items-center gap-2 mt-1.5">
                <span className="text-[10px] font-semibold text-white/90 bg-white/15 px-2 py-0.5 rounded capitalize">
                  {mainServiceType === 'fisioterapia' ? 'Fisioterapia' : 'Relaxamento'}
                </span>
                <span className="text-[10px] font-semibold text-white/90 bg-white/15 px-2 py-0.5 rounded">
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
              <p className={clsx(DesignTokens.projectOverview.statLabel, 'text-center !text-xs')}>
                {day.slots.filter((s) => s.status === 'available').length} de {day.slots.length} disponíveis
              </p>
            </div>
          </div>
        )
      })}
    </div>
  )
}
