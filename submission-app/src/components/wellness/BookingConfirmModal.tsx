import React from 'react'
import { X, Calendar, Clock, MapPin, Sparkles } from 'lucide-react'
import type { SlotData } from '../../services/wellnessApi'

interface BookingConfirmModalProps {
  slot: SlotData
  loading: boolean
  onConfirm: () => void
  onCancel: () => void
}

const SERVICE_LABELS: Record<string, string> = {
  fisioterapia: 'Fisioterapia',
  relaxamento: 'Relaxamento',
}

function formatDateLabel(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  const date = new Date(y!, m! - 1, d)
  return date.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
}

export const BookingConfirmModal: React.FC<BookingConfirmModalProps> = ({
  slot,
  loading,
  onConfirm,
  onCancel,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="bg-gradient-to-r from-emerald-500 to-teal-500 px-6 py-5">
          <button
            onClick={onCancel}
            className="absolute top-4 right-4 p-1 rounded-full bg-white/20 hover:bg-white/30 transition-colors"
          >
            <X className="w-4 h-4 text-white" />
          </button>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Confirmar Agendamento</h2>
              <p className="text-sm text-white/80">Espaço Bem Estar</p>
            </div>
          </div>
        </div>

        <div className="px-6 py-5 space-y-4">
          <div className="bg-gray-50 rounded-xl p-4 space-y-3">
            <div className="flex items-center gap-3">
              <Calendar className="w-4 h-4 text-gray-500" />
              <span className="text-sm font-medium text-gray-800 capitalize">
                {formatDateLabel(slot.date)}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Clock className="w-4 h-4 text-gray-500" />
              <span className="text-sm text-gray-800">
                {slot.startTime} – {slot.endTime} ({slot.durationMinutes} min)
              </span>
            </div>
            <div className="flex items-center gap-3">
              <MapPin className="w-4 h-4 text-gray-500" />
              <span className="text-sm text-gray-800">Unidade {slot.location}</span>
            </div>
            <div className="flex items-center gap-3">
              <Sparkles className="w-4 h-4 text-gray-500" />
              <span className="text-sm font-medium text-gray-800">
                {SERVICE_LABELS[slot.serviceType] ?? slot.serviceType}
              </span>
            </div>
          </div>

          <p className="text-xs text-gray-500 leading-relaxed">
            Ao confirmar, o horário será reservado para você e um evento será criado no seu Google Calendar.
            Limite: 1 agendamento por semana.
          </p>
        </div>

        <div className="px-6 pb-5 flex gap-3">
          <button
            onClick={onCancel}
            disabled={loading}
            className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className="flex-1 px-4 py-2.5 rounded-xl bg-emerald-600 text-sm font-medium text-white hover:bg-emerald-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Agendando...
              </>
            ) : (
              'Confirmar'
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
