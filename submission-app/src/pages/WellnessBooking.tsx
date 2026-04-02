import React, { useState, useEffect, useCallback } from 'react'
import { ChevronLeft, ChevronRight, Heart, RefreshCw, CalendarClock, CalendarDays } from 'lucide-react'
import toast from 'react-hot-toast'
import clsx from 'clsx'
import { DesignTokens } from '@japhub/shared'
import { useAuth } from '../contexts/AuthContext'
import { AppLayout } from '../components/layout/AppLayout'
import { WeeklyCalendar } from '../components/wellness/WeeklyCalendar'
import { BookingConfirmModal } from '../components/wellness/BookingConfirmModal'
import { MyBookingCard } from '../components/wellness/MyBookingCard'
import {
  wellnessApi,
  type SlotData,
  type WeekSlotsResponse,
  type BookingData,
} from '../services/wellnessApi'

/** Primeira semana ISO com datas a partir de 01/05/2026 (semana 18 — Seg 27/Abr a Dom 03/Mai) */
const MIN_BOOKING_WEEK = '2026-W18'
/** Data mínima para agendamento: 01 de maio de 2026 */
const MIN_BOOKING_DATE = new Date(2026, 4, 1)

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

export const WellnessBooking: React.FC = () => {
  useAuth()
  const currentWeek = getISOWeekString(new Date())
  const today = new Date()
  const bookingsOpenInFuture = today < MIN_BOOKING_DATE
  const initialWeek = currentWeek < MIN_BOOKING_WEEK ? MIN_BOOKING_WEEK : currentWeek
  const [selectedWeek, setSelectedWeek] = useState(initialWeek)
  const [weekData, setWeekData] = useState<WeekSlotsResponse | null>(null)
  const [myBookings, setMyBookings] = useState<BookingData[]>([])
  const [loading, setLoading] = useState(true)
  const [bookingLoading, setBookingLoading] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState<SlotData | null>(null)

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

  return (
    <AppLayout
      headerTitle="Espaço Bem Estar"
      headerSubtitle="Agende sua sessão de relaxamento ou fisioterapia"
    >
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 pb-2">
        {/* Hero — identidade JAPHub, texto claro */}
        <section
          className={clsx(
            'relative overflow-hidden rounded-2xl px-6 py-8 text-white shadow-card-strong sm:px-8 sm:py-10',
            'bg-japhub-gray-dark',
          )}
        >
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.07]"
            aria-hidden
            style={{
              backgroundImage: `radial-gradient(circle at 20% 80%, white 0%, transparent 45%), radial-gradient(circle at 80% 20%, white 0%, transparent 40%)`,
            }}
          />
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20">
                <Heart className="h-7 w-7 text-white" strokeWidth={1.75} />
              </div>
              <div>
                <p className={clsx(DesignTokens.typography.mainHeaderSubtitle, '!text-white/70')}>
                  Bem-estar Japurá
                </p>
                <h2 className={clsx(DesignTokens.typography.sectionTitle, '!mt-1 !text-white !text-2xl sm:!text-3xl')}>
                  Reserve seu horário com calma
                </h2>
                <p className={clsx(DesignTokens.typography.bodySmall, '!mt-3 max-w-xl !text-white/80')}>
                  Sessões de relaxamento ou fisioterapia. <strong className="font-semibold text-white">1 agendamento por semana</strong>.
                  Confirmação sincronizada com o Google Calendar.
                </p>
              </div>
            </div>
            <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/85 lg:justify-end">
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-white/80" />
                Unidades DJALMA e MATRIZ
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-white/80" />
                Horários na grade abaixo
              </li>
            </ul>
          </div>
        </section>

        {bookingsOpenInFuture && (
          <div
            role="status"
            className="flex gap-4 rounded-xl border-l-4 border-amber-400 bg-amber-50/90 px-4 py-3.5 shadow-sm"
          >
            <CalendarClock className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div>
              <p className={clsx(DesignTokens.typography.label, '!text-amber-900')}>
                Agendamentos liberados a partir de maio/2026
              </p>
              <p className={clsx(DesignTokens.typography.bodySmall, 'mt-1 !text-amber-800/90')}>
                Você pode ver os horários agora; a confirmação vale para datas a partir de{' '}
                <strong>01/05/2026</strong>.
              </p>
            </div>
          </div>
        )}

        {currentWeekBooking && (
          <MyBookingCard booking={currentWeekBooking} onCancel={handleCancelBooking} />
        )}

        {/* Navegação de semana — card branco, foco na data */}
        <section className={clsx(DesignTokens.card.containerLarge, '!shadow-dashboard-container')}>
          <div className="flex flex-col items-stretch gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-zinc-400" />
              <div>
                <p className={clsx(DesignTokens.projectOverview.eyebrow, '!text-zinc-500')}>Semana selecionada</p>
                <p className={clsx(DesignTokens.typography.pageTitle, '!mt-0.5 capitalize')}>
                  {weekLabel(selectedWeek)}
                </p>
                <p className={clsx(DesignTokens.typography.bodySmall, 'mt-0.5')}>
                  {selectedWeek === currentWeek ? 'Semana atual' : `Referência: ${selectedWeek}`}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-center gap-2 sm:justify-end">
              <button
                type="button"
                onClick={() => setSelectedWeek(addWeeks(selectedWeek, -1))}
                disabled={prevDisabled}
                className={clsx(DesignTokens.projectTab.iconBtn, 'disabled:pointer-events-none disabled:opacity-30')}
                aria-label="Semana anterior"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => fetchData()}
                className={clsx(DesignTokens.projectTab.iconBtn)}
                title="Atualizar agenda"
                aria-label="Atualizar agenda"
              >
                <RefreshCw className={clsx('h-4 w-4', loading && 'animate-spin')} />
              </button>
              <button
                type="button"
                onClick={() => setSelectedWeek(addWeeks(selectedWeek, 1))}
                className={clsx(DesignTokens.projectTab.iconBtn)}
                aria-label="Próxima semana"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>
        </section>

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
