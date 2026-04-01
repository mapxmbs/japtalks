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

async function handleResponse<T>(res: Response): Promise<T> {
  const json = await res.json()
  if (!res.ok) {
    throw { status: res.status, ...json }
  }
  return json.data ?? json
}

export interface SlotData {
  startTime: string
  endTime: string
  serviceType: 'fisioterapia' | 'relaxamento'
  location: 'DJALMA' | 'MATRIZ'
  durationMinutes: number
  date: string
  dayOfWeek: number
  status: 'available' | 'booked' | 'booked_by_user' | 'unavailable'
  booking?: {
    id: string
    userName: string
    userId: string
  }
}

export interface DayData {
  date: string
  dayOfWeek: number
  dayLabel: string
  slots: SlotData[]
}

export interface WeekSlotsResponse {
  weekStart: string
  weekEnd: string
  days: DayData[]
}

export interface BookingData {
  id: string
  date: string
  startTime: string
  endTime: string
  serviceType: string
  location: string
  durationMinutes: number
  status: string
  createdAt: string
}

export const wellnessApi = {
  async getSlots(week: string): Promise<WeekSlotsResponse> {
    const res = await fetch(`${API_BASE_URL}/wellness/slots?week=${week}`, {
      headers: getAuthHeaders(),
    })
    return handleResponse(res)
  },

  async getMyBookings(): Promise<BookingData[]> {
    const res = await fetch(`${API_BASE_URL}/wellness/my-bookings`, {
      headers: getAuthHeaders(),
    })
    return handleResponse(res)
  },

  async createBooking(date: string, startTime: string, location: string): Promise<BookingData> {
    const res = await fetch(`${API_BASE_URL}/wellness/bookings`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ date, startTime, location }),
    })
    return handleResponse(res)
  },

  async cancelBooking(bookingId: string): Promise<BookingData> {
    const res = await fetch(`${API_BASE_URL}/wellness/bookings/${bookingId}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    })
    return handleResponse(res)
  },
}
