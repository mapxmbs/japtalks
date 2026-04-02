import React, { useEffect, useState } from 'react'
import clsx from 'clsx'
import { DesignTokens } from '@japhub/shared'
import { SlotCard } from './SlotCard'
import type { DayData, SlotData } from '../../services/wellnessApi'

interface WeeklyCalendarProps {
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
      <section className="rounded-3xl bg-white p-6 shadow-dashboard-container lg:p-8">
        <div className="mb-6 h-5 w-48 animate-pulse rounded-md bg-zinc-200" />
        <div className="mb-2 h-3 w-64 animate-pulse rounded bg-zinc-100" />
        <div className="mt-6 flex flex-wrap gap-2">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="h-16 w-[5.5rem] animate-pulse rounded-xl bg-zinc-100" />
          ))}
        </div>
        <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((j) => (
            <div key={j} className="h-28 animate-pulse rounded-2xl bg-zinc-50" />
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
    <section className="rounded-3xl bg-white p-6 shadow-dashboard-container ring-1 ring-zinc-900/[0.04] lg:p-8">
      {/* N2 + N3 + N4 */}
      <header className="mb-6 border-b border-zinc-100 pb-6">
        <h2 className={DesignTokens.typography.sectionTitle}>Agenda da semana</h2>
        <p className={clsx(DesignTokens.typography.pageSubtitle, 'mt-2 max-w-xl')}>
          Escolha o dia e, em seguida, um horário livre na grade.
        </p>
        <p className={clsx(DesignTokens.typography.bodySmall, 'mt-3')}>
          <span className="font-semibold text-zinc-800">{availableInDay}</span>
          {' '}horário{availableInDay !== 1 ? 's' : ''} livre{availableInDay !== 1 ? 's' : ''} em{' '}
          <span className="font-medium text-zinc-800">{activeDay.dayLabel}</span>
        </p>
      </header>

      {/* Pills: N3 (dia) + N4 (data / contagem) */}
      <div className="flex flex-wrap gap-2">
        {days.map((day, idx) => {
          const free = day.slots.filter((s) => s.status === 'available').length
          const isActive = idx === activeIndex
          return (
            <button
              key={day.date}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={clsx(
                'min-w-[5.5rem] rounded-xl px-3 py-2.5 text-left transition-all duration-200',
                isActive
                  ? 'bg-zinc-900 text-white shadow-md ring-2 ring-zinc-900 ring-offset-2'
                  : 'bg-zinc-50 text-zinc-800 ring-1 ring-zinc-200/80 hover:bg-zinc-100 hover:ring-zinc-300',
              )}
            >
              <span className={clsx(DesignTokens.typography.sectionSubtitle, isActive && '!text-white/90')}>
                {shortWeekday(day.dayLabel)}
              </span>
              <p className={clsx(DesignTokens.typography.label, 'mt-0.5 tabular-nums', isActive && '!text-white')}>
                {formatColumnDate(day.date)}
              </p>
              <p
                className={clsx(
                  DesignTokens.typography.bodySmall,
                  'mt-1 !text-xs',
                  isActive ? '!text-white/80' : '!text-zinc-500',
                )}
              >
                {free} livre{free !== 1 ? 's' : ''}
              </p>
            </button>
          )
        })}
      </div>

      {/* Resumo do dia: N3 + N4 */}
      <div className="mt-8 rounded-2xl bg-zinc-50/90 px-4 py-3 ring-1 ring-zinc-100">
        <p className={clsx(DesignTokens.typography.mainHeaderSubtitle, 'text-zinc-500')}>
          Dia selecionado
        </p>
        <p className={clsx(DesignTokens.typography.sectionTitle, 'mt-1 !text-lg')}>
          {activeDay.dayLabel}
        </p>
        <p className={clsx(DesignTokens.typography.bodySmall, 'mt-1')}>
          {formatColumnDate(activeDay.date)}
          <span className="text-zinc-300"> · </span>
          {activeDay.slots[0]?.location ?? '—'}
          <span className="text-zinc-300"> · </span>
          {activeDay.slots[0]?.serviceType === 'fisioterapia' ? 'Fisioterapia' : 'Relaxamento'}
        </p>
      </div>

      {/* Grade: mais colunas em telas largas */}
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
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
