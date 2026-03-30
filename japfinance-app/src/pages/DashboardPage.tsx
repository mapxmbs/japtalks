import { Link, useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { DesignTokens, PageToolbar } from '@japhub/shared';
import { Wallet, Building2, TrendingUp, AlertTriangle, PlusCircle, FileText, ShieldCheck, CreditCard, Clock, Filter, Activity, BarChart3, Users } from 'lucide-react';
import { MetricCard } from '../components/ui/MetricCard';
import { MetricCardSkeleton } from '../components/ui/MetricCardSkeleton';

import { ChartSkeleton } from '../components/ui/ChartSkeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { Button } from '../components/ui/Button';
import { japFinanceApi } from '../services/japFinanceApi';
import { useEffect, useState, useMemo, useCallback } from 'react';
import { DashboardMetrics, PaymentRequest, PaymentRequestStatus, PaymentMethod } from '../services/types';
import { formatCurrencyBRL, formatPercent, createLocalDate } from '../utils/transformers';
import { getDisplayStatus } from '../utils/status';
import toast from 'react-hot-toast';
import { useModulePermissions } from '../contexts/ModulePermissionContext';
import { StatusBadge } from '../components/ui/StatusBadge';
import { PENDING_STATUSES, COMPLETED_STATUSES, REQUEST_LIMITS } from '../utils/constants';



import { PeriodOption, DateRange, getPeriodDates } from '../components/filters/DateRangeFilter';
import { DashboardFilters } from '../components/dashboard/DashboardFilters';
import { DashboardFilters as DashboardFiltersType, TimelineData } from '../services/types';
import { TimelineChart } from '../components/dashboard/TimelineChart';

const PERIOD_FILTERS = [
  { id: 'today', label: 'Hoje' },
  { id: 'last7days', label: '7 dias' },
  { id: 'last30days', label: '30 dias' },
  { id: 'thisMonth', label: 'Mês' },
  { id: 'lastMonth', label: 'Mês anterior' },
  { id: 'thisQuarter', label: 'Trimestre' },
  { id: 'thisYear', label: 'Ano' },
];

type AnalyticsView = 'timeline' | 'byStatus' | 'bySupplier' | 'byMethod' | 'comparison';

const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  PIX: 'PIX',
  BOLETO: 'Boleto',
  CARD: 'Cartão',
  TED: 'TED',
  TRANSFER: 'Transferência',
  TEF: 'TEF',
  ENCONTRO_DE_CONTAS: 'Encontro de contas',
  ARQUIVO_BANCARIO: 'Arquivo bancário',
  DINHEIRO: 'Dinheiro',
  DINHEIRO_LOGISTICA: 'Dinheiro (logística)',
  DEBITO_AUTOMATICO: 'Débito automático',
};

const STATUS_DISPLAY_LABELS: Record<string, string> = {
  DRAFT: 'Rascunho',
  SUBMITTED: 'Recebida',
  BUDGET_APPROVED: 'Orçamento aprovado',
  BUDGET_WARNING: 'Orçamento com alerta',
  BUDGET_REJECTED: 'Orçamento reprovado',
  COMPLIANCE_PENDING: 'Compliance pendente',
  COMPLIANCE_APPROVED: 'Compliance aprovado',
  COMPLIANCE_REJECTED: 'Compliance reprovado',
  AWAITING_SCHEDULING: 'Aguardando programação',
  SCHEDULED: 'Pagamento programado',
  PARTIALLY_PAID: 'Parcialmente pago',
  PAID: 'Pago',
  CLOSED: 'Encerrado',
  CANCELED: 'Cancelado',
};

const STATUS_BAR_COLORS: Record<string, string> = {
  PAID: 'bg-success-500',
  CLOSED: 'bg-success-400',
  SUBMITTED: 'bg-info-500',
  COMPLIANCE_PENDING: 'bg-warning-500',
  BUDGET_APPROVED: 'bg-success-300',
  BUDGET_WARNING: 'bg-warning-400',
  BUDGET_REJECTED: 'bg-error-500',
  COMPLIANCE_REJECTED: 'bg-error-400',
  AWAITING_SCHEDULING: 'bg-info-400',
  SCHEDULED: 'bg-info-300',
  PARTIALLY_PAID: 'bg-success-300',
  CANCELED: 'bg-zinc-400',
  DRAFT: 'bg-zinc-300',
};

const SUPPLIER_BAR_COLORS = [
  'bg-japhub-gray-dark',
  'bg-info-500',
  'bg-success-500',
  'bg-warning-500',
  'bg-error-400',
  'bg-info-400',
  'bg-success-400',
  'bg-warning-400',
];

const ANALYTICS_TABS: { id: AnalyticsView; label: string; icon: typeof Activity }[] = [
  { id: 'timeline', label: 'Timeline', icon: Activity },
  { id: 'byStatus', label: 'Por status', icon: BarChart3 },
  { id: 'bySupplier', label: 'Por fornecedor', icon: Users },
  { id: 'byMethod', label: 'Por método', icon: CreditCard },
  { id: 'comparison', label: 'Comparativo', icon: TrendingUp },
];

const dashboardContainerClass = `rounded-3xl ${DesignTokens.bg.primary} ${DesignTokens.card.padding} lg:${DesignTokens.card.paddingLarge} shadow-dashboard-container ${DesignTokens.animation.transition}`;

export const DashboardPage = () => {
  const navigate = useNavigate();
  const { canViewAllRequests, canCreateRequests, canApprove, canExecutePayments, canViewAllCostCenters, permissions, isLoading: isLoadingPermissions } = useModulePermissions();
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [previousMetrics, setPreviousMetrics] = useState<DashboardMetrics | null>(null);
  const [timelineData, setTimelineData] = useState<TimelineData | null>(null);
  const [isLoadingTimeline, setIsLoadingTimeline] = useState(false);
  const [activeView, setActiveView] = useState<AnalyticsView>('byStatus');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [myRequests, setMyRequests] = useState<PaymentRequest[]>([]);
  const [isLoadingRequests, setIsLoadingRequests] = useState(false);
  
  // Filtros temporais
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodOption>('last30days');
  const [dateRange, setDateRange] = useState<DateRange>(() => getPeriodDates('last30days'));
  
  // Filtros avançados
  const [advancedFilters, setAdvancedFilters] = useState<DashboardFiltersType>({});
  const [showFilters, setShowFilters] = useState(false);
  
  // Solicitações pendentes de ações
  const [compliancePendingRequests, setCompliancePendingRequests] = useState<PaymentRequest[]>([]);
  const [paymentPendingRequests, setPaymentPendingRequests] = useState<PaymentRequest[]>([]);
  const [isLoadingPendingActions, setIsLoadingPendingActions] = useState(false);
  const [showBudgetDetail, setShowBudgetDetail] = useState(false);
  const [showApprovalDetail, setShowApprovalDetail] = useState(false);

  // Memoizar cálculos de permissões para evitar re-renders desnecessários
  const canViewAll = useMemo(() => {
    return isLoadingPermissions ? false : canViewAllRequests();
  }, [isLoadingPermissions, canViewAllRequests]);

  const isRequesterOnly = useMemo(() => {
    return !isLoadingPermissions && canCreateRequests() && !canViewAll;
  }, [isLoadingPermissions, canCreateRequests, canViewAll]);

  const hasApprovePermission = useMemo(() => {
    return !isLoadingPermissions && canApprove();
  }, [isLoadingPermissions, canApprove]);

  const hasExecutePermission = useMemo(() => {
    return !isLoadingPermissions && canExecutePayments();
  }, [isLoadingPermissions, canExecutePayments]);

  // Memoizar métricas do usuário ANTES de qualquer return condicional
  // Isso garante que o hook seja sempre chamado na mesma ordem
  const userMetrics = useMemo(() => {
    if (!isRequesterOnly) return null;

    const pendingCount = myRequests.filter((r) => 
      PENDING_STATUSES.includes(r.status as any)
    ).length;

    const totalAmount = myRequests.reduce((sum, r) => sum + (r.amount || 0), 0);

    return { pendingCount, totalAmount };
  }, [isRequesterOnly, myRequests]);

  // Memoizar approvedCount ANTES de qualquer return condicional
  const approvedCount = useMemo(() => {
    if (!metrics?.totalsByStatus) return 0;
    return metrics.totalsByStatus
      .filter((item) => COMPLETED_STATUSES.includes(item.status as any))
      .reduce((acc, curr) => acc + curr.count, 0);
  }, [metrics?.totalsByStatus]);

  // Calcular valor total programado (soma de todas as solicitações)
  const totalProgrammedAmount = useMemo(() => {
    return metrics?.amounts.gross || 0;
  }, [metrics]);

  // Métricas financeiras
  const paidAmount = useMemo(() => {
    return metrics?.amounts.paid || 0;
  }, [metrics]);

  const paidFromStatus = useMemo(() => {
    return metrics?.amounts.paidFromStatus || 0;
  }, [metrics]);

  const paidFromInstallments = useMemo(() => {
    return metrics?.amounts.paidFromInstallments || 0;
  }, [metrics]);

  const pendingAmount = useMemo(() => {
    return metrics?.amounts.pending || 0;
  }, [metrics]);

  const inApprovalAmount = useMemo(() => {
    return metrics?.amounts.inApproval || 0;
  }, [metrics]);

  const submittedAmount = useMemo(() => {
    return metrics?.amounts.submitted || 0;
  }, [metrics]);

  const rejectedAmount = useMemo(() => {
    return metrics?.amounts.rejected || 0;
  }, [metrics]);

  const averageAmount = useMemo(() => {
    return metrics?.averageAmount || 0;
  }, [metrics]);

  const averageProcessingTime = useMemo(() => {
    return metrics?.averageProcessingTime || 0;
  }, [metrics]);

  const conversionRate = useMemo(() => {
    return metrics?.conversionRate || 0;
  }, [metrics]);

  const topSuppliers = useMemo(() => {
    return metrics?.topSuppliers || [];
  }, [metrics]);

  const totalsByStatus = useMemo(() => metrics?.totalsByStatus ?? [], [metrics]);
  const methodDistribution = useMemo(() => metrics?.paymentMethodDistribution ?? [], [metrics]);

  const maxStatusCount = useMemo(
    () => Math.max(...totalsByStatus.map((s) => s.count), 1),
    [totalsByStatus],
  );
  const maxSupplierAmount = useMemo(
    () => Math.max(...topSuppliers.map((s) => s.totalAmount), 1),
    [topSuppliers],
  );

  // Métricas de orçamento
  const budgetMetrics = useMemo(() => {
    return metrics?.budgetMetrics || {
      totalBudget: 0,
      usedBudget: 0,
      availableBudget: 0,
      utilizationRate: 0,
      warningsCount: 0,
      topCostCenters: []
    };
  }, [metrics]);

  // Previsão de caixa
  const cashFlowProjection = useMemo(() => {
    return metrics?.cashFlowProjection;
  }, [metrics]);


  // Nota: O valor pago por status não está disponível no backend atual
  // Por enquanto, removemos essa métrica ou a calculamos de forma aproximada
  // A métrica "Valor total pago" seria ideal, mas requer cálculo por status no backend

  // Função auxiliar para formatar data
  const formatDate = useCallback((date: Date): string => {
    return date.toISOString().split('T')[0];
  }, []);

  // Função para calcular período anterior (para comparação)
  const getPreviousPeriodDates = useCallback((currentRange: DateRange): DateRange | null => {
    if (!currentRange.startDate || !currentRange.endDate) return null;
    
    const start = new Date(currentRange.startDate);
    const end = new Date(currentRange.endDate);
    const diffTime = end.getTime() - start.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    const previousEnd = new Date(start);
    previousEnd.setDate(previousEnd.getDate() - 1);
    previousEnd.setHours(23, 59, 59, 999);
    
    const previousStart = new Date(previousEnd);
    previousStart.setDate(previousStart.getDate() - diffDays);
    previousStart.setHours(0, 0, 0, 0);
    
    return {
      startDate: formatDate(previousStart),
      endDate: formatDate(previousEnd),
    };
  }, [formatDate]);

  // Função para calcular variação percentual
  const calculateTrend = useCallback((current: number, previous: number | null): { value: string; tone: 'up' | 'down' | 'neutral' } | undefined => {
    if (previous === null || previous === 0) return undefined;
    const percentChange = ((current - previous) / previous) * 100;
    const absChange = Math.abs(percentChange);
    
    if (absChange < 0.1) {
      return { value: '0%', tone: 'neutral' };
    }
    
    const formatted = `${percentChange > 0 ? '+' : ''}${percentChange.toFixed(1)}%`;
    return {
      value: formatted,
      tone: percentChange > 0 ? 'up' : 'down',
    };
  }, []);

  // Carregar métricas do dashboard
  useEffect(() => {
    // Aguardar permissões carregarem antes de decidir o que carregar
    if (isLoadingPermissions) {
      return;
    }

    const fetchMetrics = async () => {
      try {
        setIsLoading(true);
        // Se for apenas solicitante, não carregar métricas gerais
        if (isRequesterOnly) {
          setMetrics({
            totalRequests: 0,
            amounts: { 
              gross: 0, 
              net: 0, 
              paid: 0,
              paidFromStatus: 0,
              paidFromInstallments: 0,
              pending: 0, 
              inApproval: 0, 
              submitted: 0, 
              rejected: 0 
            },
            totalsByStatus: [],
            totalsByType: [],
            overdueCount: 0,
            dueSoonCount: 0,
            averageAmount: 0,
            averageProcessingTime: 0,
            conversionRate: 0,
            topSuppliers: [],
          });
          setPreviousMetrics(null);
          setIsLoading(false);
          return;
        }
        
        // Carregar métricas do período atual
        const filters: DashboardFiltersType = {
          ...advancedFilters,
        };
        if (dateRange.startDate) filters.startDate = dateRange.startDate;
        if (dateRange.endDate) filters.endDate = dateRange.endDate;
        
        const [currentData, previousRange] = await Promise.all([
          japFinanceApi.getDashboardMetrics(filters),
          Promise.resolve(getPreviousPeriodDates(dateRange))
        ]);
        
        setMetrics(currentData);
        
        // Carregar métricas do período anterior para comparação
        if (previousRange) {
          try {
            const previousFilters: DashboardFiltersType = {
              ...advancedFilters,
            };
            if (previousRange.startDate) previousFilters.startDate = previousRange.startDate;
            if (previousRange.endDate) previousFilters.endDate = previousRange.endDate;
            const previousData = await japFinanceApi.getDashboardMetrics(previousFilters);
            setPreviousMetrics(previousData);
          } catch (error) {
            console.error('[DashboardPage] Erro ao carregar métricas anteriores:', error);
            setPreviousMetrics(null);
          }
        } else {
          setPreviousMetrics(null);
        }
        
        setLastUpdated(new Date());
      } catch (error: any) {
        console.error('[DashboardPage] Erro ao carregar métricas:', error);
        // Não mostrar erro se for 403 (sem permissão) ou 500 (erro do servidor)
        // Apenas logar e continuar sem métricas
        if (error?.response?.status !== 403 && error?.response?.status !== 500) {
          toast.error('Não foi possível carregar as métricas.');
        }
        // Definir métricas vazias para não quebrar a UI
        setMetrics({
          totalRequests: 0,
          amounts: { 
            gross: 0, 
            net: 0, 
            paid: 0,
            paidFromStatus: 0,
            paidFromInstallments: 0,
            pending: 0, 
            inApproval: 0, 
            submitted: 0, 
            rejected: 0 
          },
          totalsByStatus: [],
          totalsByType: [],
          overdueCount: 0,
          dueSoonCount: 0,
          averageAmount: 0,
          averageProcessingTime: 0,
          conversionRate: 0,
          topSuppliers: [],
        });
        setPreviousMetrics(null);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    };

    fetchMetrics();
  }, [isRequesterOnly, isLoadingPermissions, dateRange, advancedFilters, getPreviousPeriodDates]);

  // Carregar dados de timeline
  useEffect(() => {
    if (isLoadingPermissions || isRequesterOnly) {
      return;
    }

    const fetchTimeline = async () => {
      try {
        setIsLoadingTimeline(true);
        const filters: DashboardFiltersType = {
          ...advancedFilters,
        };
        if (dateRange.startDate) filters.startDate = dateRange.startDate;
        if (dateRange.endDate) filters.endDate = dateRange.endDate;
        
        const data = await japFinanceApi.getTimelineData(filters);
        setTimelineData(data);
      } catch (error: any) {
        console.error('[DashboardPage] Erro ao carregar dados de timeline:', error);
        setTimelineData(null);
      } finally {
        setIsLoadingTimeline(false);
      }
    };

    fetchTimeline();
  }, [isLoadingPermissions, isRequesterOnly, dateRange, advancedFilters]);

  // Estado para forçar refresh
  const [refreshKey, setRefreshKey] = useState(0);

  // Função para refresh manual
  const handleRefresh = useCallback(async () => {
    if (isRefreshing) return;
    
    setIsRefreshing(true);
    
    // Mostrar toast de loading
    const toastId = toast.loading('Atualizando dashboard...', { id: 'refresh' });
    
    try {
      // Se for apenas solicitante, não carregar métricas gerais
      if (isRequesterOnly) {
        setIsRefreshing(false);
        toast.dismiss(toastId);
        return;
      }
      
      // Carregar métricas do período atual
      const filters: DashboardFiltersType = {
        ...advancedFilters,
      };
      if (dateRange.startDate) filters.startDate = dateRange.startDate;
      if (dateRange.endDate) filters.endDate = dateRange.endDate;
      
      const [currentData, timelineResponse, previousRange] = await Promise.all([
        japFinanceApi.getDashboardMetrics(filters),
        japFinanceApi.getTimelineData(filters),
        Promise.resolve(getPreviousPeriodDates(dateRange))
      ]);
      
      setMetrics(currentData);
      setTimelineData(timelineResponse);
      
      // Carregar métricas do período anterior para comparação
      if (previousRange) {
        try {
          const previousFilters: DashboardFiltersType = {
            ...advancedFilters,
          };
          if (previousRange.startDate) previousFilters.startDate = previousRange.startDate;
          if (previousRange.endDate) previousFilters.endDate = previousRange.endDate;
          const previousData = await japFinanceApi.getDashboardMetrics(previousFilters);
          setPreviousMetrics(previousData);
        } catch (error) {
          console.error('[DashboardPage] Erro ao carregar métricas anteriores:', error);
          setPreviousMetrics(null);
        }
      } else {
        setPreviousMetrics(null);
      }
      
      setLastUpdated(new Date());
      toast.success('Dashboard atualizado com sucesso!', { id: toastId });
    } catch (error: any) {
      console.error('[DashboardPage] Erro ao atualizar métricas:', error);
      if (error?.response?.status !== 403 && error?.response?.status !== 500) {
        toast.error('Não foi possível atualizar as métricas.', { id: toastId });
      } else {
        toast.dismiss(toastId);
      }
    } finally {
      setIsRefreshing(false);
    }
  }, [isRequesterOnly, dateRange, advancedFilters, getPreviousPeriodDates, isRefreshing]);

  // Listener para atualizar dashboard quando pagamento é executado em outras páginas
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'payment-executed' && e.newValue) {
        // Pagamento foi executado, recarregar métricas
        if (!isRequesterOnly && !isLoadingPermissions) {
          handleRefresh();
        }
        // Limpar o evento
        localStorage.removeItem('payment-executed');
      }
    };

    const handlePaymentExecuted = () => {
      // Pagamento foi executado na mesma aba, recarregar métricas
      if (!isRequesterOnly && !isLoadingPermissions) {
        handleRefresh();
      }
      localStorage.removeItem('payment-executed');
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('payment-executed', handlePaymentExecuted);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('payment-executed', handlePaymentExecuted);
    };
  }, [isRequesterOnly, isLoadingPermissions, handleRefresh]);

  // Atualizar timestamp relativo a cada minuto
  useEffect(() => {
    if (!lastUpdated) return;
    
    const interval = setInterval(() => {
      // Forçar re-render para atualizar o texto relativo
      setRefreshKey(prev => prev + 1);
    }, 60000); // Atualizar a cada minuto
    
    return () => clearInterval(interval);
  }, [lastUpdated]);

  // Estado para forçar atualização do timestamp relativo
  const [relativeTimeKey, setRelativeTimeKey] = useState(0);

  // Função para formatar tempo relativo
  const formatRelativeTime = useCallback((date: Date | null): string => {
    if (!date) return 'Nunca atualizado';
    
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffSeconds = Math.floor(diffMs / 1000);
    const diffMinutes = Math.floor(diffSeconds / 60);
    const diffHours = Math.floor(diffMinutes / 60);
    
    if (diffSeconds < 10) return 'Agora mesmo';
    if (diffSeconds < 60) return `há ${diffSeconds} segundos`;
    if (diffMinutes < 60) return `há ${diffMinutes} ${diffMinutes === 1 ? 'minuto' : 'minutos'}`;
    if (diffHours < 24) return `há ${diffHours} ${diffHours === 1 ? 'hora' : 'horas'}`;
    
    return date.toLocaleTimeString('pt-BR', { 
      hour: '2-digit', 
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit'
    });
  }, []);

  // Atualizar timestamp relativo periodicamente
  useEffect(() => {
    if (!lastUpdated) return;
    
    const interval = setInterval(() => {
      setRelativeTimeKey(prev => prev + 1);
    }, 60000); // Atualizar a cada minuto
    
    return () => clearInterval(interval);
  }, [lastUpdated]);

  // Carregar solicitações do usuário se for apenas solicitante
  useEffect(() => {
    // Aguardar permissões carregarem
    if (isLoadingPermissions) {
      return;
    }

    if (isRequesterOnly && canCreateRequests()) {
      const fetchMyRequests = async () => {
        try {
          setIsLoadingRequests(true);
          const response = await japFinanceApi.listRequests({
            page: 1,
            limit: REQUEST_LIMITS.DASHBOARD_REQUESTS,
            status: PENDING_STATUSES as any,
          });
          setMyRequests(response.data || []);
        } catch (error: any) {
          console.error('[DashboardPage] Erro ao carregar minhas solicitações:', error);
        } finally {
          setIsLoadingRequests(false);
        }
      };
      fetchMyRequests();
    }
  }, [isRequesterOnly, isLoadingPermissions, canCreateRequests]);

  // Carregar solicitações pendentes de ações (compliance e pagamento)
  useEffect(() => {
    if (isLoadingPermissions) {
      return;
    }

    const fetchPendingActions = async () => {
      if (!hasApprovePermission && !hasExecutePermission) {
        return;
      }

      try {
        setIsLoadingPendingActions(true);
        
        const promises: Promise<any>[] = [];

        // Carregar solicitações pendentes de compliance
        if (hasApprovePermission) {
          promises.push(
            japFinanceApi.listRequests({
              page: 1,
              limit: 5,
              status: ['COMPLIANCE_PENDING'] as PaymentRequestStatus[],
            }).then(response => ({ type: 'compliance', data: response.data || [] }))
            .catch(error => {
              console.error('[DashboardPage] Erro ao carregar compliance pendentes:', error);
              return { type: 'compliance', data: [] };
            })
          );
        }

        // Carregar solicitações pendentes de pagamento
        if (hasExecutePermission) {
          promises.push(
            japFinanceApi.listRequests({
              page: 1,
              limit: 5,
              status: ['AWAITING_SCHEDULING', 'SCHEDULED'] as PaymentRequestStatus[],
            }).then(response => ({ type: 'payment', data: response.data || [] }))
            .catch(error => {
              console.error('[DashboardPage] Erro ao carregar pagamentos pendentes:', error);
              return { type: 'payment', data: [] };
            })
          );
        }

        const results = await Promise.all(promises);
        
        results.forEach((result) => {
          if (result.type === 'compliance') {
            setCompliancePendingRequests(result.data || []);
          } else if (result.type === 'payment') {
            setPaymentPendingRequests(result.data || []);
          }
        });
      } catch (error: any) {
        console.error('[DashboardPage] Erro ao carregar ações pendentes:', error);
        // Garantir que os arrays sejam vazios em caso de erro
        setCompliancePendingRequests([]);
        setPaymentPendingRequests([]);
      } finally {
        setIsLoadingPendingActions(false);
      }
    };

    fetchPendingActions();
  }, [isLoadingPermissions, hasApprovePermission, hasExecutePermission]);

  // Calcular urgência de uma solicitação
  const calculateUrgency = useCallback((request: PaymentRequest) => {
    // Não mostrar urgência para despesas de cartão
    if (request.paymentMethod === 'CARD') return null;
    
    // Não mostrar urgência se a solicitação já foi concluída (paga ou fechada)
    if (request.status === 'PAID' || request.status === 'CLOSED') return null;
    
    // Se tem parcelas e todas foram pagas, não mostrar urgência
    if (request.installments && request.installments.length > 0) {
      const unpaidInstallments = request.installments.filter(i => !i.paidAt);
      if (unpaidInstallments.length === 0) return null;
    }
    
    // Determinar data de vencimento para verificação
    let displayDate: string | null = null;
    
    if (request.installments && request.installments.length > 0) {
      const unpaidInstallments = request.installments.filter(i => !i.paidAt);
      if (unpaidInstallments.length > 0) {
        const nextInstallment = unpaidInstallments.sort((a, b) => {
          const dateA = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
          const dateB = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;
          return dateA - dateB;
        })[0];
        displayDate = nextInstallment.dueDate || null;
      }
    }
    
    if (!displayDate) {
      displayDate = request.dueDate || null;
    }
    
    if (!displayDate) return null;
    
    // Criar data local para evitar problemas de timezone
    const due = createLocalDate(displayDate);
    if (!due) return null;
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    due.setHours(0, 0, 0, 0);
    const diffDays = Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) {
      const label = request.paymentMethod === 'PIX' ? 'Fora do prazo' : 'Vencido';
      return { level: 'overdue', label, className: 'bg-zinc-100 text-japhub-text border-zinc-200' };
    }
    if (diffDays <= 3) return { level: 'urgent', label: 'Urgente', className: 'bg-zinc-100 text-japhub-text border-zinc-200' };
    return null;
  }, []);

  // Handlers para ações
  const handleCompliance = useCallback((request: PaymentRequest) => {
    navigate('/jappay/compliance');
  }, [navigate]);

  const handleSchedule = useCallback((request: PaymentRequest) => {
    navigate('/jappay/scheduling');
  }, [navigate]);

  // Aguardar permissões carregarem antes de renderizar
  if (isLoadingPermissions) {
    return (
      <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 6 }).map((_, index) => (
          <MetricCardSkeleton key={index} />
        ))}
      </div>
    );
  }

  // Dashboard simplificado para usuários que só podem criar solicitações
  if (isRequesterOnly) {
    const { pendingCount, totalAmount } = userMetrics || { pendingCount: 0, totalAmount: 0 };

    return (
      <div className="space-y-12">
        {/* Seção de Métricas do Usuário */}
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className={clsx(DesignTokens.typography.sectionTitle, DesignTokens.japhub.text.primary, 'mb-2')}>Minhas Solicitações</h2>
              <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.japhub.text.secondary)}>Acompanhe o status das suas solicitações de pagamento</p>
            </div>
            <Link to="/jappay/requests">
              <Button>
                <PlusCircle className="mr-2 h-4 w-4" />
                Nova Solicitação
              </Button>
            </Link>
          </div>
          <div className="grid gap-6 lg:grid-cols-3">
            <MetricCard
              title="Solicitações pendentes"
              value={pendingCount.toString()}
              caption="Aguardando aprovação ou processamento."
              icon={FileText}
              variant="warning"
            />
            <MetricCard
              title="Valor total pendente"
              value={formatCurrencyBRL(totalAmount)}
              caption="Somatório das suas solicitações em andamento."
              icon={TrendingUp}
              variant="info"
            />
            <MetricCard
              title="Total de solicitações"
              value={myRequests.length.toString()}
              caption="Todas as suas solicitações recentes."
              icon={Wallet}
              variant="neutral"
            />
          </div>
        </section>

        {/* Seção de Solicitações Recentes */}
        <section className="space-y-6">
          <div>
            <h2 className={clsx(DesignTokens.typography.sectionTitle, DesignTokens.japhub.text.primary, 'mb-2')}>Solicitações Recentes</h2>
            <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.japhub.text.secondary)}>Suas solicitações mais recentes em andamento</p>
          </div>
          {isLoadingRequests ? (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="rounded-xl border border-zinc-200 bg-japhub-gray-light animate-pulse p-6 h-24" />
              ))}
            </div>
          ) : myRequests.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="Nenhuma solicitação encontrada"
              description="Você ainda não possui solicitações cadastradas. Comece criando sua primeira solicitação de pagamento."
              action={{
                label: 'Criar Primeira Solicitação',
                onClick: () => navigate('/jappay/requests')
              }}
            />
          ) : (
            <div className="space-y-4">
              {myRequests.slice(0, REQUEST_LIMITS.DASHBOARD_REQUESTS).map((request) => {
                const urgency = calculateUrgency(request);
                const displayTitle = request.expenseType || request.itemCategory || 'Solicitação';
                return (
                <Link
                  key={request.id}
                  to={`/jappay/requests`}
                  className="rounded-xl border border-zinc-200 bg-white shadow-sm block p-6 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 rounded-xl"
                  aria-label={`Ver solicitação ${displayTitle} de ${formatCurrencyBRL(request.amount || 0)}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <p className="font-semibold text-lg text-japhub-text">{displayTitle}</p>
                          {urgency && (
                            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${urgency.className}`}>
                              {urgency.label}
                            </span>
                          )}
                        </div>
                      <p className="text-sm text-japhub-gray-medium">
                        {request.costCenter} • {formatCurrencyBRL(request.amount || 0)}
                      </p>
                    </div>
                    <StatusBadge value={getDisplayStatus(request)} />
                  </div>
                </Link>
                );
              })}
              {myRequests.length > REQUEST_LIMITS.DASHBOARD_REQUESTS && (
                <Link 
                  to="/jappay/requests" 
                  className="block text-center text-sm font-medium text-japhub-gray-medium transition-colors hover:text-japhub-text"
                >
                  Ver todas as solicitações →
                </Link>
              )}
            </div>
          )}
        </section>
      </div>
    );
  }

  if (isLoading || !metrics) {
    return (
      <div className="space-y-6 md:space-y-8 lg:space-y-12">
        <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <MetricCardSkeleton key={index} />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <ChartSkeleton />
          <ChartSkeleton />
        </div>
      </div>
    );
  }

  return (
    <main className="space-y-4 lg:space-y-5">
      {/* PageToolbar padrão pós-header */}
      {canViewAll && (
        <PageToolbar
          filters={PERIOD_FILTERS}
          activeFilter={selectedPeriod}
          onFilterChange={(id) => {
            const period = id as PeriodOption;
            setSelectedPeriod(period);
            setDateRange(getPeriodDates(period));
          }}
          onSearchChange={() => {}}
          rightActions={
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowFilters(!showFilters)}
                className={clsx(DesignTokens.projectTab.pill, showFilters ? DesignTokens.projectTab.pillActive : DesignTokens.projectTab.pillInactive)}
                title="Filtros avançados"
              >
                <Filter className={clsx('w-4 h-4 flex-shrink-0', showFilters ? 'text-white' : 'text-zinc-600')} strokeWidth={2} />
              </button>
              {hasApprovePermission && (
                <Link
                  to="/jappay/compliance"
                  className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}
                  title="Compliance"
                >
                  <ShieldCheck className="w-4 h-4 flex-shrink-0 text-zinc-600" strokeWidth={2} />
                  <span className="hidden sm:inline">Compliance</span>
                </Link>
              )}
              {hasExecutePermission && (
                <Link
                  to="/jappay/scheduling"
                  className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}
                  title="Programação"
                >
                  <CreditCard className="w-4 h-4 flex-shrink-0 text-zinc-600" strokeWidth={2} />
                  <span className="hidden sm:inline">Programação</span>
                </Link>
              )}
            </div>
          }
        />
      )}

      {/* Filtros avançados — colapsável */}
      {canViewAll && showFilters && (
        <DashboardFilters
          filters={advancedFilters}
          onFiltersChange={setAdvancedFilters}
          onClear={() => setAdvancedFilters({})}
          canViewAllCostCenters={canViewAllCostCenters()}
          departmentIds={permissions?.departmentIds || []}
          selectedPeriod={selectedPeriod}
          dateRange={dateRange}
          onPeriodChange={setSelectedPeriod}
          onDateRangeChange={setDateRange}
        />
      )}

      {/* Strip unificado de KPIs */}
      <section className={clsx(dashboardContainerClass, '!p-0')}>
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-zinc-100">
          <Link to="/jappay/requests" className="p-5 hover:bg-zinc-50/60 transition-colors rounded-l-3xl">
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2 h-2 rounded-full bg-blue-500 flex-shrink-0" />
              <span className={clsx(DesignTokens.typography.sectionSubtitle)}>Total solicitado</span>
            </div>
            <p className={clsx(DesignTokens.typography.value, 'tabular-nums tracking-tight')}>
              {formatCurrencyBRL(totalProgrammedAmount)}
            </p>
          </Link>
          <Link to="/jappay/accounts-paid" className="p-5 hover:bg-zinc-50/60 transition-colors">
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0" />
              <span className={clsx(DesignTokens.typography.sectionSubtitle)}>Valor pago</span>
            </div>
            <p className={clsx(DesignTokens.typography.value, 'tabular-nums tracking-tight')}>
              {formatCurrencyBRL(paidFromStatus + paidFromInstallments)}
            </p>
          </Link>
          <Link to="/jappay/accounts-payable" className="p-5 border-t lg:border-t-0 border-zinc-100 hover:bg-zinc-50/60 transition-colors">
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2 h-2 rounded-full bg-amber-500 flex-shrink-0" />
              <span className={clsx(DesignTokens.typography.sectionSubtitle)}>Aguardando</span>
            </div>
            <p className={clsx(DesignTokens.typography.value, 'tabular-nums tracking-tight')}>
              {formatCurrencyBRL(pendingAmount)}
            </p>
          </Link>
          <Link to="/jappay/accounts-payable?filter=overdue" className="p-5 border-t lg:border-t-0 border-zinc-100 hover:bg-zinc-50/60 transition-colors rounded-r-3xl">
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2 h-2 rounded-full bg-red-500 flex-shrink-0" />
              <span className={clsx(DesignTokens.typography.sectionSubtitle)}>Alertas</span>
            </div>
            <p className={clsx(DesignTokens.typography.value, 'tabular-nums tracking-tight')}>
              {metrics.overdueCount + metrics.dueSoonCount}
            </p>
          </Link>
        </div>
      </section>

      {/* Barras de progresso — Orçamento e Taxa */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {canViewAll && budgetMetrics ? (
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowBudgetDetail(!showBudgetDetail)}
              className={clsx(dashboardContainerClass, 'w-full text-left cursor-pointer hover:shadow-dashboard-card-hover')}
            >
              <div className="flex items-center justify-between mb-1">
                <p className={clsx(DesignTokens.typography.sectionSubtitle)}>Orçamento utilizado</p>
                <span className={clsx('text-[10px] font-medium px-1.5 py-0.5 rounded', showBudgetDetail ? 'bg-japhub-gray-dark text-white' : 'bg-zinc-100 text-zinc-500')}>
                  {formatPercent(budgetMetrics.utilizationRate ?? 0)}
                </span>
              </div>
              <p className={clsx(DesignTokens.typography.value, 'tabular-nums tracking-tight')}>
                {formatCurrencyBRL(budgetMetrics.usedBudget ?? 0)}{' '}
                <span className="text-xs font-normal text-zinc-400">/ {formatCurrencyBRL(budgetMetrics.totalBudget ?? 0)}</span>
              </p>
              <div className="mt-2 h-2.5 rounded-full bg-zinc-200 overflow-hidden">
                <div
                  className={clsx(
                    'h-full rounded-full transition-all duration-500',
                    (budgetMetrics.utilizationRate ?? 0) > 90 ? 'bg-error-500' :
                    (budgetMetrics.utilizationRate ?? 0) > 70 ? 'bg-warning-500' : 'bg-blue-500',
                  )}
                  style={{ width: `${Math.min(budgetMetrics.utilizationRate ?? 0, 100)}%` }}
                />
              </div>
            </button>

            {showBudgetDetail && (
              <div className={clsx(dashboardContainerClass, 'mt-1 !shadow-lg border border-zinc-200')}>
                <div className="divide-y divide-zinc-100">
                  <div className="flex items-center justify-between py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-500 flex-shrink-0" />
                      <span className={clsx(DesignTokens.typography.bodySmall, '!text-zinc-600')}>Orçamento total</span>
                    </div>
                    <span className={clsx(DesignTokens.typography.label, '!font-semibold !text-zinc-900 tabular-nums')}>{formatCurrencyBRL(budgetMetrics.totalBudget ?? 0)}</span>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-violet-500 flex-shrink-0" />
                      <span className={clsx(DesignTokens.typography.bodySmall, '!text-zinc-600')}>Utilizado</span>
                    </div>
                    <span className={clsx(DesignTokens.typography.label, '!font-semibold !text-zinc-900 tabular-nums')}>{formatCurrencyBRL(budgetMetrics.usedBudget ?? 0)}</span>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 flex-shrink-0" />
                      <span className={clsx(DesignTokens.typography.bodySmall, '!text-zinc-600')}>Disponível</span>
                    </div>
                    <span className={clsx(DesignTokens.typography.label, '!font-semibold !text-zinc-900 tabular-nums')}>{formatCurrencyBRL(budgetMetrics.availableBudget ?? 0)}</span>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 flex-shrink-0" />
                      <span className={clsx(DesignTokens.typography.bodySmall, '!text-zinc-600')}>Alertas</span>
                    </div>
                    <span className={clsx(DesignTokens.typography.label, '!font-semibold !text-zinc-900 tabular-nums')}>{budgetMetrics.warningsCount ?? 0}</span>
                  </div>
                </div>
                <Link
                  to="/cost-centers"
                  className={clsx('block text-center pt-2 mt-2 border-t border-zinc-100', DesignTokens.typography.bodySmall, 'font-medium !text-japhub-gray-medium hover:!text-japhub-gray-dark transition-colors')}
                >
                  Ver centros de custo →
                </Link>
              </div>
            )}
          </div>
        ) : null}

        <div className="relative">
          <button
            type="button"
            onClick={() => setShowApprovalDetail(!showApprovalDetail)}
            className={clsx(dashboardContainerClass, 'w-full text-left cursor-pointer hover:shadow-dashboard-card-hover')}
          >
            <div className="flex items-center justify-between mb-1">
              <p className={clsx(DesignTokens.typography.sectionSubtitle)}>Taxa de aprovação</p>
              <span className={clsx('text-[10px] font-medium px-1.5 py-0.5 rounded', showApprovalDetail ? 'bg-japhub-gray-dark text-white' : 'bg-zinc-100 text-zinc-500')}>
                {approvedCount}/{metrics.totalRequests}
              </span>
            </div>
            <p className={clsx(DesignTokens.typography.value, 'tabular-nums tracking-tight')}>
              {formatPercent(conversionRate)}
            </p>
            <div className="mt-2 h-2.5 rounded-full bg-zinc-200 overflow-hidden">
              <div
                className={clsx(
                  'h-full rounded-full transition-all duration-500',
                  conversionRate >= 80 ? 'bg-success-500' :
                  conversionRate >= 50 ? 'bg-warning-500' : 'bg-error-500',
                )}
                style={{ width: `${Math.min(conversionRate, 100)}%` }}
              />
            </div>
          </button>

          {showApprovalDetail && (
            <div className={clsx(dashboardContainerClass, 'mt-1 !shadow-lg border border-zinc-200')}>
              <div className="divide-y divide-zinc-100">
                <div className="flex items-center justify-between py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500 flex-shrink-0" />
                    <span className={clsx(DesignTokens.typography.bodySmall, '!text-zinc-600')}>Total de solicitações</span>
                  </div>
                  <span className={clsx(DesignTokens.typography.label, '!font-semibold !text-zinc-900 tabular-nums')}>{metrics.totalRequests}</span>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 flex-shrink-0" />
                    <span className={clsx(DesignTokens.typography.bodySmall, '!text-zinc-600')}>Aprovadas / concluídas</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={clsx(DesignTokens.typography.label, '!font-semibold !text-zinc-900 tabular-nums')}>{approvedCount}</span>
                    <span className={clsx('text-[10px] tabular-nums px-1 py-0.5 rounded bg-success-50 text-success-700 font-medium')}>{formatCurrencyBRL(paidFromStatus + paidFromInstallments)}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 flex-shrink-0" />
                    <span className={clsx(DesignTokens.typography.bodySmall, '!text-zinc-600')}>Em aprovação</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={clsx(DesignTokens.typography.label, '!font-semibold !text-zinc-900 tabular-nums')}>
                      {totalsByStatus.filter((s) => ['COMPLIANCE_PENDING', 'BUDGET_APPROVED', 'BUDGET_WARNING', 'SUBMITTED'].includes(s.status)).reduce((sum, s) => sum + s.count, 0)}
                    </span>
                    <span className={clsx('text-[10px] tabular-nums px-1 py-0.5 rounded bg-warning-50 text-warning-700 font-medium')}>{formatCurrencyBRL(inApprovalAmount + submittedAmount)}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 flex-shrink-0" />
                    <span className={clsx(DesignTokens.typography.bodySmall, '!text-zinc-600')}>Rejeitadas</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={clsx(DesignTokens.typography.label, '!font-semibold !text-zinc-900 tabular-nums')}>
                      {totalsByStatus.filter((s) => ['BUDGET_REJECTED', 'COMPLIANCE_REJECTED'].includes(s.status)).reduce((sum, s) => sum + s.count, 0)}
                    </span>
                    <span className={clsx('text-[10px] tabular-nums px-1 py-0.5 rounded bg-error-50 text-error-700 font-medium')}>{formatCurrencyBRL(rejectedAmount)}</span>
                  </div>
                </div>
              </div>
              <Link
                to="/jappay/requests"
                className={clsx('block text-center pt-2 mt-2 border-t border-zinc-100', DesignTokens.typography.bodySmall, 'font-medium !text-japhub-gray-medium hover:!text-japhub-gray-dark transition-colors')}
              >
                Ver solicitações →
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Performance / SLA */}
      {canViewAll && (
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className={dashboardContainerClass}>
            <div className="flex items-center gap-2 mb-1">
              <Clock className="w-3.5 h-3.5 text-japhub-gray-medium" strokeWidth={1.5} />
              <p className={clsx(DesignTokens.typography.sectionSubtitle)}>Tempo médio</p>
            </div>
            <p className={clsx(DesignTokens.typography.value, 'tabular-nums tracking-tight')}>
              {averageProcessingTime > 0 ? `${averageProcessingTime.toFixed(1)} dias` : '—'}
            </p>
            <p className={clsx('text-[10px] mt-0.5', DesignTokens.japhub.text.secondary)}>Da solicitação ao pagamento</p>
          </div>
          <div className={dashboardContainerClass}>
            <div className="flex items-center gap-2 mb-1">
              <Wallet className="w-3.5 h-3.5 text-japhub-gray-medium" strokeWidth={1.5} />
              <p className={clsx(DesignTokens.typography.sectionSubtitle)}>Ticket médio</p>
            </div>
            <p className={clsx(DesignTokens.typography.value, 'tabular-nums tracking-tight')}>
              {averageAmount > 0 ? formatCurrencyBRL(averageAmount) : '—'}
            </p>
            <p className={clsx('text-[10px] mt-0.5', DesignTokens.japhub.text.secondary)}>Valor médio por solicitação</p>
          </div>
          <div className={dashboardContainerClass}>
            <div className="flex items-center gap-2 mb-1">
              <FileText className="w-3.5 h-3.5 text-japhub-gray-medium" strokeWidth={1.5} />
              <p className={clsx(DesignTokens.typography.sectionSubtitle)}>Volume</p>
            </div>
            <p className={clsx(DesignTokens.typography.value, 'tabular-nums tracking-tight')}>
              {metrics.totalRequests}
            </p>
            <p className={clsx('text-[10px] mt-0.5', DesignTokens.japhub.text.secondary)}>Solicitações no período</p>
          </div>
        </section>
      )}

      {/* Previsão de Caixa + Orçamento — containers lado a lado */}
      {canViewAll && (cashFlowProjection || budgetMetrics) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {cashFlowProjection && (
            <section className={dashboardContainerClass}>
              <p className={clsx(DesignTokens.typography.sectionSubtitle, 'mb-1')}>Previsão de Caixa</p>
              <div className="divide-y divide-zinc-100">
                <div className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500 flex-shrink-0" />
                    <span className={clsx(DesignTokens.typography.bodySmall, '!text-zinc-600')}>A pagar em 7 dias</span>
                  </div>
                  <span className={clsx(DesignTokens.typography.label, '!font-semibold !text-zinc-900 tabular-nums')}>{formatCurrencyBRL(cashFlowProjection.next7Days)}</span>
                </div>
                <div className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500 flex-shrink-0" />
                    <span className={clsx(DesignTokens.typography.bodySmall, '!text-zinc-600')}>A pagar em 30 dias</span>
                  </div>
                  <span className={clsx(DesignTokens.typography.label, '!font-semibold !text-zinc-900 tabular-nums')}>{formatCurrencyBRL(cashFlowProjection.next30Days)}</span>
                </div>
                <div className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 flex-shrink-0" />
                    <span className={clsx(DesignTokens.typography.bodySmall, '!text-zinc-600')}>Valor vencido</span>
                  </div>
                  <span className={clsx(DesignTokens.typography.label, '!font-semibold !text-zinc-900 tabular-nums')}>{formatCurrencyBRL(cashFlowProjection.overdue)}</span>
                </div>
                <div className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 flex-shrink-0" />
                    <span className={clsx(DesignTokens.typography.bodySmall, '!text-zinc-600')}>Vencimento próximo</span>
                  </div>
                  <span className={clsx(DesignTokens.typography.label, '!font-semibold !text-zinc-900 tabular-nums')}>{formatCurrencyBRL(cashFlowProjection.dueSoon)}</span>
                </div>
              </div>
            </section>
          )}

          {budgetMetrics && (
            <section className={dashboardContainerClass}>
              <p className={clsx(DesignTokens.typography.sectionSubtitle, 'mb-1')}>Orçamento e Planejamento</p>
              <div className="divide-y divide-zinc-100">
                <div className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500 flex-shrink-0" />
                    <span className={clsx(DesignTokens.typography.bodySmall, '!text-zinc-600')}>Orçamento total</span>
                  </div>
                  <span className={clsx(DesignTokens.typography.label, '!font-semibold !text-zinc-900 tabular-nums')}>{formatCurrencyBRL(budgetMetrics?.totalBudget ?? 0)}</span>
                </div>
                <div className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-violet-500 flex-shrink-0" />
                    <span className={clsx(DesignTokens.typography.bodySmall, '!text-zinc-600')}>Orçamento utilizado</span>
                  </div>
                  <span className={clsx(DesignTokens.typography.label, '!font-semibold !text-zinc-900 tabular-nums')}>{formatCurrencyBRL(budgetMetrics?.usedBudget ?? 0)}</span>
                </div>
                <div className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 flex-shrink-0" />
                    <span className={clsx(DesignTokens.typography.bodySmall, '!text-zinc-600')}>Orçamento disponível</span>
                  </div>
                  <span className={clsx(DesignTokens.typography.label, '!font-semibold !text-zinc-900 tabular-nums')}>{formatCurrencyBRL(budgetMetrics?.availableBudget ?? 0)}</span>
                </div>
                <div className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 flex-shrink-0" />
                    <span className={clsx(DesignTokens.typography.bodySmall, '!text-zinc-600')}>Alertas de orçamento</span>
                  </div>
                  <span className={clsx(DesignTokens.typography.label, '!font-semibold !text-zinc-900 tabular-nums')}>{(budgetMetrics?.warningsCount ?? 0).toString()}</span>
                </div>
              </div>

              {budgetMetrics.topCostCenters && budgetMetrics.topCostCenters.length > 0 && (
                <>
                  <h3 className={clsx(DesignTokens.typography.label, '!text-zinc-500 mt-5 mb-1')}>Top Setores</h3>
                  <ul className="divide-y divide-zinc-100">
                    {budgetMetrics.topCostCenters.slice(0, 5).map((cc, index) => (
                      <li key={cc.costCenterCode} className="flex items-center justify-between gap-3 py-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className={clsx('text-xs font-bold w-5 text-center flex-shrink-0', DesignTokens.text.tertiary)}>{index + 1}</span>
                          <div className="min-w-0">
                            <p className={clsx(DesignTokens.typography.bodySmall, '!text-zinc-900 truncate')}>{cc.costCenterName}</p>
                          </div>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <p className={clsx(DesignTokens.typography.bodySmall, 'font-semibold !text-zinc-900 tabular-nums')}>{formatCurrencyBRL(cc.totalAmount)}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>
          )}
        </div>
      )}


      {/* Ações Pendentes + Top Fornecedores */}
      {canViewAll && (
        <div className="grid gap-3 grid-cols-1 lg:grid-cols-3">
          <section className={dashboardContainerClass}>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-japhub-gray-medium" strokeWidth={1.5} />
                <p className={clsx(DesignTokens.typography.sectionSubtitle)}>Compliance Pendente</p>
              </div>
                {compliancePendingRequests.length > 0 && (
                  <span className="rounded-full bg-japhub-gray-dark text-white text-[10px] font-bold min-w-[20px] h-5 flex items-center justify-center px-1.5">
                    {compliancePendingRequests.length}
                  </span>
                )}
              </div>
              {isLoadingPendingActions ? (
                <div className="space-y-2">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="animate-pulse bg-zinc-100 h-12 rounded-lg" />
                  ))}
                </div>
              ) : compliancePendingRequests.length === 0 ? (
                <div className="rounded-lg bg-zinc-50/80 py-4 text-center">
                  <p className={clsx(DesignTokens.typography.bodySmall, '!text-zinc-400')}>Nenhuma pendência de compliance.</p>
                </div>
              ) : (
                <>
                  <ul className="divide-y divide-zinc-100">
                    {compliancePendingRequests.slice(0, 3).map((request) => {
                      const urgency = calculateUrgency(request);
                      const displayTitle = request.expenseType || request.itemCategory || 'Solicitação';
                      return (
                        <li key={request.id}>
                          <Link
                            to="/jappay/compliance"
                            className="flex items-start justify-between gap-3 py-2.5 hover:bg-zinc-50/60 -mx-2 px-2 rounded-lg transition-colors"
                          >
                            <div className="flex-1 min-w-0">
                              <p className={clsx(DesignTokens.typography.bodySmall, '!text-zinc-900 truncate font-medium')}>{displayTitle}</p>
                              <p className={clsx('text-xs', DesignTokens.text.tertiary)}>
                                {formatCurrencyBRL(request.amount || 0)} · {request.costCenter}
                              </p>
                              {urgency && (
                                <span className="inline-block mt-0.5 text-[10px] font-medium px-1.5 py-0.5 rounded bg-zinc-100 text-japhub-gray-dark">
                                  {urgency.label}
                                </span>
                              )}
                            </div>
                            <StatusBadge value={getDisplayStatus(request)} size="sm" />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                  {compliancePendingRequests.length > 3 && (
                    <Link to="/jappay/compliance" className={clsx('block text-center pt-2 mt-1 border-t border-zinc-100', DesignTokens.typography.bodySmall, 'font-medium !text-japhub-gray-medium hover:!text-japhub-gray-dark transition-colors')}>
                      Ver todas ({compliancePendingRequests.length}) →
                    </Link>
                  )}
                </>
              )}
          </section>

          <section className={dashboardContainerClass}>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-japhub-gray-medium" strokeWidth={1.5} />
                <p className={clsx(DesignTokens.typography.sectionSubtitle)}>Pagamentos Pendentes</p>
              </div>
                {paymentPendingRequests.length > 0 && (
                  <span className="rounded-full bg-japhub-gray-dark text-white text-[10px] font-bold min-w-[20px] h-5 flex items-center justify-center px-1.5">
                    {paymentPendingRequests.length}
                  </span>
                )}
              </div>
              {isLoadingPendingActions ? (
                <div className="space-y-2">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="animate-pulse bg-zinc-100 h-12 rounded-lg" />
                  ))}
                </div>
              ) : paymentPendingRequests.length === 0 ? (
                <div className="rounded-lg bg-zinc-50/80 py-4 text-center">
                  <p className={clsx(DesignTokens.typography.bodySmall, '!text-zinc-400')}>Nenhum pagamento pendente.</p>
                </div>
              ) : (
                <>
                  <ul className="divide-y divide-zinc-100">
                    {paymentPendingRequests.slice(0, 3).map((request) => {
                      const urgency = calculateUrgency(request);
                      const displayTitle = request.expenseType || request.itemCategory || 'Solicitação';
                      return (
                        <li key={request.id}>
                          <Link
                            to="/jappay/scheduling"
                            className="flex items-start justify-between gap-3 py-2.5 hover:bg-zinc-50/60 -mx-2 px-2 rounded-lg transition-colors"
                          >
                            <div className="flex-1 min-w-0">
                              <p className={clsx(DesignTokens.typography.bodySmall, '!text-zinc-900 truncate font-medium')}>{displayTitle}</p>
                              <p className={clsx('text-xs', DesignTokens.text.tertiary)}>
                                {formatCurrencyBRL(request.amount || 0)} · {request.costCenter}
                              </p>
                              {urgency && (
                                <span className="inline-block mt-0.5 text-[10px] font-medium px-1.5 py-0.5 rounded bg-zinc-100 text-japhub-gray-dark">
                                  {urgency.label}
                                </span>
                              )}
                            </div>
                            <StatusBadge value={getDisplayStatus(request)} size="sm" />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                  {paymentPendingRequests.length > 3 && (
                    <Link to="/jappay/scheduling" className={clsx('block text-center pt-2 mt-1 border-t border-zinc-100', DesignTokens.typography.bodySmall, 'font-medium !text-japhub-gray-medium hover:!text-japhub-gray-dark transition-colors')}>
                      Ver todas ({paymentPendingRequests.length}) →
                    </Link>
                  )}
                </>
              )}
          </section>

          <section className={dashboardContainerClass}>
            <div className="flex items-center gap-2 mb-3">
              <Users className="w-4 h-4 text-japhub-gray-medium" strokeWidth={1.5} />
              <p className={clsx(DesignTokens.typography.sectionSubtitle)}>
                Top Fornecedores
              </p>
            </div>
            {topSuppliers.length === 0 ? (
              <div className="rounded-lg bg-zinc-50/80 py-4 text-center">
                <p className={clsx(DesignTokens.typography.bodySmall, '!text-zinc-400')}>Nenhum fornecedor no período.</p>
              </div>
            ) : (
              <ul className="divide-y divide-zinc-100">
                {topSuppliers.slice(0, 5).map((supplier, index) => (
                  <li key={supplier.supplierName} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="flex-shrink-0 w-5 h-5 rounded-md bg-japhub-gray-dark text-white text-[10px] font-bold flex items-center justify-center">
                        {index + 1}
                      </span>
                      <div className="min-w-0">
                        <p className={clsx(DesignTokens.typography.bodySmall, '!text-zinc-900 truncate')}>{supplier.supplierName}</p>
                        <p className={clsx('text-[10px]', DesignTokens.text.tertiary)}>{supplier.count} solicitações</p>
                      </div>
                    </div>
                    <p className={clsx(DesignTokens.typography.bodySmall, 'font-semibold !text-zinc-900 tabular-nums flex-shrink-0')}>{formatCurrencyBRL(supplier.totalAmount)}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* Análise JAPPay */}
      {canViewAll && (
        <section className={clsx(dashboardContainerClass, 'min-h-[420px]')}>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
            <h2 className={clsx(DesignTokens.typography.cardTitle, '!text-japhub-gray-dark')}>
              Análise JAPPay
            </h2>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mb-1">
              {ANALYTICS_TABS.map((tab) => {
                const TabIcon = tab.icon;
                const isActive = activeView === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveView(tab.id)}
                    className={clsx(
                      DesignTokens.projectTab.pill,
                      '!h-8 !text-xs !px-2.5',
                      isActive ? DesignTokens.projectTab.pillActive : DesignTokens.projectTab.pillInactive,
                    )}
                  >
                    <TabIcon className="w-3.5 h-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {activeView === 'timeline' && (
            isLoadingTimeline ? (
              <div className="animate-pulse">
                <div className="bg-zinc-100 rounded-lg" style={{ height: 320 }} />
              </div>
            ) : (
              <TimelineChart data={timelineData} isLoading={isLoadingTimeline} className="min-w-0" />
            )
          )}

          {activeView === 'byStatus' && (
            <div className="space-y-4">
              {totalsByStatus.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pb-4 border-b border-zinc-100">
                  <div className={clsx('rounded-lg px-3 py-2.5', DesignTokens.japhub.bg.light)}>
                    <p className={clsx('text-xs font-medium', DesignTokens.japhub.text.secondary)}>Total</p>
                    <p className="text-lg font-bold text-japhub-gray-dark tabular-nums">{metrics.totalRequests}</p>
                    <p className={clsx('text-[10px] tabular-nums mt-0.5', DesignTokens.japhub.text.secondary)}>{formatCurrencyBRL(totalProgrammedAmount)}</p>
                  </div>
                  <div className="rounded-lg px-3 py-2.5 bg-success-50">
                    <p className="text-xs font-medium text-success-700">Pagas</p>
                    <p className="text-lg font-bold text-success-700 tabular-nums">
                      {totalsByStatus.find((s) => s.status === 'PAID')?.count ?? 0}
                    </p>
                    <p className="text-[10px] tabular-nums mt-0.5 text-success-600">{formatCurrencyBRL(paidFromStatus + paidFromInstallments)}</p>
                  </div>
                  <div className="rounded-lg px-3 py-2.5 bg-warning-50">
                    <p className="text-xs font-medium text-warning-700">Em aprovação</p>
                    <p className="text-lg font-bold text-warning-700 tabular-nums">
                      {totalsByStatus
                        .filter((s) => ['COMPLIANCE_PENDING', 'BUDGET_APPROVED', 'BUDGET_WARNING'].includes(s.status))
                        .reduce((sum, s) => sum + s.count, 0)}
                    </p>
                    <p className="text-[10px] tabular-nums mt-0.5 text-warning-600">{formatCurrencyBRL(inApprovalAmount)}</p>
                  </div>
                  <div className="rounded-lg px-3 py-2.5 bg-error-50">
                    <p className="text-xs font-medium text-error-700">Vencidas</p>
                    <p className="text-lg font-bold text-error-700 tabular-nums">{metrics.overdueCount}</p>
                    <p className="text-[10px] tabular-nums mt-0.5 text-error-600">{formatCurrencyBRL(pendingAmount)}</p>
                  </div>
                </div>
              )}

              {totalsByStatus.length === 0 ? (
                <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium py-6 text-center')}>
                  Nenhum dado de status disponível.
                </p>
              ) : (
                <div className="space-y-3">
                  {totalsByStatus
                    .filter((s) => s.count > 0)
                    .sort((a, b) => b.count - a.count)
                    .map((item) => (
                      <div key={item.status}>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className={clsx(DesignTokens.typography.label, '!text-japhub-gray-dark')}>
                            {STATUS_DISPLAY_LABELS[item.status] || item.status}
                          </span>
                          <span className="text-sm font-bold text-japhub-gray-dark tabular-nums">
                            {item.count}
                          </span>
                        </div>
                        <div className="w-full h-5 bg-zinc-100 rounded-lg overflow-hidden">
                          <div
                            className={clsx('h-full rounded-lg transition-all duration-500', STATUS_BAR_COLORS[item.status] || 'bg-japhub-gray-dark')}
                            style={{ width: `${Math.max((item.count / maxStatusCount) * 100, 4)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}

          {activeView === 'bySupplier' && (
            <div className="space-y-4">
              {topSuppliers.length > 0 && (() => {
                const totalAmount = topSuppliers.reduce((sum, s) => sum + s.totalAmount, 0);
                const totalCount = topSuppliers.reduce((sum, s) => sum + s.count, 0);
                return (
                  <div className="grid grid-cols-3 gap-3 pb-4 border-b border-zinc-100">
                    <div className={clsx('rounded-lg px-3 py-2.5', DesignTokens.japhub.bg.light)}>
                      <p className={clsx('text-xs font-medium', DesignTokens.japhub.text.secondary)}>Fornecedores</p>
                      <p className="text-lg font-bold text-japhub-gray-dark tabular-nums">{topSuppliers.length}</p>
                    </div>
                    <div className={clsx('rounded-lg px-3 py-2.5', DesignTokens.japhub.bg.light)}>
                      <p className={clsx('text-xs font-medium', DesignTokens.japhub.text.secondary)}>Solicitações</p>
                      <p className="text-lg font-bold text-japhub-gray-dark tabular-nums">{totalCount}</p>
                    </div>
                    <div className={clsx('rounded-lg px-3 py-2.5', DesignTokens.japhub.bg.light)}>
                      <p className={clsx('text-xs font-medium', DesignTokens.japhub.text.secondary)}>Valor total</p>
                      <p className="text-lg font-bold text-japhub-gray-dark tabular-nums">{formatCurrencyBRL(totalAmount)}</p>
                    </div>
                  </div>
                );
              })()}

              {topSuppliers.length === 0 ? (
                <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium py-6 text-center')}>
                  Nenhum fornecedor encontrado no período.
                </p>
              ) : (
                <div className="space-y-3">
                  {topSuppliers.slice(0, 8).map((supplier, idx) => (
                    <div key={supplier.supplierName || idx}>
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="flex-shrink-0 w-5 h-5 rounded-md bg-japhub-gray-dark text-white text-[10px] font-bold flex items-center justify-center">
                            {idx + 1}
                          </span>
                          <span className={clsx(DesignTokens.typography.label, '!text-japhub-gray-dark truncate')}>
                            {supplier.supplierName || 'Sem nome'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2.5 flex-shrink-0">
                          <span className={clsx('text-xs tabular-nums px-1.5 py-0.5 rounded bg-zinc-100 font-medium', DesignTokens.japhub.text.secondary)}>
                            {supplier.count} sol.
                          </span>
                          <span className="text-sm font-bold text-japhub-gray-dark tabular-nums">
                            {formatCurrencyBRL(supplier.totalAmount)}
                          </span>
                        </div>
                      </div>
                      <div className="w-full h-5 bg-zinc-100 rounded-lg overflow-hidden">
                        <div
                          className={clsx('h-full rounded-lg transition-all duration-500', SUPPLIER_BAR_COLORS[idx % SUPPLIER_BAR_COLORS.length])}
                          style={{ width: `${Math.max((supplier.totalAmount / maxSupplierAmount) * 100, 4)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeView === 'byMethod' && (
            <div className="space-y-4">
              {methodDistribution.length > 0 && (() => {
                const totalAmount = methodDistribution.reduce((sum, m) => sum + m.totalAmount, 0);
                const totalCount = methodDistribution.reduce((sum, m) => sum + m.count, 0);
                return (
                  <div className="grid grid-cols-3 gap-3 pb-4 border-b border-zinc-100">
                    <div className={clsx('rounded-lg px-3 py-2.5', DesignTokens.japhub.bg.light)}>
                      <p className={clsx('text-xs font-medium', DesignTokens.japhub.text.secondary)}>Métodos</p>
                      <p className="text-lg font-bold text-japhub-gray-dark tabular-nums">{methodDistribution.length}</p>
                    </div>
                    <div className={clsx('rounded-lg px-3 py-2.5', DesignTokens.japhub.bg.light)}>
                      <p className={clsx('text-xs font-medium', DesignTokens.japhub.text.secondary)}>Pagamentos</p>
                      <p className="text-lg font-bold text-japhub-gray-dark tabular-nums">{totalCount}</p>
                    </div>
                    <div className={clsx('rounded-lg px-3 py-2.5', DesignTokens.japhub.bg.light)}>
                      <p className={clsx('text-xs font-medium', DesignTokens.japhub.text.secondary)}>Valor total</p>
                      <p className="text-lg font-bold text-japhub-gray-dark tabular-nums">{formatCurrencyBRL(totalAmount)}</p>
                    </div>
                  </div>
                );
              })()}

              {methodDistribution.length === 0 ? (
                <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium py-6 text-center')}>
                  Nenhum dado de método de pagamento disponível.
                </p>
              ) : (
                <div className="space-y-3">
                  {methodDistribution
                    .sort((a, b) => b.totalAmount - a.totalAmount)
                    .map((item, idx) => (
                      <div key={item.method}>
                        <div className="flex items-center justify-between mb-1.5">
                          <div className="flex items-center gap-2">
                            <CreditCard className="w-4 h-4 text-japhub-gray-medium flex-shrink-0" strokeWidth={1.5} />
                            <span className={clsx(DesignTokens.typography.label, '!text-japhub-gray-dark')}>
                              {PAYMENT_METHOD_LABELS[item.method] || item.method}
                            </span>
                          </div>
                          <div className="flex items-center gap-2.5 flex-shrink-0">
                            <span className={clsx('text-xs tabular-nums px-1.5 py-0.5 rounded bg-zinc-100 font-medium', DesignTokens.japhub.text.secondary)}>
                              {item.count} · {formatPercent(item.percentage)}
                            </span>
                            <span className="text-sm font-bold text-japhub-gray-dark tabular-nums">
                              {formatCurrencyBRL(item.totalAmount)}
                            </span>
                          </div>
                        </div>
                        <div className="w-full h-5 bg-zinc-100 rounded-lg overflow-hidden">
                          <div
                            className={clsx('h-full rounded-lg transition-all duration-500', SUPPLIER_BAR_COLORS[idx % SUPPLIER_BAR_COLORS.length])}
                            style={{ width: `${Math.max(item.percentage, 4)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}

          {activeView === 'comparison' && (
            <div className="space-y-4">
              {previousMetrics ? (
                <>
                  <div className="grid grid-cols-2 gap-3 pb-4 border-b border-zinc-100">
                    <div className={clsx('rounded-lg px-3 py-2.5', DesignTokens.japhub.bg.light)}>
                      <p className={clsx('text-xs font-medium', DesignTokens.japhub.text.secondary)}>Período atual</p>
                      <p className="text-sm font-semibold text-japhub-gray-dark">{dateRange.startDate} — {dateRange.endDate}</p>
                    </div>
                    <div className="rounded-lg px-3 py-2.5 bg-zinc-50">
                      <p className={clsx('text-xs font-medium', DesignTokens.japhub.text.secondary)}>Período anterior</p>
                      <p className="text-sm font-semibold text-zinc-500">Mesmo intervalo anterior</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {[
                      { label: 'Total de solicitações', current: metrics.totalRequests, previous: previousMetrics.totalRequests, format: 'number' as const },
                      { label: 'Valor bruto solicitado', current: totalProgrammedAmount, previous: previousMetrics.amounts.gross || 0, format: 'currency' as const },
                      { label: 'Valor pago', current: paidFromStatus + paidFromInstallments, previous: (previousMetrics.amounts.paidFromStatus || 0) + (previousMetrics.amounts.paidFromInstallments || 0), format: 'currency' as const },
                      { label: 'Pagamentos concluídos', current: approvedCount, previous: previousMetrics.totalsByStatus?.filter((s) => COMPLETED_STATUSES.includes(s.status as any)).reduce((a, c) => a + c.count, 0) || 0, format: 'number' as const },
                      { label: 'Alertas críticos', current: metrics.overdueCount + metrics.dueSoonCount, previous: previousMetrics.overdueCount + previousMetrics.dueSoonCount, format: 'number' as const },
                    ].map((row) => {
                      const trend = calculateTrend(row.current, row.previous);
                      const currentFormatted = row.format === 'currency' ? formatCurrencyBRL(row.current) : row.current.toString();
                      const previousFormatted = row.format === 'currency' ? formatCurrencyBRL(row.previous) : row.previous.toString();
                      return (
                        <div key={row.label} className="flex items-center justify-between py-3 border-b border-zinc-50 last:border-0">
                          <div className="min-w-0 flex-1">
                            <p className={clsx(DesignTokens.typography.label, '!text-japhub-gray-dark')}>{row.label}</p>
                            <div className="flex items-center gap-3 mt-1">
                              <span className="text-lg font-bold text-japhub-gray-dark tabular-nums">{currentFormatted}</span>
                              <span className={clsx('text-xs tabular-nums', DesignTokens.japhub.text.secondary)}>vs {previousFormatted}</span>
                            </div>
                          </div>
                          {trend && (
                            <span className={clsx(
                              'text-sm font-bold tabular-nums px-2.5 py-1 rounded-lg',
                              trend.tone === 'up' ? 'bg-success-50 text-success-700' :
                              trend.tone === 'down' ? 'bg-error-50 text-error-700' :
                              'bg-zinc-50 text-zinc-500',
                            )}>
                              {trend.value}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="py-8 text-center">
                  <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium')}>
                    Dados do período anterior não disponíveis para comparação.
                  </p>
                  <p className={clsx('text-xs mt-1', DesignTokens.japhub.text.secondary)}>
                    Selecione um período com histórico anterior.
                  </p>
                </div>
              )}
            </div>
          )}
        </section>
      )}

    </main>
  );
};
