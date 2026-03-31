import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Building2, TrendingUp, AlertTriangle, ArrowRight } from 'lucide-react';
import { PageToolbar } from '@japhub/shared';
import { MetricCard } from '../../../components/ui/MetricCard';
import { EmptyState } from '../../../components/ui/EmptyState';
import { costCentersApi } from '../../../services/japFinanceApi';
import { formatCurrencyBRL } from '../../../utils/transformers';
import toast from 'react-hot-toast';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import { jappayMetricGrid3, jappayMetricCardClass } from '../../jappay/jappayUi';

interface Department {
  id: string;
  name: string;
  description?: string;
  manager?: { id: string; name: string; email: string };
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
  _count?: { costCenters: number; users: number };
}

export const DepartmentsPage = () => {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const fetchDepartments = async () => {
      try {
        setIsLoading(true);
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
    let totalBudget = 0;
    let alerts = 0;
    departments.forEach((dept) => {
      dept.costCenters?.forEach((cc) => {
        const balance = cc.balances?.[0];
        if (balance) {
          totalBudget += balance.budgetTotal;
          if (balance.budgetAvailable < 0) alerts++;
        }
      });
    });
    return { totalDepartments: departments.length, totalBudget, alerts };
  }, [departments]);

  const filtered = useMemo(() => {
    if (!searchTerm) return departments;
    const q = searchTerm.toLowerCase();
    return departments.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.description?.toLowerCase().includes(q) ||
        d.manager?.name.toLowerCase().includes(q),
    );
  }, [departments, searchTerm]);

  if (isLoading) {
    return (
      <div className="min-w-0 space-y-4 animate-fade-in">
        <div className="h-10" />
        <section className={jappayMetricGrid3}>
          {[1, 2, 3].map((i) => (
            <div key={i} className="rounded-xl border border-japhub-gray-medium/15 bg-white animate-pulse p-4 h-28" />
          ))}
        </section>
      </div>
    );
  }

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          onSearchChange={setSearchTerm}
          searchValue={searchTerm}
          searchPlaceholder="Buscar departamento, gestor..."
        />
      }
      metrics={
        <section className={jappayMetricGrid3}>
          <MetricCard layout="compact" className={jappayMetricCardClass} title="Departamentos" value={summary.totalDepartments.toString()} caption="Total cadastrados" icon={Building2} />
          <MetricCard layout="compact" className={jappayMetricCardClass} title="Orçamento Total" value={formatCurrencyBRL(summary.totalBudget)} caption="Somatório de todos os departamentos" icon={TrendingUp} />
          <MetricCard layout="compact" className={jappayMetricCardClass} title="Alertas" value={summary.alerts.toString()} caption={summary.alerts === 1 ? 'Departamento com saldo negativo' : 'Departamentos com saldo negativo'} icon={AlertTriangle} />
        </section>
      }
    >
      {filtered.length === 0 ? (
        <EmptyState
          icon={Building2}
          title={searchTerm ? 'Nenhum resultado' : 'Nenhum departamento encontrado'}
          description={searchTerm ? `Nenhum departamento corresponde a "${searchTerm}".` : 'Não há departamentos cadastrados ou você não tem permissão para visualizá-los.'}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((department) => {
            const totalBudget = department.costCenters?.reduce((acc, cc) => acc + (cc.balances?.[0]?.budgetTotal ?? 0), 0) ?? 0;
            const totalAvailable = department.costCenters?.reduce((acc, cc) => acc + (cc.balances?.[0]?.budgetAvailable ?? 0), 0) ?? 0;
            const totalSpent = department.costCenters?.reduce((acc, cc) => acc + (cc.balances?.[0]?.budgetSpent ?? 0), 0) ?? 0;
            const hasAlert = totalAvailable < 0;
            const usagePercent = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;

            return (
              <Link key={department.id} to={`/cost-centers/departments/${department.id}`}>
                <div className="rounded-xl border border-japhub-gray-medium/15 bg-white p-4 transition-colors hover:bg-japhub-gray-light/15 cursor-pointer h-full flex flex-col">
                  <div className="flex items-start gap-3 mb-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-japhub-gray-dark text-white">
                      <Building2 className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-semibold text-japhub-gray-dark truncate" title={department.name}>{department.name}</h3>
                      {department.description && (
                        <p className="mt-0.5 text-sm text-japhub-gray-medium line-clamp-2" title={department.description}>{department.description}</p>
                      )}
                    </div>
                    {hasAlert && (
                      <span title="Saldo negativo"><AlertTriangle className="h-4 w-4 text-japhub-gray-medium shrink-0" /></span>
                    )}
                  </div>

                  {department.manager && (
                    <div className="mb-3 flex min-w-0 items-center gap-1.5 text-sm text-japhub-gray-medium pb-3 border-b border-japhub-gray-medium/10">
                      <span className="shrink-0 font-medium">Gestor:</span>
                      <span className="min-w-0 truncate" title={department.manager.name}>{department.manager.name}</span>
                    </div>
                  )}

                  <div className="space-y-2 mb-3 flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-japhub-gray-medium">Orçamento</span>
                      <span className="text-sm font-semibold tabular-nums text-japhub-gray-dark">{formatCurrencyBRL(totalBudget)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-japhub-gray-medium">Gasto</span>
                      <span className="text-sm font-semibold tabular-nums text-japhub-gray-dark">{formatCurrencyBRL(totalSpent)}</span>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-japhub-gray-medium/10">
                      <span className="text-sm font-medium text-japhub-gray-medium">Disponível</span>
                      <span className="text-base font-semibold tabular-nums text-japhub-gray-dark">{formatCurrencyBRL(totalAvailable)}</span>
                    </div>

                    {totalBudget > 0 && (
                      <div className="pt-1.5">
                        <div className="mb-1 flex items-center justify-between text-sm">
                          <span className="text-japhub-gray-medium">Uso do orçamento</span>
                          <span className="font-medium tabular-nums text-japhub-gray-dark">{usagePercent.toFixed(1)}%</span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-japhub-gray-light">
                          <div
                            className={`h-full rounded-full transition-all ${hasAlert ? 'bg-red-500' : usagePercent > 80 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                            style={{ width: `${Math.min(usagePercent, 100)}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-japhub-gray-medium/10 text-sm">
                    <span className="text-japhub-gray-medium">
                      {department.costCenters?.length ?? 0} centro{(department.costCenters?.length ?? 0) !== 1 ? 's' : ''} de custo
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-japhub-gray-medium/60" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </JappayPageScaffold>
  );
};
