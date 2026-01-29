import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Building2, TrendingUp, AlertTriangle, ArrowRight } from 'lucide-react';
import { MetricCard } from '../../../components/ui/MetricCard';
import { EmptyState } from '../../../components/ui/EmptyState';
import { costCentersApi } from '../../../services/japFinanceApi';
import { formatCurrencyBRL } from '../../../utils/transformers';
import toast from 'react-hot-toast';

interface Department {
  id: string;
  name: string;
  description?: string;
  manager?: {
    id: string;
    name: string;
    email: string;
  };
  costCenters?: Array<{
    id: string;
    code: string;
    description?: string;
    budgetTotal: number;
    balances?: Array<{
      budgetYear: number;
      budgetTotal: number;
      budgetCommitted: number;
      budgetSpent: number;
      budgetAvailable: number;
    }>;
  }>;
  _count?: {
    costCenters: number;
    users: number;
  };
}

export const DepartmentsPage = () => {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchDepartments = async () => {
      try {
        setIsLoading(true);
        // Passar moduleName='japfinance' para filtrar por departmentIds configurados
        const data = await costCentersApi.listDepartments('japfinance');
        setDepartments(data);
      } catch (error) {
        console.error(error);
        toast.error('Não foi possível carregar os departamentos.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchDepartments();
  }, []);

  const summary = useMemo(() => {
    const totalDepartments = departments.length;
    let totalBudget = 0;
    let alerts = 0;

    departments.forEach((dept) => {
      dept.costCenters?.forEach((cc) => {
        const balance = cc.balances?.[0];
        if (balance) {
          totalBudget += balance.budgetTotal;
          if (balance.budgetAvailable < 0) {
            alerts++;
          }
        }
      });
    });

    return { totalDepartments, totalBudget, alerts };
  }, [departments]);

  if (isLoading) {
    return (
      <div className="grid gap-6 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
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
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="glass-card p-6">
        <div className="flex items-center justify-between">
          <div className="flex-1 min-w-0">
            <h2 className="font-sans text-2xl font-semibold text-japhub-black">Centros de Custo</h2>
            <p className="mt-1 text-sm text-japhub-gray-medium">
              Visão gerencial por departamento: saldos, orçamentos e acompanhamento de gastos.
            </p>
          </div>
        </div>
      </section>

      {/* KPIs Resumidos */}
      <section className="grid gap-6 sm:grid-cols-3">
        <MetricCard
          title="Departamentos"
          value={summary.totalDepartments.toString()}
          caption="Total cadastrados"
          icon={Building2}
          variant="neutral"
        />
        <MetricCard
          title="Orçamento Total"
          value={formatCurrencyBRL(summary.totalBudget)}
          caption="Somatório de todos os departamentos"
          icon={TrendingUp}
          variant="info"
        />
        <MetricCard
          title="Alertas"
          value={summary.alerts.toString()}
          caption={summary.alerts === 1 ? 'Departamento com saldo negativo' : 'Departamentos com saldo negativo'}
          icon={AlertTriangle}
          variant={summary.alerts > 0 ? "danger" : "success"}
        />
      </section>

      {/* Lista de Departamentos */}
      {departments.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="Nenhum departamento encontrado"
          description="Não há departamentos cadastrados ou você não tem permissão para visualizá-los."
        />
      ) : (
        <section>
          <div className="mb-4">
            <h3 className="font-sans text-lg font-semibold text-japhub-black">Seus Departamentos</h3>
            <p className="text-sm text-japhub-gray-medium">Clique em um departamento para ver os detalhes</p>
          </div>
          
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {departments.map((department) => {
              const totalBudget = department.costCenters?.reduce((acc, cc) => {
                const balance = cc.balances?.[0];
                return acc + (balance?.budgetTotal ?? 0);
              }, 0) ?? 0;

              const totalAvailable = department.costCenters?.reduce((acc, cc) => {
                const balance = cc.balances?.[0];
                return acc + (balance?.budgetAvailable ?? 0);
              }, 0) ?? 0;

              const totalSpent = department.costCenters?.reduce((acc, cc) => {
                const balance = cc.balances?.[0];
                return acc + (balance?.budgetSpent ?? 0);
              }, 0) ?? 0;

              const hasAlert = totalAvailable < 0;
              const usagePercent = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;

              return (
                <Link key={department.id} to={`/cost-centers/departments/${department.id}`}>
                  <div className="glass-card p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl cursor-pointer h-full flex flex-col">
                    {/* Header do Card */}
                    <div className="flex items-start gap-4 mb-4">
                      <div className={`rounded-xl p-3 text-white flex-shrink-0 ${
                        hasAlert ? 'bg-danger-500' : 'bg-info-500'
                      }`}>
                        <Building2 className="h-6 w-6" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-sans text-lg font-semibold text-japhub-black truncate" title={department.name}>
                          {department.name}
                        </h3>
                        {department.description && (
                          <p className="mt-1 text-sm text-japhub-gray-medium line-clamp-2" title={department.description}>
                            {department.description}
                          </p>
                        )}
                      </div>
                      {hasAlert && (
                        <div title="Saldo negativo">
                          <AlertTriangle className="h-5 w-5 text-danger-600 flex-shrink-0" />
                        </div>
                      )}
                    </div>

                    {/* Informações do Gestor */}
                    {department.manager && (
                      <div className="mb-4 flex items-center gap-2 text-sm text-japhub-gray-medium pb-4 border-b border-neutral-200">
                        <span className="text-xs font-medium text-japhub-gray-medium">Gestor:</span>
                        <span className="truncate" title={department.manager.name}>{department.manager.name}</span>
                      </div>
                    )}

                    {/* Métricas Financeiras */}
                    <div className="space-y-3 mb-4 flex-1">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-japhub-gray-medium">Orçamento</span>
                        <span className="font-semibold text-japhub-black">{formatCurrencyBRL(totalBudget)}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-japhub-gray-medium">Gasto</span>
                        <span className="font-semibold text-japhub-black">{formatCurrencyBRL(totalSpent)}</span>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-neutral-200">
                        <span className="text-sm font-medium text-japhub-gray-medium">Disponível</span>
                        <span
                          className={`text-lg font-bold ${
                            totalAvailable < 0 ? 'text-danger-600' : 'text-success-600'
                          }`}
                        >
                          {formatCurrencyBRL(totalAvailable)}
                        </span>
                      </div>

                      {/* Barra de progresso */}
                      {totalBudget > 0 && (
                        <div className="pt-2">
                          <div className="mb-1 flex items-center justify-between text-xs">
                            <span className="text-japhub-gray-medium">Uso do orçamento</span>
                            <span className="font-semibold text-japhub-black">{usagePercent.toFixed(1)}%</span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-neutral-200">
                            <div
                              className={`h-full transition-all ${
                                hasAlert
                                  ? 'bg-danger-500'
                                  : usagePercent > 80
                                    ? 'bg-warning-500'
                                    : 'bg-success-500'
                              }`}
                              style={{
                                width: `${Math.min(usagePercent, 100)}%`,
                              }}
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Footer */}
                    <div className="flex items-center justify-between pt-4 border-t border-neutral-200 text-sm">
                      <span className="text-japhub-gray-medium">
                        {department.costCenters?.length ?? 0} centro{(department.costCenters?.length ?? 0) !== 1 ? 's' : ''} de custo
                      </span>
                      <ArrowRight className="h-4 w-4 text-japhub-gray-medium" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
