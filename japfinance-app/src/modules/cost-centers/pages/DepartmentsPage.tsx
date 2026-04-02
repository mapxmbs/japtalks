import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  XCircle,
  Ban,
  CreditCard,
  Wallet,
  Receipt,
} from 'lucide-react';
import clsx from 'clsx';
import { PageToolbar, DesignTokens } from '@japhub/shared';
import { MetricCard } from '../../../components/ui/MetricCard';
import { EmptyState } from '../../../components/ui/EmptyState';
import { japBudgetApi, type DepartmentStats } from '../../../services/japBudgetApi';
import { formatCurrencyBRL, formatCurrencyCompact } from '../../../utils/transformers';
import toast from 'react-hot-toast';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import { jappayMetricGrid4, jappayMetricCardClass, jappaySelect, jappayCardStack } from '../../jappay/jappayUi';
import { LoadingView } from '../../../components/ui/LoadingView';

const METHOD_LABELS: Record<string, string> = {
  CARD: 'Cartão',
  PIX: 'PIX',
  BOLETO: 'Boleto',
  TED: 'TED',
  TRANSFER: 'Transferência',
  TEF: 'TEF',
  ENCONTRO_DE_CONTAS: 'Encontro de Contas',
  ARQUIVO_BANCARIO: 'Arquivo Bancário',
  DINHEIRO: 'Dinheiro',
  DINHEIRO_LOGISTICA: 'Dinheiro Logística',
  DEBITO_AUTOMATICO: 'Débito Automático',
  OTHER: 'Outros',
};

const STATUS_LABELS: Record<string, string> = {
  PAID: 'Pago',
  CLOSED: 'Fechado',
  SCHEDULED: 'Programado',
  AWAITING_SCHEDULING: 'Agendamento',
  SUBMITTED: 'Enviado',
  COMPLIANCE_PENDING: 'Compliance',
  BUDGET_APPROVED: 'Orç. Aprovado',
  BUDGET_WARNING: 'Orç. Alerta',
  BUDGET_REJECTED: 'Orç. Rejeitado',
  CANCELED: 'Cancelado',
};

const STATUS_DOT: Record<string, string> = {
  PAID: 'bg-success-500',
  CLOSED: 'bg-success-500',
  SCHEDULED: 'bg-info-500',
  AWAITING_SCHEDULING: 'bg-info-400',
  SUBMITTED: 'bg-info-300',
  COMPLIANCE_PENDING: 'bg-warning-500',
  BUDGET_APPROVED: 'bg-info-500',
  BUDGET_WARNING: 'bg-warning-500',
  BUDGET_REJECTED: 'bg-error-500',
  CANCELED: 'bg-error-400',
};

function ProgressBar({ pct, variant }: { pct: number; variant: 'success' | 'warning' | 'danger' }) {
  const bg = variant === 'danger' ? 'bg-error-500' : variant === 'warning' ? 'bg-warning-500' : 'bg-success-500';
  return (
    <div className="h-1 w-full rounded-full bg-japhub-gray-light overflow-hidden">
      <div className={clsx('h-full rounded-full transition-all duration-500', bg)} style={{ width: `${Math.min(pct, 100)}%` }} />
    </div>
  );
}

export const DepartmentsPage = () => {
  const [stats, setStats] = useState<DepartmentStats[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [year, setYear] = useState(new Date().getFullYear());

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setIsLoading(true);
        const data = await japBudgetApi.getDepartmentStats({ year });
        setStats(data);
      } catch (error) {
        console.error(error);
        toast.error('Não foi possível carregar os departamentos.');
        setStats([]);
      } finally {
        setIsLoading(false);
      }
    };
    fetchStats();
  }, [year]);

  const globalSummary = useMemo(() => {
    let totalBudget = 0;
    let totalPago = 0;
    let totalProgramado = 0;
    let totalCartao = 0;
    let deptComGasto = 0;

    stats.forEach((d) => {
      totalBudget += d.budget.total;
      totalPago += d.summary.pago.amount;
      totalProgramado += d.summary.programado.amount;
      const cardEntry = d.byMethod.find((m) => m.method === 'CARD');
      totalCartao += cardEntry?.amount ?? 0;
      if (d.summary.totalRequests > 0) deptComGasto++;
    });

    return { totalBudget, totalPago, totalProgramado, totalCartao, deptComGasto, totalDepts: stats.length };
  }, [stats]);

  const filtered = useMemo(() => {
    if (!searchTerm) return stats;
    const q = searchTerm.toLowerCase();
    return stats.filter(
      (d) =>
        d.departmentName.toLowerCase().includes(q) ||
        d.description?.toLowerCase().includes(q),
    );
  }, [stats, searchTerm]);

  if (isLoading) {
    return <LoadingView inline />;
  }

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          onSearchChange={setSearchTerm}
          searchValue={searchTerm}
          searchPlaceholder="Buscar departamento..."
          customActions={
            <select value={year} onChange={(e) => setYear(Number(e.target.value))} className={jappaySelect}>
              {[new Date().getFullYear(), new Date().getFullYear() - 1, new Date().getFullYear() - 2].map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          }
        />
      }
      metrics={
        <section className={jappayMetricGrid4}>
          <MetricCard layout="compact" className={jappayMetricCardClass} title="Departamentos" value={`${globalSummary.deptComGasto} / ${globalSummary.totalDepts}`} caption="Com gastos no período" icon={Building2} />
          <MetricCard layout="compact" className={jappayMetricCardClass} title="Orçamento Total" value={formatCurrencyCompact(globalSummary.totalBudget)} caption={formatCurrencyBRL(globalSummary.totalBudget)} icon={Wallet} />
          <MetricCard layout="compact" className={jappayMetricCardClass} title="Total Pago" value={formatCurrencyCompact(globalSummary.totalPago)} caption={formatCurrencyBRL(globalSummary.totalPago)} icon={CheckCircle2} variant="success" />
          <MetricCard layout="compact" className={jappayMetricCardClass} title="Cartão de Crédito" value={formatCurrencyCompact(globalSummary.totalCartao)} caption={formatCurrencyBRL(globalSummary.totalCartao)} icon={CreditCard} variant="warning" />
        </section>
      }
    >
      {filtered.length === 0 ? (
        <EmptyState
          icon={Building2}
          title={searchTerm ? 'Nenhum resultado' : 'Nenhum departamento encontrado'}
          description={searchTerm ? `Nenhum departamento corresponde a "${searchTerm}".` : 'Não há departamentos cadastrados.'}
        />
      ) : (
        <div className={jappayCardStack}>
          {filtered
            .sort((a, b) => b.summary.totalAmount - a.summary.totalAmount)
            .map((dept) => <DepartmentCard key={dept.departmentId} dept={dept} />)}
        </div>
      )}
    </JappayPageScaffold>
  );
};

function DepartmentCard({ dept }: { dept: DepartmentStats }) {
  const totalGasto = dept.summary.totalGasto;
  const usagePct = dept.budget.total > 0 ? (totalGasto / dept.budget.total) * 100 : 0;
  const saldo = dept.budget.total - totalGasto;
  const isOver = saldo < 0;
  const isWarning = usagePct >= 80 && !isOver;
  const barVariant = isOver ? 'danger' : isWarning ? 'warning' : 'success';

  const methods = dept.byMethod
    .filter((m) => m.count > 0)
    .sort((a, b) => b.amount - a.amount);

  return (
    <Link to={`/cost-centers/departments/${dept.departmentId}`}>
      <div className={clsx(
        'overflow-hidden rounded-xl border border-japhub-gray-medium/15 bg-white',
        DesignTokens.animation.transition,
        'hover:border-japhub-gray-medium/25 hover:shadow-sm',
      )}>
        {/* Header */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-japhub-gray-medium/8">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-japhub-gray-dark text-white">
            <Building2 className="h-3.5 w-3.5" strokeWidth={1.5} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-japhub-gray-dark truncate">{dept.departmentName}</p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {isOver && (
              <span className="inline-flex items-center gap-1 rounded-md bg-error-50 px-1.5 py-0.5 text-xs font-semibold text-error-700">
                <AlertTriangle className="h-3 w-3" /> Excedido
              </span>
            )}
            {isWarning && (
              <span className="inline-flex items-center gap-1 rounded-md bg-warning-50 px-1.5 py-0.5 text-xs font-semibold text-warning-700">
                <AlertTriangle className="h-3 w-3" /> Alerta
              </span>
            )}
            <ArrowRight className="h-3.5 w-3.5 text-japhub-gray-medium/40" />
          </div>
        </div>

        {/* Body */}
        <div className="px-4 py-3 space-y-3">
          {/* Budget bar */}
          {dept.budget.total > 0 && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-sm text-japhub-gray-medium">
                  Orçamento: <span className="font-semibold text-japhub-gray-dark">{formatCurrencyCompact(dept.budget.total)}</span>
                </span>
                <span className={clsx(
                  'text-sm font-semibold tabular-nums',
                  isOver ? 'text-error-600' : isWarning ? 'text-warning-600' : 'text-success-600',
                )}>
                  {usagePct.toFixed(1)}%
                </span>
              </div>
              <ProgressBar pct={usagePct} variant={barVariant} />
              <div className="flex items-center justify-between mt-1.5">
                <span className="text-sm text-japhub-gray-medium">
                  Gasto: <span className="font-semibold text-japhub-gray-dark tabular-nums">{formatCurrencyCompact(totalGasto)}</span>
                </span>
                <span className={clsx(
                  'text-sm font-semibold tabular-nums',
                  isOver ? 'text-error-600' : 'text-success-600',
                )}>
                  Saldo: {formatCurrencyCompact(saldo)}
                </span>
              </div>
            </div>
          )}

          {/* Summary grid */}
          <div className="grid grid-cols-5 gap-2">
            <SummaryTile icon={CheckCircle2} label="Pago" count={dept.summary.pago.count} amount={dept.summary.pago.amount} accent="success" />
            <SummaryTile icon={Clock} label="Programado" count={dept.summary.programado.count} amount={dept.summary.programado.amount} accent="info" />
            <SummaryTile icon={Receipt} label="Aprovação" count={dept.summary.emAprovacao.count} amount={dept.summary.emAprovacao.amount} accent="warning" />
            <SummaryTile icon={Ban} label="Rejeitado" count={dept.summary.rejeitado.count} amount={dept.summary.rejeitado.amount} accent="danger" />
            <SummaryTile icon={XCircle} label="Cancelado" count={dept.summary.cancelado.count} amount={dept.summary.cancelado.amount} accent="danger" />
          </div>

          {/* Methods + Status pills */}
          {dept.summary.totalRequests > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-2 border-t border-japhub-gray-medium/8">
              {methods.length > 0 && (
                <div className="flex items-center gap-2 flex-wrap">
                  {methods.map((m) => (
                    <span key={m.method} className="inline-flex items-center gap-1 text-sm text-japhub-gray-medium" title={formatCurrencyBRL(m.amount)}>
                      {m.method === 'CARD' && <CreditCard className="h-3 w-3" />}
                      {METHOD_LABELS[m.method] || m.method}
                      <span className="font-semibold text-japhub-gray-dark tabular-nums">{formatCurrencyCompact(m.amount)}</span>
                    </span>
                  ))}
                </div>
              )}

              {dept.byStatus.length > 0 && methods.length > 0 && (
                <span className="hidden sm:block h-3 w-px bg-japhub-gray-medium/20" />
              )}

              {dept.byStatus.length > 0 && (
                <div className="flex items-center gap-1 flex-wrap">
                  {dept.byStatus
                    .sort((a, b) => b.amount - a.amount)
                    .slice(0, 5)
                    .map((s) => (
                      <span
                        key={s.status}
                        className="inline-flex items-center gap-1 rounded-md bg-japhub-gray-light px-1.5 py-0.5 text-xs text-japhub-gray-medium"
                        title={`${STATUS_LABELS[s.status] || s.status}: ${s.count} — ${formatCurrencyBRL(s.amount)}`}
                      >
                        <span className={clsx('h-1.5 w-1.5 rounded-full', STATUS_DOT[s.status] || 'bg-japhub-gray-medium')} />
                        {STATUS_LABELS[s.status] || s.status} {s.count}
                      </span>
                    ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}

function SummaryTile({
  icon: Icon,
  label,
  count,
  amount,
  accent,
}: {
  icon: typeof CheckCircle2;
  label: string;
  count: number;
  amount: number;
  accent: 'success' | 'info' | 'warning' | 'danger';
}) {
  const accentMap = {
    success: 'border-l-success-500',
    info: 'border-l-info-500',
    warning: 'border-l-warning-500',
    danger: 'border-l-error-500',
  };

  const iconMap = {
    success: 'text-success-600',
    info: 'text-info-600',
    warning: 'text-warning-600',
    danger: 'text-error-600',
  };

  return (
    <div className={clsx(
      'rounded-lg border border-japhub-gray-medium/12 border-l-[3px] bg-white px-2.5 py-2',
      accentMap[accent],
    )}>
      <div className="flex items-center gap-1 mb-1">
        <Icon className={clsx('h-3 w-3 shrink-0', iconMap[accent])} strokeWidth={1.5} />
        <span className="text-xs font-medium text-japhub-gray-medium truncate">{label}</span>
      </div>
      <p className="text-sm font-semibold text-japhub-gray-dark tabular-nums truncate" title={formatCurrencyBRL(amount)}>
        {formatCurrencyCompact(amount)}
      </p>
      <p className="text-xs text-japhub-gray-medium tabular-nums">{count} sol.</p>
    </div>
  );
}
