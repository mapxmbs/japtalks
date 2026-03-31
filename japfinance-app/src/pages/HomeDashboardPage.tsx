import React, { useEffect, useState, useMemo } from 'react';
import {
  Clock,
  AlertCircle,
  AlertTriangle,
  DollarSign,
  TrendingUp,
  FileText,
  CheckCircle2,
  XCircle,
  Percent,
  CheckCircle,
  Wallet,
  Building2,
  ArrowRight,
  BarChart3,
  Users,
  CreditCard,
  Activity,
  Landmark,
  Package,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { useModuleSidebar } from '../hooks/useModuleSidebar';
import { DesignTokens, LoadingSpinner } from '@japhub/shared';
import { japFinanceApi } from '../services/japFinanceApi';
import { japreceiveApi } from '../services/japreceive/japreceiveApi';
import type { JapReceiveDashboardStats } from '../services/japreceive/types';
import { formatCurrencyBRL, formatPercent } from '../utils/transformers';
import { getDisplayStatus, getStatusStyle } from '../utils/status';
import { DashboardMetrics, PaymentRequest, TimelineData, PaymentMethod } from '../services/types';
import { KPICard } from '../components/dashboard/KPICard';
import { TimelineChart } from '../components/dashboard/TimelineChart';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';

type AnalyticsView = 'timeline' | 'byStatus' | 'bySupplier' | 'byMethod' | 'bySector';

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

function getStatusIconConfig(status: string) {
  if (status === 'PAID' || status === 'CLOSED') {
    return { Icon: CheckCircle2, iconBg: 'bg-success-100', color: 'text-success-600' };
  }
  if (status === 'BUDGET_REJECTED' || status === 'COMPLIANCE_REJECTED' || status === 'CANCELED') {
    return { Icon: XCircle, iconBg: 'bg-error-100', color: 'text-error-600' };
  }
  if (status === 'BUDGET_WARNING') {
    return { Icon: AlertTriangle, iconBg: 'bg-warning-100', color: 'text-warning-600' };
  }
  return { Icon: FileText, iconBg: 'bg-japhub-gray-light', color: 'text-japhub-gray-medium' };
}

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

const SECTOR_BAR_COLORS = [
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
  { id: 'bySector', label: 'Por setor', icon: Landmark },
];

export const HomeDashboardPage: React.FC = () => {
  const { filteredModules, getFirstAvailableRoute, isLoading: permissionsLoading } = useModuleSidebar();

  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [timelineData, setTimelineData] = useState<TimelineData | null>(null);
  const [recentRequests, setRecentRequests] = useState<PaymentRequest[]>([]);
  const [loadingMetrics, setLoadingMetrics] = useState(false);
  const [loadingTimeline, setLoadingTimeline] = useState(false);
  const [loadingActivity, setLoadingActivity] = useState(false);
  const [activeView, setActiveView] = useState<AnalyticsView>('timeline');
  const [receiveStats, setReceiveStats] = useState<JapReceiveDashboardStats | null>(null);
  const [loadingReceive, setLoadingReceive] = useState(false);

  const hasJappayAccess = useMemo(
    () => filteredModules.some((m) => m.id === 'jappay'),
    [filteredModules]
  );
  const hasJAPBudgetAccess = useMemo(
    () => filteredModules.some((m) => m.id === 'cost-centers'),
    [filteredModules]
  );
  const hasJapReceiveAccess = useMemo(
    () => filteredModules.some((m) => m.id === 'japreceive'),
    [filteredModules],
  );
  const japReceiveModule = useMemo(
    () => filteredModules.find((m) => m.id === 'japreceive'),
    [filteredModules],
  );
  const japReceiveEntry = japReceiveModule ? getFirstAvailableRoute(japReceiveModule) : '/japreceive';

  const monthRange = useMemo(() => getMonthRange(), []);

  useEffect(() => {
    const hasAnyAccess = hasJappayAccess || hasJAPBudgetAccess || hasJapReceiveAccess;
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
  }, [hasJappayAccess, hasJAPBudgetAccess, hasJapReceiveAccess, monthRange.startDate, monthRange.endDate]);

  useEffect(() => {
    if (!hasJapReceiveAccess) return;
    setLoadingReceive(true);
    japreceiveApi
      .getDashboardStats()
      .then((stats) => setReceiveStats(stats))
      .catch(() => setReceiveStats(null))
      .finally(() => setLoadingReceive(false));
  }, [hasJapReceiveAccess]);

  useEffect(() => {
    if (!hasJappayAccess) return;
    setLoadingActivity(true);
    japFinanceApi
      .listRequests({ limit: 3, sortBy: 'updatedAt', sortOrder: 'desc' })
      .then((res) => setRecentRequests(res.data ?? []))
      .catch(() => setRecentRequests([]))
      .finally(() => setLoadingActivity(false));
  }, [hasJappayAccess]);

  const jappayAlerts = useMemo(() => {
    const list: { id: string; title: string; description: string; variant: 'warning' | 'error'; to: string }[] = [];
    if (!metrics) return list;
    if (metrics.overdueCount > 0) {
      list.push({
        id: 'overdue',
        title: `${metrics.overdueCount} conta(s) vencida(s)`,
        description: 'Pagamentos com vencimento ultrapassado.',
        variant: 'error',
        to: '/jappay/accounts-payable?filter=overdue',
      });
    }
    if (metrics.amounts?.inApproval > 0) {
      list.push({
        id: 'pending-approval',
        title: 'Aguardando aprovação',
        description: `${formatCurrencyBRL(metrics.amounts.inApproval)} pendentes de revisão.`,
        variant: 'warning',
        to: '/jappay/requests',
      });
    }
    return list;
  }, [metrics]);

  const budgetAlerts = useMemo(() => {
    const list: { id: string; title: string; description: string; variant: 'warning' | 'error'; to: string }[] = [];
    if (!metrics) return list;
    const bm = metrics.budgetMetrics;
    if (bm?.warningsCount && bm.warningsCount > 0) {
      list.push({
        id: 'budget-warning',
        title: `${bm.warningsCount} centro(s) acima do recomendado`,
        description: 'Centros de custo com utilização elevada.',
        variant: 'warning',
        to: '/cost-centers',
      });
    }
    return list;
  }, [metrics]);

  if (permissionsLoading) {
    return (
      <div className="flex items-center justify-center min-h-[280px]">
        <div className="flex flex-col items-center gap-3">
          <LoadingSpinner size="md" color="gray" />
          <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium')}>Carregando...</p>
        </div>
      </div>
    );
  }

  const hasAnyAccess = hasJappayAccess || hasJAPBudgetAccess || hasJapReceiveAccess;
  const overdueCount = metrics?.overdueCount ?? 0;
  const topCostCenters = metrics?.budgetMetrics?.topCostCenters ?? [];
  const totalsByStatus = metrics?.totalsByStatus ?? [];
  const topSuppliers = metrics?.topSuppliers ?? [];
  const methodDistribution = metrics?.paymentMethodDistribution ?? [];
  const maxStatusCount = Math.max(...totalsByStatus.map((s) => s.count), 1);
  const maxSupplierAmount = Math.max(...topSuppliers.map((s) => s.totalAmount), 1);

  return (
    <div className={DesignTokens.spacing.section}>
      {/* === Barra de KPIs compacta === */}
      {hasAnyAccess && (
        <section className={clsx(DesignTokens.japhub.card.baseBordered, 'overflow-hidden')}>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-x divide-zinc-200">
            {hasJappayAccess && (
              <>
                <KPICard
                  label="Contas vencidas"
                  value={loadingMetrics ? '—' : String(overdueCount)}
                  icon={AlertCircle}
                  valueColor={overdueCount > 0 ? 'text-error-600' : undefined}
                  to="/jappay/accounts-payable?filter=overdue"
                />
                <KPICard
                  label="A vencer em breve"
                  value={loadingMetrics ? '—' : String(metrics?.dueSoonCount ?? 0)}
                  icon={Clock}
                  to="/jappay/accounts-payable?filter=due-soon"
                />
                <KPICard
                  label="Total a pagar"
                  value={loadingMetrics ? '—' : formatCurrencyBRL(metrics?.amounts?.pending ?? 0)}
                  icon={DollarSign}
                  to="/jappay/requests"
                />
              </>
            )}
            {hasJAPBudgetAccess && metrics?.budgetMetrics && (
              <>
                <KPICard
                  label="Saldo disponível"
                  value={loadingMetrics ? '—' : formatCurrencyBRL(metrics.budgetMetrics.availableBudget ?? 0)}
                  icon={TrendingUp}
                  to="/cost-centers"
                />
                <KPICard
                  label="Orçamento utilizado"
                  value={loadingMetrics ? '—' : formatPercent(metrics.budgetMetrics.utilizationRate ?? 0)}
                  icon={Percent}
                  to="/cost-centers"
                />
              </>
            )}
          </div>
        </section>
      )}

      {/* === Containers dos módulos === */}
      <div
        className={clsx(
          'grid gap-5',
          hasJapReceiveAccess ? 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3' : 'grid-cols-1 lg:grid-cols-2',
        )}
      >
        {/* --- Container JAPPay --- */}
        {hasJappayAccess && (
          <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-5 space-y-4 overflow-hidden')}>
            {/* Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <Wallet className={clsx('w-5 h-5 flex-shrink-0', DesignTokens.japhub.text.primary)} strokeWidth={1.8} />
                <h2 className={clsx(DesignTokens.typography.cardTitle, '!text-japhub-gray-dark truncate')}>JAPPay</h2>
              </div>
              <Link
                to="/jappay/dashboard"
                className={clsx(DesignTokens.japhub.button.primary, '!text-sm')}
              >
                Acessar
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Mini KPIs */}
            <div className="grid grid-cols-3 gap-3">
              <Link
                to="/jappay/accounts-payable?filter=overdue"
                className={clsx('rounded-lg px-3 py-2 transition-colors overflow-hidden', DesignTokens.japhub.bg.light, 'hover:bg-japhub-gray-medium/10')}
              >
                <p className={clsx(DesignTokens.typography.bodySmall, '!text-sm !text-japhub-gray-medium truncate')}>Vencidas</p>
                <p className={clsx(DesignTokens.typography.valueSmall, '!tabular-nums truncate', overdueCount > 0 ? '!text-error-600' : '!text-japhub-gray-dark')}>
                  {loadingMetrics ? '—' : overdueCount}
                </p>
              </Link>
              <Link
                to="/jappay/accounts-payable?filter=due-soon"
                className={clsx('rounded-lg px-3 py-2 transition-colors overflow-hidden', DesignTokens.japhub.bg.light, 'hover:bg-japhub-gray-medium/10')}
              >
                <p className={clsx(DesignTokens.typography.bodySmall, '!text-sm !text-japhub-gray-medium truncate')}>A vencer</p>
                <p className={clsx(DesignTokens.typography.valueSmall, '!tabular-nums !text-japhub-gray-dark truncate')}>
                  {loadingMetrics ? '—' : (metrics?.dueSoonCount ?? 0)}
                </p>
              </Link>
              <Link
                to="/jappay/requests"
                className={clsx('rounded-lg px-3 py-2 transition-colors overflow-hidden', DesignTokens.japhub.bg.light, 'hover:bg-japhub-gray-medium/10')}
              >
                <p className={clsx(DesignTokens.typography.bodySmall, '!text-sm !text-japhub-gray-medium truncate')}>Total a pagar</p>
                <p className={clsx(DesignTokens.typography.valueSmall, '!tabular-nums !text-japhub-gray-dark truncate')}>
                  {loadingMetrics ? '—' : formatCurrencyBRL(metrics?.amounts?.pending ?? 0)}
                </p>
              </Link>
            </div>

            {/* Atividade recente */}
            <div>
              <h3 className={clsx(DesignTokens.japhub.card.sectionLabel, 'mb-2')}>
                Atividade recente
              </h3>
              {loadingActivity ? (
                <div className="space-y-2">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="flex items-center gap-2.5 py-2 animate-pulse">
                      <div className="h-7 w-7 rounded-lg bg-zinc-200 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="h-3.5 w-3/4 bg-zinc-200 rounded mb-1" />
                        <div className="h-3 w-1/2 bg-zinc-200 rounded" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : recentRequests.length === 0 ? (
                <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium py-2')}>Nenhuma atividade recente.</p>
              ) : (
                <ul className="divide-y divide-zinc-100">
                  {recentRequests.map((req) => {
                    const displayStatus = getDisplayStatus(req);
                    const statusInfo = getStatusStyle(displayStatus);
                    const { Icon, iconBg, color } = getStatusIconConfig(req.status);
                    return (
                      <li key={req.id}>
                        <Link
                          to={`/jappay/requests?requestId=${req.id}`}
                          className="flex items-center gap-2.5 py-2 -mx-1 px-1 rounded-md hover:bg-japhub-gray-light/50 transition-colors"
                        >
                          <div className={clsx('flex-shrink-0 w-7 h-7 rounded-lg flex items-center justify-center', iconBg)}>
                            <Icon className={clsx('h-3.5 w-3.5', color)} strokeWidth={2} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-dark truncate')}>
                              <span className="font-medium">
                                {req.supplierName || req.documentNumber || 'Solicitação'}
                              </span>
                              {' '}
                              <span className={DesignTokens.japhub.text.secondary}>{statusInfo.label}</span>
                            </p>
                          </div>
                          <span className={clsx(DesignTokens.typography.label, '!text-japhub-gray-dark !tabular-nums flex-shrink-0')}>
                            {formatCurrencyBRL(req.amount)}
                          </span>
                          <span className={clsx('text-sm flex-shrink-0 hidden sm:inline', DesignTokens.japhub.text.secondary)}>
                            {formatRelativeTime(req.updatedAt || req.createdAt)}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Alertas JAPPay */}
            {jappayAlerts.length > 0 && (
              <div className="space-y-2">
                {jappayAlerts.map((a) => {
                  const isError = a.variant === 'error';
                  return (
                    <Link
                      key={a.id}
                      to={a.to}
                      className={clsx(
                        'flex items-start gap-2.5 rounded-lg px-3 py-2.5 border-l-[3px] transition-opacity hover:opacity-80',
                        isError ? 'bg-error-50 border-l-error-500' : 'bg-warning-50 border-l-warning-500'
                      )}
                    >
                      <AlertTriangle
                        className={clsx('h-4 w-4 flex-shrink-0 mt-0.5', isError ? 'text-error-600' : 'text-warning-600')}
                        strokeWidth={2}
                      />
                      <div className="min-w-0">
                        <p className={clsx(DesignTokens.typography.label, '!text-japhub-gray-dark')}>{a.title}</p>
                        <p className={clsx('text-sm mt-0.5', DesignTokens.japhub.text.secondary)}>{a.description}</p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* --- Container JAPBudget --- */}
        {hasJAPBudgetAccess && (
          <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-5 space-y-4 overflow-hidden')}>
            {/* Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <Building2 className={clsx('w-5 h-5 flex-shrink-0', DesignTokens.japhub.text.primary)} strokeWidth={1.8} />
                <h2 className={clsx(DesignTokens.typography.cardTitle, '!text-japhub-gray-dark truncate')}>JAPBudget</h2>
              </div>
              <Link
                to="/cost-centers"
                className={clsx(DesignTokens.japhub.button.primary, '!text-sm')}
              >
                Acessar
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Mini KPIs */}
            {metrics?.budgetMetrics && (
              <div className="grid grid-cols-2 gap-3">
                <Link
                  to="/cost-centers"
                  className={clsx('rounded-lg px-3 py-2 transition-colors overflow-hidden', DesignTokens.japhub.bg.light, 'hover:bg-japhub-gray-medium/10')}
                >
                  <p className={clsx(DesignTokens.typography.bodySmall, '!text-sm !text-japhub-gray-medium truncate')}>Saldo disponível</p>
                  <p className={clsx(DesignTokens.typography.valueSmall, '!tabular-nums !text-japhub-gray-dark truncate')}>
                    {loadingMetrics ? '—' : formatCurrencyBRL(metrics.budgetMetrics.availableBudget ?? 0)}
                  </p>
                </Link>
                <Link
                  to="/cost-centers"
                  className={clsx('rounded-lg px-3 py-2 transition-colors overflow-hidden', DesignTokens.japhub.bg.light, 'hover:bg-japhub-gray-medium/10')}
                >
                  <p className={clsx(DesignTokens.typography.bodySmall, '!text-sm !text-japhub-gray-medium truncate')}>Utilização</p>
                  <p className={clsx(DesignTokens.typography.valueSmall, '!tabular-nums !text-japhub-gray-dark truncate')}>
                    {loadingMetrics ? '—' : formatPercent(metrics.budgetMetrics.utilizationRate ?? 0)}
                  </p>
                </Link>
              </div>
            )}

            {/* Top centros de custo */}
            <div>
              <h3 className={clsx(DesignTokens.japhub.card.sectionLabel, 'mb-2')}>
                Centros de custo
              </h3>
              {loadingMetrics ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="animate-pulse">
                      <div className="h-3.5 w-2/3 bg-zinc-200 rounded mb-1.5" />
                      <div className="h-2 w-full bg-zinc-200 rounded" />
                    </div>
                  ))}
                </div>
              ) : topCostCenters.length === 0 ? (
                <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium py-2')}>Nenhum centro de custo cadastrado.</p>
              ) : (
                <ul className="space-y-3">
                  {topCostCenters.slice(0, 4).map((cc) => {
                    const rate = Math.min(cc.utilizationRate, 100);
                    const isHigh = rate >= 80;
                    return (
                      <li key={cc.costCenterCode}>
                        <div className="flex items-center justify-between gap-2 mb-1 min-w-0">
                          <span className={clsx(DesignTokens.typography.label, '!text-japhub-gray-dark min-w-0 flex-1 truncate')}>
                            {cc.costCenterName || cc.costCenterCode}
                          </span>
                          <span className={clsx('text-sm font-semibold tabular-nums flex-shrink-0', isHigh ? 'text-warning-600' : DesignTokens.japhub.text.secondary)}>
                            {formatPercent(rate)}
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-zinc-200 rounded-full overflow-hidden">
                          <div
                            className={clsx('h-full rounded-full transition-all duration-300', isHigh ? 'bg-warning-500' : 'bg-japhub-gray-dark')}
                            style={{ width: `${rate}%` }}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Alertas JAPBudget */}
            {budgetAlerts.length > 0 && (
              <div className="space-y-2">
                {budgetAlerts.map((a) => (
                  <Link
                    key={a.id}
                    to={a.to}
                    className="flex items-start gap-2.5 rounded-lg px-3 py-2.5 border-l-[3px] bg-warning-50 border-l-warning-500 transition-opacity hover:opacity-80"
                  >
                    <AlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5 text-warning-600" strokeWidth={2} />
                    <div className="min-w-0">
                      <p className={clsx(DesignTokens.typography.label, '!text-japhub-gray-dark')}>{a.title}</p>
                      <p className={clsx('text-sm mt-0.5', DesignTokens.japhub.text.secondary)}>{a.description}</p>
                    </div>
                  </Link>
                ))}
              </div>
            )}

            {!metrics?.budgetMetrics && !loadingMetrics && (
              <div className="text-center py-4">
                <CheckCircle className="h-8 w-8 text-japhub-gray-medium/40 mx-auto mb-2" strokeWidth={1.5} />
                <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium')}>Dados orçamentários indisponíveis.</p>
              </div>
            )}
          </section>
        )}

        {hasJapReceiveAccess && (
          <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-5 space-y-4 overflow-hidden')}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <Package className={clsx('w-5 h-5 flex-shrink-0', DesignTokens.japhub.text.primary)} strokeWidth={1.8} />
                <h2 className={clsx(DesignTokens.typography.cardTitle, '!text-japhub-gray-dark truncate')}>JAPReceive</h2>
              </div>
              <Link
                to={japReceiveEntry}
                className={clsx(DesignTokens.japhub.button.primary, '!text-sm')}
              >
                Acessar
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <Link
                to="/japreceive?section=titulos"
                className={clsx('rounded-lg px-3 py-2 transition-colors overflow-hidden', DesignTokens.japhub.bg.light, 'hover:bg-japhub-gray-medium/10')}
              >
                <p className={clsx(DesignTokens.typography.bodySmall, '!text-sm !text-japhub-gray-medium truncate')}>Títulos abertos</p>
                <p className={clsx(DesignTokens.typography.valueSmall, '!tabular-nums !text-japhub-gray-dark truncate')}>
                  {loadingReceive ? '—' : (receiveStats?.totalTitulosAbertos ?? 0)}
                </p>
              </Link>
              <Link
                to="/japreceive?section=dashboard"
                className={clsx('rounded-lg px-3 py-2 transition-colors overflow-hidden', DesignTokens.japhub.bg.light, 'hover:bg-japhub-gray-medium/10')}
              >
                <p className={clsx(DesignTokens.typography.bodySmall, '!text-sm !text-japhub-gray-medium truncate')}>Cobranças pendentes</p>
                <p className={clsx(DesignTokens.typography.valueSmall, '!tabular-nums !text-japhub-gray-dark truncate')}>
                  {loadingReceive ? '—' : (receiveStats?.cobrancasPendentes ?? 0)}
                </p>
              </Link>
              <Link
                to="/japreceive?section=serasa"
                className={clsx('rounded-lg px-3 py-2 transition-colors overflow-hidden', DesignTokens.japhub.bg.light, 'hover:bg-japhub-gray-medium/10')}
              >
                <p className={clsx(DesignTokens.typography.bodySmall, '!text-sm !text-japhub-gray-medium truncate')}>Negativados</p>
                <p className={clsx(DesignTokens.typography.valueSmall, '!tabular-nums truncate', (receiveStats?.totalNegativados ?? 0) > 0 ? '!text-error-600' : '!text-japhub-gray-dark')}>
                  {loadingReceive ? '—' : (receiveStats?.totalNegativados ?? 0)}
                </p>
              </Link>
            </div>

            <div>
              <h3 className={clsx(DesignTokens.japhub.card.sectionLabel, 'mb-2')}>
                Resumo financeiro
              </h3>
              {loadingReceive ? (
                <div className="space-y-2 animate-pulse">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-3.5 w-3/4 bg-zinc-200 rounded" />
                  ))}
                </div>
              ) : !receiveStats ? (
                <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium py-2')}>Dados indisponíveis.</p>
              ) : (
                <ul className="space-y-2.5">
                  <li className="flex items-center justify-between gap-2 min-w-0">
                    <span className={clsx('text-sm min-w-0 flex-1 truncate', DesignTokens.japhub.text.secondary)}>Previsão de entrada</span>
                    <span className={clsx(DesignTokens.typography.label, '!text-japhub-gray-dark tabular-nums flex-shrink-0')}>
                      {formatCurrencyBRL(receiveStats.previsaoEntrada)}
                    </span>
                  </li>
                  {(receiveStats.totalVencido ?? 0) > 0 && (
                    <li className="flex items-center justify-between gap-2 min-w-0">
                      <span className={clsx('text-sm min-w-0 flex-1 truncate', DesignTokens.japhub.text.secondary)}>Total vencido</span>
                      <span className="text-sm font-semibold text-error-600 tabular-nums flex-shrink-0">
                        {formatCurrencyBRL(receiveStats.totalVencido ?? 0)}
                      </span>
                    </li>
                  )}
                  <li className="flex items-center justify-between gap-2 min-w-0">
                    <span className={clsx('text-sm min-w-0 flex-1 truncate', DesignTokens.japhub.text.secondary)}>Em cobrança ativa</span>
                    <span className={clsx(DesignTokens.typography.label, '!text-japhub-gray-dark tabular-nums flex-shrink-0')}>
                      {formatCurrencyBRL(receiveStats.emCobrancaAtiva ?? 0)}
                    </span>
                  </li>
                  <li className="flex items-center justify-between gap-2 min-w-0">
                    <span className={clsx('text-sm min-w-0 flex-1 truncate', DesignTokens.japhub.text.secondary)}>Jurídico + Serasa</span>
                    <span className={clsx(DesignTokens.typography.label, '!text-japhub-gray-dark tabular-nums flex-shrink-0')}>
                      {receiveStats.totalJuridico + receiveStats.totalNegativados} títulos
                    </span>
                  </li>
                </ul>
              )}
            </div>
          </section>
        )}
      </div>

      {/* === Seção de Analytics === */}
      {hasAnyAccess && (
        <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-5 min-h-[420px] overflow-hidden')}>
          {/* Header + Pills */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
            <h2 className={clsx(DesignTokens.typography.cardTitle, '!text-japhub-gray-dark')}>
              Análise financeira
            </h2>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mb-1">
              {ANALYTICS_TABS.map((tab) => {
                const TabIcon = tab.icon;
                const isActive = activeView === tab.id;
                if (tab.id === 'bySector' && !hasJAPBudgetAccess) return null;
                if (tab.id !== 'bySector' && !hasJappayAccess) return null;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveView(tab.id)}
                    className={clsx(
                      DesignTokens.projectTab.pill,
                      '!h-8 !text-sm !px-2.5',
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

          {/* Views */}
          {activeView === 'timeline' && hasJappayAccess && (
            loadingTimeline ? (
              <div className="animate-pulse">
                <div className="bg-zinc-100 rounded-lg" style={{ height: 320 }} />
              </div>
            ) : (
              <TimelineChart data={timelineData} isLoading={loadingTimeline} className="min-w-0" />
            )
          )}

          {activeView === 'byStatus' && (
            <div className="space-y-4">
              {/* Resumo superior */}
              {!loadingMetrics && totalsByStatus.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pb-4 border-b border-zinc-100">
                  <div className={clsx('rounded-lg px-3 py-2.5', DesignTokens.japhub.bg.light)}>
                    <p className={clsx('text-sm font-medium', DesignTokens.japhub.text.secondary)}>Total</p>
                    <p className="text-xl font-bold text-japhub-gray-dark tabular-nums">{metrics?.totalRequests ?? 0}</p>
                  </div>
                  <div className="rounded-lg px-3 py-2.5 bg-success-50">
                    <p className="text-sm font-medium text-success-700">Pagas</p>
                    <p className="text-xl font-bold text-success-700 tabular-nums">
                      {totalsByStatus.find((s) => s.status === 'PAID')?.count ?? 0}
                    </p>
                  </div>
                  <div className="rounded-lg px-3 py-2.5 bg-warning-50">
                    <p className="text-sm font-medium text-warning-700">Em aprovação</p>
                    <p className="text-xl font-bold text-warning-700 tabular-nums">
                      {totalsByStatus.filter((s) => ['COMPLIANCE_PENDING', 'BUDGET_APPROVED', 'BUDGET_WARNING'].includes(s.status)).reduce((sum, s) => sum + s.count, 0)}
                    </p>
                  </div>
                  <div className="rounded-lg px-3 py-2.5 bg-error-50">
                    <p className="text-sm font-medium text-error-700">Vencidas</p>
                    <p className="text-xl font-bold text-error-700 tabular-nums">{overdueCount}</p>
                  </div>
                </div>
              )}

              {loadingMetrics ? (
                <div className="space-y-4">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="animate-pulse">
                      <div className="flex items-center justify-between mb-2">
                        <div className="h-4 w-36 bg-zinc-200 rounded" />
                        <div className="h-4 w-8 bg-zinc-200 rounded" />
                      </div>
                      <div className="h-5 w-full bg-zinc-100 rounded-lg" />
                    </div>
                  ))}
                </div>
              ) : totalsByStatus.length === 0 ? (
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
                        <div className="flex items-center justify-between gap-2 mb-1.5 min-w-0">
                          <span className={clsx(DesignTokens.typography.label, '!text-japhub-gray-dark min-w-0 flex-1 truncate')}>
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
              {/* Resumo superior */}
              {!loadingMetrics && topSuppliers.length > 0 && (() => {
                const totalSupplierAmount = topSuppliers.reduce((sum, s) => sum + s.totalAmount, 0);
                const totalSupplierCount = topSuppliers.reduce((sum, s) => sum + s.count, 0);
                return (
                  <div className="grid grid-cols-3 gap-3 pb-4 border-b border-zinc-100">
                    <div className={clsx('rounded-lg px-3 py-2.5', DesignTokens.japhub.bg.light)}>
                      <p className={clsx('text-sm font-medium', DesignTokens.japhub.text.secondary)}>Fornecedores</p>
                      <p className="text-xl font-bold text-japhub-gray-dark tabular-nums">{topSuppliers.length}</p>
                    </div>
                    <div className={clsx('rounded-lg px-3 py-2.5', DesignTokens.japhub.bg.light)}>
                      <p className={clsx('text-sm font-medium', DesignTokens.japhub.text.secondary)}>Solicitações</p>
                      <p className="text-xl font-bold text-japhub-gray-dark tabular-nums">{totalSupplierCount}</p>
                    </div>
                    <div className={clsx('rounded-lg px-3 py-2.5', DesignTokens.japhub.bg.light)}>
                      <p className={clsx('text-sm font-medium', DesignTokens.japhub.text.secondary)}>Valor total</p>
                      <p className="text-xl font-bold text-japhub-gray-dark tabular-nums">{formatCurrencyBRL(totalSupplierAmount)}</p>
                    </div>
                  </div>
                );
              })()}

              {loadingMetrics ? (
                <div className="space-y-4">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div key={i} className="animate-pulse">
                      <div className="flex items-center justify-between mb-2">
                        <div className="h-4 w-40 bg-zinc-200 rounded" />
                        <div className="h-4 w-24 bg-zinc-200 rounded" />
                      </div>
                      <div className="h-5 w-full bg-zinc-100 rounded-lg" />
                    </div>
                  ))}
                </div>
              ) : topSuppliers.length === 0 ? (
                <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium py-6 text-center')}>
                  Nenhum fornecedor encontrado no período.
                </p>
              ) : (
                <div className="space-y-3">
                  {topSuppliers.slice(0, 8).map((supplier, idx) => (
                    <div key={supplier.supplierName || idx}>
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="flex-shrink-0 w-5 h-5 rounded-md bg-japhub-gray-dark text-white text-sm font-bold flex items-center justify-center">
                            {idx + 1}
                          </span>
                          <span className={clsx(DesignTokens.typography.label, '!text-japhub-gray-dark min-w-0 flex-1 truncate')}>
                            {supplier.supplierName || 'Sem nome'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2.5 flex-shrink-0">
                          <span className={clsx('text-sm tabular-nums px-1.5 py-0.5 rounded bg-zinc-100 font-medium', DesignTokens.japhub.text.secondary)}>
                            {supplier.count} sol.
                          </span>
                          <span className="text-sm font-bold text-japhub-gray-dark tabular-nums">
                            {formatCurrencyBRL(supplier.totalAmount)}
                          </span>
                        </div>
                      </div>
                      <div className="w-full h-5 bg-zinc-100 rounded-lg overflow-hidden">
                        <div
                          className={clsx('h-full rounded-lg transition-all duration-500', SECTOR_BAR_COLORS[idx % SECTOR_BAR_COLORS.length])}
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
              {/* Resumo superior */}
              {!loadingMetrics && methodDistribution.length > 0 && (() => {
                const totalMethodAmount = methodDistribution.reduce((sum, m) => sum + m.totalAmount, 0);
                const totalMethodCount = methodDistribution.reduce((sum, m) => sum + m.count, 0);
                return (
                  <div className="grid grid-cols-3 gap-3 pb-4 border-b border-zinc-100">
                    <div className={clsx('rounded-lg px-3 py-2.5', DesignTokens.japhub.bg.light)}>
                      <p className={clsx('text-sm font-medium', DesignTokens.japhub.text.secondary)}>Métodos</p>
                      <p className="text-xl font-bold text-japhub-gray-dark tabular-nums">{methodDistribution.length}</p>
                    </div>
                    <div className={clsx('rounded-lg px-3 py-2.5', DesignTokens.japhub.bg.light)}>
                      <p className={clsx('text-sm font-medium', DesignTokens.japhub.text.secondary)}>Pagamentos</p>
                      <p className="text-xl font-bold text-japhub-gray-dark tabular-nums">{totalMethodCount}</p>
                    </div>
                    <div className={clsx('rounded-lg px-3 py-2.5', DesignTokens.japhub.bg.light)}>
                      <p className={clsx('text-sm font-medium', DesignTokens.japhub.text.secondary)}>Valor total</p>
                      <p className="text-xl font-bold text-japhub-gray-dark tabular-nums">{formatCurrencyBRL(totalMethodAmount)}</p>
                    </div>
                  </div>
                );
              })()}

              {loadingMetrics ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="animate-pulse">
                      <div className="flex items-center justify-between mb-2">
                        <div className="h-4 w-28 bg-zinc-200 rounded" />
                        <div className="h-4 w-20 bg-zinc-200 rounded" />
                      </div>
                      <div className="h-5 w-full bg-zinc-100 rounded-lg" />
                    </div>
                  ))}
                </div>
              ) : methodDistribution.length === 0 ? (
                <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium py-6 text-center')}>
                  Nenhum dado de método de pagamento disponível.
                </p>
              ) : (
                <div className="space-y-3">
                  {methodDistribution
                    .sort((a, b) => b.totalAmount - a.totalAmount)
                    .map((item, idx) => (
                      <div key={item.method}>
                        <div className="flex items-center justify-between gap-2 mb-1.5 min-w-0">
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <CreditCard className="w-4 h-4 text-japhub-gray-medium flex-shrink-0" strokeWidth={1.5} />
                            <span className={clsx(DesignTokens.typography.label, '!text-japhub-gray-dark min-w-0 flex-1 truncate')}>
                              {PAYMENT_METHOD_LABELS[item.method] || item.method}
                            </span>
                          </div>
                          <div className="flex items-center gap-2.5 flex-shrink-0">
                            <span className={clsx('text-sm tabular-nums px-1.5 py-0.5 rounded bg-zinc-100 font-medium', DesignTokens.japhub.text.secondary)}>
                              {item.count} · {formatPercent(item.percentage)}
                            </span>
                            <span className="text-sm font-bold text-japhub-gray-dark tabular-nums">
                              {formatCurrencyBRL(item.totalAmount)}
                            </span>
                          </div>
                        </div>
                        <div className="w-full h-5 bg-zinc-100 rounded-lg overflow-hidden">
                          <div
                            className={clsx('h-full rounded-lg transition-all duration-500', SECTOR_BAR_COLORS[idx % SECTOR_BAR_COLORS.length])}
                            style={{ width: `${Math.max(item.percentage, 4)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}

          {activeView === 'bySector' && (
            <div className="space-y-4">
              {/* Resumo superior */}
              {!loadingMetrics && metrics?.budgetMetrics && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pb-4 border-b border-zinc-100">
                  <div className={clsx('rounded-lg px-3 py-2.5', DesignTokens.japhub.bg.light)}>
                    <p className={clsx('text-sm font-medium', DesignTokens.japhub.text.secondary)}>Setores ativos</p>
                    <p className="text-xl font-bold text-japhub-gray-dark tabular-nums">
                      {topCostCenters.length}
                    </p>
                  </div>
                  <div className={clsx('rounded-lg px-3 py-2.5', DesignTokens.japhub.bg.light)}>
                    <p className={clsx('text-sm font-medium', DesignTokens.japhub.text.secondary)}>Orçamento total</p>
                    <p className="text-xl font-bold text-japhub-gray-dark tabular-nums">
                      {formatCurrencyBRL(metrics.budgetMetrics.totalBudget)}
                    </p>
                  </div>
                  <div className="rounded-lg px-3 py-2.5 bg-success-50">
                    <p className="text-sm font-medium text-success-700">Disponível</p>
                    <p className="text-xl font-bold text-success-700 tabular-nums">
                      {formatCurrencyBRL(metrics.budgetMetrics.availableBudget)}
                    </p>
                  </div>
                  <div className={clsx('rounded-lg px-3 py-2.5', metrics.budgetMetrics.utilizationRate > 70 ? 'bg-warning-50' : DesignTokens.japhub.bg.light)}>
                    <p className={clsx('text-sm font-medium', metrics.budgetMetrics.utilizationRate > 70 ? 'text-warning-700' : DesignTokens.japhub.text.secondary)}>
                      Utilização geral
                    </p>
                    <p className={clsx('text-xl font-bold tabular-nums', metrics.budgetMetrics.utilizationRate > 70 ? 'text-warning-700' : 'text-japhub-gray-dark')}>
                      {formatPercent(metrics.budgetMetrics.utilizationRate)}
                    </p>
                  </div>
                </div>
              )}

              {loadingMetrics ? (
                <div className="space-y-4">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="animate-pulse">
                      <div className="flex items-center justify-between mb-2">
                        <div className="h-4 w-44 bg-zinc-200 rounded" />
                        <div className="h-4 w-20 bg-zinc-200 rounded" />
                      </div>
                      <div className="h-5 w-full bg-zinc-100 rounded-lg" />
                    </div>
                  ))}
                </div>
              ) : topCostCenters.length === 0 ? (
                <div className="text-center py-8">
                  <Landmark className="h-10 w-10 text-japhub-gray-medium/30 mx-auto mb-3" strokeWidth={1.5} />
                  <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium')}>
                    Nenhum centro de custo com orçamento definido.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {topCostCenters.map((cc, idx) => {
                    const rate = Math.min(cc.utilizationRate, 100);
                    const isHigh = rate >= 80;
                    const isWarning = rate >= 50 && rate < 80;
                    const barColor = isHigh ? 'bg-error-500' : isWarning ? 'bg-warning-500' : SECTOR_BAR_COLORS[idx % SECTOR_BAR_COLORS.length];
                    return (
                      <div key={cc.costCenterCode} className="rounded-lg border border-zinc-100 p-3">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className={clsx('w-2 h-2 rounded-full flex-shrink-0', barColor)} />
                            <span className={clsx(DesignTokens.typography.label, '!text-japhub-gray-dark min-w-0 flex-1 truncate')}>
                              {cc.costCenterName || cc.costCenterCode}
                            </span>
                          </div>
                          <span className={clsx(
                            'text-sm font-bold tabular-nums flex-shrink-0',
                            isHigh ? 'text-error-600' : isWarning ? 'text-warning-600' : 'text-japhub-gray-dark'
                          )}>
                            {formatPercent(rate)}
                          </span>
                        </div>
                        <div className="w-full h-4 bg-zinc-100 rounded-lg overflow-hidden mb-2">
                          <div
                            className={clsx('h-full rounded-lg transition-all duration-500', barColor)}
                            style={{ width: `${Math.max(rate, 2)}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-sm tabular-nums">
                          <span className={DesignTokens.japhub.text.secondary}>
                            Gasto: <span className="font-semibold text-japhub-gray-dark">{formatCurrencyBRL(cc.totalAmount)}</span>
                          </span>
                          <span className={DesignTokens.japhub.text.secondary}>
                            Budget: <span className="font-semibold text-japhub-gray-dark">{formatCurrencyBRL(cc.budgetTotal)}</span>
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
