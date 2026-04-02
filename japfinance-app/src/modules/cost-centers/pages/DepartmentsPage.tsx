import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  TrendingUp,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  XCircle,
  CreditCard,
  Wallet,
  Receipt,
} from 'lucide-react';
import clsx from 'clsx';
import { PageToolbar } from '@japhub/shared';
import { MetricCard } from '../../../components/ui/MetricCard';
import { EmptyState } from '../../../components/ui/EmptyState';
import { japBudgetApi, type DepartmentStats } from '../../../services/japBudgetApi';
import { formatCurrencyBRL, formatCurrencyCompact } from '../../../utils/transformers';
import toast from 'react-hot-toast';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import { jappayMetricGrid4, jappayMetricCardClass, jappaySelect } from '../../jappay/jappayUi';
import { LoadingView } from '../../../components/ui/LoadingView';

const STATUS_COLORS: Record<string, { bg: string; text: string; dot: string }> = {
  PAID: { bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-500' },
  CLOSED: { bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-500' },
  SCHEDULED: { bg: 'bg-indigo-50', text: 'text-indigo-700', dot: 'bg-indigo-500' },
  AWAITING_SCHEDULING: { bg: 'bg-purple-50', text: 'text-purple-700', dot: 'bg-purple-500' },
  SUBMITTED: { bg: 'bg-blue-50', text: 'text-blue-700', dot: 'bg-blue-500' },
  COMPLIANCE_PENDING: { bg: 'bg-amber-50', text: 'text-amber-700', dot: 'bg-amber-500' },
  BUDGET_APPROVED: { bg: 'bg-sky-50', text: 'text-sky-700', dot: 'bg-sky-500' },
  BUDGET_WARNING: { bg: 'bg-orange-50', text: 'text-orange-700', dot: 'bg-orange-500' },
  BUDGET_REJECTED: { bg: 'bg-red-50', text: 'text-red-700', dot: 'bg-red-500' },
  CANCELED: { bg: 'bg-red-50', text: 'text-red-700', dot: 'bg-red-500' },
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
      } finally {
        setIsLoading(false);
      }
    };
    fetchStats();
  }, [year]);

  const globalSummary = useMemo(() => {
    let totalBudget = 0;
    let totalSpent = 0;
    let totalPago = 0;
    let totalProgramado = 0;
    let totalCancelado = 0;
    let totalCartao = 0;
    let deptComGasto = 0;

    stats.forEach((d) => {
      totalBudget += d.budget.total;
      totalSpent += d.budget.spent;
      totalPago += d.summary.pago.amount;
      totalProgramado += d.summary.programado.amount;
      totalCancelado += d.summary.cancelado.amount;
      totalCartao += d.byMethod.cartao.amount;
      if (d.summary.totalRequests > 0) deptComGasto++;
    });

    return { totalBudget, totalSpent, totalPago, totalProgramado, totalCancelado, totalCartao, deptComGasto, totalDepts: stats.length };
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
              {[2026, 2025, 2024].map((y) => (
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
          <MetricCard layout="compact" className={jappayMetricCardClass} title="Total Pago" value={formatCurrencyCompact(globalSummary.totalPago)} caption={`${formatCurrencyBRL(globalSummary.totalPago)}`} icon={CheckCircle2} variant="success" />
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
        <div className="space-y-3">
          {filtered
            .sort((a, b) => b.summary.totalAmount - a.summary.totalAmount)
            .map((dept) => {
              const usagePct = dept.budget.total > 0 ? (dept.budget.spent / dept.budget.total) * 100 : 0;
              const isOver = dept.budget.available < 0;
              const isWarning = usagePct >= 80 && !isOver;

              return (
                <Link key={dept.departmentId} to={`/cost-centers/departments/${dept.departmentId}`}>
                  <div className="rounded-xl border border-japhub-gray-medium/15 bg-white p-4 transition-colors hover:bg-japhub-gray-light/10 cursor-pointer">
                    {/* Header */}
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-japhub-gray-dark text-white">
                          <Building2 className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-japhub-gray-dark truncate" title={dept.departmentName}>
                            {dept.departmentName}
                          </h3>
                          {dept.description && (
                            <p className="text-xs text-japhub-gray-medium truncate">{dept.description}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {isOver && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700">
                            <AlertTriangle className="h-3 w-3" /> Excedido
                          </span>
                        )}
                        {isWarning && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700">
                            <AlertTriangle className="h-3 w-3" /> Alerta
                          </span>
                        )}
                        <ArrowRight className="h-4 w-4 text-japhub-gray-medium/40" />
                      </div>
                    </div>

                    {/* Budget bar */}
                    {dept.budget.total > 0 && (
                      <div className="mb-3">
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="text-japhub-gray-medium">
                            Orçamento: <span className="font-semibold text-japhub-gray-dark">{formatCurrencyCompact(dept.budget.total)}</span>
                          </span>
                          <span className={clsx('font-semibold', isOver ? 'text-red-600' : isWarning ? 'text-amber-600' : 'text-emerald-600')}>
                            {usagePct.toFixed(1)}% usado
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-zinc-100 overflow-hidden">
                          <div
                            className={clsx('h-full rounded-full transition-all', isOver ? 'bg-red-500' : isWarning ? 'bg-amber-500' : 'bg-emerald-500')}
                            style={{ width: `${Math.min(usagePct, 100)}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Financial summary */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
                      <div className="rounded-lg bg-emerald-50/60 px-2.5 py-2">
                        <div className="flex items-center gap-1 text-xs text-emerald-700 mb-0.5">
                          <CheckCircle2 className="h-3 w-3" />
                          <span className="font-medium">Pago</span>
                        </div>
                        <p className="text-sm font-semibold text-emerald-800 tabular-nums truncate" title={formatCurrencyBRL(dept.summary.pago.amount)}>
                          {formatCurrencyCompact(dept.summary.pago.amount)}
                        </p>
                        <p className="text-xs text-emerald-600">{dept.summary.pago.count} solicitações</p>
                      </div>

                      <div className="rounded-lg bg-indigo-50/60 px-2.5 py-2">
                        <div className="flex items-center gap-1 text-xs text-indigo-700 mb-0.5">
                          <Clock className="h-3 w-3" />
                          <span className="font-medium">Programado</span>
                        </div>
                        <p className="text-sm font-semibold text-indigo-800 tabular-nums truncate" title={formatCurrencyBRL(dept.summary.programado.amount)}>
                          {formatCurrencyCompact(dept.summary.programado.amount)}
                        </p>
                        <p className="text-xs text-indigo-600">{dept.summary.programado.count} solicitações</p>
                      </div>

                      <div className="rounded-lg bg-amber-50/60 px-2.5 py-2">
                        <div className="flex items-center gap-1 text-xs text-amber-700 mb-0.5">
                          <Receipt className="h-3 w-3" />
                          <span className="font-medium">Em aprovação</span>
                        </div>
                        <p className="text-sm font-semibold text-amber-800 tabular-nums truncate" title={formatCurrencyBRL(dept.summary.emAprovacao.amount)}>
                          {formatCurrencyCompact(dept.summary.emAprovacao.amount)}
                        </p>
                        <p className="text-xs text-amber-600">{dept.summary.emAprovacao.count} solicitações</p>
                      </div>

                      <div className="rounded-lg bg-red-50/60 px-2.5 py-2">
                        <div className="flex items-center gap-1 text-xs text-red-700 mb-0.5">
                          <XCircle className="h-3 w-3" />
                          <span className="font-medium">Cancelado</span>
                        </div>
                        <p className="text-sm font-semibold text-red-800 tabular-nums truncate" title={formatCurrencyBRL(dept.summary.cancelado.amount)}>
                          {formatCurrencyCompact(dept.summary.cancelado.amount)}
                        </p>
                        <p className="text-xs text-red-600">{dept.summary.cancelado.count} solicitações</p>
                      </div>
                    </div>

                    {/* Payment methods */}
                    {dept.summary.totalRequests > 0 && (
                      <div className="flex items-center gap-3 pt-2 border-t border-japhub-gray-medium/10">
                        <span className="text-xs text-japhub-gray-medium font-medium">Métodos:</span>
                        <div className="flex items-center gap-3 flex-wrap text-xs">
                          {dept.byMethod.cartao.count > 0 && (
                            <span className="flex items-center gap-1 text-japhub-gray-dark" title={formatCurrencyBRL(dept.byMethod.cartao.amount)}>
                              <CreditCard className="h-3 w-3 text-purple-500" />
                              Cartão: <span className="font-semibold">{formatCurrencyCompact(dept.byMethod.cartao.amount)}</span>
                              <span className="text-japhub-gray-medium">({dept.byMethod.cartao.count})</span>
                            </span>
                          )}
                          {dept.byMethod.pix.count > 0 && (
                            <span className="flex items-center gap-1 text-japhub-gray-dark" title={formatCurrencyBRL(dept.byMethod.pix.amount)}>
                              PIX: <span className="font-semibold">{formatCurrencyCompact(dept.byMethod.pix.amount)}</span>
                              <span className="text-japhub-gray-medium">({dept.byMethod.pix.count})</span>
                            </span>
                          )}
                          {dept.byMethod.boleto.count > 0 && (
                            <span className="flex items-center gap-1 text-japhub-gray-dark" title={formatCurrencyBRL(dept.byMethod.boleto.amount)}>
                              Boleto: <span className="font-semibold">{formatCurrencyCompact(dept.byMethod.boleto.amount)}</span>
                              <span className="text-japhub-gray-medium">({dept.byMethod.boleto.count})</span>
                            </span>
                          )}
                          {dept.byMethod.ted.count > 0 && (
                            <span className="flex items-center gap-1 text-japhub-gray-dark" title={formatCurrencyBRL(dept.byMethod.ted.amount)}>
                              TED: <span className="font-semibold">{formatCurrencyCompact(dept.byMethod.ted.amount)}</span>
                              <span className="text-japhub-gray-medium">({dept.byMethod.ted.count})</span>
                            </span>
                          )}
                          {dept.summary.totalRequests > 0 && (dept.byMethod.cartao.count + dept.byMethod.pix.count + dept.byMethod.boleto.count + dept.byMethod.ted.count === 0) && (
                            <span className="text-japhub-gray-medium italic">Sem método definido</span>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Status breakdown pills */}
                    {dept.byStatus.length > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap pt-2 mt-2 border-t border-japhub-gray-medium/10">
                        {dept.byStatus
                          .sort((a, b) => b.amount - a.amount)
                          .map((s) => {
                            const colors = STATUS_COLORS[s.status] || { bg: 'bg-zinc-100', text: 'text-zinc-700', dot: 'bg-zinc-500' };
                            return (
                              <span
                                key={s.status}
                                className={clsx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium', colors.bg, colors.text)}
                                title={`${STATUS_LABELS[s.status] || s.status}: ${s.count} solicitações — ${formatCurrencyBRL(s.amount)}`}
                              >
                                <span className={clsx('h-1.5 w-1.5 rounded-full', colors.dot)} />
                                {STATUS_LABELS[s.status] || s.status}: {s.count}
                              </span>
                            );
                          })}
                      </div>
                    )}
                  </div>
                </Link>
              );
            })}
        </div>
      )}
    </JappayPageScaffold>
  );
};
