import { useEffect, useState, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Building2,
  DollarSign,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  ArrowLeft,
  Calendar,
  User,
  Hash,
  FileText,
  Receipt,
  Bell,
  Percent,
  Star,
  Clock,
} from 'lucide-react';
import { MetricCard } from '../../../components/ui/MetricCard';
import { EmptyState } from '../../../components/ui/EmptyState';
import { costCentersApi } from '../../../services/japFinanceApi';
import { formatCurrencyBRL } from '../../../utils/transformers';
import toast from 'react-hot-toast';
import { CostCenterExpenses } from '../components/CostCenterExpenses';
import { BudgetVsActualTable } from '../components/BudgetVsActualTable';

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
    manager?: {
      id: string;
      name: string;
      email: string;
    };
  };
}

interface Department {
  id: string;
  name: string;
  description?: string;
  manager?: {
    id: string;
    name: string;
    email: string;
  };
  costCenters?: CostCenter[];
  _count?: {
    costCenters: number;
    users: number;
  };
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
        console.log('Department data:', data);
        if (data && data.costCenters) {
          console.log('Cost centers:', data.costCenters);
        }
        setDepartment(data);
      } catch (error: any) {
        console.error('Erro ao carregar departamento:', error);
        const errorMessage = error?.response?.data?.message || error?.message || 'Não foi possível carregar o departamento.';
        toast.error(errorMessage);
        // Se for erro de permissão, redirecionar para lista de departamentos
        if (errorMessage.includes('permissão') || error?.response?.status === 403) {
          navigate('/cost-centers');
        } else {
          navigate('/cost-centers');
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchDepartment();
  }, [id, navigate]);

  // Filtrar centros de custo por ano (sem busca, já que é 1:1)
  const filteredCostCenters = useMemo(() => {
    if (!department?.costCenters || !Array.isArray(department.costCenters)) return [];

    return department.costCenters.filter((cc) => {
      if (!cc) return false;
      return cc.budgetYear === selectedYear;
    });
  }, [department?.costCenters, selectedYear]);

  // Obter anos disponíveis
  const availableYears = useMemo(() => {
    if (!department?.costCenters) return [];
    const years = new Set(department.costCenters.map((cc) => cc.budgetYear));
    return Array.from(years).sort((a, b) => b - a);
  }, [department?.costCenters]);

  // Calcular métricas do departamento
  const metrics = useMemo(() => {
    if (!department?.costCenters) {
      return {
        totalBudget: 0,
        totalAvailable: 0,
        totalCommitted: 0,
        totalSpent: 0,
        hasNegativeBalance: false,
      };
    }

    const costCentersForYear = department.costCenters.filter((cc) => cc.budgetYear === selectedYear);

    const totals = costCentersForYear.reduce(
      (acc, cc) => {
        const balance = cc.balances?.[0];
        if (balance) {
          acc.totalBudget += balance.budgetTotal;
          acc.totalAvailable += balance.budgetAvailable;
          acc.totalCommitted += balance.budgetCommitted;
          acc.totalSpent += balance.budgetSpent;
          if (balance.budgetAvailable < 0) {
            acc.hasNegativeBalance = true;
          }
        }
        return acc;
      },
      {
        totalBudget: 0,
        totalAvailable: 0,
        totalCommitted: 0,
        totalSpent: 0,
        hasNegativeBalance: false,
      },
    );

    return totals;
  }, [department?.costCenters, selectedYear]);

  if (isLoading) {
    return (
      <div className="space-y-8">
        <div className="grid gap-6 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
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
      </div>
    );
  }

  if (!department) {
    return (
      <EmptyState
        icon={Building2}
        title="Departamento não encontrado"
        description="O departamento solicitado não foi encontrado ou você não tem permissão para visualizá-lo."
        action={{
          label: 'Voltar para Departamentos',
          onClick: () => navigate('/cost-centers')
        }}
      />
    );
  }

  const costCenter = filteredCostCenters.length > 0 ? filteredCostCenters[0] : null; // Um centro de custo por departamento
  const balance = costCenter?.balances?.[0];

  return (
    <div className="space-y-6">
      {/* Header Gerencial com Breadcrumbs, Nome e Ano */}
      <section className="glass-card p-6">
        {/* Breadcrumbs */}
        <div className="mb-4 flex items-center gap-2 text-sm text-japhub-gray-medium">
          <Link to="/cost-centers" className="hover:text-japhub-black transition-colors">
            Departamentos
          </Link>
          <span>/</span>
          <span className="text-japhub-black font-medium">{department.name}</span>
        </div>

        {/* Header principal com botão voltar, info e seletor de ano */}
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          {/* Info do departamento */}
          <div className="flex items-start gap-4 flex-1 min-w-0">
            <Link
              to="/cost-centers"
              className="rounded-lg border border-neutral-200 bg-white p-2 text-japhub-gray-medium transition-colors hover:bg-japhub-gray-light hover:text-japhub-black flex-shrink-0"
              title="Voltar para Departamentos"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 flex-wrap">
                <h2 className="font-sans text-2xl font-semibold text-japhub-black truncate">
                  {department.name}
                </h2>
                {metrics.hasNegativeBalance && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-danger-100 px-3 py-1 text-xs font-semibold text-danger-700 flex-shrink-0">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Saldo Negativo
                  </span>
                )}
              </div>
              {department.description && (
                <p className="mt-1 text-sm text-japhub-gray-medium line-clamp-2" title={department.description}>
                  {department.description}
                </p>
              )}
              {department.manager && (
                <div className="mt-2 flex items-center gap-2 text-sm text-japhub-gray-medium">
                  <User className="h-4 w-4 flex-shrink-0" />
                  <span className="truncate">Gestor: {department.manager.name}</span>
                </div>
              )}
            </div>
          </div>

          {/* Seletor de Ano */}
          <div className="flex items-center gap-3 bg-japhub-gray-light/50 rounded-lg p-3 flex-shrink-0">
            <Calendar className="h-5 w-5 text-japhub-gray-medium" />
            <div className="flex flex-col">
              <span className="text-xs font-medium text-japhub-gray-medium uppercase">Ano Orçamentário</span>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="mt-1 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-sm font-semibold text-japhub-black focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
              >
                {availableYears.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* KPIs Principais - Faixa de Métricas */}
      <section className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Orçamento Total"
          value={formatCurrencyBRL(metrics.totalBudget)}
          caption={`Ano ${selectedYear}`}
          icon={DollarSign}
          variant="info"
        />
        <MetricCard
          title="Disponível"
          value={formatCurrencyBRL(metrics.totalAvailable)}
          caption={metrics.totalAvailable < 0 ? 'Saldo negativo' : 'Saldo positivo'}
          icon={metrics.totalAvailable < 0 ? TrendingDown : TrendingUp}
          variant={metrics.totalAvailable < 0 ? 'danger' : 'success'}
        />
        <MetricCard
          title="Comprometido"
          value={formatCurrencyBRL(metrics.totalCommitted)}
          caption="Valor em aprovação"
          icon={AlertTriangle}
          variant="warning"
        />
        <MetricCard
          title="Gasto"
          value={formatCurrencyBRL(metrics.totalSpent)}
          caption="Valor já pago"
          icon={TrendingDown}
          variant="neutral"
        />
      </section>

      {/* Resumo Executivo do Centro de Custo */}
      {costCenter ? (
        <section className="glass-card p-6">
          {/* Título da seção */}
          <div className="mb-6 flex items-center justify-between flex-wrap gap-3">
            <h3 className="font-sans text-xl font-semibold text-japhub-black">Resumo do Centro de Custo</h3>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Coluna 1: Informações Básicas */}
            <div className="space-y-4">
              <h4 className="text-sm font-semibold text-japhub-gray-medium uppercase tracking-wide">Identificação</h4>
              
              <div>
                <div className="mb-1 flex items-center gap-2 text-xs text-japhub-gray-medium">
                  <Hash className="h-3.5 w-3.5" />
                  <span>Código</span>
                </div>
                <p className="font-semibold text-japhub-black truncate" title={costCenter.code}>{costCenter.code}</p>
              </div>

              {costCenter.description && (
                <div>
                  <div className="mb-1 flex items-center gap-2 text-xs text-japhub-gray-medium">
                    <FileText className="h-3.5 w-3.5" />
                    <span>Descrição</span>
                  </div>
                  <p className="text-sm text-japhub-black line-clamp-2" title={costCenter.description}>
                    {costCenter.description}
                  </p>
                </div>
              )}

              {/* Mini cards de metadata */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                {costCenter._count && (
                  <>
                    <div className="rounded-lg border border-neutral-200 bg-japhub-gray-light p-3">
                      <div className="flex items-center gap-1.5 text-xs text-japhub-gray-medium mb-1">
                        <FileText className="h-3.5 w-3.5" />
                        <span>Itens</span>
                      </div>
                      <div className="text-lg font-semibold text-japhub-black">
                        {costCenter._count.expenseItems || 0}
                      </div>
                    </div>

                    <div className="rounded-lg border border-neutral-200 bg-japhub-gray-light p-3">
                      <div className="flex items-center gap-1.5 text-xs text-japhub-gray-medium mb-1">
                        <Receipt className="h-3.5 w-3.5" />
                        <span>Solicitações</span>
                      </div>
                      <div className="text-lg font-semibold text-japhub-black">
                        {costCenter._count.paymentRequests || 0}
                      </div>
                    </div>
                  </>
                )}

                {costCenter.tolerancePercentage !== null && costCenter.tolerancePercentage !== undefined && (
                  <div className="rounded-lg border border-neutral-200 bg-japhub-gray-light p-3">
                    <div className="flex items-center gap-1.5 text-xs text-japhub-gray-medium mb-1">
                      <Percent className="h-3.5 w-3.5" />
                      <span>Tolerância</span>
                    </div>
                    <div className="text-lg font-semibold text-japhub-black">
                      {(costCenter.tolerancePercentage * 100).toFixed(0)}%
                    </div>
                  </div>
                )}

                {costCenter.priority && (
                  <div className="rounded-lg border border-neutral-200 bg-japhub-gray-light p-3">
                    <div className="flex items-center gap-1.5 text-xs text-japhub-gray-medium mb-1">
                      <Star className="h-3.5 w-3.5" />
                      <span>Prioridade</span>
                    </div>
                    <div className="text-lg font-semibold text-japhub-black">
                      {costCenter.priority}
                    </div>
                  </div>
                )}

                {costCenter._count?.alerts && costCenter._count.alerts > 0 && (
                  <div className="rounded-lg border border-warning-200 bg-warning-50 p-3 col-span-2">
                    <div className="flex items-center gap-1.5 text-xs text-warning-700 mb-1">
                      <Bell className="h-3.5 w-3.5" />
                      <span>Alertas Ativos</span>
                    </div>
                    <div className="text-lg font-semibold text-warning-700">
                      {costCenter._count.alerts}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Coluna 2: Saldos do Orçamento */}
            {balance && (
              <div className="space-y-4">
                <h4 className="text-sm font-semibold text-japhub-gray-medium uppercase tracking-wide">Saldos</h4>
                
                <div className="rounded-lg border border-neutral-200 bg-gradient-to-br from-white to-japhub-gray-light/30 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-japhub-gray-medium">Orçamento Total</span>
                    <span className="font-semibold text-japhub-black">{formatCurrencyBRL(balance.budgetTotal)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-japhub-gray-medium">Comprometido</span>
                    <span className="font-semibold text-warning-600">{formatCurrencyBRL(balance.budgetCommitted)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-japhub-gray-medium">Gasto</span>
                    <span className="font-semibold text-japhub-black">{formatCurrencyBRL(balance.budgetSpent)}</span>
                  </div>
                  <div className="border-t border-neutral-200 pt-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-japhub-gray-medium">Disponível</span>
                      <span
                        className={`text-lg font-bold ${
                          balance.budgetAvailable < 0 ? 'text-danger-600' : 'text-success-600'
                        }`}
                      >
                        {formatCurrencyBRL(balance.budgetAvailable)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Coluna 3: Barra de Progresso e Uso */}
            {balance && balance.budgetTotal > 0 && (
              <div className="space-y-4">
                <h4 className="text-sm font-semibold text-japhub-gray-medium uppercase tracking-wide">Uso do Orçamento</h4>
                
                <div className="rounded-lg border border-neutral-200 bg-gradient-to-br from-white to-japhub-gray-light/30 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-sm text-japhub-gray-medium">Percentual Utilizado</span>
                    <span className="text-2xl font-bold text-japhub-black">
                      {((balance.budgetSpent / balance.budgetTotal) * 100).toFixed(1)}%
                    </span>
                  </div>
                  
                  <div className="h-4 overflow-hidden rounded-full bg-neutral-200">
                    <div
                      className={`h-full transition-all duration-500 ${
                        balance.budgetAvailable < 0
                          ? 'bg-danger-500'
                          : (balance.budgetSpent / balance.budgetTotal) * 100 > 80
                            ? 'bg-warning-500'
                            : 'bg-success-500'
                      }`}
                      style={{
                        width: `${Math.min((balance.budgetSpent / balance.budgetTotal) * 100, 100)}%`,
                      }}
                    />
                  </div>

                  <div className="mt-4 pt-4 border-t border-neutral-200 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-japhub-gray-medium">Status:</span>
                      <span className={`font-semibold ${
                        balance.budgetAvailable < 0 
                          ? 'text-danger-600' 
                          : (balance.budgetSpent / balance.budgetTotal) * 100 > 80
                            ? 'text-warning-600'
                            : 'text-success-600'
                      }`}>
                        {balance.budgetAvailable < 0 
                          ? 'Orçamento Excedido' 
                          : (balance.budgetSpent / balance.budgetTotal) * 100 > 80
                            ? 'Alerta de Consumo'
                            : 'Dentro do Planejado'}
                      </span>
                    </div>
                    {costCenter.createdAt && (
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-japhub-gray-medium">Criado em:</span>
                        <span className="font-medium text-japhub-black">
                          {new Date(costCenter.createdAt).toLocaleDateString('pt-BR')}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      ) : (
        <EmptyState
          icon={Building2}
          title="Nenhum centro de custo encontrado"
          description={`Nenhum centro de custo cadastrado para o ano ${selectedYear}.`}
        />
      )}

      {/* Seção Orçado x Realizado */}
      {costCenter && (
        <BudgetVsActualTable costCenterId={costCenter.id} year={selectedYear} />
      )}

      {/* Seção de Gastos (Pipeline) */}
      {costCenter && (
        <CostCenterExpenses costCenterId={costCenter.id} year={selectedYear} />
      )}
    </div>
  );
};

