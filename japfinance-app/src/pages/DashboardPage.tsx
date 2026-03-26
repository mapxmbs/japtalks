import { Link, useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';
import { Wallet, Building2, TrendingUp, AlertTriangle, ArrowRight, PlusCircle, FileText, ShieldCheck, CreditCard, Clock, CheckCircle2, BarChart3, PieChart, RefreshCw, Info } from 'lucide-react';
import { MetricCard } from '../components/ui/MetricCard';
import { MetricCardSkeleton } from '../components/ui/MetricCardSkeleton';
import { ChartSkeleton } from '../components/ui/ChartSkeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { Tooltip } from '../components/ui/Tooltip';
import { Button } from '../components/ui/Button';
import { japFinanceApi } from '../services/japFinanceApi';
import { useEffect, useState, useMemo, useCallback } from 'react';
import { DashboardMetrics, PaymentRequest, PaymentRequestStatus } from '../services/types';
import { formatCurrencyBRL, formatPercent, createLocalDate } from '../utils/transformers';
import { getDisplayStatus } from '../utils/status';
import toast from 'react-hot-toast';
import { useModulePermissions } from '../contexts/ModulePermissionContext';
import { StatusBadge } from '../components/ui/StatusBadge';
import { PaymentRequestCard } from '../components/requests/PaymentRequestCard';
import { PENDING_STATUSES, COMPLETED_STATUSES, REQUEST_LIMITS } from '../utils/constants';
import { getStatusStyle } from '../utils/status';
import { PieChart as RechartsPieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend } from 'recharts';
import { PaymentRequestType } from '../services/types';
import { PeriodOption, DateRange, getPeriodDates } from '../components/filters/DateRangeFilter';
import { DashboardFilters } from '../components/dashboard/DashboardFilters';
import { DashboardFilters as DashboardFiltersType, TimelineData } from '../services/types';
import { TimelineChart } from '../components/dashboard/TimelineChart';

// Mapeamento de tipos de solicitação para português
const REQUEST_TYPE_LABELS: Record<PaymentRequestType, string> = {
  INTERNAL: 'Interno',
  SUPPLIER: 'Fornecedor',
  BILLS: 'Contas',
};

export const DashboardPage = () => {
  const navigate = useNavigate();
  const { canViewAllRequests, canCreateRequests, canApprove, canExecutePayments, canViewAllCostCenters, permissions, isLoading: isLoadingPermissions } = useModulePermissions();
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [previousMetrics, setPreviousMetrics] = useState<DashboardMetrics | null>(null);
  const [timelineData, setTimelineData] = useState<TimelineData | null>(null);
  const [isLoadingTimeline, setIsLoadingTimeline] = useState(false);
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
  
  // Solicitações pendentes de ações
  const [compliancePendingRequests, setCompliancePendingRequests] = useState<PaymentRequest[]>([]);
  const [paymentPendingRequests, setPaymentPendingRequests] = useState<PaymentRequest[]>([]);
  const [isLoadingPendingActions, setIsLoadingPendingActions] = useState(false);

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

  // Distribuição por método de pagamento
  const paymentMethodDistribution = useMemo(() => {
    return metrics?.paymentMethodDistribution || [];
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

  // Dados para gráficos
  const statusChartData = useMemo(() => {
    if (!metrics?.totalsByStatus) return [];
    return metrics.totalsByStatus
      .filter(item => item.count > 0)
      .map(item => {
        const statusStyle = getStatusStyle(item.status as PaymentRequestStatus);
        return {
          name: statusStyle.label,
          value: item.count,
        };
      });
  }, [metrics?.totalsByStatus]);

  const typeChartData = useMemo(() => {
    if (!metrics?.totalsByType) return [];
    return metrics.totalsByType
      .filter(item => item.count > 0)
      .map(item => ({
        name: REQUEST_TYPE_LABELS[item.requestType] || item.requestType,
        value: item.count,
      }));
  }, [metrics?.totalsByType]);

  const COLORS = ['#2563EB', '#059669', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4', '#EC4899'];

  // Mapeamento de métodos de pagamento para português
  const PAYMENT_METHOD_LABELS: Record<string, string> = {
    PIX: 'PIX',
    BOLETO: 'BOLETO',
    CARD: 'CARTÃO',
    TED: 'TED',
    TRANSFER: 'TRANSFERÊNCIA',
    TEF: 'TEF',
    ENCONTRO_DE_CONTAS: 'ENCONTRO DE CONTAS',
    ARQUIVO_BANCARIO: 'ARQUIVO BANCÁRIO',
    DINHEIRO: 'DINHEIRO',
    DINHEIRO_LOGISTICA: 'DINHEIRO LOGÍSTICA'
  };

  // Preparar dados para gráfico de métodos de pagamento
  const paymentMethodChartData = useMemo(() => {
    if (!paymentMethodDistribution || paymentMethodDistribution.length === 0) return [];
    return paymentMethodDistribution.map(item => ({
      name: PAYMENT_METHOD_LABELS[item.method] || item.method,
      value: item.totalAmount,
      count: item.count,
      percentage: item.percentage
    }));
  }, [paymentMethodDistribution]);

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
    <main className="space-y-6 md:space-y-8 lg:space-y-12">
      {/* Seção de Filtros Unificados */}
      {canViewAll && (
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

      {/* Seção Hero - KPIs Principais */}
      <section className={clsx(DesignTokens.spacing.sectionLarge)} aria-labelledby="hero-heading">
        <div className={clsx('flex flex-col sm:flex-row sm:items-center sm:justify-between', DesignTokens.spacing.gap)}>
          <div>
            <h1 id="hero-heading" className={clsx(DesignTokens.typography.mainHeaderTitle, DesignTokens.japhub.text.primary, 'mb-1')}>
              Dashboard Financeiro
            </h1>
            <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.japhub.text.secondary)}>
              Visão geral do período selecionado
            </p>
          </div>
          <div className="flex items-center gap-3 sm:gap-4">
            {lastUpdated && (
              <div 
                key={relativeTimeKey} 
                className="flex items-center gap-2 text-xs text-japhub-gray-medium"
                aria-live="polite"
              >
                <Clock className="h-3 w-3" aria-hidden="true" />
                <span className="hidden sm:inline">
                  Atualizado {formatRelativeTime(lastUpdated)}
                </span>
                <span className="sm:hidden">
                  {formatRelativeTime(lastUpdated)}
                </span>
              </div>
            )}
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isRefreshing}
              aria-label={isRefreshing ? 'Atualizando dados...' : 'Atualizar dashboard'}
              aria-busy={isRefreshing}
              className={clsx(DesignTokens.japhub.button.secondary, 'disabled:opacity-50 disabled:cursor-not-allowed')}
            >
              <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span className="hidden sm:inline">Atualizar</span>
            </button>
          </div>
        </div>

        {/* KPIs Principais - Destaque */}
        <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          <Tooltip content="Valor total de todas as solicitações de pagamento criadas no período selecionado">
            <MetricCard
              title="Valor Total Solicitado"
              value={formatCurrencyBRL(totalProgrammedAmount)}
              caption="Soma de todas as solicitações"
              icon={TrendingUp}
              variant="info"
            />
          </Tooltip>
          <Tooltip content="Quantidade de solicitações vencidas ou com vencimento próximo que requerem ação urgente">
            <MetricCard
              title="Alertas de Vencimento"
              value={`${metrics.overdueCount + metrics.dueSoonCount}`}
              caption="Vencidas ou próximas ao vencimento"
              icon={AlertTriangle}
              variant="danger"
            />
          </Tooltip>
          <Tooltip content="Quantidade total de solicitações de pagamento criadas no período">
            <MetricCard
              title="Total de Solicitações"
              value={metrics.totalRequests.toString()}
              caption="Solicitações criadas no período"
              icon={Wallet}
              variant="neutral"
            />
          </Tooltip>
          <Tooltip content="Quantidade de solicitações que foram efetivamente pagas (status PAID ou CLOSED)">
            <MetricCard
              title="Pagamentos Concluídos"
              value={approvedCount.toString()}
              caption="Solicitações pagas"
              icon={CheckCircle2}
              variant="success"
            />
          </Tooltip>
        </div>
      </section>

      {/* Seção de Fluxo de Caixa */}
      <section className={clsx(DesignTokens.spacing.sectionLarge)} aria-labelledby="cashflow-heading">
        <div>
          <h2 id="cashflow-heading" className={clsx(DesignTokens.typography.sectionTitle, DesignTokens.japhub.text.primary, 'mb-1')}>
            Fluxo de Caixa
          </h2>
          <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.japhub.text.secondary)}>
            Análise financeira dos pagamentos e valores em processamento
          </p>
        </div>
        
        <div className="grid gap-4 sm:gap-6 grid-cols-1 md:grid-cols-2 xl:grid-cols-4 auto-rows-fr">
          <Tooltip content="Valor total efetivamente pago (solicitações completas + parcelas pagas)">
            <MetricCard
              title="Valor Total Pago"
              value={formatCurrencyBRL(paidFromStatus + paidFromInstallments)}
              caption="Total efetivamente pago (saída de caixa)"
              icon={CheckCircle2}
              variant="success"
            />
          </Tooltip>
          <Tooltip content="Valor de solicitações completamente concluídas (status PAID/CLOSED)">
            <MetricCard
              title="Solicitações Completas Concluídas"
              value={formatCurrencyBRL(paidFromStatus)}
              caption="Solicitações totalmente pagas"
              icon={CheckCircle2}
              variant="success"
            />
          </Tooltip>
          <Tooltip content="Valor de parcelas pagas de solicitações parciais">
            <MetricCard
              title="Parcelas Pagas"
              value={formatCurrencyBRL(paidFromInstallments)}
              caption="Parcelas pagas de solicitações em andamento"
              icon={CheckCircle2}
              variant="info"
            />
          </Tooltip>
          <Tooltip content="Valor aguardando programação ou execução de pagamento (status AWAITING_SCHEDULING/SCHEDULED)">
            <MetricCard
              title="Aguardando Pagamento"
              value={formatCurrencyBRL(pendingAmount)}
              caption="Aprovado, aguardando execução"
              icon={Clock}
              variant="warning"
            />
          </Tooltip>
          <Tooltip content="Valor em processo de aprovação de compliance ou orçamento (status COMPLIANCE_PENDING/BUDGET_APPROVED/BUDGET_WARNING)">
            <MetricCard
              title="Em Aprovação"
              value={formatCurrencyBRL(inApprovalAmount)}
              caption="Aguardando análise"
              icon={ShieldCheck}
              variant="info"
            />
          </Tooltip>
          <Tooltip content="Valor de solicitações aguardando primeira avaliação orçamentária (status SUBMITTED)">
            <MetricCard
              title="Em Submissão"
              value={formatCurrencyBRL(submittedAmount)}
              caption="Aguardando avaliação inicial"
              icon={FileText}
              variant="neutral"
            />
          </Tooltip>
          <Tooltip content="Valor de solicitações rejeitadas ou canceladas (status BUDGET_REJECTED/COMPLIANCE_REJECTED/CANCELED)">
            <MetricCard
              title="Rejeitado/Cancelado"
              value={formatCurrencyBRL(rejectedAmount)}
              caption="Não aprovado"
              icon={AlertTriangle}
              variant="danger"
            />
          </Tooltip>
          <Tooltip content="Valor médio por solicitação de pagamento">
            <MetricCard
              title="Valor Médio"
              value={formatCurrencyBRL(averageAmount)}
              caption="Média por solicitação"
              icon={BarChart3}
              variant="neutral"
            />
          </Tooltip>
        </div>
      </section>

      {/* Seção de Previsão de Caixa - Apenas para usuários que podem ver todas as solicitações */}
      {canViewAll && cashFlowProjection && (
        <section className="space-y-6 md:space-y-8" aria-labelledby="cashflow-projection-heading">
          <div>
            <h2 id="cashflow-projection-heading" className={clsx(DesignTokens.typography.sectionTitle, DesignTokens.japhub.text.primary, 'mb-1')}>
              Previsão de Caixa
            </h2>
            <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.japhub.text.secondary)}>
              Projeção de pagamentos futuros e valores vencidos
            </p>
          </div>
          
          <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
            <Tooltip content="Valor com programação de pagamento confirmada para os próximos 7 dias">
              <MetricCard
                title="A Pagar em 7 Dias"
                value={formatCurrencyBRL(cashFlowProjection.next7Days)}
                caption="Pagamentos programados"
                icon={Clock}
                variant="info"
              />
            </Tooltip>
            <Tooltip content="Valor com programação de pagamento confirmada para os próximos 30 dias">
              <MetricCard
                title="A Pagar em 30 Dias"
                value={formatCurrencyBRL(cashFlowProjection.next30Days)}
                caption="Projeção mensal"
                icon={TrendingUp}
                variant="info"
              />
            </Tooltip>
            <Tooltip content="Valor de solicitações com data de vencimento já passada que ainda não foram pagas">
              <MetricCard
                title="Valor Vencido"
                value={formatCurrencyBRL(cashFlowProjection.overdue)}
                caption="Pagamentos em atraso"
                icon={AlertTriangle}
                variant="danger"
              />
            </Tooltip>
            <Tooltip content="Valor de solicitações que vencem nos próximos 7 dias e requerem atenção">
              <MetricCard
                title="Vencimento Próximo"
                value={formatCurrencyBRL(cashFlowProjection.dueSoon)}
                caption="Vence em até 7 dias"
                icon={AlertTriangle}
                variant="warning"
              />
            </Tooltip>
          </div>
        </section>
      )}

      {/* Seção de Orçamento e Planejamento - Apenas para usuários que podem ver todas as solicitações */}
      {canViewAll && budgetMetrics && (
        <section className="space-y-6 md:space-y-8" aria-labelledby="budget-heading">
          <div>
            <h2 id="budget-heading" className={clsx(DesignTokens.typography.sectionTitle, DesignTokens.japhub.text.primary, 'mb-1')}>
              Orçamento e Planejamento
            </h2>
            <p className="text-sm text-japhub-gray-medium">
              Análise de utilização do orçamento por centro de custo
            </p>
          </div>
          
          <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
            <Tooltip content="Orçamento total disponível para o ano atual">
              <MetricCard
                title="Orçamento Total"
                value={formatCurrencyBRL(budgetMetrics?.totalBudget ?? 0)}
                caption="Orçamento anual disponível"
                icon={Wallet}
                variant="info"
              />
            </Tooltip>
            <Tooltip content="Orçamento já utilizado (comprometido + gasto)">
              <MetricCard
                title="Orçamento Utilizado"
                value={formatCurrencyBRL(budgetMetrics?.usedBudget ?? 0)}
                caption={`${formatPercent(budgetMetrics?.utilizationRate ?? 0)} de utilização`}
                icon={TrendingUp}
                variant={(budgetMetrics?.utilizationRate ?? 0) > 90 ? "danger" : (budgetMetrics?.utilizationRate ?? 0) > 75 ? "warning" : "success"}
              />
            </Tooltip>
            <Tooltip content="Orçamento ainda disponível para uso">
              <MetricCard
                title="Orçamento Disponível"
                value={formatCurrencyBRL(budgetMetrics?.availableBudget ?? 0)}
                caption="Saldo disponível"
                icon={CheckCircle2}
                variant="success"
              />
            </Tooltip>
            <Tooltip content="Solicitações com alerta de orçamento">
              <MetricCard
                title="Alertas de Orçamento"
                value={(budgetMetrics?.warningsCount ?? 0).toString()}
                caption="Solicitações com BUDGET_WARNING"
                icon={AlertTriangle}
                variant="warning"
              />
            </Tooltip>
          </div>

          {/* Top Setores — Orçamento Gasto */}
          {budgetMetrics?.topCostCenters && budgetMetrics.topCostCenters.length > 0 && (
            <div className="rounded-xl border border-zinc-200 bg-white shadow-sm p-6">
              <h3 className="mb-4 text-lg font-semibold text-japhub-text">Top Setores — Orçamento Gasto</h3>
              <div className="space-y-3">
                {budgetMetrics.topCostCenters.slice(0, 10).map((cc, index) => (
                  <div
                    key={cc.costCenterCode}
                    className="flex items-center justify-between p-3 border border-neutral-200 rounded-lg hover:border-info-300 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex items-center justify-center w-8 h-8 rounded-full bg-japhub-gray-light text-japhub-text font-bold text-xs border border-zinc-200">
                        {index + 1}
                      </div>
                      <div>
                        <p className="font-medium text-japhub-text">{cc.costCenterName}</p>
                        <p className="text-xs text-japhub-gray-medium">{cc.costCenterCode}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-japhub-text">{formatCurrencyBRL(cc.totalAmount)}</p>
                      <p className="text-xs text-japhub-gray-medium">{formatPercent(cc.utilizationRate)} do orçamento</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Seção de Métricas Principais */}
      <section className="space-y-6 md:space-y-8" aria-labelledby="metrics-heading">
        <div>
          <h2 id="metrics-heading" className={clsx(DesignTokens.typography.sectionTitle, DesignTokens.japhub.text.primary, 'mb-2')}>
            Visão Geral
          </h2>
          <p className="text-sm text-japhub-gray-medium">
            Indicadores principais do sistema de pagamentos
          </p>
        </div>
        

        {/* Métricas Secundárias (KPIs) */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-japhub-gray-medium">
            Indicadores de Performance
          </h3>
          <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            <Tooltip content="Tempo médio desde a criação da solicitação até o pagamento efetivo">
              <MetricCard
                title="Tempo Médio de Processamento"
                value={`${averageProcessingTime.toFixed(1)} dias`}
                caption="Da solicitação ao pagamento"
                icon={Clock}
                variant="info"
              />
            </Tooltip>
            <Tooltip content="Percentual de solicitações que foram pagas em relação ao total">
              <MetricCard
                title="Taxa de Aprovação"
                value={formatPercent(conversionRate)}
                caption={`${approvedCount} de ${metrics.totalRequests} solicitações pagas`}
                icon={TrendingUp}
                variant="success"
              />
            </Tooltip>
            <Tooltip content="Solicitações aguardando processamento ou aprovação">
              <MetricCard
                title="Solicitações em Andamento"
                value={(metrics.totalRequests - approvedCount).toString()}
                caption="Aguardando processamento ou aprovação"
                icon={Clock}
                variant="warning"
              />
            </Tooltip>
          </div>
        </div>
      </section>

      {/* Seção de Ações Pendentes */}
      {(hasApprovePermission || hasExecutePermission) && (
      <section className="space-y-6 md:space-y-8" aria-labelledby="pending-actions-heading">
          <div>
            <h2 id="pending-actions-heading" className={clsx(DesignTokens.typography.sectionTitle, DesignTokens.japhub.text.primary, 'mb-2')}>
              Ações Pendentes
            </h2>
            <p className="text-sm text-japhub-gray-medium">
              Solicitações que requerem sua atenção
            </p>
            <span className="sr-only">
              {compliancePendingRequests.length + paymentPendingRequests.length} ações pendentes
            </span>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Compliance Pendente */}
            {hasApprovePermission && (
              <div className="rounded-xl border border-zinc-200 bg-white shadow-sm p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-japhub-gray-dark p-2 text-white">
                      <ShieldCheck className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg text-japhub-text">Compliance Pendente</h3>
                      <p className="text-sm text-japhub-gray-medium">Revisão de documentação</p>
                    </div>
                  </div>
                  {compliancePendingRequests.length > 0 && (
                    <span className="rounded-full bg-japhub-gray-dark text-white text-xs font-semibold px-3 py-1">
                      {compliancePendingRequests.length}
                      </span>
                  )}
                </div>
                {isLoadingPendingActions ? (
                  <div className="space-y-3">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <div key={i} className="animate-pulse bg-white/60 h-16 rounded-lg" />
                    ))}
                  </div>
                ) : compliancePendingRequests.length === 0 ? (
                  <EmptyState
                    icon={CheckCircle2}
                    title="Tudo em dia!"
                    description="Não há solicitações aguardando análise de compliance no momento."
                  />
                ) : (
                  <div className="space-y-3">
                    {compliancePendingRequests.slice(0, 3).map((request) => {
                      const urgency = calculateUrgency(request);
                      const displayTitle = request.expenseType || request.itemCategory || 'Solicitação';
                      return (
                        <div
                          key={request.id}
                          className="p-4 border border-neutral-200 rounded-lg hover:border-info-300 transition-all duration-200 cursor-pointer hover:shadow-md hover:-translate-y-0.5"
                          onClick={() => navigate('/jappay/compliance')}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              navigate('/jappay/compliance');
                            }
                          }}
                          aria-label={`Ver solicitação ${displayTitle} de ${formatCurrencyBRL(request.amount || 0)}`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-sm text-japhub-text truncate">{displayTitle}</p>
                              <p className="text-xs text-japhub-gray-medium mt-1">
                                {formatCurrencyBRL(request.amount || 0)} • {request.costCenter}
                              </p>
                              {urgency && (
                                <span className={`inline-block mt-2 text-xs font-semibold px-2 py-0.5 rounded-full border ${urgency.className}`}>
                                  {urgency.label}
                                </span>
                              )}
                            </div>
                            <StatusBadge value={getDisplayStatus(request)} />
                          </div>
                        </div>
                      );
                    })}
                    {compliancePendingRequests.length > 3 && (
                      <Link
                        to="/jappay/compliance"
                        className="block text-center text-sm font-medium text-japhub-gray-medium transition-colors hover:text-japhub-text pt-2"
                      >
                        Ver todas ({compliancePendingRequests.length}) →
                      </Link>
                    )}
                </div>
                )}
              </div>
            )}

            {/* Pagamentos Pendentes */}
            {hasExecutePermission && (
              <div className="rounded-xl border border-zinc-200 bg-white shadow-sm p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-japhub-gray-light p-2.5">
                      <CreditCard className="h-5 w-5 text-japhub-text" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg text-japhub-text">Pagamentos Pendentes</h3>
                      <p className="text-sm text-japhub-gray-medium">Aguardando programação/execução</p>
                    </div>
                  </div>
                  {paymentPendingRequests.length > 0 && (
                    <span className="rounded-full bg-japhub-gray-dark text-white text-xs font-semibold px-3 py-1">
                      {paymentPendingRequests.length}
                    </span>
                  )}
                </div>
                {isLoadingPendingActions ? (
                  <div className="space-y-3">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <div key={i} className="animate-pulse bg-white/60 h-16 rounded-lg" />
                    ))}
                  </div>
                ) : paymentPendingRequests.length === 0 ? (
                  <EmptyState
                    icon={CheckCircle2}
                    title="Nada pendente!"
                    description="Não há pagamentos aguardando programação ou execução no momento."
                  />
                ) : (
                  <div className="space-y-3">
                    {paymentPendingRequests.slice(0, 3).map((request) => {
                      const urgency = calculateUrgency(request);
                      const displayTitle = request.expenseType || request.itemCategory || 'Solicitação';
                      return (
                        <div
                          key={request.id}
                          className="p-4 border border-neutral-200 rounded-lg hover:border-success-300 transition-all duration-200 cursor-pointer hover:shadow-md hover:-translate-y-0.5"
                          onClick={() => navigate('/jappay/scheduling')}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              navigate('/jappay/scheduling');
                            }
                          }}
                          aria-label={`Ver solicitação ${displayTitle} de ${formatCurrencyBRL(request.amount || 0)}`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-sm text-japhub-text truncate">{displayTitle}</p>
                              <p className="text-xs text-japhub-gray-medium mt-1">
                                {formatCurrencyBRL(request.amount || 0)} • {request.costCenter}
                              </p>
                              {urgency && (
                                <span className={`inline-block mt-2 text-xs font-semibold px-2 py-0.5 rounded-full border ${urgency.className}`}>
                                  {urgency.label}
                                </span>
                              )}
                            </div>
                            <StatusBadge value={getDisplayStatus(request)} />
                          </div>
                        </div>
                      );
                    })}
                    {paymentPendingRequests.length > 3 && (
                      <Link
                        to="/jappay/scheduling"
                        className="block text-center text-sm font-medium text-japhub-gray-medium transition-colors hover:text-japhub-text pt-2"
                      >
                        Ver todas ({paymentPendingRequests.length}) →
                      </Link>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Seção de Top Fornecedores - Apenas para usuários que podem ver todas as solicitações */}
      {canViewAll && topSuppliers.length > 0 && (
        <section className="space-y-6 md:space-y-8" aria-labelledby="suppliers-heading">
          <div>
            <h2 id="suppliers-heading" className={clsx(DesignTokens.typography.sectionTitle, DesignTokens.japhub.text.primary, 'mb-2')}>
              Top Fornecedores
            </h2>
            <p className="text-sm text-japhub-gray-medium">
              Fornecedores com maior volume de pagamentos
            </p>
          </div>
          
          <div className="rounded-xl border border-zinc-200 bg-white shadow-sm p-6">
            <div className="space-y-4">
              {topSuppliers.slice(0, 10).map((supplier, index) => (
                <div
                  key={supplier.supplierName}
                  className="flex items-center justify-between p-4 border border-neutral-200 rounded-lg hover:border-info-300 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex items-center justify-center w-10 h-10 rounded-full bg-japhub-gray-light text-japhub-text font-bold text-sm border border-zinc-200">
                      {index + 1}
                    </div>
                    <div>
                      <p className="font-semibold text-japhub-text">{supplier.supplierName}</p>
                      <p className="text-sm text-japhub-gray-medium">
                        {supplier.count} solicitação{supplier.count !== 1 ? 'ões' : ''}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-lg text-japhub-text">
                      {formatCurrencyBRL(supplier.totalAmount)}
                    </p>
                    <p className="text-xs text-japhub-gray-medium">
                      {totalProgrammedAmount > 0 
                        ? `${((supplier.totalAmount / totalProgrammedAmount) * 100).toFixed(1)}% do total`
                        : ''}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Seção de Distribuições e Análises - Apenas para usuários que podem ver todas as solicitações */}
      {canViewAll && (
        <section className="space-y-6 md:space-y-8" aria-labelledby="analytics-heading">
          <div>
            <h2 id="analytics-heading" className={clsx(DesignTokens.typography.sectionTitle, DesignTokens.japhub.text.primary, 'mb-2')}>
              Distribuições e Análises
            </h2>
            <p className="text-sm text-japhub-gray-medium">
              Visão analítica das solicitações
            </p>
          </div>

          {statusChartData.length === 0 && typeChartData.length === 0 ? (
            <EmptyState
              icon={BarChart3}
              title="Nenhum dado disponível"
              description="Não há solicitações no período selecionado para gerar análises. Tente alterar o filtro de período acima."
            />
          ) : (
            <div className="grid gap-4 sm:gap-6 grid-cols-1 lg:grid-cols-2">
            {/* Gráfico de Status */}
            {statusChartData.length > 0 && (
              <div className="rounded-xl border border-zinc-200 bg-white shadow-sm p-6">
                <div className="flex items-center gap-2 mb-6">
                  <PieChart className="h-5 w-5 text-japhub-gray-medium" />
                  <h3 className="font-semibold text-lg text-japhub-text">Distribuição por Status</h3>
                </div>
                <ResponsiveContainer width="100%" height={300}>
                  <RechartsPieChart>
                    <Pie
                      data={statusChartData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }: { name: string; percent: number }) => `${(percent * 100).toFixed(0)}%`}
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {statusChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <RechartsTooltip />
                  </RechartsPieChart>
                </ResponsiveContainer>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  {statusChartData.map((item, index) => (
                    <div key={index} className="flex items-center gap-2 text-sm">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: COLORS[index % COLORS.length] }}
                        aria-hidden="true"
                      />
                      <span className="text-japhub-gray-medium">{item.name}:</span>
                      <span className="font-semibold text-japhub-text">{item.value}</span>
                    </div>
                  ))}
                </div>
                {/* Tabela alternativa para screen readers */}
                <div className="sr-only">
                  <table>
                    <caption>Distribuição de solicitações por status</caption>
                    <thead>
                      <tr>
                        <th>Status</th>
                        <th>Quantidade</th>
                        <th>Percentual</th>
                      </tr>
                    </thead>
                    <tbody>
                      {statusChartData.map((item, index) => (
                        <tr key={index}>
                          <td>{item.name}</td>
                          <td>{item.value}</td>
                          <td>{metrics.totalRequests > 0 ? ((item.value / metrics.totalRequests) * 100).toFixed(1) : 0}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Gráfico de Tipo */}
            {typeChartData.length > 0 && (
              <div className="rounded-xl border border-zinc-200 bg-white shadow-sm p-6">
                <div className="flex items-center gap-2 mb-6">
                  <BarChart3 className="h-5 w-5 text-japhub-gray-medium" />
                  <h3 className="font-semibold text-lg text-japhub-text">Distribuição por Tipo</h3>
                </div>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart 
                    data={typeChartData}
                    aria-label="Distribuição de solicitações por tipo"
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <RechartsTooltip />
                    <Bar dataKey="value" fill="#2563EB" />
                  </BarChart>
                </ResponsiveContainer>
                
                {/* Tabela alternativa para screen readers */}
                <div className="sr-only">
                  <table>
                    <caption>Distribuição de solicitações por tipo</caption>
                    <thead>
                      <tr>
                        <th>Tipo</th>
                        <th>Quantidade</th>
                      </tr>
                    </thead>
                    <tbody>
                      {typeChartData.map((item, index) => (
                        <tr key={index}>
                          <td>{item.name}</td>
                          <td>{item.value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Gráfico de Métodos de Pagamento */}
            {paymentMethodChartData.length > 0 && (
              <div className="rounded-xl border border-zinc-200 bg-white shadow-sm p-6">
                <div className="flex items-center gap-2 mb-6">
                  <CreditCard className="h-5 w-5 text-japhub-gray-medium" />
                  <h3 className="font-semibold text-lg text-japhub-text">Distribuição por Método de Pagamento</h3>
                </div>
                <ResponsiveContainer width="100%" height={300}>
                  <RechartsPieChart>
                    <Pie
                      data={paymentMethodChartData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }: { name: string; percent: number }) => `${(percent * 100).toFixed(0)}%`}
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {paymentMethodChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <RechartsTooltip
                      formatter={(value: number, name: string, props: any) => [
                        formatCurrencyBRL(value),
                        `${props.payload.name} (${props.payload.count} pagamentos)`
                      ]}
                    />
                  </RechartsPieChart>
                </ResponsiveContainer>
                {/* Tabela alternativa para acessibilidade */}
                <div className="mt-6 overflow-x-auto">
                  <table className="w-full text-sm" aria-label="Distribuição por método de pagamento">
                    <thead>
                      <tr className="border-b border-neutral-200">
                        <th className="text-left py-2 px-3 font-semibold text-japhub-text">Método</th>
                        <th className="text-right py-2 px-3 font-semibold text-japhub-text">Quantidade</th>
                        <th className="text-right py-2 px-3 font-semibold text-japhub-text">Valor Total</th>
                        <th className="text-right py-2 px-3 font-semibold text-japhub-text">Percentual</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paymentMethodChartData.map((item, index) => (
                        <tr key={index} className="border-b border-neutral-100">
                          <td className="py-2 px-3 text-japhub-text">{item.name}</td>
                          <td className="py-2 px-3 text-right text-japhub-gray-medium">{item.count}</td>
                          <td className="py-2 px-3 text-right font-semibold text-japhub-text">{formatCurrencyBRL(item.value)}</td>
                          <td className="py-2 px-3 text-right text-japhub-gray-medium">{item.percentage.toFixed(1)}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            </div>
          )}
        </section>
      )}

      {/* Seção de Timeline Temporal - Apenas para usuários que podem ver todas as solicitações */}
      {canViewAll && (
        <section className="space-y-6 md:space-y-8" aria-labelledby="timeline-heading">
          <div>
            <h2 id="timeline-heading" className={clsx(DesignTokens.typography.sectionTitle, DesignTokens.japhub.text.primary, 'mb-2')}>
              Evolução Temporal
            </h2>
            <p className="text-sm text-japhub-gray-medium">
              Volume e valores processados ao longo do tempo
            </p>
          </div>
          {isLoadingTimeline ? (
            <ChartSkeleton height={350} />
          ) : (
            <TimelineChart data={timelineData} isLoading={isLoadingTimeline} />
          )}
        </section>
      )}

      {/* Ações Rápidas */}
      <section className="space-y-6" aria-labelledby="quick-actions-heading">
        <div>
          <h2 id="quick-actions-heading" className={clsx(DesignTokens.typography.sectionTitle, DesignTokens.japhub.text.primary, 'mb-2')}>
            Ações Rápidas
          </h2>
          <p className="text-sm text-japhub-gray-medium">
            Acesso rápido às funcionalidades principais
          </p>
        </div>
        <div className="grid gap-4 sm:gap-6 grid-cols-2 md:grid-cols-2 lg:grid-cols-4">
          {canCreateRequests() && (
            <Link 
              to="/jappay/requests"
              className="rounded-xl border border-zinc-200 bg-white shadow-sm p-6 text-center hover:shadow-xl transition-all duration-300 hover:-translate-y-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 rounded-xl"
              aria-label="Criar nova solicitação"
            >
              <PlusCircle className="mx-auto h-8 w-8 text-japhub-gray-medium mb-3" aria-hidden="true" />
              <p className="font-medium text-sm text-japhub-text">Nova Solicitação</p>
            </Link>
          )}
          {canViewAll && (
            <Link 
              to="/jappay/requests"
              className="rounded-xl border border-zinc-200 bg-white shadow-sm p-6 text-center hover:shadow-xl transition-all duration-300 hover:-translate-y-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 rounded-xl"
              aria-label="Ver todas as solicitações"
            >
              <FileText className="mx-auto h-8 w-8 text-japhub-gray-medium mb-3" aria-hidden="true" />
              <p className="font-medium text-sm text-japhub-text">Ver Solicitações</p>
            </Link>
          )}
          {hasApprovePermission && (
            <Link 
              to="/jappay/compliance"
              className="rounded-xl border border-zinc-200 bg-white shadow-sm p-6 text-center hover:shadow-xl transition-all duration-300 hover:-translate-y-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 rounded-xl"
              aria-label="Ver solicitações pendentes de compliance"
            >
              <ShieldCheck className="mx-auto h-8 w-8 text-japhub-gray-medium mb-3" aria-hidden="true" />
              <p className="font-medium text-sm text-japhub-text">Compliance</p>
            </Link>
          )}
          {hasExecutePermission && (
            <Link 
              to="/jappay/scheduling"
              className="rounded-xl border border-zinc-200 bg-white shadow-sm p-6 text-center hover:shadow-xl transition-all duration-300 hover:-translate-y-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 rounded-xl"
              aria-label="Ver solicitações pendentes de programação"
            >
              <CreditCard className="mx-auto h-8 w-8 text-japhub-gray-medium mb-3" aria-hidden="true" />
              <p className="font-medium text-sm text-japhub-text">Programação</p>
            </Link>
          )}
        </div>
      </section>
    </main>
  );
};
