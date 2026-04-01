import React, { useState } from 'react'
import { Calendar, Clock, MapPin, Sparkles, CheckCircle, XCircle } from 'lucide-react'
import type { BookingData } from '../../services/wellnessApi'

interface MyBookingCardProps {
  booking: BookingData
  onCancel?: (bookingId: string) => Promise<void>
}

const SERVICE_LABELS: Record<string, string> = {
  fisioterapia: 'Fisioterapia',
  relaxamento: 'Relaxamento',
}

function formatDateLabel(dateStr: string): string {
  const raw = dateStr.includes('T') ? dateStr.split('T')[0]! : dateStr
  const [y, m, d] = raw.split('-').map(Number)
  const date = new Date(y!, m! - 1, d)
  return date.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
}

function isSessionInPast(booking: BookingData): boolean {
  const raw = booking.date.includes('T') ? booking.date.split('T')[0]! : booking.date
  const sessionDateTime = new Date(`${raw}T${booking.startTime}:00`)
  return new Date() >= sessionDateTime
}

export const MyBookingCard: React.FC<MyBookingCardProps> = ({ booking, onCancel }) => {
  const [cancelling, setCancelling] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const canCancel = onCancel && !isSessionInPast(booking)

  const handleCancel = async () => {
    if (!onCancel) return
    setCancelling(true)
    try {
      await onCancel(booking.id)
    } finally {
      setCancelling(false)
      setShowConfirm(false)
    }
  }

  return (
    <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl p-5 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
            <CheckCircle className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-gray-900">Seu agendamento desta semana</h3>
            <p className="text-xs text-gray-500">Você já possui um horário reservado</p>
          </div>
        </div>
        {canCancel && !showConfirm && (
          <button
            onClick={() => setShowConfirm(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          >
            <XCircle className="w-3.5 h-3.5" />
            Cancelar
          </button>
        )}
      </div>

      {showConfirm && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3 mb-4 flex items-center justify-between gap-3">
          <p className="text-xs text-red-700 font-medium">
            Tem certeza que deseja cancelar este agendamento?
          </p>
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={() => setShowConfirm(false)}
              disabled={cancelling}
              className="px-3 py-1.5 text-xs font-semibold text-gray-600 hover:bg-white rounded-lg transition-colors"
            >
              Não
            </button>
            <button
              onClick={handleCancel}
              disabled={cancelling}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors disabled:opacity-50"
            >
              {cancelling ? 'Cancelando...' : 'Sim, cancelar'}
            </button>
          </div>
        </div>
      )}

      <div className="bg-white/70 rounded-xl p-4 space-y-2.5">
        <div className="flex items-center gap-3">
          <Calendar className="w-4 h-4 text-blue-500" />
          <span className="text-sm font-medium text-gray-800 capitalize">
            {formatDateLabel(booking.date)}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <Clock className="w-4 h-4 text-blue-500" />
          <span className="text-sm text-gray-800">
            {booking.startTime} – {booking.endTime} ({booking.durationMinutes} min)
          </span>
        </div>
        <div className="flex items-center gap-3">
          <MapPin className="w-4 h-4 text-blue-500" />
          <span className="text-sm text-gray-800">Unidade {booking.location}</span>
        </div>
        <div className="flex items-center gap-3">
          <Sparkles className="w-4 h-4 text-blue-500" />
          <span className="text-sm font-medium text-gray-800">
            {SERVICE_LABELS[booking.serviceType] ?? booking.serviceType}
          </span>
        </div>
      </div>
    </div>
  )
}
