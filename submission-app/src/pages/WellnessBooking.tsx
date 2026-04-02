import React, { useState, useEffect, useCallback, useMemo } from 'react'
import {
  Filter,
  LayoutList,
  CalendarRange,
  CheckCircle2,
  Ban,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import toast from 'react-hot-toast'
import clsx from 'clsx'
import { DesignTokens, PageToolbar } from '@japhub/shared'
import { useAuth } from '../contexts/AuthContext'
import { AppLayout } from '../components/layout/AppLayout'
import { icons } from '../config/icons'
import {
  WeeklyCalendar,
  type WellnessLocationFilter,
  type WellnessServiceFilter,
  type WellnessSlotSort,
  type WellnessAvailabilityFilter,
  type WellnessAgendaViewMode,
} from '../components/wellness/WeeklyCalendar'
import { BookingConfirmModal } from '../components/wellness/BookingConfirmModal'
import { MyBookingCard } from '../components/wellness/MyBookingCard'
import {
  wellnessApi,
  type SlotData,
  type WeekSlotsResponse,
  type BookingData,
  type DayData,
} from '../services/wellnessApi'

/**
 * Tipografia (DesignTokens) nesta página:
 * N1 — só no topbar (HubTopbar): título "Espaço Bem Estar"
 * N2 — sectionTitle / valueSmall: títulos de bloco e destaque de período
 * N3 — mainHeaderSubtitle / pageSubtitle: rótulos de seção em caixa alta / subtítulos
 * N4 — body, bodySmall, label: texto corrido e legendas
 */

/** Primeira semana ISO com datas a partir de 01/05/2026 (semana 18 — Seg 27/Abr a Dom 03/Mai) */
const MIN_BOOKING_WEEK = '2026-W18'

function getISOWeekString(date: Date): string {
  const d = new Date(date)
  const day = d.getDay() || 7
  d.setDate(d.getDate() + 4 - day)
  const yearStart = new Date(d.getFullYear(), 0, 1)
  const weekNum = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
  return `${d.getFullYear()}-W${String(weekNum).padStart(2, '0')}`
}

function mondayDateFromWeek(weekStr: string): Date {
  const match = weekStr.match(/^(\d{4})-W(\d{1,2})$/)
  if (!match) return new Date()
  const year = parseInt(match[1]!, 10)
  const week = parseInt(match[2]!, 10)
  const jan4 = new Date(year, 0, 4)
  const dayOfWeek = jan4.getDay() || 7
  const mondayW1 = new Date(jan4)
  mondayW1.setDate(jan4.getDate() - dayOfWeek + 1)
  const monday = new Date(mondayW1)
  monday.setDate(monday.getDate() + (week - 1) * 7)
  monday.setHours(0, 0, 0, 0)
  return monday
}

function shiftWeek(weekStr: string, delta: number): string {
  const mon = mondayDateFromWeek(weekStr)
  mon.setDate(mon.getDate() + delta * 7)
  return getISOWeekString(mon)
}

function formatWeekRange(weekStr: string): string {
  const mon = mondayDateFromWeek(weekStr)
  const fri = new Date(mon)
  fri.setDate(mon.getDate() + 4)
  const fmt = (d: Date) => d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
  return `${fmt(mon)} – ${fmt(fri)}`
}

/** Quarta-feira da semana ISO — para alinhar o seletor de mês ao mês “visível” na agenda */
function monthKeyFromWeek(weekStr: string): string {
  const mon = mondayDateFromWeek(weekStr)
  const wed = new Date(mon)
  wed.setDate(mon.getDate() + 2)
  return `${wed.getFullYear()}-${wed.getMonth()}`
}

function todayYyyyMmDd(): string {
  const t = new Date()
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`
}

function computeWeekStats(days: DayData[] | undefined, todayStr: string): { scheduled: number; attended: number } {
  if (!days?.length) return { scheduled: 0, attended: 0 }
  let scheduled = 0
  let attended = 0
  for (const day of days) {
    for (const s of day.slots) {
      if (s.status === 'booked' || s.status === 'booked_by_user') {
        scheduled += 1
        if (s.date < todayStr) attended += 1
      }
    }
  }
  return { scheduled, attended }
}

const DOW_LABELS: Record<number, string> = { 1: 'Segunda', 2: 'Terça', 3: 'Quarta', 4: 'Quinta', 5: 'Sexta' }

function fmtDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function ensureAllWeekdays(weekStr: string, apiDays: DayData[]): DayData[] {
  const monday = mondayDateFromWeek(weekStr)
  const result: DayData[] = []
  for (let i = 0; i < 5; i++) {
    const d = new Date(monday)
    d.setDate(d.getDate() + i)
    const dateStr = fmtDate(d)
    const existing = apiDays.find((day) => day.date === dateStr)
    if (existing) {
      result.push(existing)
    } else {
      const dow = d.getDay()
      result.push({ date: dateStr, dayOfWeek: dow, dayLabel: DOW_LABELS[dow] ?? `Dia ${dow}`, slots: [] })
    }
  }
  return result
}


/** Primeira semana ISO que cobre o mês (usa o dia 15 para ficar dentro do mês) */
function weekForCalendarMonth(year: number, monthIndex: number): string {
  const w = getISOWeekString(new Date(year, monthIndex, 15))
  return w < MIN_BOOKING_WEEK ? MIN_BOOKING_WEEK : w
}

const MONTH_SELECT_OPTIONS: { key: string; label: string }[] = (() => {
  const list: { key: string; label: string }[] = []
  const cursor = new Date(2026, 3, 1)
  const end = new Date(2028, 0, 1)
  while (cursor < end) {
    const key = `${cursor.getFullYear()}-${cursor.getMonth()}`
    const raw = cursor.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
    list.push({ key, label: raw.charAt(0).toUpperCase() + raw.slice(1) })
    cursor.setMonth(cursor.getMonth() + 1)
  }
  return list
})()

const filterPillClass = (active: boolean) =>
  clsx(
    DesignTokens.projectTab.pill,
    '!h-11 min-h-[2.75rem] shrink-0 px-3.5 text-sm font-medium',
    active ? DesignTokens.projectTab.pillActive : DesignTokens.projectTab.pillInactive,
  )

export const WellnessBooking: React.FC = () => {
  useAuth()
  const currentWeek = getISOWeekString(new Date())
  const initialWeek = currentWeek < MIN_BOOKING_WEEK ? MIN_BOOKING_WEEK : currentWeek
  const [selectedWeek, setSelectedWeek] = useState(initialWeek)
  const [weekData, setWeekData] = useState<WeekSlotsResponse | null>(null)
  const [myBookings, setMyBookings] = useState<BookingData[]>([])
  const [loading, setLoading] = useState(true)
  const [bookingLoading, setBookingLoading] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState<SlotData | null>(null)

  const [showFilters, setShowFilters] = useState(false)
  const [slotSearchQuery, setSlotSearchQuery] = useState('')
  const [locationFilter, setLocationFilter] = useState<WellnessLocationFilter>('all')
  const [serviceFilter, setServiceFilter] = useState<WellnessServiceFilter>('all')
  const sortOrder: WellnessSlotSort = 'asc'
  const [availabilityFilter, setAvailabilityFilter] = useState<WellnessAvailabilityFilter>('all')
  const [agendaView, setAgendaView] = useState<WellnessAgendaViewMode>('day')
  const [activeDayIndex, setActiveDayIndex] = useState(0)

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const [slots, bookings] = await Promise.all([
        wellnessApi.getSlots(selectedWeek),
        wellnessApi.getMyBookings(),
      ])
      setWeekData(slots)
      setMyBookings(bookings)
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao carregar agenda.')
    } finally {
      setLoading(false)
    }
  }, [selectedWeek])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  useEffect(() => {
    setAgendaView('day')
    setActiveDayIndex(0)
  }, [selectedWeek])

  const handleTodosClick = useCallback(() => {
    setSlotSearchQuery('')
    setLocationFilter('all')
    setServiceFilter('all')
    setAvailabilityFilter('all')
    setAgendaView('week')
  }, [])

  const hasActiveFilters =
    slotSearchQuery.trim() !== '' ||
    locationFilter !== 'all' ||
    serviceFilter !== 'all' ||
    availabilityFilter !== 'all'

  const clearAllFilters = useCallback(() => {
    setSlotSearchQuery('')
    setLocationFilter('all')
    setServiceFilter('all')
    setAvailabilityFilter('all')
    setAgendaView('day')
    setActiveDayIndex(0)
  }, [])

  const handleBook = async () => {
    if (!selectedSlot) return
    setBookingLoading(true)
    try {
      await wellnessApi.createBooking(selectedSlot.date, selectedSlot.startTime, selectedSlot.location)
      toast.success('Agendamento confirmado! Verifique seu Google Calendar.')
      setSelectedSlot(null)
      fetchData()
    } catch (err: any) {
      const msg =
        err?.message || err?.error === 'WEEKLY_LIMIT'
          ? 'Você já possui um agendamento nesta semana.'
          : err?.error === 'SLOT_TAKEN'
            ? 'Este horário já foi reservado.'
            : 'Erro ao agendar. Tente novamente.'
      toast.error(msg)
    } finally {
      setBookingLoading(false)
    }
  }

  const handleCancelBooking = async (bookingId: string) => {
    try {
      await wellnessApi.cancelBooking(bookingId)
      toast.success('Agendamento cancelado com sucesso.')
      fetchData()
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao cancelar agendamento.')
    }
  }

  const isPastWeek = selectedWeek < currentWeek && selectedWeek < MIN_BOOKING_WEEK

  const currentWeekBooking = myBookings.find((b) => {
    const bDate = b.date.includes('T') ? b.date.split('T')[0]! : b.date
    const bWeek = getISOWeekString(new Date(bDate + 'T12:00:00'))
    return bWeek === selectedWeek
  })

  const isTodosToolbarActive =
    agendaView === 'week' &&
    availabilityFilter === 'all' &&
    slotSearchQuery.trim() === '' &&
    locationFilter === 'all' &&
    serviceFilter === 'all'

  const fullWeekDays = useMemo(
    () => ensureAllWeekdays(selectedWeek, weekData?.days ?? []),
    [selectedWeek, weekData?.days],
  )

  const weekStats = useMemo(
    () => computeWeekStats(fullWeekDays, todayYyyyMmDd()),
    [fullWeekDays],
  )

  const monthSelectValue = monthKeyFromWeek(selectedWeek)

  return (
    <AppLayout
      headerTitle="Espaço Bem Estar"
      headerSubtitle="Reserve relaxamento ou fisioterapia; uma sessão por semana com confirmação no Google Calendar."
    >
      <div className="mx-auto w-full max-w-6xl space-y-6 pb-2">
        <div className="space-y-4">
          <PageToolbar
            customActions={
              <>
                <button
                  type="button"
                  onClick={handleTodosClick}
                  className={clsx(
                    DesignTokens.projectTab.pill,
                    '!h-11 min-h-[2.75rem] px-3.5',
                    isTodosToolbarActive
                      ? DesignTokens.projectTab.pillActive
                      : DesignTokens.projectTab.pillInactive,
                  )}
                  title="Semana completa; remove filtros de unidade, tipo, busca e disponibilidade"
                >
                  <LayoutList
                    className={clsx(
                      'h-4 w-4 shrink-0',
                      isTodosToolbarActive ? 'text-white' : 'text-zinc-600',
                    )}
                    strokeWidth={2}
                  />
                  <span
                    className={clsx(
                      'hidden truncate sm:inline',
                      isTodosToolbarActive ? 'text-white' : 'text-zinc-900',
                    )}
                  >
                    Todos
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (availabilityFilter === 'available') {
                      setAvailabilityFilter('all')
                    } else {
                      setAvailabilityFilter('available')
                      setAgendaView('week')
                    }
                  }}
                  className={clsx(
                    DesignTokens.projectTab.pill,
                    '!h-11 min-h-[2.75rem] px-3.5',
                    availabilityFilter === 'available'
                      ? DesignTokens.projectTab.pillActive
                      : DesignTokens.projectTab.pillInactive,
                  )}
                  title="Mostrar apenas vagas livres"
                >
                  <CheckCircle2
                    className={clsx(
                      'h-4 w-4 shrink-0',
                      availabilityFilter === 'available' ? 'text-white' : 'text-emerald-600',
                    )}
                    strokeWidth={2}
                  />
                  <span
                    className={clsx(
                      'hidden truncate sm:inline',
                      availabilityFilter === 'available' ? 'text-white' : 'text-zinc-900',
                    )}
                  >
                    Só livres
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (availabilityFilter === 'unavailable') {
                      setAvailabilityFilter('all')
                    } else {
                      setAvailabilityFilter('unavailable')
                      setAgendaView('week')
                    }
                  }}
                  className={clsx(
                    DesignTokens.projectTab.pill,
                    '!h-11 min-h-[2.75rem] px-3.5',
                    availabilityFilter === 'unavailable'
                      ? DesignTokens.projectTab.pillActive
                      : DesignTokens.projectTab.pillInactive,
                  )}
                  title="Mostrar apenas ocupados ou indisponíveis"
                >
                  <Ban
                    className={clsx(
                      'h-4 w-4 shrink-0',
                      availabilityFilter === 'unavailable' ? 'text-white' : 'text-red-600',
                    )}
                    strokeWidth={2}
                  />
                  <span
                    className={clsx(
                      'hidden truncate sm:inline',
                      availabilityFilter === 'unavailable' ? 'text-white' : 'text-zinc-900',
                    )}
                  >
                    Só indisponíveis
                  </span>
                </button>
              </>
            }
            rightActions={
              <>
                <button
                  type="button"
                  onClick={() => setShowFilters((v) => !v)}
                  className={clsx(
                    DesignTokens.projectTab.pill,
                    '!h-11 min-h-[2.75rem] px-3.5',
                    showFilters ? DesignTokens.projectTab.pillActive : DesignTokens.projectTab.pillInactive,
                  )}
                  title="Filtros"
                >
                  <Filter
                    className={clsx('h-4 w-4 shrink-0', showFilters ? 'text-white' : 'text-zinc-600')}
                    strokeWidth={2}
                  />
                  <span className={clsx('hidden sm:inline truncate', showFilters ? 'text-white' : 'text-zinc-900')}>
                    Filtro
                  </span>
                </button>

                <button
                  type="button"
                  onClick={clearAllFilters}
                  disabled={!hasActiveFilters}
                  className={clsx(
                    DesignTokens.projectTab.pill,
                    DesignTokens.projectTab.pillInactive,
                    '!h-11 min-h-[2.75rem] px-3.5 disabled:pointer-events-none disabled:opacity-40',
                  )}
                  title="Remove filtros de unidade, tipo, busca e disponibilidade; volta à visão por dia"
                >
                  <RotateCcw className="h-4 w-4 shrink-0 text-zinc-600" strokeWidth={2} />
                  <span className="hidden text-zinc-900 sm:inline">Limpar filtros</span>
                </button>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      const prev = shiftWeek(selectedWeek, -1)
                      if (prev >= MIN_BOOKING_WEEK) setSelectedWeek(prev)
                    }}
                    disabled={shiftWeek(selectedWeek, -1) < MIN_BOOKING_WEEK}
                    className="flex h-11 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 shadow-sm hover:bg-zinc-50 disabled:pointer-events-none disabled:opacity-40"
                    title="Semana anterior"
                    aria-label="Semana anterior"
                  >
                    <ChevronLeft className="h-4 w-4" strokeWidth={2} />
                  </button>

                  <div className="relative flex shrink-0 items-center">
                    <CalendarRange
                      className="pointer-events-none absolute left-2.5 top-1/2 z-[1] h-4 w-4 -translate-y-1/2 text-zinc-400"
                      strokeWidth={2}
                    />
                    <select
                      id="wellness-month-filter"
                      aria-label="Filtrar por mês"
                      className="h-11 min-h-[2.75rem] max-w-[11rem] cursor-pointer appearance-none rounded-lg border border-zinc-200 bg-white py-0 pl-9 pr-8 text-sm font-medium text-zinc-900 shadow-sm sm:max-w-[14rem]"
                      value={monthSelectValue}
                      onChange={(e) => {
                        const [y, m] = e.target.value.split('-').map(Number)
                        setSelectedWeek(weekForCalendarMonth(y!, m!))
                      }}
                    >
                      {MONTH_SELECT_OPTIONS.map((opt) => (
                        <option key={opt.key} value={opt.key}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedWeek(shiftWeek(selectedWeek, 1))}
                    className="flex h-11 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 shadow-sm hover:bg-zinc-50"
                    title="Próxima semana"
                    aria-label="Próxima semana"
                  >
                    <ChevronRight className="h-4 w-4" strokeWidth={2} />
                  </button>
                </div>
              </>
            }
            searchPlaceholder="Buscar horário…"
            searchValue={slotSearchQuery}
            onSearchChange={setSlotSearchQuery}
          />

          <div className="flex items-center justify-between rounded-lg bg-zinc-100/80 px-4 py-2">
            <p className="text-sm font-medium text-zinc-700">
              Semana: <span className="font-semibold text-zinc-900">{formatWeekRange(selectedWeek)}</span>
            </p>
            {selectedWeek !== initialWeek && (
              <button
                type="button"
                onClick={() => setSelectedWeek(initialWeek)}
                className="text-xs font-medium text-zinc-500 hover:text-zinc-800 underline underline-offset-2"
              >
                Ir para semana atual
              </button>
            )}
          </div>


          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <div className="rounded-xl border border-zinc-200 bg-white px-4 py-3.5 shadow-sm sm:px-5 sm:py-4">
              <p className="text-[0.65rem] font-semibold uppercase tracking-wide text-zinc-500">Agendadas</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-zinc-900 sm:text-3xl">{weekStats.scheduled}</p>
              <p className="mt-1 text-xs leading-snug text-zinc-400">Pessoas com vaga nesta semana</p>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-white px-4 py-3.5 shadow-sm sm:px-5 sm:py-4">
              <p className="text-[0.65rem] font-semibold uppercase tracking-wide text-zinc-500">Realizadas</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-zinc-900 sm:text-3xl">{weekStats.attended}</p>
              <p className="mt-1 text-xs leading-snug text-zinc-400">Agendamentos com data já passada (atendidas)</p>
            </div>
          </div>

          {showFilters && (
            <div className="animate-fade-in border-t border-zinc-200/80 pt-3">
              <p className={clsx(DesignTokens.typography.label, 'mb-2 text-zinc-500')}>Unidade</p>
              <div className="mb-4 flex flex-wrap gap-2">
                {(['all', 'DJALMA', 'MATRIZ'] as const).map((v) => {
                  const active = locationFilter === v
                  return (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setLocationFilter(v)}
                      className={filterPillClass(active)}
                    >
                      <span className={clsx(active ? 'text-white' : 'text-zinc-900')}>
                        {v === 'all' ? 'Todas' : v}
                      </span>
                    </button>
                  )
                })}
              </div>
              <p className={clsx(DesignTokens.typography.label, 'mb-2 text-zinc-500')}>Tipo</p>
              <div className="flex flex-wrap gap-2">
                {(['all', 'relaxamento', 'fisioterapia'] as const).map((v) => {
                  const active = serviceFilter === v
                  return (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setServiceFilter(v)}
                      className={filterPillClass(active)}
                    >
                      <span className={clsx(active ? 'text-white' : 'text-zinc-900')}>
                        {v === 'all' ? 'Todos' : v === 'relaxamento' ? 'Relaxamento' : 'Fisioterapia'}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        <div
          className={clsx(
            'rounded-2xl border border-zinc-200/90 bg-white px-4 py-4 shadow-sm sm:px-5 sm:py-5',
          )}
        >
          <p
            className={clsx(
              DesignTokens.typography.mainHeaderSubtitle,
              'text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-zinc-500',
            )}
          >
            Como funciona
          </p>
          <p
            className={clsx(
              DesignTokens.typography.body,
              'mt-3 leading-relaxed text-zinc-600',
            )}
          >
            Relaxamento ou fisioterapia.{' '}
            <strong className="font-semibold text-zinc-800">Uma sessão por semana</strong>.
            Confirmação no Google Calendar. Unidades DJALMA e MATRIZ.
          </p>
        </div>

        {currentWeekBooking && (
          <MyBookingCard booking={currentWeekBooking} onCancel={handleCancelBooking} />
        )}

        {isPastWeek ? (
          <div className={clsx(DesignTokens.card.base, DesignTokens.card.paddingLarge, 'text-center')}>
            <p className={DesignTokens.typography.bodySecondary}>
              Não é possível visualizar semanas passadas.
            </p>
          </div>
        ) : loading ? (
          <div className={clsx(DesignTokens.card.base, 'flex items-center justify-center bg-white py-16 sm:py-20')}>
            <div className="text-center">
              <img
                src={icons.logoJaphub}
                alt=""
                className="mx-auto mb-4 h-14 w-14 opacity-90 animate-spin"
                aria-hidden
              />
              <p className={clsx(DesignTokens.typography.bodySmall, 'font-medium text-zinc-700')}>
                Carregando...
              </p>
            </div>
          </div>
        ) : (
          <WeeklyCalendar
            weekKey={selectedWeek}
            days={fullWeekDays}
            searchQuery={slotSearchQuery}
            locationFilter={locationFilter}
            serviceFilter={serviceFilter}
            sortOrder={sortOrder}
            availabilityFilter={availabilityFilter}
            viewMode={agendaView}
            onViewModeChange={setAgendaView}
            activeDayIndex={activeDayIndex}
            onActiveDayIndexChange={setActiveDayIndex}
            onSlotClick={(slot) => {
              if (currentWeekBooking) {
                toast.error('Você já possui um agendamento nesta semana.')
                return
              }
              setSelectedSlot(slot)
            }}
          />
        )}
      </div>

      {selectedSlot && (
        <BookingConfirmModal
          slot={selectedSlot}
          loading={bookingLoading}
          onConfirm={handleBook}
          onCancel={() => setSelectedSlot(null)}
        />
      )}
    </AppLayout>
  )
}
