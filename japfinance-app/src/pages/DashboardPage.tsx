import { Link, useNavigate } from 'react-router-dom';
import { Wallet, Building2, TrendingUp, AlertTriangle, ArrowRight, PlusCircle, FileText, ShieldCheck, CreditCard, Clock, CheckCircle2, BarChart3, PieChart, RefreshCw, Info } from 'lucide-react';
import { MetricCard } from '../components/ui/MetricCard';
import { Button } from '../components/ui/Button';
import { japFinanceApi } from '../services/japFinanceApi';
import { useEffect, useState, useMemo, useCallback } from 'react';
import { DashboardMetrics, PaymentRequest, PaymentRequestStatus } from '../services/types';
import { formatCurrencyBRL, formatPercent } from '../utils/transformers';
import toast from 'react-hot-toast';
import { useModulePermissions } from '../contexts/ModulePermissionContext';
import { StatusBadge } from '../components/ui/StatusBadge';
import { PaymentRequestCard } from '../components/requests/PaymentRequestCard';
import { PENDING_STATUSES, COMPLETED_STATUSES, REQUEST_LIMITS } from '../utils/constants';
import { getStatusStyle } from '../utils/status';
import { PieChart as RechartsPieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { PaymentRequestType } from '../services/types';
import { DateRangeFilter, PeriodOption, DateRange, getPeriodDates } from '../components/filters/DateRangeFilter';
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

  // Métricas secundárias
  const completionRate = useMemo(() => {
    if (!metrics || metrics.totalRequests === 0) return 0;
    return (approvedCount / metrics.totalRequests) * 100;
  }, [metrics, approvedCount]);

  // Calcular valor total programado (soma de todas as solicitações)
  const totalProgrammedAmount = useMemo(() => {
    return metrics?.amounts.gross || 0;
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
            amounts: { gross: 0, net: 0 },
            totalsByStatus: [],
            totalsByType: [],
            overdueCount: 0,
            dueSoonCount: 0,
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
          amounts: { gross: 0, net: 0 },
          totalsByStatus: [],
          totalsByType: [],
          overdueCount: 0,
          dueSoonCount: 0,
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
        console.log('[DashboardPage] Timeline data recebido:', {
          hasData: !!data,
          timelineLength: data?.timeline?.length || 0,
          period: data?.period,
          filters,
        });
        setTimelineData(data);
      } catch (error: any) {
        console.error('[DashboardPage] Erro ao carregar dados de timeline:', error);
        console.error('[DashboardPage] Detalhes do erro:', {
          message: error?.message,
          response: error?.response?.data,
          status: error?.response?.status,
        });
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
    
    try {
      // Se for apenas solicitante, não carregar métricas gerais
      if (isRequesterOnly) {
        setIsRefreshing(false);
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
      toast.success('Dashboard atualizado com sucesso');
    } catch (error: any) {
      console.error('[DashboardPage] Erro ao atualizar métricas:', error);
      if (error?.response?.status !== 403 && error?.response?.status !== 500) {
        toast.error('Não foi possível atualizar as métricas.');
      }
    } finally {
      setIsRefreshing(false);
    }
  }, [isRequesterOnly, dateRange, advancedFilters, getPreviousPeriodDates, isRefreshing]);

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
  const calculateUrgency = useCallback((dueDate?: string) => {
    if (!dueDate) return null;
    const due = new Date(dueDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diffDays = Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return { level: 'overdue', label: 'Vencido', className: 'bg-error-50 text-error-700 border-error-200' };
    if (diffDays <= 3) return { level: 'urgent', label: 'Urgente', className: 'bg-warning-50 text-warning-700 border-warning-200' };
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
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="glass-card animate-pulse bg-white/60 p-6"
            style={{
              backgroundImage:
                'linear-gradient(110deg, rgba(255,255,255,0) 0%, rgba(242, 238, 233, 0.7) 40%, rgba(255,255,255,0) 60%)',
              backgroundSize: '200% 100%',
            }}
          />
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
              <h2 className="mb-2 font-sans text-3xl font-bold text-japhub-black">Minhas Solicitações</h2>
              <p className="text-sm text-japhub-gray-medium">Acompanhe o status das suas solicitações de pagamento</p>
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
            <h2 className="mb-2 font-sans text-2xl font-semibold text-japhub-black">Solicitações Recentes</h2>
            <p className="text-sm text-japhub-gray-medium">Suas solicitações mais recentes em andamento</p>
          </div>
          {isLoadingRequests ? (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="glass-card animate-pulse bg-white/60 p-6 h-24 rounded-2xl" />
              ))}
            </div>
          ) : myRequests.length === 0 ? (
            <div className="glass-card p-8 sm:p-12 text-center">
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-neutral-100 mb-6">
                <FileText className="h-10 w-10 text-japhub-gray-medium opacity-50" />
              </div>
              <h3 className="mb-2 font-sans text-lg sm:text-xl font-semibold text-japhub-black">Nenhuma solicitação encontrada</h3>
              <p className="mb-6 text-sm text-japhub-gray-medium max-w-md mx-auto">
                Você ainda não possui solicitações cadastradas. Comece criando sua primeira solicitação de pagamento.
              </p>
              <Link to="/jappay/requests">
                <Button>
                  <PlusCircle className="mr-2 h-4 w-4" />
                  Criar Primeira Solicitação
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {myRequests.slice(0, REQUEST_LIMITS.DASHBOARD_REQUESTS).map((request) => {
                const urgency = calculateUrgency(request.dueDate);
                return (
                <Link
                  key={request.id}
                  to={`/jappay/requests`}
                  className="glass-card block p-6 transition-all duration-300 hover:shadow-xl hover:-translate-y-1"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <p className="font-semibold text-lg text-japhub-black">{request.expenseType}</p>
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
                    <StatusBadge value={request.status} />
                  </div>
                </Link>
                );
              })}
              {myRequests.length > REQUEST_LIMITS.DASHBOARD_REQUESTS && (
                <Link 
                  to="/jappay/requests" 
                  className="block text-center text-sm font-medium text-japhub-gray-medium transition-colors hover:text-japhub-black"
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
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="glass-card animate-pulse bg-white/60 p-6"
            style={{
              backgroundImage:
                'linear-gradient(110deg, rgba(255,255,255,0) 0%, rgba(242, 238, 233, 0.7) 40%, rgba(255,255,255,0) 60%)',
              backgroundSize: '200% 100%',
            }}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-12">
      {/* Seção de Filtros Temporais */}
      {canViewAll && (
        <section className="glass-card p-6">
          <DateRangeFilter
            selectedPeriod={selectedPeriod}
            dateRange={dateRange}
            onPeriodChange={setSelectedPeriod}
            onDateRangeChange={setDateRange}
          />
        </section>
      )}

      {/* Seção de Filtros Avançados */}
      {canViewAll && (
        <DashboardFilters
          filters={advancedFilters}
          onFiltersChange={setAdvancedFilters}
          onClear={() => setAdvancedFilters({})}
          canViewAllCostCenters={canViewAllCostCenters()}
          departmentIds={permissions?.departmentIds || []}
        />
      )}

      {/* Seção de Métricas Principais */}
      <section className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="mb-2 font-sans text-3xl font-bold text-japhub-black">Visão Geral</h2>
          <p className="text-sm text-japhub-gray-medium">Indicadores principais do sistema de pagamentos</p>
          </div>
          <div className="flex items-center gap-4">
            {lastUpdated && (
              <div key={relativeTimeKey} className="flex items-center gap-2 text-xs text-japhub-gray-medium">
                <Clock className="h-3 w-3" />
                <span className="hidden sm:inline">Atualizado {formatRelativeTime(lastUpdated)}</span>
                <span className="sm:hidden">{formatRelativeTime(lastUpdated)}</span>
              </div>
            )}
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-neutral-200 text-sm font-medium text-japhub-black hover:bg-neutral-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Atualizar</span>
            </button>
          </div>
        </div>
        
        {/* Métricas de Volume e Valor */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-japhub-gray-medium">Volume e Valores</h3>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            <MetricCard
              title="Solicitações totais"
              value={metrics.totalRequests.toString()}
              caption="Fluxo completo desde a solicitação ao pagamento."
              icon={Wallet}
              variant="neutral"
              trend={calculateTrend(metrics.totalRequests, previousMetrics?.totalRequests || null)}
            />
            <MetricCard
              title="Valor total programado"
              value={formatCurrencyBRL(totalProgrammedAmount)}
              caption="Somatório de todas as solicitações no período."
              icon={TrendingUp}
              variant="info"
              trend={calculateTrend(totalProgrammedAmount, previousMetrics?.amounts.gross || null)}
            />
            <MetricCard
              title="Pagamentos concluídos"
              value={approvedCount.toString()}
              caption="Solicitações finalizadas com comprovante."
              icon={CheckCircle2}
              variant="success"
              trend={calculateTrend(
                approvedCount,
                previousMetrics?.totalsByStatus
                  ?.filter((item) => COMPLETED_STATUSES.includes(item.status as any))
                  .reduce((acc, curr) => acc + curr.count, 0) || null
              )}
            />
            <MetricCard
              title="Alertas críticos"
              value={`${metrics.overdueCount}${metrics.dueSoonCount > 0 ? ` + ${metrics.dueSoonCount}` : ''}`}
              caption={metrics.dueSoonCount > 0 
                ? `${metrics.overdueCount} vencidas, ${metrics.dueSoonCount} próximas ao vencimento`
                : "Solicitações fora do SLA ou sem disponibilidade."
              }
              icon={AlertTriangle}
              variant="danger"
            />
          </div>
        </div>

        {/* Métricas Secundárias (KPIs) */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-japhub-gray-medium">Indicadores de Performance</h3>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <MetricCard
              title="Taxa de conclusão"
              value={formatPercent(completionRate)}
              caption={`${approvedCount} de ${metrics.totalRequests} solicitações finalizadas.`}
              icon={CheckCircle2}
              variant="success"
              trend={calculateTrend(
                completionRate,
                previousMetrics && previousMetrics.totalRequests > 0
                  ? ((previousMetrics.totalsByStatus
                      ?.filter((item) => COMPLETED_STATUSES.includes(item.status as any))
                      .reduce((acc, curr) => acc + curr.count, 0) || 0) /
                      previousMetrics.totalRequests) * 100
                  : null
              )}
            />
            <MetricCard
              title="Solicitações em andamento"
              value={(metrics.totalRequests - approvedCount).toString()}
              caption="Solicitações aguardando processamento ou aprovação."
              icon={Clock}
              variant="warning"
              trend={calculateTrend(
                metrics.totalRequests - approvedCount,
                previousMetrics 
                  ? previousMetrics.totalRequests - (previousMetrics.totalsByStatus
                      ?.filter((item) => COMPLETED_STATUSES.includes(item.status as any))
                      .reduce((acc, curr) => acc + curr.count, 0) || 0)
                  : null
              )}
            />
          </div>
        </div>
      </section>

      {/* Seção de Ações Pendentes */}
      {(hasApprovePermission || hasExecutePermission) && (
      <section className="space-y-8">
          <div>
            <h2 className="mb-2 font-sans text-3xl font-bold text-japhub-black">Ações Pendentes</h2>
            <p className="text-sm text-japhub-gray-medium">Solicitações que requerem sua atenção</p>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Compliance Pendente */}
            {hasApprovePermission && (
              <div className="glass-card p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-info-500 p-2 text-white">
                      <ShieldCheck className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg text-japhub-black">Compliance Pendente</h3>
                      <p className="text-sm text-japhub-gray-medium">Revisão de documentação</p>
                    </div>
                  </div>
                  {compliancePendingRequests.length > 0 && (
                    <span className="rounded-full bg-info-500 text-white text-xs font-semibold px-3 py-1">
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
                  <div className="text-center py-12">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-success-50 mb-4">
                      <CheckCircle2 className="h-8 w-8 text-success-600" />
                    </div>
                    <h4 className="font-semibold text-base text-japhub-black mb-1">Tudo em dia!</h4>
                    <p className="text-sm text-japhub-gray-medium max-w-xs mx-auto">
                      Não há solicitações aguardando análise de compliance no momento.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {compliancePendingRequests.slice(0, 3).map((request) => {
                      const urgency = calculateUrgency(request.dueDate);
                      return (
                        <div
                          key={request.id}
                          className="p-4 border border-neutral-200 rounded-lg hover:border-info-300 transition-colors cursor-pointer"
                          onClick={() => navigate('/jappay/compliance')}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-sm text-japhub-black truncate">{request.expenseType}</p>
                              <p className="text-xs text-japhub-gray-medium mt-1">
                                {formatCurrencyBRL(request.amount || 0)} • {request.costCenter}
                              </p>
                              {urgency && (
                                <span className={`inline-block mt-2 text-xs font-semibold px-2 py-0.5 rounded-full border ${urgency.className}`}>
                                  {urgency.label}
                                </span>
                              )}
                            </div>
                            <StatusBadge value={request.status} />
                          </div>
                        </div>
                      );
                    })}
                    {compliancePendingRequests.length > 3 && (
                      <Link
                        to="/jappay/compliance"
                        className="block text-center text-sm font-medium text-japhub-gray-medium transition-colors hover:text-japhub-black pt-2"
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
              <div className="glass-card p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-success-500 p-2 text-white">
                      <CreditCard className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg text-japhub-black">Pagamentos Pendentes</h3>
                      <p className="text-sm text-japhub-gray-medium">Aguardando programação/execução</p>
                    </div>
                  </div>
                  {paymentPendingRequests.length > 0 && (
                    <span className="rounded-full bg-success-500 text-white text-xs font-semibold px-3 py-1">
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
                  <div className="text-center py-12">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-success-50 mb-4">
                      <CheckCircle2 className="h-8 w-8 text-success-600" />
                    </div>
                    <h4 className="font-semibold text-base text-japhub-black mb-1">Nada pendente!</h4>
                    <p className="text-sm text-japhub-gray-medium max-w-xs mx-auto">
                      Não há pagamentos aguardando programação ou execução no momento.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {paymentPendingRequests.slice(0, 3).map((request) => {
                      const urgency = calculateUrgency(request.dueDate);
                      return (
                        <div
                          key={request.id}
                          className="p-4 border border-neutral-200 rounded-lg hover:border-success-300 transition-colors cursor-pointer"
                          onClick={() => navigate('/jappay/scheduling')}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-sm text-japhub-black truncate">{request.expenseType}</p>
                              <p className="text-xs text-japhub-gray-medium mt-1">
                                {formatCurrencyBRL(request.amount || 0)} • {request.costCenter}
                              </p>
                              {urgency && (
                                <span className={`inline-block mt-2 text-xs font-semibold px-2 py-0.5 rounded-full border ${urgency.className}`}>
                                  {urgency.label}
                                </span>
                              )}
                            </div>
                            <StatusBadge value={request.status} />
                          </div>
                        </div>
                      );
                    })}
                    {paymentPendingRequests.length > 3 && (
                      <Link
                        to="/jappay/scheduling"
                        className="block text-center text-sm font-medium text-japhub-gray-medium transition-colors hover:text-japhub-black pt-2"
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

      {/* Seção de Distribuições e Análises - Apenas para usuários que podem ver todas as solicitações */}
      {canViewAll && (
        <section className="space-y-8">
          <div>
            <h2 className="mb-2 font-sans text-3xl font-bold text-japhub-black">Distribuições e Análises</h2>
            <p className="text-sm text-japhub-gray-medium">Visão analítica das solicitações</p>
          </div>

          {statusChartData.length === 0 && typeChartData.length === 0 ? (
            <div className="glass-card p-12 text-center">
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-neutral-100 mb-6">
                <BarChart3 className="h-10 w-10 text-japhub-gray-medium opacity-50" />
              </div>
              <h3 className="mb-2 font-sans text-xl font-semibold text-japhub-black">Nenhum dado disponível</h3>
              <p className="text-sm text-japhub-gray-medium max-w-md mx-auto mb-4">
                Não há solicitações no período selecionado para gerar análises.
              </p>
              <div className="flex items-center justify-center gap-2 text-xs text-japhub-gray-medium">
                <Info className="h-4 w-4" />
                <span>Tente alterar o filtro de período acima</span>
              </div>
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-2">
            {/* Gráfico de Status */}
            {statusChartData.length > 0 && (
              <div className="glass-card p-6">
                <div className="flex items-center gap-2 mb-6">
                  <PieChart className="h-5 w-5 text-japhub-gray-medium" />
                  <h3 className="font-semibold text-lg text-japhub-black">Distribuição por Status</h3>
                </div>
                <ResponsiveContainer width="100%" height={300}>
                  <RechartsPieChart>
                    <Pie
                      data={statusChartData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${(percent * 100).toFixed(0)}%`}
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {statusChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </RechartsPieChart>
                </ResponsiveContainer>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  {statusChartData.map((item, index) => (
                    <div key={index} className="flex items-center gap-2 text-sm">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: COLORS[index % COLORS.length] }}
                      />
                      <span className="text-japhub-gray-medium">{item.name}:</span>
                      <span className="font-semibold text-japhub-black">{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Gráfico de Tipo */}
            {typeChartData.length > 0 && (
              <div className="glass-card p-6">
                <div className="flex items-center gap-2 mb-6">
                  <BarChart3 className="h-5 w-5 text-japhub-gray-medium" />
                  <h3 className="font-semibold text-lg text-japhub-black">Distribuição por Tipo</h3>
                </div>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={typeChartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="value" fill="#2563EB" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
            </div>
          )}
        </section>
      )}

      {/* Seção de Timeline Temporal - Apenas para usuários que podem ver todas as solicitações */}
      {canViewAll && (
        <section className="space-y-8">
          <div>
            <h2 className="mb-2 font-sans text-3xl font-bold text-japhub-black">Evolução Temporal</h2>
            <p className="text-sm text-japhub-gray-medium">Volume e valores processados ao longo do tempo</p>
          </div>
          <TimelineChart data={timelineData} isLoading={isLoadingTimeline} />
        </section>
      )}

      {/* Ações Rápidas */}
      <section className="space-y-6">
        <div>
          <h2 className="mb-2 font-sans text-2xl font-semibold text-japhub-black">Ações Rápidas</h2>
          <p className="text-sm text-japhub-gray-medium">Acesso rápido às funcionalidades principais</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {canCreateRequests() && (
            <Link to="/jappay/requests">
              <div className="glass-card p-6 text-center hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
                <PlusCircle className="mx-auto h-8 w-8 text-japhub-gray-medium mb-3" />
                <p className="font-medium text-sm text-japhub-black">Nova Solicitação</p>
              </div>
            </Link>
          )}
          {canViewAll && (
            <Link to="/jappay/requests">
              <div className="glass-card p-6 text-center hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
                <FileText className="mx-auto h-8 w-8 text-japhub-gray-medium mb-3" />
                <p className="font-medium text-sm text-japhub-black">Ver Solicitações</p>
              </div>
            </Link>
          )}
          {hasApprovePermission && (
            <Link to="/jappay/compliance">
              <div className="glass-card p-6 text-center hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
                <ShieldCheck className="mx-auto h-8 w-8 text-japhub-gray-medium mb-3" />
                <p className="font-medium text-sm text-japhub-black">Compliance</p>
              </div>
            </Link>
          )}
          {hasExecutePermission && (
            <Link to="/jappay/scheduling">
              <div className="glass-card p-6 text-center hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
                <CreditCard className="mx-auto h-8 w-8 text-japhub-gray-medium mb-3" />
                <p className="font-medium text-sm text-japhub-black">Programação</p>
          </div>
            </Link>
          )}
        </div>
      </section>
    </div>
  );
};
