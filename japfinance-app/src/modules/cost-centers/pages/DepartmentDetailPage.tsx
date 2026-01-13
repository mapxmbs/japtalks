import { useEffect, useState, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Building2,
  DollarSign,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  ArrowLeft,
  Search,
  Calendar,
  User,
  Hash,
} from 'lucide-react';
import { MetricCard } from '../../../components/ui/MetricCard';
import { EmptyState } from '../../../components/ui/EmptyState';
import { SearchBar } from '../../../components/ui/SearchBar';
import { costCentersApi } from '../../../services/japFinanceApi';
import { formatCurrencyBRL } from '../../../utils/transformers';
import toast from 'react-hot-toast';

interface CostCenter {
  id: string;
  code: string;
  description?: string;
  budgetTotal: number;
  budgetYear: number;
  tolerancePercentage?: number;
  priority?: number;
  balances?: Array<{
    budgetYear: number;
    budgetTotal: number;
    budgetCommitted: number;
    budgetSpent: number;
    budgetAvailable: number;
  }>;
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
  const [searchTerm, setSearchTerm] = useState('');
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
      } catch (error) {
        console.error('Erro ao carregar departamento:', error);
        toast.error('Não foi possível carregar o departamento.');
        navigate('/cost-centers');
      } finally {
        setIsLoading(false);
      }
    };

    fetchDepartment();
  }, [id, navigate]);

  // Filtrar centros de custo por busca e ano
  const filteredCostCenters = useMemo(() => {
    if (!department?.costCenters || !Array.isArray(department.costCenters)) return [];

    return department.costCenters.filter((cc) => {
      if (!cc) return false;
      
      const matchesSearch =
        searchTerm === '' ||
        cc.code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        cc.description?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesYear = cc.budgetYear === selectedYear;

      return matchesSearch && matchesYear;
    });
  }, [department?.costCenters, searchTerm, selectedYear]);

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
    <div className="space-y-8">
      {/* Header com Breadcrumbs */}
      <section>
        <div className="mb-4 flex items-center gap-2 text-sm text-japhub-gray-medium">
          <Link to="/cost-centers" className="hover:text-japhub-black">
            Departamentos
          </Link>
          <span>/</span>
          <span className="text-japhub-black">{department.name}</span>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              to="/cost-centers"
              className="rounded-lg border border-neutral-200 bg-white p-2 text-japhub-gray-medium transition-colors hover:bg-japhub-gray-light hover:text-japhub-black"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div>
              <h2 className="font-sans text-2xl font-semibold text-japhub-black">{department.name}</h2>
              {department.description && (
                <p className="mt-1 text-sm text-japhub-gray-medium">{department.description}</p>
              )}
              {department.manager && (
                <div className="mt-2 flex items-center gap-2 text-sm text-japhub-gray-medium">
                  <User className="h-4 w-4" />
                  <span>Gestor: {department.manager.name}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Métricas */}
      <section className="grid gap-6 lg:grid-cols-4">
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

      {/* Filtros */}
      <section className="glass-card p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex-1">
            <SearchBar
              placeholder="Buscar por código ou descrição..."
              value={searchTerm}
              onChange={setSearchTerm}
            />
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-japhub-gray-medium" />
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="rounded-lg border border-neutral-200 bg-white px-4 py-2 text-sm text-japhub-black focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
            >
              {availableYears.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Centro de Custo */}
      {costCenter ? (
        <section>
          <div className="glass-card p-6">
            <div className="mb-6 flex items-center justify-between">
              <h3 className="font-sans text-xl font-semibold text-japhub-black">Centro de Custo</h3>
              {balance && balance.budgetAvailable < 0 && (
                <div className="flex items-center gap-2 rounded-full bg-danger-50 px-3 py-1 text-sm text-danger-700">
                  <AlertTriangle className="h-4 w-4" />
                  <span>Saldo Negativo</span>
                </div>
              )}
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              {/* Informações Básicas */}
              <div className="space-y-4">
                <div>
                  <div className="mb-2 flex items-center gap-2 text-sm text-japhub-gray-medium">
                    <Hash className="h-4 w-4" />
                    <span>Código</span>
                  </div>
                  <p className="font-semibold text-japhub-black">{costCenter.code}</p>
                </div>

                {costCenter.description && (
                  <div>
                    <div className="mb-2 flex items-center gap-2 text-sm text-japhub-gray-medium">
                      <Building2 className="h-4 w-4" />
                      <span>Descrição</span>
                    </div>
                    <p className="text-japhub-black">{costCenter.description}</p>
                  </div>
                )}

                <div>
                  <div className="mb-2 flex items-center gap-2 text-sm text-japhub-gray-medium">
                    <Calendar className="h-4 w-4" />
                    <span>Ano Orçamentário</span>
                  </div>
                  <p className="font-semibold text-japhub-black">{costCenter.budgetYear}</p>
                </div>
              </div>

              {/* Saldos */}
              {balance && (
                <div className="space-y-4">
                  <div className="rounded-lg border border-neutral-200 bg-japhub-gray-light p-4">
                    <div className="mb-4 text-sm font-semibold text-japhub-gray-medium">Saldos do Orçamento</div>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-japhub-gray-medium">Orçamento Total:</span>
                        <span className="font-semibold text-japhub-black">{formatCurrencyBRL(balance.budgetTotal)}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-japhub-gray-medium">Comprometido:</span>
                        <span className="font-semibold text-warning-600">{formatCurrencyBRL(balance.budgetCommitted)}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-japhub-gray-medium">Gasto:</span>
                        <span className="font-semibold text-japhub-black">{formatCurrencyBRL(balance.budgetSpent)}</span>
                      </div>
                      <div className="border-t border-neutral-200 pt-3">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold text-japhub-gray-medium">Disponível:</span>
                          <span
                            className={`font-bold ${
                              balance.budgetAvailable < 0 ? 'text-danger-600' : 'text-success-600'
                            }`}
                          >
                            {formatCurrencyBRL(balance.budgetAvailable)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Barra de Progresso */}
                  {balance.budgetTotal > 0 && (
                    <div>
                      <div className="mb-2 flex items-center justify-between text-sm">
                        <span className="text-japhub-gray-medium">Uso do Orçamento</span>
                        <span className="font-semibold text-japhub-black">
                          {((balance.budgetSpent / balance.budgetTotal) * 100).toFixed(1)}%
                        </span>
                      </div>
                      <div className="h-3 overflow-hidden rounded-full bg-neutral-200">
                        <div
                          className={`h-full transition-all ${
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
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      ) : (
        <EmptyState
          icon={Building2}
          title="Nenhum centro de custo encontrado"
          description={
            searchTerm
              ? `Nenhum centro de custo encontrado para "${searchTerm}" no ano ${selectedYear}.`
              : `Nenhum centro de custo cadastrado para o ano ${selectedYear}.`
          }
        />
      )}
    </div>
  );
};

