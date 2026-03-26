import React, { useState, useEffect, useCallback } from 'react'
import clsx from 'clsx'
import { DesignTokens } from '@japhub/shared'
import { useAuth } from '../contexts/AuthContext'
import { DashboardLayout } from '../components/layout/DashboardLayout'
import { PageHeader } from '../components/layout/PageHeader'
import { PageTransition } from '../components/ui'
import {
  Heart,
  Calendar,
  Clock,
  MapPin,
  Sparkles,
  User,
  Trash2,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  CheckCircle,
  XCircle,
} from 'lucide-react'
import toast from 'react-hot-toast'

const getApiBaseURL = (): string => {
  const envURL = import.meta.env.VITE_API_BASE_URL
  if (envURL) {
    return envURL.endsWith('/api') ? envURL : `${envURL.replace(/\/$/, '')}/api`
  }
  return 'http://localhost:3001/api'
}

const API_BASE_URL = getApiBaseURL()

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('japhub_token')
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
}

interface Booking {
  id: string
  date: string
  startTime: string
  endTime: string
  serviceType: string
  location: string
  durationMinutes: number
  status: string
  cancelledAt: string | null
  cancelledBy: string | null
  createdAt: string
  user: { id: string; name: string; email: string }
}

const SERVICE_LABELS: Record<string, string> = {
  fisioterapia: 'Fisioterapia',
  relaxamento: 'Relaxamento',
}

function getISOWeekString(date: Date): string {
  const d = new Date(date)
  const day = d.getDay() || 7
  d.setDate(d.getDate() + 4 - day)
  const yearStart = new Date(d.getFullYear(), 0, 1)
  const weekNum = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
  return `${d.getFullYear()}-W${String(weekNum).padStart(2, '0')}`
}

function weekToMonday(weekStr: string): string {
  const match = weekStr.match(/^(\d{4})-W(\d{1,2})$/)
  if (!match) return ''
  const year = parseInt(match[1]!, 10)
  const week = parseInt(match[2]!, 10)
  const jan4 = new Date(year, 0, 4)
  const dayOfWeek = jan4.getDay() || 7
  const mondayW1 = new Date(jan4)
  mondayW1.setDate(jan4.getDate() - dayOfWeek + 1)
  const monday = new Date(mondayW1)
  monday.setDate(monday.getDate() + (week - 1) * 7)
  const y = monday.getFullYear()
  const m = String(monday.getMonth() + 1).padStart(2, '0')
  const d = String(monday.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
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
  const fmt = (d: Date) => d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
  return `${fmt(monday)} – ${fmt(friday)}`
}

function formatDate(dateStr: string): string {
  const raw = dateStr.includes('T') ? dateStr.split('T')[0]! : dateStr
  const [y, m, d] = raw.split('-').map(Number)
  const date = new Date(y!, m! - 1, d!)
  return date.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' })
}

export const WellnessAdmin: React.FC = () => {
  const { user } = useAuth()
  const currentWeek = getISOWeekString(new Date())
  const [selectedWeek, setSelectedWeek] = useState(currentWeek)
  const [statusFilter, setStatusFilter] = useState<'all' | 'confirmed' | 'cancelled'>('all')
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [cancellingId, setCancellingId] = useState<string | null>(null)

  const fetchBookings = useCallback(async () => {
    setLoading(true)
    try {
      const weekStart = weekToMonday(selectedWeek)
      const params = new URLSearchParams()
      if (weekStart) params.set('weekStart', weekStart)
      if (statusFilter !== 'all') params.set('status', statusFilter)

      const res = await fetch(`${API_BASE_URL}/wellness/admin/bookings?${params}`, {
        headers: getAuthHeaders(),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.message || 'Erro ao buscar')
      setBookings(json.data ?? [])
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao carregar agendamentos.')
    } finally {
      setLoading(false)
    }
  }, [selectedWeek, statusFilter])

  useEffect(() => {
    fetchBookings()
  }, [fetchBookings])

  const handleCancel = async (bookingId: string) => {
    if (!confirm('Tem certeza que deseja cancelar este agendamento?')) return
    setCancellingId(bookingId)
    try {
      const res = await fetch(`${API_BASE_URL}/wellness/admin/bookings/${bookingId}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.message || 'Erro ao cancelar')
      toast.success('Agendamento cancelado com sucesso.')
      fetchBookings()
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao cancelar agendamento.')
    } finally {
      setCancellingId(null)
    }
  }

  const confirmedCount = bookings.filter((b) => b.status === 'confirmed').length
  const cancelledCount = bookings.filter((b) => b.status === 'cancelled').length

  const header = (
    <PageHeader
      variant="screen"
      title="Espaço Bem Estar"
      description="Gerenciar agendamentos de relaxamento e fisioterapia"
    />
  )

  return (
    <PageTransition>
    <DashboardLayout user={user} header={header}>
      <div className="space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-zinc-100 shadow-sm p-4 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-emerald-600" />
            </div>
            <div>
              <p className={DesignTokens.typography.value}>{confirmedCount}</p>
              <p className={DesignTokens.typography.label}>Confirmados</p>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-zinc-100 shadow-sm p-4 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-red-100 flex items-center justify-center">
              <XCircle className="w-6 h-6 text-red-500" />
            </div>
            <div>
              <p className={DesignTokens.typography.value}>{cancelledCount}</p>
              <p className={DesignTokens.typography.label}>Cancelados</p>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-zinc-100 shadow-sm p-4 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
              <Calendar className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className={DesignTokens.typography.value}>{bookings.length}</p>
              <p className={DesignTokens.typography.label}>Total na semana</p>
            </div>
          </div>
        </div>

        {/* Week nav + filters */}
        <div className="bg-white rounded-2xl border border-zinc-100 shadow-sm">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-b border-zinc-100">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setSelectedWeek(addWeeks(selectedWeek, -1))}
                className="p-1.5 rounded-lg hover:bg-zinc-100 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="text-center min-w-[160px]">
                <p
                  className={clsx(
                    DesignTokens.typography.label,
                    'font-bold !text-zinc-900'
                  )}
                >
                  {weekLabel(selectedWeek)}
                </p>
                <p className={DesignTokens.typography.bodySmall}>
                  {selectedWeek === currentWeek ? 'Semana atual' : selectedWeek}
                </p>
              </div>
              <button
                onClick={() => setSelectedWeek(addWeeks(selectedWeek, 1))}
                className="p-1.5 rounded-lg hover:bg-zinc-100 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                onClick={fetchBookings}
                className="p-1.5 rounded-lg hover:bg-zinc-100 transition-colors ml-2"
                title="Atualizar"
              >
                <RefreshCw
                  className={clsx(
                    DesignTokens.typography.bodySmall,
                    'w-4 h-4',
                    loading && 'animate-spin'
                  )}
                />
              </button>
            </div>

            <div className="flex gap-1 bg-zinc-100 rounded-lg p-0.5">
              {(['all', 'confirmed', 'cancelled'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setStatusFilter(f)}
                  className={clsx(
                    'px-3 py-1.5 rounded-md transition-colors',
                    statusFilter === f
                      ? clsx(
                          DesignTokens.typography.label,
                          'bg-white shadow-sm !text-zinc-900'
                        )
                      : clsx(
                          DesignTokens.typography.bodySmall,
                          'hover:text-zinc-700'
                        )
                  )}
                >
                  {f === 'all' ? 'Todos' : f === 'confirmed' ? 'Confirmados' : 'Cancelados'}
                </button>
              ))}
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            {loading ? (
              <div className={clsx(DesignTokens.typography.bodySmall, 'p-8 text-center')}>
                <RefreshCw className="w-6 h-6 mx-auto mb-2 animate-spin" />
                <p className={DesignTokens.typography.bodySmall}>Carregando agendamentos...</p>
              </div>
            ) : bookings.length === 0 ? (
              <div className={clsx(DesignTokens.typography.bodySmall, 'p-8 text-center')}>
                <AlertCircle className="w-8 h-8 mx-auto mb-2 text-zinc-300" />
                <p className={DesignTokens.typography.label}>Nenhum agendamento encontrado</p>
                <p className={clsx(DesignTokens.typography.bodySmall, 'mt-1')}>
                  Nesta semana não há registros.
                </p>
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-zinc-100 text-left">
                    <th
                      className={clsx(
                        DesignTokens.typography.label,
                        'uppercase tracking-wider font-semibold !text-zinc-600 px-4 py-3'
                      )}
                    >
                      Colaborador
                    </th>
                    <th
                      className={clsx(
                        DesignTokens.typography.label,
                        'uppercase tracking-wider font-semibold !text-zinc-600 px-4 py-3'
                      )}
                    >
                      Data
                    </th>
                    <th
                      className={clsx(
                        DesignTokens.typography.label,
                        'uppercase tracking-wider font-semibold !text-zinc-600 px-4 py-3'
                      )}
                    >
                      Horário
                    </th>
                    <th
                      className={clsx(
                        DesignTokens.typography.label,
                        'uppercase tracking-wider font-semibold !text-zinc-600 px-4 py-3'
                      )}
                    >
                      Tipo
                    </th>
                    <th
                      className={clsx(
                        DesignTokens.typography.label,
                        'uppercase tracking-wider font-semibold !text-zinc-600 px-4 py-3'
                      )}
                    >
                      Local
                    </th>
                    <th
                      className={clsx(
                        DesignTokens.typography.label,
                        'uppercase tracking-wider font-semibold !text-zinc-600 px-4 py-3'
                      )}
                    >
                      Status
                    </th>
                    <th
                      className={clsx(
                        DesignTokens.typography.label,
                        'uppercase tracking-wider font-semibold !text-zinc-600 px-4 py-3 text-right'
                      )}
                    >
                      Ações
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-50">
                  {bookings.map((b) => (
                    <tr key={b.id} className="hover:bg-zinc-50/50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div
                            className={clsx(
                              DesignTokens.typography.label,
                              'w-8 h-8 rounded-lg bg-zinc-100 flex items-center justify-center !font-semibold !text-zinc-600'
                            )}
                          >
                            {b.user.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p
                              className={clsx(
                                DesignTokens.typography.label,
                                '!text-zinc-900'
                              )}
                            >
                              {b.user.name}
                            </p>
                            <p className={DesignTokens.typography.bodySmall}>{b.user.email}</p>
                          </div>
                        </div>
                      </td>
                      <td
                        className={clsx(
                          DesignTokens.typography.label,
                          'px-4 py-3 capitalize'
                        )}
                      >
                        {formatDate(b.date)}
                      </td>
                      <td className={clsx(DesignTokens.typography.label, 'px-4 py-3')}>
                        {b.startTime} – {b.endTime}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={clsx(
                            DesignTokens.typography.label,
                            'inline-flex items-center gap-1'
                          )}
                        >
                          <Sparkles className="w-3 h-3" />
                          {SERVICE_LABELS[b.serviceType] ?? b.serviceType}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={clsx(
                            DesignTokens.typography.bodySmall,
                            'inline-flex items-center gap-1'
                          )}
                        >
                          <MapPin className="w-3 h-3" />
                          {b.location}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {b.status === 'confirmed' ? (
                          <span
                            className={clsx(
                              DesignTokens.typography.label,
                              'inline-flex items-center gap-1 !font-semibold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-md'
                            )}
                          >
                            <CheckCircle className="w-3 h-3" />
                            Confirmado
                          </span>
                        ) : (
                          <span
                            className={clsx(
                              DesignTokens.typography.label,
                              'inline-flex items-center gap-1 !font-semibold text-red-700 bg-red-50 px-2 py-1 rounded-md'
                            )}
                          >
                            <XCircle className="w-3 h-3" />
                            Cancelado
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {b.status === 'confirmed' && (
                          <button
                            onClick={() => handleCancel(b.id)}
                            disabled={cancellingId === b.id}
                            className={clsx(
                              DesignTokens.typography.label,
                              'inline-flex items-center gap-1 px-2.5 py-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50'
                            )}
                            title="Cancelar agendamento"
                          >
                            {cancellingId === b.id ? (
                              <span className="w-3.5 h-3.5 border-2 border-red-300 border-t-red-600 rounded-full animate-spin" />
                            ) : (
                              <Trash2 className="w-3.5 h-3.5" />
                            )}
                            Cancelar
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
    </PageTransition>
  )
}
