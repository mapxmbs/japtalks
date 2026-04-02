import { useEffect, useState, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Building2,
  DollarSign,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  ArrowLeft,
  User,
  CreditCard,
  Banknote,
  CheckCircle2,
  Clock,
  XCircle,
  Ban,
  FileCheck,
} from 'lucide-react';
import { PageToolbar } from '@japhub/shared';
import { DesignTokens } from '@japhub/shared';
import { MetricCard } from '../../../components/ui/MetricCard';
import { EmptyState } from '../../../components/ui/EmptyState';
import { costCentersApi } from '../../../services/japFinanceApi';
import { japBudgetApi, type DepartmentStats } from '../../../services/japBudgetApi';
import { formatCurrencyBRL, formatCurrencyCompact } from '../../../utils/transformers';
import toast from 'react-hot-toast';
import clsx from 'clsx';
import { CostCenterExpenses } from '../components/CostCenterExpenses';
import { BudgetVsActualTable } from '../components/BudgetVsActualTable';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import {
  jappayMetricGrid4,
  jappayMetricCardClass,
  jappaySelect,
  jappayCardStack,
  jappaySurfaceCard,
} from '../../jappay/jappayUi';
import { LoadingView } from '../../../components/ui/LoadingView';

interface CostCenter {
  id: string;
  code: string;
  description?: string;
  budgetTotal: number;
  budgetYear: number;
  tolerancePercentage?: number;
  priority?: number;
  createdAt?: string;
  updatedAt?: string;
  balances?: Array<{
    budgetYear: number;
    budgetTotal: number;
    budgetCommitted: number;
    budgetSpent: number;
    budgetAvailable: number;
  }>;
  _count?: {
    expenseItems: number;
    paymentRequests: number;
    alerts: number;
  };
  department?: {
    id: string;
    name: string;
    description?: string;
    manager?: { id: string; name: string; email: string };
  };
}

interface Department {
  id: string;
  name: string;
  description?: string;
  manager?: { id: string; name: string; email: string };
  costCenters?: CostCenter[];
  _count?: { costCenters: number; users: number };
}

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
  SUBMITTED: 'Submetido',
  BUDGET_APPROVED: 'Orç. Aprovado',
  BUDGET_WARNING: 'Orç. Alerta',
  BUDGET_REJECTED: 'Orç. Rejeitado',
  COMPLIANCE_PENDING: 'Compliance Pend.',
  COMPLIANCE_APPROVED: 'Compliance Aprov.',
  COMPLIANCE_REJECTED: 'Compliance Rejeit.',
  AWAITING_SCHEDULING: 'Aguard. Prog.',
  SCHEDULED: 'Programado',
  PAID: 'Pago',
  CLOSED: 'Fechado',
  CANCELED: 'Cancelado',
};

const STATUS_DOT: Record<string, string> = {
  PAID: 'bg-success-500',
  CLOSED: 'bg-success-500',
  SCHEDULED: 'bg-info-500',
  AWAITING_SCHEDULING: 'bg-info-400',
  SUBMITTED: 'bg-warning-500',
  BUDGET_APPROVED: 'bg-success-400',
  BUDGET_WARNING: 'bg-warning-400',
  BUDGET_REJECTED: 'bg-danger-400',
  COMPLIANCE_PENDING: 'bg-warning-400',
  COMPLIANCE_APPROVED: 'bg-success-400',
  COMPLIANCE_REJECTED: 'bg-danger-400',
  CANCELED: 'bg-danger-500',
};

function SummaryTile({
  label,
  count,
  amount,
  accentColor,
  icon: Icon,
}: {
  label: string;
  count: number;
  amount: number;
  accentColor: string;
  icon: React.ElementType;
}) {
  return (
    <div
      className={clsx(
        'flex flex-col gap-1 rounded-lg border-l-[3px] bg-japhub-gray-light/60 px-3 py-2',
        accentColor,
      )}
    >
      <div className="flex items-center gap-1.5">
        <Icon className="h-3.5 w-3.5 text-japhub-gray-medium" />
        <span className={DesignTokens.typography.bodySmall}>{label}</span>
      </div>
      <span className="text-sm font-semibold tabular-nums text-japhub-gray-dark">
        {count}
      </span>
      <span
        className="text-sm tabular-nums text-japhub-gray-medium truncate"
        title={formatCurrencyBRL(amount)}
      >
        {formatCurrencyCompact(amount)}
      </span>
    </div>
  );
}

function ProgressBar({ pct, isOver, isWarning }: { pct: number; isOver: boolean; isWarning: boolean }) {
  const barColor = isOver ? 'bg-danger-500' : isWarning ? 'bg-warning-500' : 'bg-success-500';
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-full rounded-full bg-japhub-gray-light overflow-hidden">
        <div
          className={clsx('h-full rounded-full transition-all duration-500', barColor)}
          style={{ width: `${Math.min(pct, 100)}%` }}
        />
      </div>
      <span className="text-sm tabular-nums text-japhub-gray-medium shrink-0 w-10 text-right">
        {pct.toFixed(0)}%
      </span>
    </div>
  );
}

export const DepartmentDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [department, setDepartment] = useState<Department | null>(null);
  const [deptStats, setDeptStats] = useState<DepartmentStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [selectedCostCenterId, setSelectedCostCenterId] = useState<string | null>(null);

  useEffect(() => {
    const fetchDepartment = async () => {
      if (!id) return;
      try {
        setIsLoading(true);
        const [deptData, allStats] = await Promise.all([
          costCentersApi.getDepartment(id, 'japfinance'),
          japBudgetApi.getDepartmentStats({ year: selectedYear }),
        ]);
        setDepartment(deptData);
        const stats = allStats.find((s) => s.departmentId === id) ?? null;
        setDeptStats(stats);
      } catch (error: any) {
        console.error('Erro ao carregar departamento:', error);
        const errorMessage = error?.response?.data?.message || error?.message || 'Não foi possível carregar o departamento.';
        toast.error(errorMessage);
        navigate('/cost-centers');
      } finally {
        setIsLoading(false);
      }
    };
    fetchDepartment();
  }, [id, navigate, selectedYear]);

  const filteredCostCenters = useMemo(() => {
    if (!department?.costCenters || !Array.isArray(department.costCenters)) return [];
    return department.costCenters.filter((cc) => cc && cc.budgetYear === selectedYear);
  }, [department?.costCenters, selectedYear]);

  const activeCostCenter = useMemo(() => {
    if (selectedCostCenterId) {
      return filteredCostCenters.find((cc) => cc.id === selectedCostCenterId) ?? filteredCostCenters[0] ?? null;
    }
    return filteredCostCenters[0] ?? null;
  }, [filteredCostCenters, selectedCostCenterId]);

  const availableYears = useMemo(() => {
    if (!department?.costCenters) return [];
    const years = new Set(department.costCenters.map((cc) => cc.budgetYear));
    return Array.from(years).sort((a, b) => b - a);
  }, [department?.costCenters]);

  const metrics = useMemo(() => {
    if (deptStats) {
      const totalGasto = deptStats.summary.totalAmount;
      return {
        totalBudget: deptStats.budget.total,
        totalAvailable: deptStats.budget.total - totalGasto,
        totalCommitted: deptStats.budget.committed,
        totalSpent: totalGasto,
        hasNegativeBalance: (deptStats.budget.total - totalGasto) < 0,
      };
    }
    if (!department?.costCenters) return { totalBudget: 0, totalAvailable: 0, totalCommitted: 0, totalSpent: 0, hasNegativeBalance: false };
    const costCentersForYear = department.costCenters.filter((cc) => cc.budgetYear === selectedYear);
    return costCentersForYear.reduce(
      (acc, cc) => {
        const balance = cc.balances?.[0];
        if (balance) {
          acc.totalBudget += balance.budgetTotal;
          acc.totalAvailable += balance.budgetAvailable;
          acc.totalCommitted += balance.budgetCommitted;
          acc.totalSpent += balance.budgetSpent;
          if (balance.budgetAvailable < 0) acc.hasNegativeBalance = true;
        }
        return acc;
      },
      { totalBudget: 0, totalAvailable: 0, totalCommitted: 0, totalSpent: 0, hasNegativeBalance: false },
    );
  }, [department?.costCenters, selectedYear, deptStats]);

  if (isLoading) {
    return <LoadingView inline />;
  }

  if (!department) {
    return (
      <EmptyState
        icon={Building2}
        title="Departamento não encontrado"
        description="O departamento solicitado não foi encontrado ou você não tem permissão para visualizá-lo."
        action={{ label: 'Voltar para Departamentos', onClick: () => navigate('/cost-centers') }}
      />
    );
  }

  const usagePct = metrics.totalBudget > 0 ? (metrics.totalSpent / metrics.totalBudget) * 100 : 0;
  const isOver = metrics.totalAvailable < 0;
  const isWarning = usagePct > 80 && !isOver;

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          leadingSlot={
            <div className="flex min-w-0 items-center gap-2 overflow-hidden">
              <Link
                to="/cost-centers"
                className="rounded-lg border border-japhub-gray-medium/15 bg-white p-1.5 text-japhub-gray-medium transition-colors hover:bg-japhub-gray-light/50 hover:text-japhub-gray-dark"
                title="Voltar"
              >
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <div className="flex min-w-0 items-center gap-1.5">
                <span className={clsx(DesignTokens.typography.bodySmall, 'shrink-0')}>Departamentos /</span>
                <span className="min-w-0 max-w-[200px] truncate text-sm font-semibold text-japhub-gray-dark">{department.name}</span>
              </div>
              {metrics.hasNegativeBalance && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-danger-100 px-2.5 py-0.5 text-sm font-semibold text-danger-700">
                  <AlertTriangle className="h-3 w-3" />
                  Saldo Negativo
                </span>
              )}
            </div>
          }
          customActions={
            availableYears.length > 0 ? (
              <select value={selectedYear} onChange={(e) => setSelectedYear(Number(e.target.value))} className={jappaySelect}>
                {availableYears.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            ) : undefined
          }
        />
      }
      notice={
        (department.description || department.manager) ? (
          <div className={clsx('flex flex-wrap items-center gap-x-4 gap-y-1', DesignTokens.typography.bodySmall)}>
            {department.description && <span>{department.description}</span>}
            {department.manager && (
              <span className="flex items-center gap-1">
                <User className="h-3.5 w-3.5" />
                Gestor: {department.manager.name}
              </span>
            )}
          </div>
        ) : undefined
      }
      metrics={
        <section className={jappayMetricGrid4}>
          <MetricCard
            layout="compact"
            className={jappayMetricCardClass}
            title="Orçamento Total"
            value={formatCurrencyCompact(metrics.totalBudget)}
            caption={`Ano ${selectedYear}`}
            icon={DollarSign}
            variant="info"
          />
          <MetricCard
            layout="compact"
            className={jappayMetricCardClass}
            title="Disponível"
            value={formatCurrencyCompact(metrics.totalAvailable)}
            caption={isOver ? 'Saldo negativo' : 'Saldo positivo'}
            icon={isOver ? TrendingDown : TrendingUp}
            variant={isOver ? 'danger' : 'success'}
          />
          <MetricCard
            layout="compact"
            className={jappayMetricCardClass}
            title="Comprometido"
            value={formatCurrencyCompact(metrics.totalCommitted)}
            caption="Valor em aprovação"
            icon={AlertTriangle}
            variant="warning"
          />
          <MetricCard
            layout="compact"
            className={jappayMetricCardClass}
            title="Gasto"
            value={formatCurrencyCompact(metrics.totalSpent)}
            caption="Valor já pago"
            icon={TrendingDown}
            variant="neutral"
          />
        </section>
      }
    >
      <div className={jappayCardStack}>
        {/* Uso do Orçamento */}
        {metrics.totalBudget > 0 && (
          <section className={jappaySurfaceCard}>
            <div className="px-4 py-3 border-b border-japhub-gray-medium/8">
              <h3 className={DesignTokens.typography.sectionSubtitle}>Uso do Orçamento</h3>
            </div>
            <div className="px-4 py-3 space-y-3">
              <ProgressBar pct={usagePct} isOver={isOver} isWarning={isWarning} />
              <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
                <span className={DesignTokens.typography.bodySmall}>
                  Orçado: <strong className="text-sm font-semibold text-japhub-gray-dark">{formatCurrencyBRL(metrics.totalBudget)}</strong>
                </span>
                <span className={DesignTokens.typography.bodySmall}>
                  Gasto: <strong className="text-sm font-semibold text-japhub-gray-dark">{formatCurrencyBRL(metrics.totalSpent)}</strong>
                </span>
                <span className={DesignTokens.typography.bodySmall}>
                  Disponível:{' '}
                  <strong className={clsx('text-sm font-semibold', isOver ? 'text-danger-600' : 'text-success-600')}>
                    {formatCurrencyBRL(metrics.totalAvailable)}
                  </strong>
                </span>
                <span className={clsx(
                  'text-sm font-semibold',
                  isOver ? 'text-danger-600' : isWarning ? 'text-warning-600' : 'text-success-600',
                )}>
                  {isOver ? 'Orçamento Excedido' : isWarning ? 'Alerta de Consumo' : 'Dentro do Planejado'}
                </span>
              </div>
            </div>
          </section>
        )}

        {/* Resumo por Status de Pagamento + Método */}
        {deptStats && (
          <section className={jappaySurfaceCard}>
            <div className="px-4 py-3 border-b border-japhub-gray-medium/8">
              <h3 className={DesignTokens.typography.sectionSubtitle}>Resumo Financeiro</h3>
            </div>
            <div className="px-4 py-3 space-y-4">
              {/* Status de Pagamento */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                <SummaryTile
                  label="Pago"
                  count={deptStats.summary.pago.count}
                  amount={deptStats.summary.pago.amount}
                  accentColor="border-l-success-500"
                  icon={CheckCircle2}
                />
                <SummaryTile
                  label="Programado"
                  count={deptStats.summary.programado.count}
                  amount={deptStats.summary.programado.amount}
                  accentColor="border-l-info-500"
                  icon={Clock}
                />
                <SummaryTile
                  label="Em Aprovação"
                  count={deptStats.summary.emAprovacao.count}
                  amount={deptStats.summary.emAprovacao.amount}
                  accentColor="border-l-warning-500"
                  icon={FileCheck}
                />
                <SummaryTile
                  label="Rejeitado"
                  count={deptStats.summary.rejeitado.count}
                  amount={deptStats.summary.rejeitado.amount}
                  accentColor="border-l-danger-500"
                  icon={Ban}
                />
                <SummaryTile
                  label="Cancelado"
                  count={deptStats.summary.cancelado.count}
                  amount={deptStats.summary.cancelado.amount}
                  accentColor="border-l-danger-500"
                  icon={XCircle}
                />
              </div>

              {/* Métodos de Pagamento */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <span className={clsx(DesignTokens.typography.bodySmall, 'shrink-0')}>Métodos:</span>
                {deptStats.byMethod
                  .filter((m) => m.count > 0)
                  .sort((a, b) => b.amount - a.amount)
                  .map((m) => {
                    const Icon = m.method === 'CARD' ? CreditCard : Banknote;
                    return (
                      <span
                        key={m.method}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-japhub-gray-light px-2.5 py-1"
                      >
                        <Icon className="h-3.5 w-3.5 text-japhub-gray-medium" />
                        <span className="text-sm text-japhub-gray-dark">{METHOD_LABELS[m.method] || m.method}</span>
                        <span className="text-sm font-semibold text-japhub-gray-dark">{m.count}</span>
                        <span className="text-sm text-japhub-gray-medium" title={formatCurrencyBRL(m.amount)}>
                          {formatCurrencyCompact(m.amount)}
                        </span>
                      </span>
                    );
                  })}
              </div>

              {/* Todos os Status */}
              {deptStats.byStatus.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  {deptStats.byStatus.map((s) => (
                    <span
                      key={s.status}
                      className="inline-flex items-center gap-1 rounded-full bg-japhub-gray-light px-2 py-0.5"
                      title={`${STATUS_LABELS[s.status] || s.status}: ${formatCurrencyBRL(s.amount)}`}
                    >
                      <span className={clsx('h-1.5 w-1.5 rounded-full', STATUS_DOT[s.status] || 'bg-japhub-gray-medium')} />
                      <span className="text-sm text-japhub-gray-medium">{STATUS_LABELS[s.status] || s.status}</span>
                      <span className="text-sm font-semibold text-japhub-gray-dark">{s.count}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* Seletor de Centro de Custo (se mais de 1) */}
        {filteredCostCenters.length > 1 && (
          <section className={jappaySurfaceCard}>
            <div className="px-4 py-3 border-b border-japhub-gray-medium/8">
              <h3 className={DesignTokens.typography.sectionSubtitle}>Centros de Custo</h3>
            </div>
            <div className="px-4 py-3">
              <div className="flex flex-wrap gap-2">
                {filteredCostCenters.map((cc) => {
                  const isActive = cc.id === activeCostCenter?.id;
                  return (
                    <button
                      key={cc.id}
                      type="button"
                      onClick={() => setSelectedCostCenterId(cc.id)}
                      className={clsx(
                        'rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-japhub-gray-dark text-white'
                          : 'border border-japhub-gray-medium/15 bg-white text-japhub-gray-dark hover:bg-japhub-gray-light/50',
                      )}
                    >
                      {cc.code}
                      {cc.description && (
                        <span className={clsx('ml-1.5', isActive ? 'text-white/70' : 'text-japhub-gray-medium')}>
                          {cc.description}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Orçado x Realizado + Insights */}
        {activeCostCenter ? (
          <>
            <BudgetVsActualTable costCenterId={activeCostCenter.id} year={selectedYear} />
            <CostCenterExpenses costCenterId={activeCostCenter.id} year={selectedYear} />
          </>
        ) : (
          <EmptyState
            icon={Building2}
            title="Nenhum centro de custo encontrado"
            description={`Nenhum centro de custo cadastrado para o ano ${selectedYear}.`}
          />
        )}
      </div>
    </JappayPageScaffold>
  );
};
