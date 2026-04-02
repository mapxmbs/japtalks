import React, { useState, useEffect, useCallback } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Filter,
  Search,
  ArrowDownWideNarrow,
  ArrowUpWideNarrow,
} from 'lucide-react'
import toast from 'react-hot-toast'
import clsx from 'clsx'
import { DesignTokens } from '@japhub/shared'
import { useAuth } from '../contexts/AuthContext'
import { AppLayout } from '../components/layout/AppLayout'
import {
  WeeklyCalendar,
  type WellnessLocationFilter,
  type WellnessServiceFilter,
  type WellnessSlotSort,
} from '../components/wellness/WeeklyCalendar'
import { BookingConfirmModal } from '../components/wellness/BookingConfirmModal'
import { MyBookingCard } from '../components/wellness/MyBookingCard'
import {
  wellnessApi,
  type SlotData,
  type WeekSlotsResponse,
  type BookingData,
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

function addWeeks(weekStr: string, delta: number): string {
  const match = weekStr.match(/^(\d{4})-W(\d{1,2})$/)
  if (!match) return weekStr
  const year = parseInt(match[1]!, 10)
  const week = parseInt(match[2]!, 10)
  const jan4 = new Date(year, 0, 4)
  const dayOfWeek = jan4.getDay() || 7
  const mondayW1 = new Date(jan4)
  mondayW1.setDate(jan4.getDate() - dayOfWeek + 1)
  const target = new Date(mondayW1)
  target.setDate(target.getDate() + (week - 1 + delta) * 7)
  return getISOWeekString(target)
}

function weekLabel(weekStr: string): string {
  const match = weekStr.match(/^(\d{4})-W(\d{1,2})$/)
  if (!match) return weekStr
  const year = parseInt(match[1]!, 10)
  const week = parseInt(match[2]!, 10)
  const jan4 = new Date(year, 0, 4)
  const dayOfWeek = jan4.getDay() || 7
  const mondayW1 = new Date(jan4)
  mondayW1.setDate(jan4.getDate() - dayOfWeek + 1)
  const monday = new Date(mondayW1)
  monday.setDate(monday.getDate() + (week - 1) * 7)
  const friday = new Date(monday)
  friday.setDate(friday.getDate() + 4)
  const fmt = (d: Date) =>
    d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
  return `${fmt(monday)} – ${fmt(friday)} · ${year}`
}

const filterChip = (active: boolean) =>
  clsx(
    'rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors',
    active
      ? 'border-zinc-900 bg-zinc-900 text-white'
      : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:bg-zinc-50',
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
  const [sortOrder, setSortOrder] = useState<WellnessSlotSort>('asc')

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

  const prevDisabled = addWeeks(selectedWeek, -1) < MIN_BOOKING_WEEK

  const toggleSort = () => setSortOrder((o) => (o === 'asc' ? 'desc' : 'asc'))

  return (
    <AppLayout headerTitle="Espaço Bem Estar" headerSubtitle="">
      <div className="mx-auto w-full max-w-6xl space-y-6 pb-2">
        {/* Barra de ferramentas (padrão histórico / projeto): filtro, período, ordem, busca à direita */}
        <div className={clsx(DesignTokens.card.base, DesignTokens.card.padding, 'rounded-2xl border border-zinc-200/80 shadow-sm ring-1 ring-zinc-950/[0.03]')}>
          <div className={clsx(DesignTokens.projectTab.toolbarWrap, 'items-stretch pb-0 sm:items-center')}>
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowFilters((v) => !v)}
                className={clsx(
                  'inline-flex h-10 shrink-0 items-center gap-2 rounded-lg border px-3 text-sm font-medium transition-colors',
                  showFilters
                    ? 'border-zinc-900 bg-zinc-900 text-white'
                    : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50',
                )}
                title="Filtros"
              >
                <Filter className="h-4 w-4 shrink-0 opacity-90" strokeWidth={2} />
                <span>Filtro</span>
              </button>

              <div
                className={clsx(
                  DesignTokens.projectTab.viewSegment,
                  'flex min-w-0 max-w-full flex-1 items-stretch sm:flex-initial sm:max-w-none',
                )}
              >
                <button
                  type="button"
                  onClick={() => setSelectedWeek(addWeeks(selectedWeek, -1))}
                  disabled={prevDisabled}
                  className={clsx(DesignTokens.projectTab.viewSegmentBtn, DesignTokens.projectTab.viewSegmentBtnIdle, 'px-2 disabled:opacity-30')}
                  aria-label="Semana anterior"
                >
                  <ChevronLeft className="mx-auto h-5 w-5" />
                </button>
                <div
                  className="flex min-w-0 flex-1 flex-col items-center justify-center px-2 py-1 text-center sm:min-w-[11rem] sm:flex-none sm:px-3"
                  title="Período"
                >
                  <span className={clsx(DesignTokens.typography.label, 'text-[0.65rem] uppercase tracking-wide text-zinc-500')}>
                    Período
                  </span>
                  <span className="truncate text-xs font-semibold capitalize leading-tight text-zinc-900 sm:text-sm">
                    {weekLabel(selectedWeek)}
                  </span>
                  <span className="text-[0.65rem] text-zinc-400">{selectedWeek === currentWeek ? 'Semana atual' : `Ref. ${selectedWeek}`}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedWeek(addWeeks(selectedWeek, 1))}
                  className={clsx(DesignTokens.projectTab.viewSegmentBtn, DesignTokens.projectTab.viewSegmentBtnIdle, 'px-2')}
                  aria-label="Próxima semana"
                >
                  <ChevronRight className="mx-auto h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => fetchData()}
                  className={clsx(DesignTokens.projectTab.viewSegmentBtn, DesignTokens.projectTab.viewSegmentBtnIdle, 'border-l border-zinc-200/80 px-2')}
                  title="Atualizar agenda"
                  aria-label="Atualizar agenda"
                >
                  <RefreshCw className={clsx('mx-auto h-4 w-4', loading && 'animate-spin')} />
                </button>
              </div>

              <button
                type="button"
                onClick={toggleSort}
                className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 text-sm font-medium text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-zinc-50"
                title={sortOrder === 'asc' ? 'Horário: mais cedo primeiro' : 'Horário: mais tarde primeiro'}
              >
                {sortOrder === 'asc' ? (
                  <ArrowDownWideNarrow className="h-4 w-4 text-zinc-600" strokeWidth={2} />
                ) : (
                  <ArrowUpWideNarrow className="h-4 w-4 text-zinc-600" strokeWidth={2} />
                )}
                <span className="hidden sm:inline">Ordem</span>
              </button>
            </div>

            <div className={clsx(DesignTokens.projectTab.trailCluster, 'w-full border-t border-zinc-100 pt-3 sm:w-auto sm:border-l sm:border-t-0 sm:pt-0')}>
              <div className={clsx(DesignTokens.projectTab.searchWrap, 'w-full min-w-[12rem] flex-1 sm:w-52 sm:flex-initial')}>
                <input
                  type="search"
                  value={slotSearchQuery}
                  onChange={(e) => setSlotSearchQuery(e.target.value)}
                  placeholder="Buscar horário…"
                  className={clsx(DesignTokens.projectTab.toolbarSearchInput, '!pl-3 !pr-10')}
                  aria-label="Buscar na grade"
                />
                <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" strokeWidth={2} />
              </div>
            </div>
          </div>

          {showFilters && (
            <div className="mt-4 border-t border-zinc-100 pt-4 animate-fade-in">
              <p className={clsx(DesignTokens.typography.label, 'mb-2 text-zinc-500')}>Unidade</p>
              <div className="mb-4 flex flex-wrap gap-2">
                {(['all', 'DJALMA', 'MATRIZ'] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setLocationFilter(v)}
                    className={filterChip(locationFilter === v)}
                  >
                    {v === 'all' ? 'Todas' : v}
                  </button>
                ))}
              </div>
              <p className={clsx(DesignTokens.typography.label, 'mb-2 text-zinc-500')}>Tipo</p>
              <div className="flex flex-wrap gap-2">
                {(['all', 'relaxamento', 'fisioterapia'] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setServiceFilter(v)}
                    className={filterChip(serviceFilter === v)}
                  >
                    {v === 'all' ? 'Todos' : v === 'relaxamento' ? 'Relaxamento' : 'Fisioterapia'}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Como funciona — container em tons de cinza */}
        <div
          className={clsx(
            'rounded-2xl border border-zinc-200/80 bg-zinc-50/80 px-4 py-4 shadow-sm ring-1 ring-zinc-950/[0.02] sm:px-5 sm:py-5',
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
        ) : (
          <WeeklyCalendar
            weekKey={selectedWeek}
            days={weekData?.days ?? []}
            searchQuery={slotSearchQuery}
            locationFilter={locationFilter}
            serviceFilter={serviceFilter}
            sortOrder={sortOrder}
            onSlotClick={(slot) => {
              if (currentWeekBooking) {
                toast.error('Você já possui um agendamento nesta semana.')
                return
              }
              setSelectedSlot(slot)
            }}
            loading={loading}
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
