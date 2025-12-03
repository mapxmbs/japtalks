export interface DashboardStats {
  totalForms: number
  totalSubmissions: number
  pendingApprovals: number
  approvedToday: number
  rejectedToday: number
  totalUsers: number
  activeUsers: number
  formsCreatedThisMonth: number
  submissionsThisMonth: number
}

export interface QuickAction {
  id: string
  title: string
  description: string
  icon: string
  href: string
  color: string
  permission?: string
}

export interface RecentActivity {
  id: string
  type: 'submission' | 'approval' | 'rejection' | 'form_created' | 'user_created'
  title: string
  description: string
  user: {
    name: string
    email: string
    avatar?: string
  }
  timestamp: string
  metadata?: Record<string, any>
}

export interface ChartData {
  name: string
  value: number
  color?: string
  category?: string
}

export interface TimeSeriesData {
  date: string
  value: number
  label?: string
}

export interface FilterOptions {
  dateRange: {
    start: string
    end: string
  }
  status: string[]
  sector: string[]
  user: string[]
  form: string[]
}

export interface ExportOptions {
  format: 'excel' | 'pdf' | 'csv'
  includeCharts: boolean
  dateRange: {
    start: string
    end: string
  }
  filters: FilterOptions
}
