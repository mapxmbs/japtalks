import React, { useEffect, useMemo, useState } from 'react'
import clsx from 'clsx'
import { DesignTokens } from '@japhub/shared'
import { SlotCard } from './SlotCard'
import type { DayData, SlotData } from '../../services/wellnessApi'

const SHORT_DOW: Record<number, string> = {
  0: 'Dom',
  1: 'Seg',
  2: 'Ter',
  3: 'Qua',
  4: 'Qui',
  5: 'Sex',
  6: 'Sáb',
}

export type WellnessSlotSort = 'asc' | 'desc'
export type WellnessLocationFilter = 'all' | 'DJALMA' | 'MATRIZ'
export type WellnessServiceFilter = 'all' | 'fisioterapia' | 'relaxamento'
export type WellnessAvailabilityFilter = 'all' | 'available' | 'unavailable'

interface WeeklyCalendarProps {
  weekKey: string
  days: DayData[]
  onSlotClick: (slot: SlotData) => void
  loading: boolean
  searchQuery?: string
  locationFilter?: WellnessLocationFilter
  serviceFilter?: WellnessServiceFilter
  sortOrder?: WellnessSlotSort
  availabilityFilter?: WellnessAvailabilityFilter
}

function formatColumnDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  const date = new Date(y!, m! - 1, d)
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
}

function filterAndSortSlots(
  slots: SlotData[],
  searchQuery: string,
  locationFilter: WellnessLocationFilter,
  serviceFilter: WellnessServiceFilter,
  sortOrder: WellnessSlotSort,
  availabilityFilter: WellnessAvailabilityFilter,
): SlotData[] {
  const q = searchQuery.trim().toLowerCase()
  let list = slots.filter((s) => {
    if (availabilityFilter === 'available' && s.status !== 'available') return false
    if (availabilityFilter === 'unavailable' && s.status === 'available') return false
    if (locationFilter !== 'all' && s.location !== locationFilter) return false
    if (serviceFilter !== 'all' && s.serviceType !== serviceFilter) return false
    if (!q) return true
    const loc = s.location.toLowerCase()
    const svc = s.serviceType === 'fisioterapia' ? 'fisio' : 'relaxamento'
    return (
      s.startTime.includes(q) ||
      s.endTime.includes(q) ||
      loc.includes(q) ||
      svc.includes(q)
    )
  })
  list = [...list].sort((a, b) =>
    sortOrder === 'asc' ? a.startTime.localeCompare(b.startTime) : b.startTime.localeCompare(a.startTime),
  )
  return list
}

export const WeeklyCalendar: React.FC<WeeklyCalendarProps> = ({
  weekKey,
  days,
  onSlotClick,
  loading,
  searchQuery = '',
  locationFilter = 'all',
  serviceFilter = 'all',
  sortOrder = 'asc',
  availabilityFilter = 'all',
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

  const hasFilters =
    searchQuery.trim() !== '' ||
    locationFilter !== 'all' ||
    serviceFilter !== 'all' ||
    availabilityFilter !== 'all'

  const activeDay = days.length > 0 ? days[Math.min(activeIndex, days.length - 1)]! : null

  const displaySlots = useMemo(() => {
    if (!activeDay) return []
    return filterAndSortSlots(
      activeDay.slots,
      searchQuery,
      locationFilter,
      serviceFilter,
      sortOrder,
      availabilityFilter,
    )
  }, [activeDay, searchQuery, locationFilter, serviceFilter, sortOrder, availabilityFilter])

  const availableInDayRaw = activeDay ? activeDay.slots.filter((s) => s.status === 'available').length : 0
  const availableInDisplay = displaySlots.filter((s) => s.status === 'available').length

  const primaryServiceHint = activeDay?.slots[0]?.serviceType
  const primaryLocationHint = activeDay?.slots[0]?.location

  if (loading) {
    return (
      <section
        className={clsx(
          DesignTokens.card.base,
          'overflow-hidden rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-sm ring-1 ring-zinc-950/[0.03] sm:p-7',
        )}
      >
        <div className="mb-6 h-5 w-48 animate-pulse rounded-md bg-zinc-200" />
        <div className="mb-2 h-3 w-64 animate-pulse rounded bg-zinc-100" />
        <div className="grid grid-cols-5 gap-2">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="h-[4.25rem] animate-pulse rounded-xl bg-zinc-100" />
          ))}
        </div>
        <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((j) => (
            <div key={j} className="h-28 animate-pulse rounded-xl bg-zinc-50" />
          ))}
        </div>
      </section>
    )
  }

  if (days.length === 0) {
    return (
      <section
        className={clsx(
          DesignTokens.card.base,
          DesignTokens.card.paddingLarge,
          'rounded-2xl border border-zinc-200/80 bg-white text-center shadow-sm ring-1 ring-zinc-950/[0.03]',
        )}
      >
        <p className={DesignTokens.typography.bodySecondary}>
          Nenhum horário disponível nesta semana.
        </p>
      </section>
    )
  }

  return (
    <section
      className={clsx(
        DesignTokens.card.base,
        'overflow-hidden rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-sm ring-1 ring-zinc-950/[0.03] sm:p-7',
      )}
    >
      <header className="mb-6 border-b border-zinc-200/60 pb-5">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className={clsx(DesignTokens.typography.sectionTitle, 'text-zinc-900')}>
              Agenda da semana
            </h2>
            <p className={clsx(DesignTokens.typography.pageSubtitle, 'mt-2 max-w-xl text-zinc-500')}>
              Toque no dia (segunda a sexta) e escolha um horário livre na grade.
            </p>
          </div>
          <p className={clsx(DesignTokens.typography.bodySmall, 'mt-2 shrink-0 text-zinc-500 sm:mt-0')}>
            {hasFilters ? (
              <>
                <span className="font-semibold text-zinc-700">{availableInDisplay}</span> livre
                {availableInDisplay !== 1 ? 's' : ''} com os filtros
              </>
            ) : (
              <>
                <span className="font-semibold text-zinc-700">{availableInDayRaw}</span> livre
                {availableInDayRaw !== 1 ? 's' : ''} em{' '}
                <span className="font-medium text-zinc-700">{activeDay!.dayLabel}</span>
              </>
            )}
          </p>
        </div>
      </header>

      {/* Cinco dias úteis — grade fixa */}
      <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
        {days.map((day, idx) => {
          const free = day.slots.filter((s) => s.status === 'available').length
          const isActive = idx === activeIndex
          const isEmptySchedule = day.slots.length === 0
          return (
            <button
              key={day.date}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={clsx(
                'min-h-[4.25rem] rounded-xl px-1.5 py-2 text-center transition-all duration-200 sm:px-2 sm:py-2.5',
                isActive
                  ? 'bg-zinc-900 text-white shadow-md ring-2 ring-zinc-900 ring-offset-2 ring-offset-japhub-gray-light'
                  : 'bg-white text-zinc-800 ring-1 ring-zinc-200/90 hover:bg-zinc-50 hover:ring-zinc-300',
                isEmptySchedule && !isActive && 'opacity-80',
              )}
            >
              <span
                className={clsx(
                  DesignTokens.typography.sectionSubtitle,
                  'block !text-[0.65rem] font-semibold uppercase tracking-wide sm:!text-xs',
                  isActive && '!text-white/95',
                  !isActive && 'text-zinc-600',
                )}
              >
                {SHORT_DOW[day.dayOfWeek] ?? day.dayLabel.slice(0, 3)}
              </span>
              <p
                className={clsx(
                  DesignTokens.typography.label,
                  'mt-0.5 tabular-nums !text-[0.7rem] sm:!text-xs',
                  isActive && '!text-white',
                  !isActive && 'text-zinc-700',
                )}
              >
                {formatColumnDate(day.date)}
              </p>
              <p
                className={clsx(
                  'mt-1 !text-[0.65rem] leading-tight sm:!text-xs',
                  isActive ? 'text-white/75' : 'text-zinc-500',
                )}
              >
                {isEmptySchedule ? '—' : `${free} livre${free !== 1 ? 's' : ''}`}
              </p>
            </button>
          )
        })}
      </div>

      <div className="mt-6 rounded-xl border border-zinc-200/80 bg-white px-4 py-3.5 shadow-sm">
        <p className={clsx(DesignTokens.typography.mainHeaderSubtitle, 'text-zinc-500')}>
          Dia selecionado
        </p>
        <p className={clsx(DesignTokens.typography.sectionTitle, 'mt-1 !text-lg text-zinc-900')}>
          {activeDay!.dayLabel}
        </p>
        {activeDay!.slots.length > 0 ? (
          <p className={clsx(DesignTokens.typography.bodySmall, 'mt-1 text-zinc-500')}>
            {formatColumnDate(activeDay!.date)}
            <span className="text-zinc-300"> · </span>
            {primaryLocationHint}
            <span className="text-zinc-300"> · </span>
            {primaryServiceHint === 'fisioterapia' ? 'Fisioterapia' : 'Relaxamento'}
          </p>
        ) : (
          <p className={clsx(DesignTokens.typography.bodySmall, 'mt-1 text-zinc-500')}>
            {formatColumnDate(activeDay!.date)}
            <span className="mx-1.5 text-zinc-300">·</span>
            Sem atendimento neste dia
          </p>
        )}
      </div>

      <div className="mt-5">
        {activeDay!.slots.length === 0 ? (
          <div
            className={clsx(
              DesignTokens.projectOverview.emptyScope,
              'rounded-xl border border-dashed border-zinc-200 bg-zinc-50/50 py-10 text-center',
            )}
          >
            <p className={clsx(DesignTokens.typography.body, 'text-zinc-500')}>
              Não há horários cadastrados para este dia.
            </p>
          </div>
        ) : displaySlots.length === 0 ? (
          <div
            className={clsx(
              DesignTokens.projectOverview.emptyScope,
              'rounded-xl border border-dashed border-zinc-200 bg-zinc-50/60 py-10 text-center',
            )}
          >
            <p className={clsx(DesignTokens.typography.body, 'text-zinc-500')}>
              {availabilityFilter === 'available'
                ? 'Nenhuma vaga livre neste dia com os filtros atuais.'
                : availabilityFilter === 'unavailable'
                  ? 'Não há horários indisponíveis para exibir (todos livres ou sem grade).'
                  : 'Nenhum horário corresponde aos filtros ou à busca.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {displaySlots.map((slot) => (
              <SlotCard
                key={`${slot.date}-${slot.startTime}-${slot.location}`}
                slot={slot}
                onClick={() => onSlotClick(slot)}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
