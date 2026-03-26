import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Building2, TrendingUp, AlertTriangle, ArrowRight } from 'lucide-react';
import { MetricCard } from '../../../components/ui/MetricCard';
import { EmptyState } from '../../../components/ui/EmptyState';
import { costCentersApi } from '../../../services/japFinanceApi';
import { formatCurrencyBRL } from '../../../utils/transformers';
import toast from 'react-hot-toast';
import { DesignTokens } from '@japhub/shared';
import clsx from 'clsx';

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
            className="rounded-xl border border-zinc-200 bg-japhub-gray-light animate-pulse p-6 h-32"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPIs — título no header do layout */}
      <section className="grid gap-4 sm:grid-cols-3">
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
          variant="neutral"
        />
        <MetricCard
          title="Alertas"
          value={summary.alerts.toString()}
          caption={summary.alerts === 1 ? 'Departamento com saldo negativo' : 'Departamentos com saldo negativo'}
          icon={AlertTriangle}
          variant="neutral"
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
            <h3 className={clsx(DesignTokens.typography.sectionTitle, '!text-japhub-text')}>
              Seus Departamentos
            </h3>
            <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium')}>
              Clique em um departamento para ver os detalhes
            </p>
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
                  <div className="rounded-2xl border border-zinc-200 bg-white shadow-md p-6 transition-all duration-200 hover:shadow-lg cursor-pointer h-full flex flex-col">
                    <div className="flex items-start gap-4 mb-4">
                      <div className="rounded-xl p-3 flex-shrink-0 bg-japhub-gray-dark text-white">
                        <Building2 className="h-6 w-6" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3
                          className={clsx(
                            DesignTokens.typography.sectionTitle,
                            '!text-japhub-text font-sans truncate',
                          )}
                          title={department.name}
                        >
                          {department.name}
                        </h3>
                        {department.description && (
                          <p
                            className={clsx(
                              DesignTokens.typography.bodySmall,
                              '!text-japhub-gray-medium',
                              'mt-1 line-clamp-2',
                            )}
                            title={department.description}
                          >
                            {department.description}
                          </p>
                        )}
                      </div>
                      {hasAlert && (
                        <div title="Saldo negativo">
                          <AlertTriangle className="h-5 w-5 text-japhub-gray-medium flex-shrink-0" />
                        </div>
                      )}
                    </div>

                    {/* Informações do Gestor */}
                    {department.manager && (
                      <div className="mb-4 flex items-center gap-2 text-sm text-japhub-gray-medium pb-4 border-b border-zinc-200">
                        <span className={clsx(DesignTokens.typography.label, '!text-xs !text-japhub-gray-medium')}>
                          Gestor:
                        </span>
                        <span className="truncate" title={department.manager.name}>{department.manager.name}</span>
                      </div>
                    )}

                    {/* Métricas Financeiras */}
                    <div className="space-y-3 mb-4 flex-1">
                      <div className="flex items-center justify-between">
                        <span className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium')}>
                          Orçamento
                        </span>
                        <span className="font-semibold text-japhub-text">{formatCurrencyBRL(totalBudget)}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium')}>
                          Gasto
                        </span>
                        <span className="font-semibold text-japhub-text">{formatCurrencyBRL(totalSpent)}</span>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-zinc-200">
                        <span className={clsx(DesignTokens.typography.label, '!text-japhub-gray-medium')}>
                          Disponível
                        </span>
                        <span className={clsx(DesignTokens.typography.valueSmall, '!text-lg !font-bold !text-japhub-text')}>
                          {formatCurrencyBRL(totalAvailable)}
                        </span>
                      </div>

                      {/* Barra de progresso */}
                      {totalBudget > 0 && (
                        <div className="pt-2">
                          <div className="mb-1 flex items-center justify-between text-xs">
                            <span className="text-japhub-gray-medium">Uso do orçamento</span>
                            <span className="font-semibold text-japhub-text">{usagePercent.toFixed(1)}%</span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-zinc-200">
                            <div
                              className={`h-full transition-all ${
                                hasAlert
                                  ? 'bg-red-500'
                                  : usagePercent > 80
                                    ? 'bg-amber-500'
                                    : 'bg-emerald-500'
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
                    <div className="flex items-center justify-between pt-4 border-t border-zinc-200 text-sm">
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
