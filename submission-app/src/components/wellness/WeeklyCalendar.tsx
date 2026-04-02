import React, { useEffect, useMemo } from 'react'
import clsx from 'clsx'
import { DesignTokens } from '@japhub/shared'
import { LayoutList } from 'lucide-react'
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
export type WellnessAgendaViewMode = 'day' | 'week'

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
  /** Controlado pela página — alinha “Só livres” / “Todos” / troca de semana */
  viewMode: WellnessAgendaViewMode
  onViewModeChange: (mode: WellnessAgendaViewMode) => void
  activeDayIndex: number
  onActiveDayIndexChange: (index: number) => void
  /** “Todos”: semana completa e zera filtros (unidade, tipo, busca, disponibilidade) */
  onTodosClick: () => void
}

function formatColumnDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  const date = new Date(y!, m! - 1, d)
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
}

function formatDayHeading(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  const date = new Date(y!, m! - 1, d)
  const w = date.toLocaleDateString('pt-BR', { weekday: 'long' })
  const cap = w.charAt(0).toUpperCase() + w.slice(1)
  return `${cap} · ${formatColumnDate(dateStr)}`
}

function slotPassesFilters(
  s: SlotData,
  searchQuery: string,
  locationFilter: WellnessLocationFilter,
  serviceFilter: WellnessServiceFilter,
  availabilityFilter: WellnessAvailabilityFilter,
): boolean {
  if (availabilityFilter === 'available' && s.status !== 'available') return false
  if (availabilityFilter === 'unavailable' && s.status === 'available') return false
  if (locationFilter !== 'all' && s.location !== locationFilter) return false
  if (serviceFilter !== 'all' && s.serviceType !== serviceFilter) return false
  const q = searchQuery.trim().toLowerCase()
  if (!q) return true
  const loc = s.location.toLowerCase()
  const svc = s.serviceType === 'fisioterapia' ? 'fisio' : 'relaxamento'
  return (
    s.startTime.includes(q) ||
    s.endTime.includes(q) ||
    loc.includes(q) ||
    svc.includes(q)
  )
}

function filterAndSortSlots(
  slots: SlotData[],
  searchQuery: string,
  locationFilter: WellnessLocationFilter,
  serviceFilter: WellnessServiceFilter,
  sortOrder: WellnessSlotSort,
  availabilityFilter: WellnessAvailabilityFilter,
): SlotData[] {
  let list = slots.filter((s) =>
    slotPassesFilters(s, searchQuery, locationFilter, serviceFilter, availabilityFilter),
  )
  list = [...list].sort((a, b) =>
    sortOrder === 'asc' ? a.startTime.localeCompare(b.startTime) : b.startTime.localeCompare(a.startTime),
  )
  return list
}

function collectWeekSlots(days: DayData[]): SlotData[] {
  return days.flatMap((d) => d.slots)
}

function filterAndSortWeekSlots(
  allSlots: SlotData[],
  searchQuery: string,
  locationFilter: WellnessLocationFilter,
  serviceFilter: WellnessServiceFilter,
  sortOrder: WellnessSlotSort,
  availabilityFilter: WellnessAvailabilityFilter,
): SlotData[] {
  let list = allSlots.filter((s) =>
    slotPassesFilters(s, searchQuery, locationFilter, serviceFilter, availabilityFilter),
  )
  list.sort((a, b) => {
    const dateCmp = a.date.localeCompare(b.date)
    if (dateCmp !== 0) return sortOrder === 'asc' ? dateCmp : -dateCmp
    const timeCmp = a.startTime.localeCompare(b.startTime)
    return sortOrder === 'asc' ? timeCmp : -timeCmp
  })
  return list
}

function groupSlotsByDate(slots: SlotData[]): [string, SlotData[]][] {
  const map = new Map<string, SlotData[]>()
  for (const s of slots) {
    const arr = map.get(s.date) ?? []
    arr.push(s)
    map.set(s.date, arr)
  }
  return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b))
}

const dayPillClass = (isActive: boolean) =>
  clsx(
    'flex w-full min-h-[6.5rem] flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-3 text-center transition-all duration-200 sm:min-h-[7rem] sm:gap-1.5 sm:px-2.5 sm:py-3.5',
    isActive
      ? 'bg-zinc-900 text-white shadow-md ring-2 ring-zinc-900 ring-offset-2 ring-offset-japhub-gray-light'
      : 'bg-white text-zinc-800 ring-1 ring-zinc-200/90 hover:bg-zinc-50 hover:ring-zinc-300',
  )

export const WeeklyCalendar: React.FC<WeeklyCalendarProps> = ({
  weekKey: _weekKey,
  days,
  onSlotClick,
  loading,
  searchQuery = '',
  locationFilter = 'all',
  serviceFilter = 'all',
  sortOrder = 'asc',
  availabilityFilter = 'all',
  viewMode,
  onViewModeChange,
  activeDayIndex: activeIndex,
  onActiveDayIndexChange: setActiveIndex,
  onTodosClick,
}) => {
  useEffect(() => {
    if (activeIndex >= days.length && days.length > 0) {
      setActiveIndex(0)
    }
  }, [days.length, activeIndex, days, setActiveIndex])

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

  const displayWeekSlots = useMemo(() => {
    return filterAndSortWeekSlots(
      collectWeekSlots(days),
      searchQuery,
      locationFilter,
      serviceFilter,
      sortOrder,
      availabilityFilter,
    )
  }, [days, searchQuery, locationFilter, serviceFilter, sortOrder, availabilityFilter])

  const weekSlotsByDate = useMemo(() => groupSlotsByDate(displayWeekSlots), [displayWeekSlots])

  const availableInDayRaw = activeDay ? activeDay.slots.filter((s) => s.status === 'available').length : 0
  const availableInDisplay = displaySlots.filter((s) => s.status === 'available').length
  const availableWeekFiltered = displayWeekSlots.filter((s) => s.status === 'available').length
  const totalWeekFiltered = displayWeekSlots.length

  const primaryServiceHint = activeDay?.slots[0]?.serviceType
  const primaryLocationHint = activeDay?.slots[0]?.location

  if (loading) {
    return (
      <section
        className={clsx(
          DesignTokens.card.base,
          'max-w-full rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-sm ring-1 ring-zinc-950/[0.03] sm:p-7',
        )}
      >
        <div className="mb-6 h-5 w-48 animate-pulse rounded-md bg-zinc-200" />
        <div className="mb-2 h-3 w-64 animate-pulse rounded bg-zinc-100" />
        <div className="mb-3 flex gap-2">
          <div className="h-11 w-24 animate-pulse rounded-xl bg-zinc-100" />
        </div>
        <div className="grid grid-cols-5 gap-2">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="min-h-[6.5rem] animate-pulse rounded-xl bg-zinc-100 sm:min-h-[7rem]" />
          ))}
        </div>
        <div className="mt-8 grid grid-cols-1 gap-3 md:grid-cols-2">
          {[0, 1, 2, 3, 4, 5].map((j) => (
            <div key={j} className="h-32 animate-pulse rounded-2xl bg-zinc-50" />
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
        'max-w-full rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-sm ring-1 ring-zinc-950/[0.03] sm:p-7',
      )}
    >
      <header className="mb-5 border-b border-zinc-200/60 pb-5">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className={clsx(DesignTokens.typography.sectionTitle, 'text-zinc-900')}>
              Agenda da semana
            </h2>
            <p className={clsx(DesignTokens.typography.pageSubtitle, 'mt-2 max-w-xl text-zinc-500')}>
              {viewMode === 'week'
                ? hasFilters
                  ? 'Semana em ordem de data e horário. Filtros ativos abaixo da lista.'
                  : 'Todas as datas da semana, todos os status. Toque só nos horários em verde (livres) para agendar.'
                : 'Escolha o dia ou use “Todos” para a semana inteira sem filtros. Use “Só livres” na barra para ver só vagas livres em qualquer dia.'}
            </p>
          </div>
          <p className={clsx(DesignTokens.typography.bodySmall, 'mt-2 shrink-0 text-zinc-500 sm:mt-0')}>
            {viewMode === 'week' ? (
              hasFilters ? (
                <>
                  <span className="font-semibold text-zinc-700">{availableWeekFiltered}</span> livre
                  {availableWeekFiltered !== 1 ? 's' : ''} ·{' '}
                  <span className="tabular-nums">{totalWeekFiltered}</span> no total (filtros)
                </>
              ) : (
                <>
                  <span className="font-semibold text-zinc-700">{availableWeekFiltered}</span> livre
                  {availableWeekFiltered !== 1 ? 's' : ''} nesta semana
                </>
              )
            ) : hasFilters ? (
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

      <div className="mb-3">
        <p className={clsx(DesignTokens.typography.label, 'mb-2 text-zinc-500')}>Visualização</p>
        <div className="flex flex-wrap items-stretch gap-2">
          <button
            type="button"
            onClick={() => onTodosClick()}
            className={clsx(
              DesignTokens.projectTab.pill,
              '!h-11 min-h-[2.75rem] px-3.5',
              viewMode === 'week' ? DesignTokens.projectTab.pillActive : DesignTokens.projectTab.pillInactive,
            )}
            title="Mostra todas as datas da semana e remove filtros de unidade, tipo, busca e disponibilidade"
          >
            <LayoutList
              className={clsx('h-4 w-4 shrink-0', viewMode === 'week' ? 'text-white' : 'text-zinc-600')}
              strokeWidth={2}
            />
            <span className={clsx(viewMode === 'week' ? 'text-white' : 'text-zinc-900')}>Todos</span>
          </button>
        </div>
      </div>

      <p className={clsx(DesignTokens.typography.label, 'mb-2 text-zinc-500')}>Dia</p>
      <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
        {days.map((day, idx) => {
          const free = day.slots.filter((s) => s.status === 'available').length
          const isActive = viewMode === 'day' && idx === activeIndex
          const isEmptySchedule = day.slots.length === 0
          return (
            <button
              key={day.date}
              type="button"
              onClick={() => {
                onViewModeChange('day')
                setActiveIndex(idx)
              }}
              className={clsx(
                dayPillClass(isActive),
                isEmptySchedule && viewMode === 'day' && !isActive && 'opacity-80',
              )}
            >
              <span
                className={clsx(
                  'text-[0.7rem] font-semibold uppercase leading-snug tracking-wide sm:text-xs',
                  isActive ? 'text-white/95' : 'text-zinc-600',
                )}
              >
                {SHORT_DOW[day.dayOfWeek] ?? day.dayLabel.slice(0, 3)}
              </span>
              <span
                className={clsx(
                  'tabular-nums text-[0.75rem] font-semibold leading-snug sm:text-sm',
                  isActive ? 'text-white' : 'text-zinc-800',
                )}
              >
                {formatColumnDate(day.date)}
              </span>
              <span
                className={clsx(
                  'max-w-full px-0.5 text-center text-[0.65rem] font-medium leading-normal sm:text-[0.7rem]',
                  isActive ? 'text-white/90' : 'text-zinc-500',
                )}
              >
                {isEmptySchedule ? '—' : `${free} livre${free !== 1 ? 's' : ''}`}
              </span>
            </button>
          )
        })}
      </div>

      <div className="mt-5 rounded-xl border border-zinc-200/80 bg-zinc-50/40 px-4 py-3 shadow-sm">
        <p className={clsx(DesignTokens.typography.mainHeaderSubtitle, 'text-zinc-500')}>
          {viewMode === 'week' ? 'Visão atual' : 'Dia selecionado'}
        </p>
        {viewMode === 'week' ? (
          <p className={clsx(DesignTokens.typography.sectionTitle, 'mt-1 !text-lg text-zinc-900')}>
            Semana completa
          </p>
        ) : (
          <>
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
          </>
        )}
        {viewMode === 'week' && (
          <p className={clsx(DesignTokens.typography.bodySmall, 'mt-2 text-zinc-500')}>
            {totalWeekFiltered} horário{totalWeekFiltered !== 1 ? 's' : ''} listado
            {hasFilters ? ' com os filtros ativos' : ''}. Disponível = verde; indisponível ou ocupado = vermelho.
          </p>
        )}
      </div>

      <div className="mt-5">
        {viewMode === 'week' ? (
          displayWeekSlots.length === 0 ? (
            <div
              className={clsx(
                DesignTokens.projectOverview.emptyScope,
                'rounded-xl border border-dashed border-zinc-200 bg-zinc-50/60 py-10 text-center',
              )}
            >
              <p className={clsx(DesignTokens.typography.body, 'text-zinc-500')}>
                {availabilityFilter === 'available'
                  ? 'Nenhuma vaga livre na semana com os filtros atuais.'
                  : availabilityFilter === 'unavailable'
                    ? 'Não há horários indisponíveis na semana com os filtros atuais.'
                    : 'Nenhum horário corresponde aos filtros ou à busca.'}
              </p>
            </div>
          ) : (
            <div className="space-y-8">
              {weekSlotsByDate.map(([dateStr, slots]) => (
                <div key={dateStr}>
                  <div className="sticky top-0 z-[1] -mx-1 mb-3 border-b border-zinc-200/80 bg-white/95 px-1 py-2 backdrop-blur-sm">
                    <h3 className="text-sm font-semibold capitalize text-zinc-900">
                      {formatDayHeading(dateStr)}
                    </h3>
                    <p className="text-xs text-zinc-500">{slots.length} horário{slots.length !== 1 ? 's' : ''}</p>
                  </div>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {slots.map((slot) => (
                      <SlotCard
                        key={`${slot.date}-${slot.startTime}-${slot.location}`}
                        slot={slot}
                        onClick={() => onSlotClick(slot)}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )
        ) : activeDay!.slots.length === 0 ? (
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
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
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
