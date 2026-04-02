import React, { useState, useEffect, useCallback } from 'react'
import { ChevronLeft, ChevronRight, Heart, RefreshCw, CalendarClock } from 'lucide-react'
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
    d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
  return `${fmt(monday)} – ${fmt(friday)}`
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

  return (
    <AppLayout
      headerTitle="Espaço Bem Estar"
      headerSubtitle="Agende sua sessão de relaxamento ou fisioterapia"
    >
      <div className={clsx('max-w-5xl mx-auto', DesignTokens.spacing.section)}>
        {/* Descrição */}
        <div className={clsx(DesignTokens.card.base, 'border-0 bg-emerald-50 p-5')}>
          <div className="flex items-start gap-3">
            <div className={clsx(DesignTokens.projectOverview.statIconWrap, 'w-10 h-10 bg-emerald-100')}>
              <Heart className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <h2 className={DesignTokens.typography.pageSubtitle}>Agendamento Espaço Bem Estar</h2>
              <p className={clsx(DesignTokens.typography.bodySmall, 'mt-1 leading-relaxed')}>
                Reserve seu horário para sessões de relaxamento ou fisioterapia.
                Cada colaborador pode agendar <strong>1 sessão por semana</strong>.
                O evento será adicionado ao seu Google Calendar automaticamente.
              </p>
            </div>
          </div>
        </div>

        {/* Banner: agendamentos abrem em maio */}
        {bookingsOpenInFuture && (
          <div className={clsx(DesignTokens.card.base, 'border-0 bg-amber-50 p-4 flex items-start gap-3')}>
            <div className={clsx(DesignTokens.projectOverview.statIconWrap, 'bg-amber-100')}>
              <CalendarClock className="w-4 h-4 text-amber-600" />
            </div>
            <div>
              <p className={clsx(DesignTokens.typography.label, '!text-amber-800')}>Agendamentos disponíveis a partir de maio/2026</p>
              <p className={clsx(DesignTokens.typography.bodySmall, 'mt-0.5 leading-relaxed !text-amber-700')}>
                Você já pode visualizar os horários disponíveis, mas os agendamentos só serão confirmados para datas a partir de <strong>01/05/2026</strong>.
              </p>
            </div>
          </div>
        )}

        {/* Booking ativo */}
        {currentWeekBooking && <MyBookingCard booking={currentWeekBooking} onCancel={handleCancelBooking} />}

        {/* Navegação de semana */}
        <div className={clsx(DesignTokens.card.base, 'flex items-center justify-between px-4 py-3')}>
          <button
            onClick={() => setSelectedWeek(addWeeks(selectedWeek, -1))}
            disabled={addWeeks(selectedWeek, -1) < MIN_BOOKING_WEEK}
            className={clsx(DesignTokens.button.icon, 'disabled:opacity-30 disabled:cursor-not-allowed')}
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <div className="text-center">
            <p className={DesignTokens.typography.label}>{weekLabel(selectedWeek)}</p>
            <p className={DesignTokens.projectOverview.statLabel}>
              {selectedWeek === currentWeek ? 'Semana atual' : selectedWeek}
            </p>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => fetchData()}
              className={DesignTokens.button.icon}
              title="Atualizar"
            >
              <RefreshCw className={clsx('w-4 h-4', loading && 'animate-spin')} />
            </button>
            <button
              onClick={() => setSelectedWeek(addWeeks(selectedWeek, 1))}
              className={DesignTokens.button.icon}
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Grade semanal */}
        {isPastWeek ? (
          <div className={clsx(DesignTokens.card.base, 'text-center py-12')}>
            <p className={DesignTokens.typography.bodySmall}>Não é possível visualizar semanas passadas.</p>
          </div>
        ) : (
          <WeeklyCalendar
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

      {/* Modal de confirmação */}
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
