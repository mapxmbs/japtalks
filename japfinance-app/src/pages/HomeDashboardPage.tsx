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
  Plus,
  Minus,
  RefreshCw,
  Shield,
  Lock,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { useModuleSidebar } from '../hooks/useModuleSidebar';
import { DesignTokens } from '@japhub/shared';
import { LoadingView } from '../components/ui/LoadingView';
import { japFinanceApi } from '../services/japFinanceApi';
import { japreceiveApi } from '../services/japreceive/japreceiveApi';
import { getRecentAuditLogs, getActionLabel, getResourceLabel, type FinanceAuditEntry, type AuditAction } from '../services/japreceive/auditService';
import type { JapReceiveDashboardStats } from '../services/japreceive/types';
import { formatCurrencyBRL, formatCurrencyCompact, formatPercent } from '../utils/transformers';
import { getDisplayStatus, getStatusStyle } from '../utils/status';
import { DashboardMetrics, PaymentRequest, TimelineData, PaymentMethod } from '../services/types';
import { KPICard } from '../components/dashboard/KPICard';
import { MetricCard } from '../components/ui/MetricCard';
import { TimelineChart } from '../components/dashboard/TimelineChart';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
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

const HOME_CHART_COLORS = {
  success: '#059669',
  error: '#DC2626',
  warning: '#D97706',
  info: '#2563EB',
  neutral1: '#202121',
  neutral2: '#8A8A8A',
  neutral3: '#B0B0B0',
  neutral4: '#D4D4D4',
  grid: '#E8E8E8',
  axis: '#8A8A8A',
} as const;

const HOME_PIE_PALETTE = [
  '#2563EB', '#059669', '#D97706', '#DC2626', '#7C3AED', '#0891B2', '#202121', '#8A8A8A',
] as const;

const HOME_TOOLTIP_STYLE = {
  backgroundColor: '#fff',
  border: '1px solid #e4e4e7',
  borderRadius: '10px',
  fontSize: '13px',
  padding: '8px 12px',
  boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
} as const;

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
  const [loadingMetrics, setLoadingMetrics] = useState(true);
  const [loadingTimeline, setLoadingTimeline] = useState(true);
  const [loadingActivity, setLoadingActivity] = useState(false);
  const [activeView, setActiveView] = useState<AnalyticsView>('timeline');
  const [receiveStats, setReceiveStats] = useState<JapReceiveDashboardStats | null>(null);
  const [loadingReceive, setLoadingReceive] = useState(true);
  const [recentAuditLogs, setRecentAuditLogs] = useState<FinanceAuditEntry[]>([]);

  const hasJappayAccess = useMemo(
    () => filteredModules.some((m) => m.id === 'jappay' && m.hasAccess),
    [filteredModules]
  );
  const hasJAPBudgetAccess = useMemo(
    () => filteredModules.some((m) => m.id === 'cost-centers' && m.hasAccess),
    [filteredModules]
  );
  const hasJapReceiveAccess = useMemo(
    () => filteredModules.some((m) => m.id === 'japreceive' && m.hasAccess),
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
    if (!hasAnyAccess) {
      setLoadingMetrics(false);
      setLoadingTimeline(false);
      setLoadingReceive(false);
      return;
    }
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
    const hasAny = hasJappayAccess || hasJAPBudgetAccess || hasJapReceiveAccess;
    if (!hasAny) return;
    let cancelled = false;
    getRecentAuditLogs(5).then((logs) => {
      if (!cancelled) setRecentAuditLogs(logs);
    });
    return () => { cancelled = true; };
  }, [hasJappayAccess, hasJAPBudgetAccess, hasJapReceiveAccess]);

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

  const hasAnyAccess = hasJappayAccess || hasJAPBudgetAccess || hasJapReceiveAccess;
  const overdueCount = metrics?.overdueCount ?? 0;
  const topCostCenters = metrics?.budgetMetrics?.topCostCenters ?? [];
  const totalsByStatus = metrics?.totalsByStatus ?? [];
  const topSuppliers = metrics?.topSuppliers ?? [];
  const methodDistribution = metrics?.paymentMethodDistribution ?? [];
  const maxStatusCount = Math.max(...totalsByStatus.map((s) => s.count), 1);
  const maxSupplierAmount = Math.max(...topSuppliers.map((s) => s.totalAmount), 1);

  const homeStatusPieData = useMemo(() => {
    const sts = metrics?.totalsByStatus ?? [];
    if (!sts.length) return [];
    const oc = metrics?.overdueCount ?? 0;
    const paid = sts.filter(s => ['PAID', 'PARTIALLY_PAID'].includes(s.status)).reduce((a, c) => a + c.count, 0);
    const pending = sts.filter(s => ['AWAITING_SCHEDULING', 'SCHEDULED', 'PAYMENT_PENDING'].includes(s.status)).reduce((a, c) => a + c.count, 0);
    const inApproval = sts.filter(s => ['COMPLIANCE_PENDING', 'BUDGET_APPROVED', 'BUDGET_WARNING', 'SUBMITTED'].includes(s.status)).reduce((a, c) => a + c.count, 0);
    const rejected = sts.filter(s => ['BUDGET_REJECTED', 'COMPLIANCE_REJECTED', 'CANCELED'].includes(s.status)).reduce((a, c) => a + c.count, 0);
    return [
      { name: 'Pagas', value: paid, color: HOME_CHART_COLORS.success },
      { name: 'Pendentes', value: pending, color: HOME_CHART_COLORS.warning },
      { name: 'Vencidas', value: oc, color: HOME_CHART_COLORS.error },
      { name: 'Em aprovação', value: inApproval, color: HOME_CHART_COLORS.info },
      { name: 'Rejeitadas', value: rejected, color: HOME_CHART_COLORS.neutral2 },
    ].filter(d => d.value > 0);
  }, [metrics?.totalsByStatus, metrics?.overdueCount]);

  const homeMethodBarData = useMemo(() => {
    const md = metrics?.paymentMethodDistribution ?? [];
    if (!md.length) return [];
    return [...md].sort((a, b) => b.totalAmount - a.totalAmount).slice(0, 6).map((m, i) => ({
      name: PAYMENT_METHOD_LABELS[m.method] || m.method,
      valor: m.totalAmount,
      color: HOME_PIE_PALETTE[i % HOME_PIE_PALETTE.length],
    }));
  }, [metrics?.paymentMethodDistribution]);

  const homeSupplierPieData = useMemo(() => {
    const ts = metrics?.topSuppliers ?? [];
    if (!ts.length) return [];
    return ts.slice(0, 6).map((s, i) => ({
      name: s.supplierName || `Forn. ${i + 1}`,
      value: s.totalAmount,
      color: HOME_PIE_PALETTE[i % HOME_PIE_PALETTE.length],
    }));
  }, [metrics?.topSuppliers]);

  const homeBudgetPieData = useMemo(() => {
    const bm = metrics?.budgetMetrics;
    if (!bm || (bm.totalBudget ?? 0) <= 0) return [];
    return [
      { name: 'Utilizado', value: bm.usedBudget ?? 0, color: HOME_CHART_COLORS.info },
      { name: 'Disponível', value: Math.max(bm.availableBudget ?? 0, 0), color: HOME_CHART_COLORS.success },
    ].filter(d => d.value > 0);
  }, [metrics?.budgetMetrics]);

  const formatCompactHome = (v: number) => {
    const truncate = (n: number, decimals: number) => {
      const factor = 10 ** decimals;
      return (Math.floor(n * factor) / factor).toFixed(decimals).replace('.', ',');
    };
    if (v >= 1_000_000) return `${truncate(v / 1_000_000, 1)}M`;
    if (v >= 1_000) return `${truncate(v / 1_000, 0)}k`;
    return String(v);
  };

  if (permissionsLoading) {
    return <LoadingView inline />;
  }

  return (
    <div className={DesignTokens.spacing.section}>
      {/* === KPIs principais === */}
      {hasAnyAccess && (
        <section className="grid items-stretch gap-3 grid-cols-2 lg:grid-cols-5">
          {hasJappayAccess && (
            <>
              <MetricCard
                title="Contas vencidas"
                value={loadingMetrics ? '—' : String(overdueCount)}
                icon={AlertCircle}
                variant={overdueCount > 0 ? 'danger' : 'neutral'}
                layout="compact"
                isLoading={loadingMetrics}
                className="h-full flex flex-col"
                onActivate={() => window.location.href = '/jappay/accounts-payable?filter=overdue'}
              />
              <MetricCard
                title="A vencer em breve"
                value={loadingMetrics ? '—' : String(metrics?.dueSoonCount ?? 0)}
                icon={Clock}
                variant="warning"
                layout="compact"
                isLoading={loadingMetrics}
                className="h-full flex flex-col"
                onActivate={() => window.location.href = '/jappay/accounts-payable?filter=due-soon'}
              />
              <MetricCard
                title="Total a pagar"
                value={loadingMetrics ? '—' : formatCurrencyCompact(metrics?.amounts?.pending ?? 0)}
                caption={loadingMetrics ? undefined : formatCurrencyBRL(metrics?.amounts?.pending ?? 0)}
                icon={DollarSign}
                variant="neutral"
                layout="compact"
                isLoading={loadingMetrics}
                className="h-full flex flex-col"
                onActivate={() => window.location.href = '/jappay/requests'}
              />
            </>
          )}
          {hasJAPBudgetAccess && metrics?.budgetMetrics && (
            <>
              <MetricCard
                title="Saldo disponível"
                value={loadingMetrics ? '—' : formatCurrencyCompact(metrics.budgetMetrics.availableBudget ?? 0)}
                caption={loadingMetrics ? undefined : formatCurrencyBRL(metrics.budgetMetrics.availableBudget ?? 0)}
                icon={TrendingUp}
                variant="success"
                layout="compact"
                isLoading={loadingMetrics}
                className="h-full flex flex-col"
                onActivate={() => window.location.href = '/cost-centers'}
              />
              <MetricCard
                title="Orçamento utilizado"
                value={loadingMetrics ? '—' : formatPercent(metrics.budgetMetrics.utilizationRate ?? 0)}
                icon={Percent}
                variant={(metrics.budgetMetrics.utilizationRate ?? 0) > 70 ? 'warning' : 'info'}
                layout="compact"
                isLoading={loadingMetrics}
                className="h-full flex flex-col"
                onActivate={() => window.location.href = '/cost-centers'}
              />
            </>
          )}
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
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-japhub-gray-dark">
                  <Wallet className="w-4 h-4 text-white" strokeWidth={1.8} />
                </div>
                <h2 className="text-base font-semibold text-japhub-black truncate">JAPPay</h2>
              </div>
              <Link
                to="/jappay/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg bg-japhub-gray-dark px-3 py-1.5 text-sm font-medium text-white transition-all duration-200 hover:bg-japhub-black"
              >
                Acessar
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Mini KPIs */}
            <div className="grid grid-cols-3 gap-3">
              <Link
                to="/jappay/accounts-payable?filter=overdue"
                className="rounded-xl border border-japhub-gray-medium/15 bg-white px-3 py-2.5 transition-all duration-200 hover:border-japhub-gray-medium/30 overflow-hidden"
              >
                <p className="text-sm font-medium text-japhub-gray-medium truncate">Vencidas</p>
                <p className={clsx('text-lg font-bold tabular-nums truncate', overdueCount > 0 ? 'text-error-600' : 'text-japhub-black')}>
                  {loadingMetrics ? '—' : overdueCount}
                </p>
              </Link>
              <Link
                to="/jappay/accounts-payable?filter=due-soon"
                className="rounded-xl border border-japhub-gray-medium/15 bg-white px-3 py-2.5 transition-all duration-200 hover:border-japhub-gray-medium/30 overflow-hidden"
              >
                <p className="text-sm font-medium text-japhub-gray-medium truncate">A vencer</p>
                <p className="text-lg font-bold tabular-nums text-japhub-black truncate">
                  {loadingMetrics ? '—' : (metrics?.dueSoonCount ?? 0)}
                </p>
              </Link>
              <Link
                to="/jappay/requests"
                className="rounded-xl border border-japhub-gray-medium/15 bg-white px-3 py-2.5 transition-all duration-200 hover:border-japhub-gray-medium/30 overflow-hidden"
                title={loadingMetrics ? undefined : formatCurrencyBRL(metrics?.amounts?.pending ?? 0)}
              >
                <p className="text-sm font-medium text-japhub-gray-medium truncate">Total a pagar</p>
                <p className="text-lg font-bold tabular-nums text-japhub-black truncate">
                  {loadingMetrics ? '—' : formatCurrencyCompact(metrics?.amounts?.pending ?? 0)}
                </p>
              </Link>
            </div>

            {/* Atividade recente */}
            <div>
              <h3 className="text-sm font-semibold text-japhub-black uppercase tracking-wide mb-2">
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
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-japhub-gray-dark">
                  <Building2 className="w-4 h-4 text-white" strokeWidth={1.8} />
                </div>
                <h2 className="text-base font-semibold text-japhub-black truncate">JAPBudget</h2>
              </div>
              <Link
                to="/cost-centers"
                className="inline-flex items-center gap-1.5 rounded-lg bg-japhub-gray-dark px-3 py-1.5 text-sm font-medium text-white transition-all duration-200 hover:bg-japhub-black"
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
                  className="rounded-xl border border-japhub-gray-medium/15 bg-white px-3 py-2.5 transition-all duration-200 hover:border-japhub-gray-medium/30 overflow-hidden"
                  title={loadingMetrics ? undefined : formatCurrencyBRL(metrics.budgetMetrics.availableBudget ?? 0)}
                >
                  <p className="text-sm font-medium text-japhub-gray-medium truncate">Saldo disponível</p>
                  <p className="text-lg font-bold tabular-nums text-japhub-black truncate">
                    {loadingMetrics ? '—' : formatCurrencyCompact(metrics.budgetMetrics.availableBudget ?? 0)}
                  </p>
                </Link>
                <Link
                  to="/cost-centers"
                  className="rounded-xl border border-japhub-gray-medium/15 bg-white px-3 py-2.5 transition-all duration-200 hover:border-japhub-gray-medium/30 overflow-hidden"
                >
                  <p className="text-sm font-medium text-japhub-gray-medium truncate">Utilização</p>
                  <p className="text-lg font-bold tabular-nums text-japhub-black truncate">
                    {loadingMetrics ? '—' : formatPercent(metrics.budgetMetrics.utilizationRate ?? 0)}
                  </p>
                </Link>
              </div>
            )}

            {/* Top centros de custo */}
            <div>
              <h3 className="text-sm font-semibold text-japhub-black uppercase tracking-wide mb-2">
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
                <ul className="space-y-2">
                  {topCostCenters.slice(0, 4).map((cc) => {
                    const rate = Math.min(cc.utilizationRate, 100);
                    const isHigh = rate >= 80;
                    const isWarning = rate >= 50 && rate < 80;
                    return (
                      <li key={cc.costCenterCode} className="rounded-xl border border-japhub-gray-medium/15 bg-white p-2.5">
                        <div className="flex items-center justify-between gap-2 mb-1.5 min-w-0">
                          <span className="text-sm font-medium text-japhub-black min-w-0 flex-1 truncate">
                            {cc.costCenterName || cc.costCenterCode}
                          </span>
                          <span className={clsx('text-sm font-bold tabular-nums flex-shrink-0', isHigh ? 'text-error-600' : isWarning ? 'text-warning-600' : 'text-japhub-black')}>
                            {formatPercent(rate)}
                          </span>
                        </div>
                        <div className="w-full h-2 bg-zinc-100 rounded-full overflow-hidden">
                          <div
                            className={clsx('h-full rounded-full transition-all duration-500', isHigh ? 'bg-error-500' : isWarning ? 'bg-warning-500' : 'bg-japhub-gray-dark')}
                            style={{ width: `${Math.max(rate, 2)}%` }}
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

        {!hasJAPBudgetAccess && (
          <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-5 space-y-4 overflow-hidden opacity-60')}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-japhub-gray-light relative">
                  <Building2 className="w-4 h-4 text-japhub-gray-medium" strokeWidth={1.8} />
                  <Lock className="h-3 w-3 absolute -bottom-0.5 -right-0.5 text-japhub-gray-medium" strokeWidth={2.5} />
                </div>
                <h2 className="text-base font-semibold text-japhub-gray-medium truncate">JAPBudget</h2>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-japhub-gray-light px-3 py-1.5 text-sm font-medium text-japhub-gray-medium">
                <Lock className="w-3.5 h-3.5" strokeWidth={2} />
                Acesso Restrito
              </span>
            </div>
            <div className="text-center py-6">
              <Lock className="h-10 w-10 text-japhub-gray-medium/30 mx-auto mb-3" strokeWidth={1.5} />
              <p className="text-sm font-medium text-japhub-gray-medium">Módulo com acesso restrito</p>
              <p className="text-sm text-japhub-gray-medium/70 mt-1">Entre em contato com o administrador para obter acesso.</p>
            </div>
          </section>
        )}

        {hasJapReceiveAccess && (
          <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-5 space-y-4 overflow-hidden')}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-japhub-gray-dark">
                  <Package className="w-4 h-4 text-white" strokeWidth={1.8} />
                </div>
                <h2 className="text-base font-semibold text-japhub-black truncate">JAPReceive</h2>
              </div>
              <Link
                to={japReceiveEntry}
                className="inline-flex items-center gap-1.5 rounded-lg bg-japhub-gray-dark px-3 py-1.5 text-sm font-medium text-white transition-all duration-200 hover:bg-japhub-black"
              >
                Acessar
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <Link
                to="/japreceive?section=titulos"
                className="rounded-xl border border-japhub-gray-medium/15 bg-white px-3 py-2.5 transition-all duration-200 hover:border-japhub-gray-medium/30 overflow-hidden"
              >
                <p className="text-sm font-medium text-japhub-gray-medium truncate">Títulos abertos</p>
                <p className="text-lg font-bold tabular-nums text-japhub-black truncate">
                  {loadingReceive ? '—' : (receiveStats?.totalTitulosAbertos ?? 0)}
                </p>
              </Link>
              <Link
                to="/japreceive?section=dashboard"
                className="rounded-xl border border-japhub-gray-medium/15 bg-white px-3 py-2.5 transition-all duration-200 hover:border-japhub-gray-medium/30 overflow-hidden"
              >
                <p className="text-sm font-medium text-japhub-gray-medium truncate">Cobranças</p>
                <p className="text-lg font-bold tabular-nums text-japhub-black truncate">
                  {loadingReceive ? '—' : (receiveStats?.cobrancasPendentes ?? 0)}
                </p>
              </Link>
              <Link
                to="/japreceive?section=serasa"
                className="rounded-xl border border-japhub-gray-medium/15 bg-white px-3 py-2.5 transition-all duration-200 hover:border-japhub-gray-medium/30 overflow-hidden"
              >
                <p className="text-sm font-medium text-japhub-gray-medium truncate">Negativados</p>
                <p className={clsx('text-lg font-bold tabular-nums truncate', (receiveStats?.totalNegativados ?? 0) > 0 ? 'text-error-600' : 'text-japhub-black')}>
                  {loadingReceive ? '—' : (receiveStats?.totalNegativados ?? 0)}
                </p>
              </Link>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-japhub-black uppercase tracking-wide mb-2">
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
                <ul className="space-y-2">
                  <li className="flex items-center gap-3 rounded-xl border border-japhub-gray-medium/15 bg-white p-2.5">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-success-50">
                      <DollarSign className="w-3.5 h-3.5 text-success-700" strokeWidth={2} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-japhub-gray-medium truncate">Previsão de entrada</p>
                    </div>
                    <span className="text-sm font-bold text-japhub-black tabular-nums flex-shrink-0" title={formatCurrencyBRL(receiveStats.previsaoEntrada)}>
                      {formatCurrencyCompact(receiveStats.previsaoEntrada)}
                    </span>
                  </li>
                  {(receiveStats.totalVencido ?? 0) > 0 && (
                    <li className="flex items-center gap-3 rounded-xl border border-japhub-gray-medium/15 bg-white p-2.5">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-error-50">
                        <AlertCircle className="w-3.5 h-3.5 text-error-700" strokeWidth={2} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-japhub-gray-medium truncate">Total vencido</p>
                      </div>
                      <span className="text-sm font-bold text-error-600 tabular-nums flex-shrink-0" title={formatCurrencyBRL(receiveStats.totalVencido ?? 0)}>
                        {formatCurrencyCompact(receiveStats.totalVencido ?? 0)}
                      </span>
                    </li>
                  )}
                  <li className="flex items-center gap-3 rounded-xl border border-japhub-gray-medium/15 bg-white p-2.5">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-info-50">
                      <TrendingUp className="w-3.5 h-3.5 text-info-700" strokeWidth={2} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-japhub-gray-medium truncate">Em cobrança ativa</p>
                    </div>
                    <span className="text-sm font-bold text-japhub-black tabular-nums flex-shrink-0" title={formatCurrencyBRL(receiveStats.emCobrancaAtiva ?? 0)}>
                      {formatCurrencyCompact(receiveStats.emCobrancaAtiva ?? 0)}
                    </span>
                  </li>
                  <li className="flex items-center gap-3 rounded-xl border border-japhub-gray-medium/15 bg-white p-2.5">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-warning-50">
                      <AlertTriangle className="w-3.5 h-3.5 text-warning-700" strokeWidth={2} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-japhub-gray-medium truncate">Jurídico + Serasa</p>
                    </div>
                    <span className="text-sm font-bold text-japhub-black tabular-nums flex-shrink-0">
                      {receiveStats.totalJuridico + receiveStats.totalNegativados} títulos
                    </span>
                  </li>
                </ul>
              )}
            </div>
          </section>
        )}

        {!hasJapReceiveAccess && (
          <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-5 space-y-4 overflow-hidden opacity-60')}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-japhub-gray-light relative">
                  <Package className="w-4 h-4 text-japhub-gray-medium" strokeWidth={1.8} />
                  <Lock className="h-3 w-3 absolute -bottom-0.5 -right-0.5 text-japhub-gray-medium" strokeWidth={2.5} />
                </div>
                <h2 className="text-base font-semibold text-japhub-gray-medium truncate">JAPReceive</h2>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-japhub-gray-light px-3 py-1.5 text-sm font-medium text-japhub-gray-medium">
                <Lock className="w-3.5 h-3.5" strokeWidth={2} />
                Acesso Restrito
              </span>
            </div>
            <div className="text-center py-6">
              <Lock className="h-10 w-10 text-japhub-gray-medium/30 mx-auto mb-3" strokeWidth={1.5} />
              <p className="text-sm font-medium text-japhub-gray-medium">Módulo com acesso restrito</p>
              <p className="text-sm text-japhub-gray-medium/70 mt-1">Entre em contato com o administrador para obter acesso.</p>
            </div>
          </section>
        )}

      </div>

      {/* === Alterações Recentes no JAPFinance === */}
      {hasAnyAccess && (() => {
        const auditLogs = recentAuditLogs;
        const auditIconMap: Record<AuditAction, { Icon: typeof Plus; bg: string; color: string }> = {
          create: { Icon: Plus, bg: 'bg-success-50', color: 'text-success-700' },
          update: { Icon: RefreshCw, bg: 'bg-info-50', color: 'text-info-700' },
          delete: { Icon: Minus, bg: 'bg-error-50', color: 'text-error-700' },
        };
        const fmtRel = (iso: string) => {
          const diff = Date.now() - new Date(iso).getTime();
          const min = Math.floor(diff / 60_000);
          if (min < 1) return 'agora';
          if (min < 60) return `${min}min`;
          const hrs = Math.floor(min / 60);
          if (hrs < 24) return `${hrs}h`;
          return `${Math.floor(hrs / 24)}d`;
        };
        return (
          <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-5 space-y-3 overflow-hidden')}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-japhub-gray-dark">
                  <Shield className="w-4 h-4 text-white" strokeWidth={1.8} />
                </div>
                <h2 className="text-base font-semibold text-japhub-black truncate">Alterações Recentes no JAPFinance</h2>
              </div>
              <Link to="/japreceive?tab=auditoria" className="text-xs font-medium text-japhub-gray-medium hover:text-japhub-black transition-colors flex items-center gap-1">
                Ver todas <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            {auditLogs.length === 0 ? (
              <p className="text-sm text-japhub-gray-medium py-2">Nenhuma alteração recente.</p>
            ) : (
              <ul className="divide-y divide-zinc-100">
                {auditLogs.map(log => {
                  const { Icon, bg, color } = auditIconMap[log.action];
                  return (
                    <li key={log.id} className="flex items-center gap-2.5 py-2">
                      <div className={clsx('flex-shrink-0 w-7 h-7 rounded-lg flex items-center justify-center', bg)}>
                        <Icon className={clsx('h-3.5 w-3.5', color)} strokeWidth={2} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-japhub-gray-dark truncate">
                          <span className="font-medium">{log.userName}</span>{' '}
                          <span className="text-japhub-gray-medium">{getActionLabel(log.action).toLowerCase()}</span>{' '}
                          <span className="font-medium">{log.resourceLabel}</span>
                        </p>
                        <p className="text-xs text-japhub-gray-medium">{getResourceLabel(log.resourceType)}</p>
                      </div>
                      <span className="text-xs text-japhub-gray-medium tabular-nums flex-shrink-0">{fmtRel(log.timestamp)}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      })()}

      {/* === Gráficos visuais === */}
      {hasAnyAccess && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {/* Status - Pie */}
          {hasJappayAccess && (
            <div className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4')}>
              <h3 className="text-base font-semibold text-japhub-black">Solicitações por Status</h3>
              <p className="text-sm text-japhub-gray-medium mb-3">Visão geral de pagamentos</p>
              {loadingMetrics ? (
                <div className="flex items-center justify-center h-[200px]"><LoadingView inline /></div>
              ) : homeStatusPieData.length > 0 ? (
                <div className="flex items-center gap-6">
                  <ResponsiveContainer width="55%" height={200}>
                    <PieChart>
                      <Pie data={homeStatusPieData} cx="50%" cy="50%" outerRadius={80} innerRadius={40} dataKey="value" nameKey="name" stroke="none">
                        {homeStatusPieData.map((entry, i) => (
                          <Cell key={`hs-${i}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={HOME_TOOLTIP_STYLE} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="flex-1 min-w-0 space-y-2">
                    {homeStatusPieData.map((item) => (
                      <div key={item.name} className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                          <span className="text-japhub-gray-medium">{item.name}</span>
                        </div>
                        <span className="font-semibold text-japhub-gray-dark tabular-nums">{item.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center h-[200px] text-sm text-japhub-gray-medium">Nenhuma solicitação no período</div>
              )}
            </div>
          )}

          {/* Método de pagamento - Bar */}
          {hasJappayAccess && (
            <div className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4')}>
              <h3 className="text-base font-semibold text-japhub-black">Pagamentos por Método</h3>
              <p className="text-sm text-japhub-gray-medium mb-3">Valor total por forma de pagamento</p>
              {loadingMetrics ? (
                <div className="flex items-center justify-center h-[220px]"><LoadingView inline /></div>
              ) : homeMethodBarData.length > 0 ? (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={homeMethodBarData} barGap={2}>
                    <CartesianGrid strokeDasharray="3 3" stroke={HOME_CHART_COLORS.grid} vertical={false} />
                    <XAxis dataKey="name" stroke={HOME_CHART_COLORS.axis} style={{ fontSize: '12px' }} tickLine={false} axisLine={false} />
                    <YAxis stroke={HOME_CHART_COLORS.axis} style={{ fontSize: '11px' }} tickLine={false} axisLine={false} tickFormatter={formatCompactHome} />
                    <Tooltip formatter={(v: number) => formatCurrencyBRL(v)} contentStyle={HOME_TOOLTIP_STYLE} />
                    <Bar dataKey="valor" name="Valor" radius={[4, 4, 0, 0]}>
                      {homeMethodBarData.map((entry, i) => (
                        <Cell key={`hm-${i}`} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-[220px] text-sm text-japhub-gray-medium">Nenhum pagamento no período</div>
              )}
            </div>
          )}

          {/* Fornecedores - Pie */}
          {hasJappayAccess && (
            <div className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4')}>
              <h3 className="text-base font-semibold text-japhub-black">Top Fornecedores</h3>
              <p className="text-sm text-japhub-gray-medium mb-3">Distribuição por fornecedor</p>
              {loadingMetrics ? (
                <div className="flex items-center justify-center h-[170px]"><LoadingView inline /></div>
              ) : homeSupplierPieData.length > 0 ? (
                <div className="flex items-center gap-6">
                  <div className="relative">
                    <ResponsiveContainer width={170} height={170}>
                      <PieChart>
                        <Pie data={homeSupplierPieData} cx="50%" cy="50%" outerRadius={75} innerRadius={50} dataKey="value" nameKey="name" stroke="none">
                          {homeSupplierPieData.map((entry, i) => (
                            <Cell key={`hsp-${i}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(v: number) => formatCurrencyBRL(v)} contentStyle={HOME_TOOLTIP_STYLE} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="text-2xl font-bold text-japhub-gray-dark">{homeSupplierPieData.length}</span>
                      <span className="text-sm text-japhub-gray-medium">fornec.</span>
                    </div>
                  </div>
                  <div className="flex-1 min-w-0 space-y-2">
                    {homeSupplierPieData.map((item) => (
                      <div key={item.name} className="flex items-center justify-between text-sm gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                          <span className="text-japhub-gray-medium truncate">{item.name}</span>
                        </div>
                        <span className="font-semibold text-japhub-gray-dark tabular-nums shrink-0">{formatCurrencyCompact(item.value)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center h-[170px] text-sm text-japhub-gray-medium">Nenhum fornecedor no período</div>
              )}
            </div>
          )}

          {/* Orçamento - Donut */}
          {hasJAPBudgetAccess && (
            <div className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4')}>
              <h3 className="text-base font-semibold text-japhub-black">Consumo do Orçamento</h3>
              <p className="text-sm text-japhub-gray-medium mb-3">Utilização geral do orçamento</p>
              {loadingMetrics ? (
                <div className="flex items-center justify-center h-[170px]"><LoadingView inline /></div>
              ) : homeBudgetPieData.length > 0 ? (
                <div className="flex items-center gap-6">
                  <div className="relative">
                    <ResponsiveContainer width={170} height={170}>
                      <PieChart>
                        <Pie data={homeBudgetPieData} cx="50%" cy="50%" outerRadius={75} innerRadius={50} dataKey="value" nameKey="name" stroke="none">
                          {homeBudgetPieData.map((entry, i) => (
                            <Cell key={`hb-${i}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(v: number) => formatCurrencyBRL(v)} contentStyle={HOME_TOOLTIP_STYLE} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="text-2xl font-bold text-japhub-gray-dark">{formatPercent(metrics?.budgetMetrics?.utilizationRate ?? 0)}</span>
                      <span className="text-sm text-japhub-gray-medium">usado</span>
                    </div>
                  </div>
                  <div className="flex-1 min-w-0 space-y-3">
                    {homeBudgetPieData.map((item) => (
                      <div key={item.name} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                          <span className="text-sm text-japhub-gray-medium">{item.name}</span>
                        </div>
                        <span className="text-sm font-semibold text-japhub-gray-dark tabular-nums">{formatCurrencyCompact(item.value)}</span>
                      </div>
                    ))}
                    <div className="border-t border-japhub-gray-light pt-2">
                      <p className="text-sm text-japhub-gray-medium">
                        Total: <span className="font-semibold text-japhub-gray-dark">{formatCurrencyCompact(metrics?.budgetMetrics?.totalBudget ?? 0)}</span>
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center h-[170px] text-sm text-japhub-gray-medium">Nenhum dado orçamentário</div>
              )}
            </div>
          )}
        </div>
      )}

      {/* === Seção de Analytics === */}
      {hasAnyAccess && (
        <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-5 min-h-[420px] overflow-hidden')}>
          {/* Header + Pills */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
            <h2 className="text-base font-semibold text-japhub-black">
              Análise Financeira
            </h2>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mb-1">
              {ANALYTICS_TABS.map((tab) => {
                const TabIcon = tab.icon;
                const isActive = activeView === tab.id;
                if (tab.id === 'bySector' && !hasJAPBudgetAccess) return null;
                if (tab.id !== 'bySector' && !hasJappayAccess) return null;
                return (
                  <button
                    type="button"
                    key={tab.id}
                    onClick={(e) => { e.preventDefault(); setActiveView(tab.id); }}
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
                  <div className="rounded-xl border border-japhub-gray-medium/15 bg-white px-3 py-2.5">
                    <p className="text-sm font-medium text-japhub-gray-medium">Total</p>
                    <p className="text-xl font-bold text-japhub-black tabular-nums">{metrics?.totalRequests ?? 0}</p>
                  </div>
                  <div className="rounded-xl border-l-4 border-l-success-500 border border-japhub-gray-medium/15 bg-white px-3 py-2.5">
                    <p className="text-sm font-medium text-success-700">Pagas</p>
                    <p className="text-xl font-bold text-success-700 tabular-nums">
                      {totalsByStatus.find((s) => s.status === 'PAID')?.count ?? 0}
                    </p>
                  </div>
                  <div className="rounded-xl border-l-4 border-l-warning-500 border border-japhub-gray-medium/15 bg-white px-3 py-2.5">
                    <p className="text-sm font-medium text-warning-700">Em aprovação</p>
                    <p className="text-xl font-bold text-warning-700 tabular-nums">
                      {totalsByStatus.filter((s) => ['COMPLIANCE_PENDING', 'BUDGET_APPROVED', 'BUDGET_WARNING'].includes(s.status)).reduce((sum, s) => sum + s.count, 0)}
                    </p>
                  </div>
                  <div className="rounded-xl border-l-4 border-l-error-500 border border-japhub-gray-medium/15 bg-white px-3 py-2.5">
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
                <div className="space-y-2.5">
                  {totalsByStatus
                    .filter((s) => s.count > 0)
                    .sort((a, b) => b.count - a.count)
                    .map((item) => (
                      <div key={item.status} className="rounded-xl border border-japhub-gray-medium/10 bg-white p-3">
                        <div className="flex items-center justify-between gap-2 mb-2 min-w-0">
                          <span className="text-sm font-medium text-japhub-black min-w-0 flex-1 truncate">
                            {STATUS_DISPLAY_LABELS[item.status] || item.status}
                          </span>
                          <span className="text-sm font-bold text-japhub-black tabular-nums px-2 py-0.5 rounded-md bg-zinc-100">
                            {item.count}
                          </span>
                        </div>
                        <div className="w-full h-3 bg-zinc-100 rounded-full overflow-hidden">
                          <div
                            className={clsx('h-full rounded-full transition-all duration-500', STATUS_BAR_COLORS[item.status] || 'bg-japhub-gray-dark')}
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
                    <div className="rounded-xl border border-japhub-gray-medium/15 bg-white px-3 py-2.5">
                      <p className="text-sm font-medium text-japhub-gray-medium">Fornecedores</p>
                      <p className="text-xl font-bold text-japhub-black tabular-nums">{topSuppliers.length}</p>
                    </div>
                    <div className="rounded-xl border border-japhub-gray-medium/15 bg-white px-3 py-2.5">
                      <p className="text-sm font-medium text-japhub-gray-medium">Solicitações</p>
                      <p className="text-xl font-bold text-japhub-black tabular-nums">{totalSupplierCount}</p>
                    </div>
                    <div className="rounded-xl border border-japhub-gray-medium/15 bg-white px-3 py-2.5">
                      <p className="text-sm font-medium text-japhub-gray-medium">Valor total</p>
                      <p className="text-xl font-bold text-japhub-black tabular-nums truncate">{formatCurrencyCompact(totalSupplierAmount)}</p>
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
                <div className="space-y-2.5">
                  {topSuppliers.slice(0, 8).map((supplier, idx) => (
                    <div key={supplier.supplierName || idx} className="rounded-xl border border-japhub-gray-medium/10 bg-white p-3">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="flex-shrink-0 w-6 h-6 rounded-lg bg-japhub-gray-dark text-white text-sm font-bold flex items-center justify-center">
                            {idx + 1}
                          </span>
                          <span className="text-sm font-medium text-japhub-black min-w-0 flex-1 truncate">
                            {supplier.supplierName || 'Sem nome'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2.5 flex-shrink-0">
                          <span className="text-sm tabular-nums px-1.5 py-0.5 rounded-md bg-zinc-100 font-medium text-japhub-gray-medium">
                            {supplier.count} sol.
                          </span>
                          <span className="text-sm font-bold text-japhub-black tabular-nums">
                            {formatCurrencyCompact(supplier.totalAmount)}
                          </span>
                        </div>
                      </div>
                      <div className="w-full h-3 bg-zinc-100 rounded-full overflow-hidden">
                        <div
                          className={clsx('h-full rounded-full transition-all duration-500', SECTOR_BAR_COLORS[idx % SECTOR_BAR_COLORS.length])}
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
                    <div className="rounded-xl border border-japhub-gray-medium/15 bg-white px-3 py-2.5">
                      <p className="text-sm font-medium text-japhub-gray-medium">Métodos</p>
                      <p className="text-xl font-bold text-japhub-black tabular-nums">{methodDistribution.length}</p>
                    </div>
                    <div className="rounded-xl border border-japhub-gray-medium/15 bg-white px-3 py-2.5">
                      <p className="text-sm font-medium text-japhub-gray-medium">Pagamentos</p>
                      <p className="text-xl font-bold text-japhub-black tabular-nums">{totalMethodCount}</p>
                    </div>
                    <div className="rounded-xl border border-japhub-gray-medium/15 bg-white px-3 py-2.5">
                      <p className="text-sm font-medium text-japhub-gray-medium">Valor total</p>
                      <p className="text-xl font-bold text-japhub-black tabular-nums truncate">{formatCurrencyCompact(totalMethodAmount)}</p>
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
                <div className="space-y-2.5">
                  {methodDistribution
                    .sort((a, b) => b.totalAmount - a.totalAmount)
                    .map((item, idx) => (
                      <div key={item.method} className="rounded-xl border border-japhub-gray-medium/10 bg-white p-3">
                        <div className="flex items-center justify-between gap-2 mb-2 min-w-0">
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-zinc-100">
                              <CreditCard className="w-3.5 h-3.5 text-japhub-gray-dark" strokeWidth={1.5} />
                            </div>
                            <span className="text-sm font-medium text-japhub-black min-w-0 flex-1 truncate">
                              {PAYMENT_METHOD_LABELS[item.method] || item.method}
                            </span>
                          </div>
                          <div className="flex items-center gap-2.5 flex-shrink-0">
                            <span className="text-sm tabular-nums px-1.5 py-0.5 rounded-md bg-zinc-100 font-medium text-japhub-gray-medium">
                              {item.count} · {formatPercent(item.percentage)}
                            </span>
                            <span className="text-sm font-bold text-japhub-black tabular-nums">
                              {formatCurrencyCompact(item.totalAmount)}
                            </span>
                          </div>
                        </div>
                        <div className="w-full h-3 bg-zinc-100 rounded-full overflow-hidden">
                          <div
                            className={clsx('h-full rounded-full transition-all duration-500', SECTOR_BAR_COLORS[idx % SECTOR_BAR_COLORS.length])}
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
                  <div className="rounded-xl border border-japhub-gray-medium/15 bg-white px-3 py-2.5">
                    <p className="text-sm font-medium text-japhub-gray-medium">Setores ativos</p>
                    <p className="text-xl font-bold text-japhub-black tabular-nums">
                      {topCostCenters.length}
                    </p>
                  </div>
                  <div className="rounded-xl border border-japhub-gray-medium/15 bg-white px-3 py-2.5" title={formatCurrencyBRL(metrics.budgetMetrics.totalBudget)}>
                    <p className="text-sm font-medium text-japhub-gray-medium">Orçamento total</p>
                    <p className="text-xl font-bold text-japhub-black tabular-nums truncate">
                      {formatCurrencyCompact(metrics.budgetMetrics.totalBudget)}
                    </p>
                  </div>
                  <div className="rounded-xl border-l-4 border-l-success-500 border border-japhub-gray-medium/15 bg-white px-3 py-2.5" title={formatCurrencyBRL(metrics.budgetMetrics.availableBudget)}>
                    <p className="text-sm font-medium text-success-700">Disponível</p>
                    <p className="text-xl font-bold text-success-700 tabular-nums truncate">
                      {formatCurrencyCompact(metrics.budgetMetrics.availableBudget)}
                    </p>
                  </div>
                  <div className={clsx('rounded-xl border border-japhub-gray-medium/15 bg-white px-3 py-2.5', metrics.budgetMetrics.utilizationRate > 70 ? 'border-l-4 border-l-warning-500' : '')}>
                    <p className={clsx('text-sm font-medium', metrics.budgetMetrics.utilizationRate > 70 ? 'text-warning-700' : 'text-japhub-gray-medium')}>
                      Utilização geral
                    </p>
                    <p className={clsx('text-xl font-bold tabular-nums', metrics.budgetMetrics.utilizationRate > 70 ? 'text-warning-700' : 'text-japhub-black')}>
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
                <div className="space-y-2.5">
                  {topCostCenters.map((cc, idx) => {
                    const rate = Math.min(cc.utilizationRate, 100);
                    const isHigh = rate >= 80;
                    const isWarning = rate >= 50 && rate < 80;
                    const barColor = isHigh ? 'bg-error-500' : isWarning ? 'bg-warning-500' : SECTOR_BAR_COLORS[idx % SECTOR_BAR_COLORS.length];
                    return (
                      <div key={cc.costCenterCode} className="rounded-xl border border-japhub-gray-medium/10 bg-white p-3">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className={clsx('w-2.5 h-2.5 rounded-full flex-shrink-0', barColor)} />
                            <span className="text-sm font-medium text-japhub-black min-w-0 flex-1 truncate">
                              {cc.costCenterName || cc.costCenterCode}
                            </span>
                          </div>
                          <span className={clsx(
                            'text-sm font-bold tabular-nums flex-shrink-0 px-2 py-0.5 rounded-md',
                            isHigh ? 'text-error-700 bg-error-50' : isWarning ? 'text-warning-700 bg-warning-50' : 'text-japhub-black bg-zinc-100'
                          )}>
                            {formatPercent(rate)}
                          </span>
                        </div>
                        <div className="w-full h-3 bg-zinc-100 rounded-full overflow-hidden mb-2">
                          <div
                            className={clsx('h-full rounded-full transition-all duration-500', barColor)}
                            style={{ width: `${Math.max(rate, 2)}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-sm tabular-nums gap-2">
                          <span className="text-japhub-gray-medium truncate" title={`Gasto: ${formatCurrencyBRL(cc.totalAmount)}`}>
                            Gasto: <span className="font-semibold text-japhub-black">{formatCurrencyCompact(cc.totalAmount)}</span>
                          </span>
                          <span className="text-japhub-gray-medium truncate text-right" title={`Orçamento: ${formatCurrencyBRL(cc.budgetTotal)}`}>
                            Orçamento: <span className="font-semibold text-japhub-black">{formatCurrencyCompact(cc.budgetTotal)}</span>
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
