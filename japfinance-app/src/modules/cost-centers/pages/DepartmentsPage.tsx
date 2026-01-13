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
    <div className="space-y-8">
      <section>
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-sans text-2xl font-semibold text-japhub-black">Departamentos</h2>
            <p className="mt-1 text-sm text-japhub-gray-medium">
              Visão do gestor por departamento, saldos e orçamentos.
            </p>
          </div>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <MetricCard
          title="Departamentos"
          value={summary.totalDepartments.toString()}
          caption="Total de departamentos cadastrados."
          icon={Building2}
          variant="neutral"
        />
        <MetricCard
          title="Orçamento total"
          value={formatCurrencyBRL(summary.totalBudget)}
          caption="Somatório do orçamento de todos os departamentos."
          icon={TrendingUp}
          variant="info"
        />
        <MetricCard
          title="Alertas"
          value={summary.alerts.toString()}
          caption="Departamentos com saldo abaixo do limite."
          icon={AlertTriangle}
          variant="danger"
        />
      </section>

      {departments.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="Nenhum departamento encontrado"
          description="Não há departamentos cadastrados ou você não tem permissão para visualizá-los."
        />
      ) : (
        <section className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {departments.map((department) => {
            const totalBudget = department.costCenters?.reduce((acc, cc) => {
              const balance = cc.balances?.[0];
              return acc + (balance?.budgetTotal ?? 0);
            }, 0) ?? 0;

            const totalAvailable = department.costCenters?.reduce((acc, cc) => {
              const balance = cc.balances?.[0];
              return acc + (balance?.budgetAvailable ?? 0);
            }, 0) ?? 0;

            return (
              <Link key={department.id} to={`/cost-centers/departments/${department.id}`}>
                <div className="glass-card p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl cursor-pointer">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4">
                      <div className="rounded-xl bg-info-500 p-4 text-white">
                        <Building2 className="h-6 w-6" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-sans text-xl font-semibold text-japhub-black">{department.name}</h3>
                        {department.description && (
                          <p className="mt-1 text-sm text-japhub-gray-medium">{department.description}</p>
                        )}
                        {department.manager && (
                          <p className="mt-2 text-xs text-japhub-gray-medium">
                            Gestor: {department.manager.name}
                          </p>
                        )}
                        <div className="mt-4 flex items-center gap-4 text-sm">
                          <div>
                            <span className="text-japhub-gray-medium">Orçamento:</span>{' '}
                            <span className="font-semibold text-japhub-black">{formatCurrencyBRL(totalBudget)}</span>
                          </div>
                        </div>
                        <div className="mt-2 flex items-center gap-2">
                          <span className="text-xs text-japhub-gray-medium">Disponível:</span>
                          <span
                            className={`text-xs font-semibold ${
                              totalAvailable < 0 ? 'text-danger-600' : 'text-success-600'
                            }`}
                          >
                            {formatCurrencyBRL(totalAvailable)}
                          </span>
                        </div>
                        <div className="mt-4 flex items-center gap-2 text-xs text-japhub-gray-medium">
                          <span>
                            {department.costCenters?.length ?? 0} centro(s) de custo
                          </span>
                          <ArrowRight className="h-4 w-4 ml-auto" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </section>
      )}
    </div>
  );
};
