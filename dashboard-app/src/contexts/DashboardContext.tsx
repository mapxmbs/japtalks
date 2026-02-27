import React, { createContext, useContext, useState, useEffect, useRef, ReactNode } from 'react'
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

export const DashboardProvider: React.FC<DashboardProviderProps> = ({ children }) => {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([])
  const [quickActions, setQuickActions] = useState<QuickAction[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  // Sistema de diagnóstico
  const { logApiCall, logError } = useDiagnostics('DashboardContext')
  
  // Flag para prevenir múltiplas chamadas simultâneas
  const isRefreshingRef = useRef(false)
  const refreshTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  
  // Cache para dados do dashboard
  const dataCacheRef = useRef<{ stats: any; activity: any; timestamp: number } | null>(null);
  const DASHBOARD_CACHE_DURATION = 5 * 60 * 1000; // 5 minutos

  const refreshData = async () => {
    // Prevenir múltiplas chamadas simultâneas
    if (isRefreshingRef.current) {
      if (isDev) console.log('[DashboardContext] Refresh já em andamento, ignorando...');
      return;
    }
    
    const cached = dataCacheRef.current;
    if (cached && Date.now() - cached.timestamp < DASHBOARD_CACHE_DURATION) {
      if (isDev) console.log('[DashboardContext] Usando dados do cache');
      setStats(cached.stats);
      setRecentActivity(cached.activity);
      return;
    }
    
    isRefreshingRef.current = true;
    
    try {
      if (isDev) console.log('[DashboardContext] Iniciando refresh...');
      setIsLoading(true)
      setError(null)

      logApiCall('/dashboard/stats');
      logApiCall('/dashboard/activity');
      
      const [statsData, activityData] = await Promise.all([
        dashboardApi.getStats(),
        dashboardApi.getRecentActivity()
      ])

      setStats(statsData)
      setRecentActivity(activityData)
      
      // Salvar no cache
      dataCacheRef.current = {
        stats: statsData,
        activity: activityData,
        timestamp: Date.now()
      };

      // Definir ações rápidas baseadas no contexto
      setQuickActions([
        {
          id: 'approve-submissions',
          title: 'Aprovar Submissões',
          description: 'Visualizar e aprovar submissões pendentes',
          icon: 'CheckCircle',
          href: '/approval',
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
          href: '/forms',
          color: 'purple',
          permission: 'create_forms'
        },
        {
          id: 'user-management',
          title: 'Gerenciar Usuários',
          description: 'Administrar usuários e permissões',
          icon: 'Users',
          href: '/users',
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
      if (isDev) console.log('[DashboardContext] Refresh concluído');
    }
  }

  useEffect(() => {
    // Debounce para evitar múltiplas execuções
    if (refreshTimeoutRef.current) {
      clearTimeout(refreshTimeoutRef.current);
    }
    
    refreshTimeoutRef.current = setTimeout(() => {
      // Só executar se não estiver já executando
      if (!isRefreshingRef.current) {
        refreshData()
      }
    }, 300); // Debounce de 300ms (aumentado)
    
    // Cleanup
    return () => {
      if (refreshTimeoutRef.current) {
        clearTimeout(refreshTimeoutRef.current);
      }
    };
  }, [])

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

