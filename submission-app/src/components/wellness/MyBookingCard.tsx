import React from 'react'
import { Calendar, Clock, MapPin, Sparkles, CheckCircle } from 'lucide-react'
import type { BookingData } from '../../services/wellnessApi'

interface MyBookingCardProps {
  booking: BookingData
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

export const MyBookingCard: React.FC<MyBookingCardProps> = ({ booking }) => {
  return (
    <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl p-5 shadow-sm">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
          <CheckCircle className="w-5 h-5 text-blue-600" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-gray-900">Seu agendamento desta semana</h3>
          <p className="text-xs text-gray-500">Você já possui um horário reservado</p>
        </div>
      </div>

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
