import React, { createContext, useContext, useState, useEffect, useRef, ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { DashboardStats, RecentActivity } from '../types/dashboard'
import { dashboardApi } from '../services/dashboardApi'
import { useDiagnostics } from '../hooks/useDiagnostics'

const isDev = import.meta.env.DEV

interface QuickAction {
  id: string
  title: string
  description: string
  icon: string
  href: string
  color: string
  permission?: string
}

interface DashboardContextType {
  stats: DashboardStats | null
  recentActivity: RecentActivity[]
  quickActions: QuickAction[]
  refreshData: () => Promise<void>
  isLoading: boolean
  error: string | null
}

const DashboardContext = createContext<DashboardContextType | undefined>(undefined)

interface DashboardProviderProps {
  children: ReactNode
}

const DASHBOARD_EXACT_ROUTES = ['/'];
const DASHBOARD_PREFIX_ROUTES = ['/stats/', '/reports'];

function isDashboardRoute(pathname: string): boolean {
  return (
    DASHBOARD_EXACT_ROUTES.includes(pathname) ||
    DASHBOARD_PREFIX_ROUTES.some(prefix => pathname.startsWith(prefix))
  );
}

export const DashboardProvider: React.FC<DashboardProviderProps> = ({ children }) => {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([])
  const [quickActions, setQuickActions] = useState<QuickAction[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const location = useLocation()
  
  // Sistema de diagnóstico
  const { logApiCall } = useDiagnostics('DashboardContext')
  
  // Flag para prevenir múltiplas chamadas simultâneas
  const isRefreshingRef = useRef(false)
  
  // Cache para dados do dashboard
  const dataCacheRef = useRef<{ stats: any; activity: any; timestamp: number } | null>(null);
  const DASHBOARD_CACHE_DURATION = 5 * 60 * 1000; // 5 minutos

  const refreshData = async () => {
    if (isRefreshingRef.current) return;
    
    const cached = dataCacheRef.current;
    if (cached && Date.now() - cached.timestamp < DASHBOARD_CACHE_DURATION) {
      setStats(cached.stats);
      setRecentActivity(cached.activity);
      return;
    }
    
    isRefreshingRef.current = true;
    
    try {
      setIsLoading(true)
      setError(null)

      logApiCall('/dashboard/stats');
      logApiCall('/dashboard/activity');
      
      // Carregar cada um independentemente para não bloquear se um falhar (ex: 403)
      const [statsResult, activityResult] = await Promise.allSettled([
        dashboardApi.getStats(),
        dashboardApi.getRecentActivity()
      ])

      const statsData = statsResult.status === 'fulfilled' ? statsResult.value : null;
      const activityData = activityResult.status === 'fulfilled' ? activityResult.value : [];

      setStats(statsData)
      setRecentActivity(activityData)
      
      dataCacheRef.current = {
        stats: statsData,
        activity: activityData,
        timestamp: Date.now()
      };

      setQuickActions([
        {
          id: 'approve-submissions',
          title: 'Aprovar Submissões',
          description: 'Visualizar e aprovar submissões pendentes',
          icon: 'CheckCircle',
          href: '/approvals',
          color: 'green',
          permission: 'approve_submissions'
        },
        {
          id: 'view-reports',
          title: 'Ver Relatórios',
          description: 'Acessar relatórios e estatísticas',
          icon: 'BarChart3',
          href: '/reports',
          color: 'blue',
          permission: 'view_reports'
        },
        {
          id: 'manage-forms',
          title: 'Gerenciar Formulários',
          description: 'Criar e editar formulários',
          icon: 'FileText',
          href: '/forms/manage',
          color: 'purple',
          permission: 'create_forms'
        },
        {
          id: 'user-management',
          title: 'Gerenciar Usuários',
          description: 'Administrar usuários e permissões',
          icon: 'Users',
          href: '/forms/manage',
          color: 'orange',
          permission: 'manage_users'
        }
      ])
    } catch (error) {
      if (isDev) console.error('[DashboardContext] Erro ao atualizar dados:', error)
      setError('Erro ao carregar dados do dashboard')
    } finally {
      setIsLoading(false)
      isRefreshingRef.current = false;
    }
  }

  // Só carrega stats/activity quando está em uma rota de dashboard
  useEffect(() => {
    if (isDashboardRoute(location.pathname)) {
      refreshData()
    }
  }, [location.pathname])

  const value: DashboardContextType = {
    stats,
    recentActivity,
    quickActions,
    refreshData,
    isLoading,
    error
  }

  return (
    <DashboardContext.Provider value={value}>
      {children}
    </DashboardContext.Provider>
  )
}

export const useDashboard = (): DashboardContextType => {
  const context = useContext(DashboardContext)
  if (context === undefined) {
    throw new Error('useDashboard deve ser usado dentro de um DashboardProvider')
  }
  return context
}

