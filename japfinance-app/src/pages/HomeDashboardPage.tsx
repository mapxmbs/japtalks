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
  Package,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { useModuleSidebar } from '../hooks/useModuleSidebar';
import { DesignTokens, LoadingSpinner } from '@japhub/shared';
import { japFinanceApi } from '../services/japFinanceApi';
import { formatCurrencyBRL, formatPercent } from '../utils/transformers';
import { getDisplayStatus, getStatusStyle } from '../utils/status';
import { DashboardMetrics, PaymentRequest, TimelineData } from '../services/types';
import { KPICard } from '../components/dashboard/KPICard';
import { TimelineChart } from '../components/dashboard/TimelineChart';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';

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
    return { Icon: CheckCircle2, iconBg: 'bg-emerald-100', color: 'text-emerald-600' };
  }
  if (status === 'BUDGET_REJECTED' || status === 'COMPLIANCE_REJECTED' || status === 'CANCELED') {
    return { Icon: XCircle, iconBg: 'bg-red-100', color: 'text-red-600' };
  }
  if (status === 'BUDGET_WARNING') {
    return { Icon: AlertTriangle, iconBg: 'bg-amber-100', color: 'text-amber-600' };
  }
  return { Icon: FileText, iconBg: 'bg-zinc-100', color: 'text-zinc-600' };
}

const containerClass = `rounded-3xl ${DesignTokens.bg.primary} ${DesignTokens.card.padding} lg:${DesignTokens.card.paddingLarge} shadow-dashboard-container ${DesignTokens.animation.transition}`;

const MODULE_SHORTCUTS = [
  {
    id: 'jappay',
    label: 'JAPPay',
    description: 'Solicitações, compliance e pagamentos',
    to: '/jappay/dashboard',
    icon: Wallet,
    iconBg: 'bg-blue-100',
    iconColor: 'text-blue-600',
  },
  {
    id: 'cost-centers',
    label: 'JAPBudget',
    description: 'Orçamento, centros de custo e análises',
    to: '/cost-centers',
    icon: Building2,
    iconBg: 'bg-emerald-100',
    iconColor: 'text-emerald-600',
  },
  {
    id: 'japreceive',
    label: 'JAPReceive',
    description: 'Gestão de cobrança, metas e desempenho',
    to: '/japreceive',
    icon: Package,
    iconBg: 'bg-amber-100',
    iconColor: 'text-amber-600',
  },
];

export const HomeDashboardPage: React.FC = () => {
  const { filteredModules, isLoading: permissionsLoading } = useModuleSidebar();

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

  const availableShortcuts = useMemo(
    () => MODULE_SHORTCUTS.filter((s) => filteredModules.some((m) => m.id === s.id)),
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
      .listRequests({ limit: 5, sortBy: 'updatedAt', sortOrder: 'desc' })
      .then((res) => setRecentRequests(res.data ?? []))
      .catch(() => setRecentRequests([]))
      .finally(() => setLoadingActivity(false));
  }, [hasJappayAccess]);

  const alerts = useMemo(() => {
    const list: { id: string; title: string; description: string; variant: 'warning' | 'error' }[] = [];
    if (!metrics) return list;
    if (metrics.overdueCount > 0) {
      list.push({
        id: 'overdue',
        title: `${metrics.overdueCount} conta(s) vencida(s)`,
        description: 'Existem pagamentos com data de vencimento ultrapassada.',
        variant: 'error',
      });
    }
    if (metrics.amounts?.inApproval > 0) {
      list.push({
        id: 'pending-approval',
        title: 'Pagamentos aguardando aprovação',
        description: `${formatCurrencyBRL(metrics.amounts.inApproval)} em solicitações pendentes de revisão.`,
        variant: 'warning',
      });
    }
    const bm = metrics.budgetMetrics;
    if (bm?.warningsCount && bm.warningsCount > 0) {
      list.push({
        id: 'budget-warning',
        title: `${bm.warningsCount} centro(s) de custo acima do recomendado`,
        description: 'Centros de custo com taxa de utilização elevada.',
        variant: 'warning',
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

  const hasAnyAccess = hasJappayAccess || hasJAPBudgetAccess;

  return (
    <div className={`${DesignTokens.spacing.section} lg:${DesignTokens.spacing.sectionLarge}`}>
      {/* KPI cards */}
      {hasAnyAccess && (
        <section>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {hasJappayAccess && (
              <>
                <KPICard
                  label="Contas vencidas"
                  value={loadingMetrics ? '—' : String(metrics?.overdueCount ?? 0)}
                  icon={AlertCircle}
                  variant={(metrics?.overdueCount ?? 0) > 0 ? 'error' : 'neutral'}
                  bgClass="bg-red-200/95 backdrop-blur-sm"
                />
                <KPICard
                  label="A vencer em breve"
                  value={loadingMetrics ? '—' : String(metrics?.dueSoonCount ?? 0)}
                  icon={Clock}
                  bgClass="bg-amber-200/95 backdrop-blur-sm"
                />
                <KPICard
                  label="Total a pagar (mês)"
                  value={loadingMetrics ? '—' : formatCurrencyBRL(metrics?.amounts?.pending ?? 0)}
                  icon={DollarSign}
                  bgClass="bg-blue-200/95 backdrop-blur-sm"
                />
              </>
            )}
            {hasJAPBudgetAccess && metrics?.budgetMetrics && (
              <>
                <KPICard
                  label="Saldo disponível"
                  value={loadingMetrics ? '—' : formatCurrencyBRL(metrics.budgetMetrics.availableBudget ?? 0)}
                  icon={TrendingUp}
                  bgClass="bg-emerald-200/95 backdrop-blur-sm"
                />
                <KPICard
                  label="Orçamento utilizado"
                  value={loadingMetrics ? '—' : formatPercent(metrics.budgetMetrics.utilizationRate ?? 0)}
                  icon={Percent}
                  bgClass="bg-violet-200/95 backdrop-blur-sm"
                />
              </>
            )}
          </div>
        </section>
      )}

      {/* Atalhos dos módulos */}
      {availableShortcuts.length > 0 && (
        <section>
          <div className={`grid grid-cols-1 sm:grid-cols-2 gap-3`}>
            {availableShortcuts.map((shortcut) => {
              const ShortcutIcon = shortcut.icon;
              return (
                <Link
                  key={shortcut.id}
                  to={shortcut.to}
                  className={clsx(
                    'flex items-center gap-3.5 rounded-3xl bg-white/95 backdrop-blur-sm border border-zinc-200/80 p-3.5',
                    'shadow-dashboard-card hover:shadow-dashboard-card-hover cursor-pointer',
                    DesignTokens.animation.transitionSlow,
                  )}
                >
                  <div className={clsx('flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center', shortcut.iconBg)}>
                    <ShortcutIcon className={clsx('w-5 h-5', shortcut.iconColor)} strokeWidth={2} />
                  </div>
                  <div className="min-w-0">
                    <p className={clsx(DesignTokens.typography.label, '!text-zinc-900')}>{shortcut.label}</p>
                    <p className={clsx(DesignTokens.typography.bodySmall, 'mt-0.5')}>{shortcut.description}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Grid: Atividade recente | Alertas */}
      {hasJappayAccess && (
        <div className={`grid grid-cols-1 lg:grid-cols-2 ${DesignTokens.spacing.gapLarge} lg:gap-8`}>
          {/* Atividade recente */}
          <section className={containerClass}>
            <h2 className={clsx(DesignTokens.typography.sectionSubtitle, 'mb-4')}>
              Atividade recente
            </h2>

            {loadingActivity ? (
              <div className="space-y-3">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="flex items-start gap-3 rounded-3xl bg-white border border-zinc-200 p-3 animate-pulse">
                    <div className="h-10 w-10 rounded-xl bg-zinc-200 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="h-4 w-3/4 bg-zinc-200 rounded mb-2" />
                      <div className="h-3 w-1/2 bg-zinc-200 rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : recentRequests.length === 0 ? (
              <div className="rounded-3xl border border-zinc-200 bg-zinc-50/50 p-6 text-center">
                <p className={clsx(DesignTokens.typography.bodySmall, '!text-zinc-500')}>Nenhuma atividade recente.</p>
              </div>
            ) : (
              <ul className="space-y-2">
                {recentRequests.map((req) => {
                  const displayStatus = getDisplayStatus(req);
                  const statusInfo = getStatusStyle(displayStatus);
                  const { Icon, iconBg, color } = getStatusIconConfig(req.status);
                  return (
                    <li key={req.id}>
                      <div className={clsx(
                        'flex items-start gap-3 rounded-3xl bg-white/95 backdrop-blur-sm border border-zinc-200/80 p-3.5',
                        'shadow-dashboard-card',
                        DesignTokens.animation.transitionSlow,
                      )}>
                        <div className={clsx('flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center', iconBg)}>
                          <Icon className={clsx('h-5 w-5', color)} strokeWidth={2} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className={DesignTokens.typography.bodySmall}>
                            <span className={clsx('font-semibold', DesignTokens.text.primary)}>
                              {req.supplierName || req.documentNumber || 'Solicitação'}
                            </span>
                            {' '}
                            <span className={DesignTokens.text.secondary}>{statusInfo.label}</span>
                          </p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className={clsx(DesignTokens.typography.bodySmall, 'font-semibold !text-zinc-900 tabular-nums')}>
                              {formatCurrencyBRL(req.amount)}
                            </span>
                            <span className={clsx('text-xs', DesignTokens.text.tertiary)}>
                              {formatRelativeTime(req.updatedAt || req.createdAt)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Alertas */}
          <section className={containerClass}>
            <h2 className={clsx(DesignTokens.typography.sectionSubtitle, 'mb-4')}>
              Alertas
            </h2>

            {alerts.length === 0 ? (
              <div className="rounded-3xl border border-zinc-200 bg-zinc-50/50 p-6 text-center">
                <div className="flex flex-col items-center gap-2">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center">
                    <CheckCircle className="h-5 w-5 text-emerald-600" strokeWidth={2} />
                  </div>
                  <p className={clsx(DesignTokens.typography.label, '!text-zinc-900')}>Nenhum alerta no momento</p>
                  <p className={clsx('text-xs', DesignTokens.text.tertiary)}>Todas as contas e orçamentos estão em dia.</p>
                </div>
              </div>
            ) : (
              <ul className="space-y-2">
                {alerts.map((a) => {
                  const isError = a.variant === 'error';
                  return (
                    <li key={a.id}>
                      <div className={clsx(
                        'flex items-start gap-3 rounded-3xl bg-white/95 backdrop-blur-sm border border-zinc-200/80 border-l-4 p-3.5 shadow-dashboard-card',
                        DesignTokens.animation.transitionSlow,
                        isError ? 'border-l-red-500' : 'border-l-amber-500'
                      )}>
                        <div className={clsx(
                          'flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center',
                          isError ? 'bg-red-100' : 'bg-amber-100'
                        )}>
                          <AlertTriangle
                            className={clsx('h-5 w-5', isError ? 'text-red-600' : 'text-amber-600')}
                            strokeWidth={2}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className={clsx(DesignTokens.typography.label, '!text-zinc-900')}>
                            {a.title}
                          </p>
                          <p className={clsx(DesignTokens.typography.bodySmall, 'mt-0.5')}>
                            {a.description}
                          </p>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* Gráfico full-width */}
      {hasJappayAccess && (
        <section className={containerClass}>
          <h2 className={clsx(DesignTokens.typography.sectionSubtitle, 'mb-4')}>
            Pagamentos no mês
          </h2>
          {loadingTimeline ? (
            <div className="animate-pulse">
              <div className="bg-zinc-200 rounded-xl" style={{ height: 350 }} />
            </div>
          ) : (
            <TimelineChart data={timelineData} isLoading={loadingTimeline} className="min-w-0" />
          )}
        </section>
      )}
    </div>
  );
};
