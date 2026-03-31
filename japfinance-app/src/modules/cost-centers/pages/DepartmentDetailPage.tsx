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
  Hash,
  FileText,
  Receipt,
  Bell,
  Percent,
  Star,
} from 'lucide-react';
import { PageToolbar } from '@japhub/shared';
import { MetricCard } from '../../../components/ui/MetricCard';
import { EmptyState } from '../../../components/ui/EmptyState';
import { costCentersApi } from '../../../services/japFinanceApi';
import { formatCurrencyBRL } from '../../../utils/transformers';
import toast from 'react-hot-toast';
import clsx from 'clsx';
import { CostCenterExpenses } from '../components/CostCenterExpenses';
import { BudgetVsActualTable } from '../components/BudgetVsActualTable';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import { jappayMetricGrid4, jappayMetricCardClass, jappaySelect } from '../../jappay/jappayUi';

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

export const DepartmentDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [department, setDepartment] = useState<Department | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());

  useEffect(() => {
    const fetchDepartment = async () => {
      if (!id) return;
      try {
        setIsLoading(true);
        const data = await costCentersApi.getDepartment(id, 'japfinance');
        setDepartment(data);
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
  }, [id, navigate]);

  const filteredCostCenters = useMemo(() => {
    if (!department?.costCenters || !Array.isArray(department.costCenters)) return [];
    return department.costCenters.filter((cc) => cc && cc.budgetYear === selectedYear);
  }, [department?.costCenters, selectedYear]);

  const availableYears = useMemo(() => {
    if (!department?.costCenters) return [];
    const years = new Set(department.costCenters.map((cc) => cc.budgetYear));
    return Array.from(years).sort((a, b) => b - a);
  }, [department?.costCenters]);

  const metrics = useMemo(() => {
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
  }, [department?.costCenters, selectedYear]);

  if (isLoading) {
    return (
      <div className="min-w-0 space-y-4 animate-fade-in">
        <div className="h-10" />
        <section className={jappayMetricGrid4}>
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="rounded-xl border border-japhub-gray-medium/15 bg-white animate-pulse p-4 h-28" />
          ))}
        </section>
      </div>
    );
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

  const costCenter = filteredCostCenters.length > 0 ? filteredCostCenters[0] : null;
  const balance = costCenter?.balances?.[0];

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
              <div className="flex min-w-0 items-center gap-1.5 text-sm">
                <span className="shrink-0 text-japhub-gray-medium">Departamentos /</span>
                <span className="min-w-0 max-w-[200px] truncate font-semibold text-japhub-gray-dark">{department.name}</span>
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
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-japhub-gray-medium">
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
          <MetricCard layout="compact" className={jappayMetricCardClass} title="Orçamento Total" value={formatCurrencyBRL(metrics.totalBudget)} caption={`Ano ${selectedYear}`} icon={DollarSign} variant="info" />
          <MetricCard layout="compact" className={jappayMetricCardClass} title="Disponível" value={formatCurrencyBRL(metrics.totalAvailable)} caption={metrics.totalAvailable < 0 ? 'Saldo negativo' : 'Saldo positivo'} icon={metrics.totalAvailable < 0 ? TrendingDown : TrendingUp} variant={metrics.totalAvailable < 0 ? 'danger' : 'success'} />
          <MetricCard layout="compact" className={jappayMetricCardClass} title="Comprometido" value={formatCurrencyBRL(metrics.totalCommitted)} caption="Valor em aprovação" icon={AlertTriangle} variant="warning" />
          <MetricCard layout="compact" className={jappayMetricCardClass} title="Gasto" value={formatCurrencyBRL(metrics.totalSpent)} caption="Valor já pago" icon={TrendingDown} variant="neutral" />
        </section>
      }
    >
      {costCenter ? (
        <div className="space-y-4">
          <section className="rounded-xl border border-japhub-gray-medium/15 bg-white p-4">
            <h3 className="mb-4 text-sm font-semibold text-japhub-gray-dark">Resumo do Centro de Custo</h3>

            <div className="grid gap-6 lg:grid-cols-3">
              <div className="space-y-4">
                <h4 className="text-sm font-medium uppercase tracking-wide text-japhub-gray-medium">Identificação</h4>
                <div>
                  <div className="mb-1 flex items-center gap-2 text-sm text-japhub-gray-medium">
                    <Hash className="h-3.5 w-3.5" />
                    <span>Código</span>
                  </div>
                  <p className="text-sm font-semibold text-japhub-gray-dark truncate" title={costCenter.code}>{costCenter.code}</p>
                </div>

                {costCenter.description && (
                  <div>
                    <div className="mb-1 flex items-center gap-1.5 text-sm text-japhub-gray-medium">
                      <FileText className="h-3.5 w-3.5" />
                      <span>Descrição</span>
                    </div>
                    <p className="text-sm text-japhub-gray-dark line-clamp-2" title={costCenter.description}>{costCenter.description}</p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3 pt-2">
                  {costCenter._count && (
                    <>
                      <div className="rounded-lg border border-japhub-gray-medium/12 bg-japhub-gray-light p-3">
                        <div className="mb-0.5 flex items-center gap-1 text-sm text-japhub-gray-medium">
                          <FileText className="h-3.5 w-3.5" />
                          <span>Itens</span>
                        </div>
                        <div className="text-base font-semibold tabular-nums text-japhub-gray-dark">{costCenter._count.expenseItems || 0}</div>
                      </div>
                      <div className="rounded-lg border border-japhub-gray-medium/12 bg-japhub-gray-light p-3">
                        <div className="mb-0.5 flex items-center gap-1 text-sm text-japhub-gray-medium">
                          <Receipt className="h-3.5 w-3.5" />
                          <span>Solicitações</span>
                        </div>
                        <div className="text-base font-semibold tabular-nums text-japhub-gray-dark">{costCenter._count.paymentRequests || 0}</div>
                      </div>
                    </>
                  )}

                  {costCenter.tolerancePercentage != null && (
                    <div className="rounded-lg border border-japhub-gray-medium/12 bg-japhub-gray-light p-3">
                      <div className="mb-0.5 flex items-center gap-1 text-sm text-japhub-gray-medium">
                        <Percent className="h-3.5 w-3.5" />
                        <span>Tolerância</span>
                      </div>
                      <div className="text-base font-semibold tabular-nums text-japhub-gray-dark">{(costCenter.tolerancePercentage * 100).toFixed(0)}%</div>
                    </div>
                  )}

                  {costCenter.priority && (
                    <div className="rounded-lg border border-japhub-gray-medium/12 bg-japhub-gray-light p-3">
                      <div className="mb-0.5 flex items-center gap-1 text-sm text-japhub-gray-medium">
                        <Star className="h-3.5 w-3.5" />
                        <span>Prioridade</span>
                      </div>
                      <div className="text-base font-semibold tabular-nums text-japhub-gray-dark">{costCenter.priority}</div>
                    </div>
                  )}

                  {costCenter._count?.alerts != null && costCenter._count.alerts > 0 && (
                    <div className="rounded-lg border border-warning-200 bg-warning-50 p-3 col-span-2">
                      <div className="mb-0.5 flex items-center gap-1 text-sm text-warning-700">
                        <Bell className="h-3.5 w-3.5" />
                        <span>Alertas Ativos</span>
                      </div>
                      <div className="text-base font-semibold tabular-nums text-warning-700">{costCenter._count.alerts}</div>
                    </div>
                  )}
                </div>
              </div>

              {balance && (
                <div className="space-y-4">
                  <h4 className="text-sm font-medium uppercase tracking-wide text-japhub-gray-medium">Saldos</h4>
                  <div className="rounded-lg border border-japhub-gray-medium/12 bg-white p-3 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-japhub-gray-medium">Orçamento Total</span>
                      <span className="text-sm font-semibold tabular-nums text-japhub-gray-dark">{formatCurrencyBRL(balance.budgetTotal)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-japhub-gray-medium">Comprometido</span>
                      <span className="text-sm font-semibold tabular-nums text-warning-600">{formatCurrencyBRL(balance.budgetCommitted)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-japhub-gray-medium">Gasto</span>
                      <span className="text-sm font-semibold tabular-nums text-japhub-gray-dark">{formatCurrencyBRL(balance.budgetSpent)}</span>
                    </div>
                    <div className="border-t border-japhub-gray-medium/12 pt-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-japhub-gray-medium">Disponível</span>
                        <span className={clsx('text-base font-semibold tabular-nums', balance.budgetAvailable < 0 ? 'text-danger-600' : 'text-success-600')}>
                          {formatCurrencyBRL(balance.budgetAvailable)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {balance && balance.budgetTotal > 0 && (
                <div className="space-y-4">
                  <h4 className="text-sm font-medium uppercase tracking-wide text-japhub-gray-medium">Uso do Orçamento</h4>
                  <div className="rounded-lg border border-japhub-gray-medium/12 bg-white p-3">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-sm text-japhub-gray-medium">Percentual Utilizado</span>
                      <span className="text-xl font-semibold tabular-nums text-japhub-gray-dark">
                        {((balance.budgetSpent / balance.budgetTotal) * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="h-4 overflow-hidden rounded-full bg-japhub-gray-light">
                      <div
                        className={`h-full transition-all duration-500 ${
                          balance.budgetAvailable < 0 ? 'bg-danger-500' : (balance.budgetSpent / balance.budgetTotal) * 100 > 80 ? 'bg-warning-500' : 'bg-success-500'
                        }`}
                        style={{ width: `${Math.min((balance.budgetSpent / balance.budgetTotal) * 100, 100)}%` }}
                      />
                    </div>
                    <div className="mt-4 pt-4 border-t border-japhub-gray-medium/12 space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-japhub-gray-medium">Status:</span>
                        <span className={`font-semibold ${
                          balance.budgetAvailable < 0 ? 'text-danger-600' : (balance.budgetSpent / balance.budgetTotal) * 100 > 80 ? 'text-warning-600' : 'text-success-600'
                        }`}>
                          {balance.budgetAvailable < 0 ? 'Orçamento Excedido' : (balance.budgetSpent / balance.budgetTotal) * 100 > 80 ? 'Alerta de Consumo' : 'Dentro do Planejado'}
                        </span>
                      </div>
                      {costCenter.createdAt && (
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-japhub-gray-medium">Criado em:</span>
                          <span className="font-medium text-japhub-gray-dark">{new Date(costCenter.createdAt).toLocaleDateString('pt-BR')}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>

          <BudgetVsActualTable costCenterId={costCenter.id} year={selectedYear} />
          <CostCenterExpenses costCenterId={costCenter.id} year={selectedYear} />
        </div>
      ) : (
        <EmptyState
          icon={Building2}
          title="Nenhum centro de custo encontrado"
          description={`Nenhum centro de custo cadastrado para o ano ${selectedYear}.`}
        />
      )}
    </JappayPageScaffold>
  );
};
