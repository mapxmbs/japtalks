import React, { useEffect, useState } from 'react'
import clsx from 'clsx'
import { DesignTokens } from '@japhub/shared'
import { SlotCard } from './SlotCard'
import type { DayData, SlotData } from '../../services/wellnessApi'

interface WeeklyCalendarProps {
  /** Muda quando a semana muda — reseta o dia ativo */
  weekKey: string
  days: DayData[]
  onSlotClick: (slot: SlotData) => void
  loading: boolean
}

function formatColumnDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  const date = new Date(y!, m! - 1, d)
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
}

function shortWeekday(label: string): string {
  const k = label.toLowerCase()
  if (k.includes('seg')) return 'Seg'
  if (k.includes('ter')) return 'Ter'
  if (k.includes('qui')) return 'Qui'
  if (k.includes('qua')) return 'Qua'
  if (k.includes('sex')) return 'Sex'
  if (k.includes('sáb') || k.includes('sab')) return 'Sáb'
  if (k.includes('dom')) return 'Dom'
  return label.slice(0, 3)
}

export const WeeklyCalendar: React.FC<WeeklyCalendarProps> = ({
  weekKey,
  days,
  onSlotClick,
  loading,
}) => {
  const [activeIndex, setActiveIndex] = useState(0)

  useEffect(() => {
    setActiveIndex(0)
  }, [weekKey])

  useEffect(() => {
    if (activeIndex >= days.length && days.length > 0) {
      setActiveIndex(0)
    }
  }, [days.length, activeIndex, days])

  if (loading) {
    return (
      <section className={clsx(DesignTokens.projectTab.card, '!rounded-2xl')}>
        <div className="mb-6 h-4 w-40 animate-pulse rounded bg-zinc-200" />
        <div className="flex gap-2 overflow-x-auto pb-2">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="h-14 w-20 shrink-0 animate-pulse rounded-xl bg-zinc-100" />
          ))}
        </div>
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((j) => (
            <div key={j} className="h-24 animate-pulse rounded-2xl bg-zinc-100" />
          ))}
        </div>
      </section>
    )
  }

  if (days.length === 0) {
    return (
      <section className={clsx(DesignTokens.card.base, DesignTokens.card.paddingLarge, 'text-center')}>
        <p className={DesignTokens.typography.bodySecondary}>
          Nenhum horário disponível nesta semana.
        </p>
      </section>
    )
  }

  const activeDay = days[Math.min(activeIndex, days.length - 1)]!
  const availableInDay = activeDay.slots.filter((s) => s.status === 'available').length

  return (
    <section className={clsx(DesignTokens.projectTab.card, '!rounded-2xl')}>
      <div className="mb-6 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className={DesignTokens.projectOverview.eyebrow}>Escolha o dia</p>
          <h3 className={clsx(DesignTokens.typography.sectionTitle, 'mt-1')}>Horários da semana</h3>
        </div>
        <p className={clsx(DesignTokens.typography.bodySmall, 'tabular-nums')}>
          {availableInDay} livre{availableInDay !== 1 ? 's' : ''} em{' '}
          <span className="font-medium text-zinc-800">{activeDay.dayLabel}</span>
        </p>
      </div>

      {/* Pills de dias — scroll horizontal no mobile */}
      <div className="-mx-1 flex gap-2 overflow-x-auto pb-1 scrollbar-thin px-1">
        {days.map((day, idx) => {
          const free = day.slots.filter((s) => s.status === 'available').length
          const isActive = idx === activeIndex
          return (
            <button
              key={day.date}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={clsx(
                DesignTokens.projectTab.pill,
                'min-w-[5.25rem] flex-col gap-0.5 py-2.5',
                isActive ? DesignTokens.projectTab.pillActive : DesignTokens.projectTab.pillInactive,
              )}
            >
              <span className="text-xs font-semibold uppercase tracking-wide opacity-80">
                {shortWeekday(day.dayLabel)}
              </span>
              <span className="text-sm font-bold tabular-nums">{formatColumnDate(day.date)}</span>
              <span
                className={clsx(
                  'mt-0.5 rounded-full px-1.5 py-px text-[10px] font-semibold',
                  isActive ? 'bg-white/20 text-white' : 'bg-zinc-100 text-zinc-600',
                )}
              >
                {free} livre{free !== 1 ? 's' : ''}
              </span>
            </button>
          )
        })}
      </div>

      {/* Cabeçalho do dia ativo + metadados do primeiro slot */}
      <div className="mt-6 rounded-xl bg-zinc-50 px-4 py-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className={clsx(DesignTokens.typography.label)}>{activeDay.dayLabel}</span>
          <span className="text-zinc-300">·</span>
          <span className={DesignTokens.typography.bodySmall}>
            {formatColumnDate(activeDay.date)} · {activeDay.slots[0]?.location ?? '—'} ·{' '}
            {activeDay.slots[0]?.serviceType === 'fisioterapia' ? 'Fisioterapia' : 'Relaxamento'}
          </span>
        </div>
      </div>

      {/* Grade de horários */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {activeDay.slots.map((slot) => (
          <SlotCard
            key={`${slot.date}-${slot.startTime}`}
            slot={slot}
            onClick={() => onSlotClick(slot)}
          />
        ))}
      </div>
    </section>
  )
}
