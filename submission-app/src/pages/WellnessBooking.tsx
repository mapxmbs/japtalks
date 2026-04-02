import React, { useState, useEffect, useCallback } from 'react'
import { ChevronLeft, ChevronRight, RefreshCw, CalendarClock } from 'lucide-react'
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

/**
 * Tipografia (DesignTokens) nesta página:
 * N1 — só no topbar (HubTopbar): título "Espaço Bem Estar"
 * N2 — sectionTitle / valueSmall: títulos de bloco e destaque de período
 * N3 — mainHeaderSubtitle / pageSubtitle: rótulos de seção em caixa alta / subtítulos
 * N4 — body, bodySmall, label: texto corrido e legendas
 */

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
    <AppLayout headerTitle="Espaço Bem Estar" headerSubtitle="">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 pb-2 lg:flex-row lg:items-start lg:gap-10">
        {/* Coluna esquerda: regras + período (sem repetir título do header) */}
        <aside className="w-full shrink-0 space-y-5 lg:sticky lg:top-2 lg:w-72 xl:w-80">
          <div>
            <p className={clsx(DesignTokens.typography.mainHeaderSubtitle, 'text-zinc-500')}>
              Como funciona
            </p>
            <p className={clsx(DesignTokens.typography.bodySmall, 'mt-2 leading-relaxed')}>
              Relaxamento ou fisioterapia. <strong className="font-semibold text-zinc-800">Uma sessão por semana</strong>.
              Confirmação no Google Calendar. Unidades DJALMA e MATRIZ.
            </p>
          </div>

          {bookingsOpenInFuture && (
            <div
              role="status"
              className="rounded-xl border border-amber-200/80 bg-amber-50/90 px-4 py-3"
            >
              <div className="flex gap-3">
                <CalendarClock className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                <div>
                  <p className={clsx(DesignTokens.typography.sectionSubtitle, '!text-amber-900')}>
                    Abertura em maio/2026
                  </p>
                  <p className={clsx(DesignTokens.typography.bodySmall, 'mt-1 !text-amber-800/95')}>
                    Visualize horários; confirmações válidas a partir de <strong>01/05/2026</strong>.
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className={clsx(DesignTokens.card.base, DesignTokens.card.padding)}>
            <p className={clsx(DesignTokens.typography.mainHeaderSubtitle, 'text-zinc-500')}>
              Período
            </p>
            <p className={clsx(DesignTokens.typography.valueSmall, 'mt-3 capitalize leading-tight')}>
              {weekLabel(selectedWeek)}
            </p>
            <p className={clsx(DesignTokens.typography.bodySmall, 'mt-2')}>
              {selectedWeek === currentWeek ? 'Semana atual' : `Ref. ${selectedWeek}`}
            </p>
            <div className="mt-5 flex items-center justify-center gap-2 border-t border-zinc-100 pt-5">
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
        </aside>

        {/* Área principal: reserva + grade */}
        <div className="min-w-0 flex-1 space-y-6">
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
