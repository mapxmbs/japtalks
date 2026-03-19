import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Wallet,
  Building2,
  Clock,
  AlertCircle,
  DollarSign,
  TrendingUp,
  FileText,
  CheckCircle2,
  XCircle,
  Activity,
  Calendar,
  Percent,
  PieChart,
  Package,
  type LucideIcon,
} from 'lucide-react';
import { useModuleSidebar } from '../hooks/useModuleSidebar';
import { LoadingSpinner } from '@japhub/shared';
import { japFinanceApi } from '../services/japFinanceApi';
import { formatCurrencyBRL, formatPercent } from '../utils/transformers';
import { getDisplayStatus, getStatusStyle } from '../utils/status';
import { DashboardMetrics, PaymentRequest } from '../services/types';
import { TimelineData } from '../services/types';
import { KPICard } from '../components/dashboard/KPICard';
import { ChartSkeleton } from '../components/ui/ChartSkeleton';
import { TimelineChart } from '../components/dashboard/TimelineChart';
import {
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  Legend,
} from 'recharts';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const MODULE_ICONS: Record<string, LucideIcon> = {
  jappay: Wallet,
  'cost-centers': Building2,
  japreceive: Package,
};

const MODULE_DESCRIPTIONS: Record<string, string> = {
  jappay: 'Fluxo integrado de contas a pagar, compliance e dashboard financeiro.',
  'cost-centers': 'Visão do gestor por departamento, saldos e orçamentos.',
  japreceive: 'Gestão de cobrança, metas e desempenho de colaboradores.',
};

const CHART_COLORS = ['#202121', '#059669', '#2563EB', '#D97706', '#DC2626'];

function getMonthRange() {
  const now = new Date();
  return {
    startDate: format(startOfMonth(now), 'yyyy-MM-dd'),
    endDate: format(endOfMonth(now), 'yyyy-MM-dd'),
  };
}

function formatRelativeTime(dateStr: string) {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);
  if (diffMins < 60) return `há ${diffMins} min`;
  if (diffHours < 24) return `há ${diffHours}h`;
  if (diffDays < 7) return `há ${diffDays} dia${diffDays > 1 ? 's' : ''}`;
  return format(date, "dd/MM 'às' HH:mm", { locale: ptBR });
}

export const HomeDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { filteredModules, getFirstAvailableRoute, isLoading: permissionsLoading } = useModuleSidebar();

  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [timelineData, setTimelineData] = useState<TimelineData | null>(null);
  const [recentRequests, setRecentRequests] = useState<PaymentRequest[]>([]);
  const [loadingMetrics, setLoadingMetrics] = useState(false);
  const [loadingTimeline, setLoadingTimeline] = useState(false);
  const [loadingActivity, setLoadingActivity] = useState(false);

  const hasJappayAccess = useMemo(
    () => filteredModules.some((m) => m.id === 'jappay'),
    [filteredModules]
  );
  const hasJAPBudgetAccess = useMemo(
    () => filteredModules.some((m) => m.id === 'cost-centers'),
    [filteredModules]
  );

  const monthRange = useMemo(() => getMonthRange(), []);

  useEffect(() => {
    const hasAnyAccess = hasJappayAccess || hasJAPBudgetAccess;
    if (!hasAnyAccess) return;
    let cancelled = false;
    const fetchData = async () => {
      setLoadingMetrics(true);
      setLoadingTimeline(true);
      try {
        const metricsPromise = japFinanceApi.getDashboardMetrics({
          startDate: monthRange.startDate,
          endDate: monthRange.endDate,
        });
        const timelinePromise = hasJappayAccess
          ? japFinanceApi.getTimelineData({
              startDate: monthRange.startDate,
              endDate: monthRange.endDate,
            })
          : Promise.resolve(null);
        const [metricsRes, timelineRes] = await Promise.all([metricsPromise, timelinePromise]);
        if (!cancelled) {
          setMetrics(metricsRes);
          setTimelineData(timelineRes ?? null);
        }
      } catch {
        if (!cancelled) {
          setMetrics(null);
          setTimelineData(null);
        }
      } finally {
        if (!cancelled) {
          setLoadingMetrics(false);
          setLoadingTimeline(false);
        }
      }
    };
    fetchData();
    return () => {
      cancelled = true;
    };
  }, [hasJappayAccess, hasJAPBudgetAccess, monthRange.startDate, monthRange.endDate]);

  useEffect(() => {
    if (!hasJappayAccess) return;
    setLoadingActivity(true);
    japFinanceApi
      .listRequests({
        limit: 5,
        sortBy: 'updatedAt',
        sortOrder: 'desc',
      })
      .then((res) => {
        setRecentRequests(res.data ?? []);
      })
      .catch(() => setRecentRequests([]))
      .finally(() => setLoadingActivity(false));
  }, [hasJappayAccess]);

  const alerts = useMemo(() => {
    const list: { id: string; message: string; variant: 'warning' | 'error' }[] = [];
    if (!metrics) return list;
    if (metrics.overdueCount > 0) {
      list.push({
        id: 'overdue',
        message: `${metrics.overdueCount} conta(s) vencida(s)`,
        variant: 'error',
      });
    }
    if (metrics.amounts?.inApproval > 0) {
      list.push({
        id: 'pending-approval',
        message: 'Pagamentos aguardando aprovação',
        variant: 'warning',
      });
    }
    const bm = metrics.budgetMetrics;
    if (bm?.warningsCount && bm.warningsCount > 0) {
      list.push({
        id: 'budget-warning',
        message: `${bm.warningsCount} centro(s) de custo com orçamento acima do recomendado`,
        variant: 'warning',
      });
    }
    if (bm?.topCostCenters?.some((c) => c.utilizationRate >= 90)) {
      list.push({
        id: 'budget-90',
        message: 'Alguns departamentos acima de 90% do orçamento',
        variant: 'warning',
      });
    }
    return list;
  }, [metrics]);

  const statusChartData = useMemo(() => {
    if (!metrics?.totalsByStatus?.length) return [];
    return metrics.totalsByStatus
      .filter((s) => s.count > 0)
      .map((s) => ({ name: getStatusStyle(s.status).label, value: s.count }));
  }, [metrics?.totalsByStatus]);


  const handleModuleClick = (moduleId: string) => {
    const module = filteredModules.find((m) => m.id === moduleId);
    if (module) navigate(getFirstAvailableRoute(module));
  };

  if (permissionsLoading) {
    return (
      <div className="flex items-center justify-center min-h-[280px] rounded-xl border border-gray-200 bg-japhub-gray-light">
        <div className="flex flex-col items-center gap-3">
          <LoadingSpinner size="md" color="gray" />
          <p className="text-sm font-medium text-japhub-gray-medium">Carregando...</p>
        </div>
      </div>
    );
  }

  if (filteredModules.length === 0) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm p-8 sm:p-10 text-center">
        <div className="w-14 h-14 rounded-xl bg-japhub-gray-light border border-gray-200 flex items-center justify-center mx-auto mb-4">
          <Wallet className="w-7 h-7 text-japhub-gray-medium" />
        </div>
        <h2 className="text-xl font-bold text-japhub-text mb-2">Sem acesso aos módulos</h2>
        <p className="text-sm text-japhub-gray-medium max-w-md mx-auto">
          Entre em contato com o administrador do sistema.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 space-y-8">
      {/* SECTION 1 — Module cards */}
      <section className="w-full min-w-0">
        <div className="mb-4">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-japhub-text">
            Selecione um módulo
          </h2>
          <p className="text-sm text-japhub-gray-medium mt-0.5">
            Escolha o módulo que deseja acessar
          </p>
        </div>
        <div className="grid w-full grid-cols-1 sm:grid-cols-2 gap-4">
          {filteredModules.map((module) => {
            const Icon = MODULE_ICONS[module.id] || Wallet;
            const description = MODULE_DESCRIPTIONS[module.id] || '';
            return (
              <button
                key={module.id}
                type="button"
                onClick={() => handleModuleClick(module.id)}
                className="flex flex-col items-center text-center rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 shadow-sm transition-all duration-200 hover:border-japhub-gray-dark hover:bg-japhub-gray-light/50 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/30 focus:ring-offset-2"
              >
                <div className="w-12 h-12 rounded-xl bg-japhub-gray-light flex items-center justify-center mb-4 shadow-sm">
                  <Icon className="w-6 h-6 text-black" strokeWidth={2} />
                </div>
                <h3 className="text-2xl font-bold text-japhub-text mb-1">{module.label}</h3>
                <p className="text-sm text-japhub-gray-medium leading-relaxed">{description}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* SECTION 2 — KPI cards: uma linha por módulo, grid 4 colunas em telas grandes */}
      {(hasJappayAccess || hasJAPBudgetAccess) && (
        <section className="w-full min-w-0 space-y-6">
          <h2 className="text-lg font-semibold text-japhub-text">Indicadores</h2>

          {hasJappayAccess && (
            <div className="w-full min-w-0">
              <h3 className="text-sm font-medium text-japhub-gray-medium mb-3">JAPPay</h3>
              <div className="grid w-full grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
                <KPICard
                  label="Contas vencidas"
                  value={loadingMetrics ? '—' : String(metrics?.overdueCount ?? 0)}
                  icon={AlertCircle}
                  variant={(metrics?.overdueCount ?? 0) > 0 ? 'error' : 'neutral'}
                />
                <KPICard
                  label="A vencer em breve"
                  value={loadingMetrics ? '—' : String(metrics?.dueSoonCount ?? 0)}
                  icon={Clock}
                  variant="neutral"
                />
                <KPICard
                  label="Total a pagar (mês)"
                  value={
                    loadingMetrics ? '—' : formatCurrencyBRL(metrics?.amounts?.pending ?? 0)
                  }
                  icon={DollarSign}
                  variant="neutral"
                />
                <KPICard
                  label="Em aprovação"
                  value={
                    loadingMetrics ? '—' : formatCurrencyBRL(metrics?.amounts?.inApproval ?? 0)
                  }
                  icon={FileText}
                  variant="neutral"
                />
              </div>
            </div>
          )}

          {hasJAPBudgetAccess && metrics?.budgetMetrics && (
            <div className="w-full min-w-0">
              <h3 className="text-sm font-medium text-japhub-gray-medium mb-3">JAPBudget</h3>
              <div className="grid w-full grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
                <KPICard
                  label="Orçamento utilizado"
                  value={
                    loadingMetrics
                      ? '—'
                      : formatPercent(metrics.budgetMetrics.utilizationRate ?? 0)
                  }
                  icon={Percent}
                  variant="neutral"
                />
                <KPICard
                  label="Saldo disponível"
                  value={
                    loadingMetrics
                      ? '—'
                      : formatCurrencyBRL(metrics.budgetMetrics.availableBudget ?? 0)
                  }
                  icon={TrendingUp}
                  variant="neutral"
                />
                <KPICard
                  label="Acima do orçamento"
                  value={
                    loadingMetrics
                      ? '—'
                      : String(metrics.budgetMetrics.warningsCount ?? 0)
                  }
                  icon={AlertCircle}
                  variant={(metrics.budgetMetrics.warningsCount ?? 0) > 0 ? 'warning' : 'neutral'}
                />
                <KPICard
                  label="Previsão (mês)"
                  value={
                    loadingMetrics
                      ? '—'
                      : formatCurrencyBRL(metrics.budgetMetrics.usedBudget ?? 0)
                  }
                  icon={Calendar}
                  variant="neutral"
                />
              </div>
            </div>
          )}
        </section>
      )}

      {/* SECTION 3 — Charts: distribuição em grid, gráfico único ocupa largura total */}
      {(hasJappayAccess || hasJAPBudgetAccess) && (
        <section className="w-full min-w-0 space-y-6">
          <h2 className="text-lg font-semibold text-japhub-text">Visão geral</h2>
          <div className="grid w-full grid-cols-1 lg:grid-cols-2 gap-6">
            {hasJappayAccess && (
              <>
                {loadingTimeline ? (
                  <div className={statusChartData.length === 0 ? 'lg:col-span-2' : ''}>
                    <ChartSkeleton height={320} />
                  </div>
                ) : (
                  <div className={statusChartData.length === 0 ? 'lg:col-span-2' : ''}>
                    <TimelineChart data={timelineData} isLoading={loadingTimeline} />
                  </div>
                )}
                {statusChartData.length > 0 && (
                  <div className="rounded-xl border border-gray-200 bg-white p-4 sm:p-5 shadow-sm min-w-0">
                    <h3 className="text-base font-medium text-japhub-text mb-4 flex items-center gap-2">
                      <PieChart className="h-5 w-5 text-japhub-gray-medium" />
                      Status das solicitações
                    </h3>
                    <ResponsiveContainer width="100%" height={300}>
                      <RechartsPieChart>
                        <Pie
                          data={statusChartData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="45%"
                          outerRadius={100}
                          labelLine={false}
                        >
                          {statusChartData.map((_, i) => (
                            <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                          ))}
                        </Pie>
                        <RechartsTooltip
                          formatter={(value: number, name: string) => [value, name]}
                        />
                        <Legend
                          layout="vertical"
                          align="right"
                          verticalAlign="middle"
                          formatter={(value) => (
                            <span className="text-xs text-japhub-text">{value}</span>
                          )}
                        />
                      </RechartsPieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      )}

      {/* SECTION 4 — Recent activity */}
      {hasJappayAccess && (
        <section className="w-full min-w-0">
          <h2 className="text-lg font-semibold text-japhub-text mb-4 flex items-center gap-2">
            <Activity className="h-5 w-5 text-japhub-gray-medium" />
            Atividade recente
          </h2>
          <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
            {loadingActivity ? (
              <div className="p-6 flex justify-center">
                <LoadingSpinner size="sm" color="gray" />
              </div>
            ) : recentRequests.length === 0 ? (
              <p className="p-6 text-sm text-japhub-gray-medium">Nenhuma atividade recente.</p>
            ) : (
              <ul className="divide-y divide-gray-200">
                {recentRequests.map((req) => {
                  const displayStatus = getDisplayStatus(req);
                  const statusInfo = getStatusStyle(displayStatus);
                  const Icon =
                    req.status === 'PAID' || req.status === 'CLOSED'
                      ? CheckCircle2
                      : req.status === 'BUDGET_REJECTED' || req.status === 'COMPLIANCE_REJECTED' || req.status === 'CANCELED'
                        ? XCircle
                        : FileText;
                  return (
                    <li key={req.id} className="flex items-center gap-3 px-4 py-3 hover:bg-japhub-gray-light/50">
                      <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-japhub-gray-light flex items-center justify-center">
                        <Icon className="h-4 w-4 text-japhub-text" strokeWidth={2} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-japhub-text truncate">
                          {statusInfo.label} — {req.supplierName || req.documentNumber || 'Solicitação'} —{' '}
                          {formatCurrencyBRL(req.amount)}
                        </p>
                        <p className="text-xs text-japhub-gray-medium">
                          {formatRelativeTime(req.updatedAt || req.createdAt)}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      )}

      {/* SECTION 5 — Alerts */}
      {alerts.length > 0 && (
        <section className="w-full min-w-0">
          <h2 className="text-lg font-semibold text-japhub-text mb-4 flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-warning-600" />
            Alertas
          </h2>
          <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
            <ul className="divide-y divide-gray-200">
              {alerts.map((a) => (
                <li
                  key={a.id}
                  className={`flex items-center gap-3 px-4 py-3 ${
                    a.variant === 'error' ? 'bg-error-50' : 'bg-warning-50'
                  }`}
                >
                  <AlertCircle
                    className={`h-5 w-5 flex-shrink-0 ${
                      a.variant === 'error' ? 'text-error-600' : 'text-warning-600'
                    }`}
                    strokeWidth={2}
                  />
                  <p
                    className={`text-sm font-medium ${
                      a.variant === 'error' ? 'text-error-800' : 'text-warning-800'
                    }`}
                  >
                    {a.message}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </div>
  );
};
