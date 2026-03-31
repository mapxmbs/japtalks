import { useCallback, useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import {
  Wallet,
  TrendingUp,
  AlertTriangle,
  Building2,
  BarChart3,
  ChevronRight,
  Target,
} from 'lucide-react';
import { PageToolbar } from '@japhub/shared';
import { MetricCard } from '../../../components/ui/MetricCard';
import { costCentersApi } from '../../../services/japFinanceApi';
import { japBudgetApi, type BudgetSummaryResponse, type BudgetPeriod } from '../../../services/japBudgetApi';
import { formatCurrencyBRL } from '../../../utils/transformers';
import toast from 'react-hot-toast';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import { jappayMetricGrid4, jappayMetricCardClass, jappaySelect } from '../../jappay/jappayUi';

const PERIOD_OPTIONS: { value: BudgetPeriod; label: string }[] = [
  { value: 'month', label: 'Mês' },
  { value: 'quarter', label: 'Trimestre' },
  { value: 'year', label: 'Ano' },
];

export const BudgetDashboardPage = () => {
  const [summary, setSummary] = useState<BudgetSummaryResponse | null>(null);
  const [departments, setDepartments] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [period, setPeriod] = useState<BudgetPeriod>('month');
  const [year, setYear] = useState(new Date().getFullYear());
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [selectedCostCenterIds, setSelectedCostCenterIds] = useState<string[]>([]);

  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      const [summaryRes, deptsRes] = await Promise.all([
        japBudgetApi.getSummary({
          period,
          year,
          month: period === 'month' ? month : undefined,
          costCenterIds: selectedCostCenterIds.length > 0 ? selectedCostCenterIds : undefined,
        }),
        costCentersApi.listDepartments('japfinance'),
      ]);
      setSummary(summaryRes);
      setDepartments(Array.isArray(deptsRes) ? deptsRes : []);
    } catch (e) {
      console.error(e);
      toast.error('Não foi possível carregar o resumo orçamentário.');
      setSummary(null);
      setDepartments([]);
    } finally {
      setIsLoading(false);
    }
  }, [period, year, month, selectedCostCenterIds]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const costCenterList = useMemo(() => {
    const list: Array<{ id: string; code: string; name: string }> = [];
    departments.forEach((d) => {
      d.costCenters?.forEach((cc: any) => {
        list.push({ id: cc.id, code: cc.code || '', name: cc.description || cc.code || d.name });
      });
    });
    return list;
  }, [departments]);

  const byCostCenter = summary?.byCostCenter ?? [];
  const totalOrcado = summary?.totalOrcado ?? 0;
  const totalRealizado = summary?.totalRealizado ?? 0;
  const totalSaldo = summary?.totalSaldo ?? 0;
  const pctConsumido = summary?.pctConsumido ?? 0;

  if (isLoading && !summary) {
    return (
      <div className="min-w-0 space-y-4 animate-fade-in">
        <div className="h-10" />
        <section className={jappayMetricGrid4}>
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="rounded-xl border border-japhub-gray-medium/15 bg-white p-4 animate-pulse h-28" />
          ))}
        </section>
        <div className="rounded-xl border border-japhub-gray-medium/15 bg-white animate-pulse h-64" />
      </div>
    );
  }

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          filters={PERIOD_OPTIONS.map((o) => ({ id: o.value, label: o.label }))}
          activeFilter={period}
          onFilterChange={(id) => setPeriod(id as BudgetPeriod)}
          customActions={
            <div className="flex items-center gap-2">
              <select value={year} onChange={(e) => setYear(Number(e.target.value))} className={jappaySelect}>
                {[year, year - 1, year - 2].map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
              {period === 'month' && (
                <select value={month} onChange={(e) => setMonth(Number(e.target.value))} className={jappaySelect}>
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                    <option key={m} value={m}>
                      {new Date(2000, m - 1).toLocaleString('pt-BR', { month: 'long' })}
                    </option>
                  ))}
                </select>
              )}
              {costCenterList.length > 0 && (
                <select
                  value={selectedCostCenterIds[0] ?? ''}
                  onChange={(e) => setSelectedCostCenterIds(e.target.value ? [e.target.value] : [])}
                  className={`${jappaySelect} min-w-[140px]`}
                >
                  <option value="">Todos os centros</option>
                  {costCenterList.map((cc) => (
                    <option key={cc.id} value={cc.id}>{cc.name || cc.code}</option>
                  ))}
                </select>
              )}
            </div>
          }
        />
      }
      metrics={
        <section className={jappayMetricGrid4}>
          <MetricCard layout="compact" className={jappayMetricCardClass} title="Total Orçado" value={formatCurrencyBRL(totalOrcado)} caption="Acumulado no período" icon={Wallet} variant="neutral" />
          <MetricCard layout="compact" className={jappayMetricCardClass} title="Total Realizado" value={formatCurrencyBRL(totalRealizado)} caption="Pagamentos JAPPay (Pago)" icon={TrendingUp} variant="info" />
          <MetricCard layout="compact" className={jappayMetricCardClass} title="Saldo Disponível" value={formatCurrencyBRL(totalSaldo)} caption="Orçado − Realizado" icon={Wallet} variant="success" />
          <MetricCard layout="compact" className={jappayMetricCardClass} title="% Consumido" value={`${pctConsumido.toFixed(1)}%`} caption="Realizado ÷ Orçado acumulado" icon={Target} variant={pctConsumido > 80 ? 'danger' : pctConsumido > 50 ? 'warning' : 'neutral'} />
        </section>
      }
    >
      {byCostCenter.length > 0 && (
        <section className="rounded-xl border border-japhub-gray-medium/15 bg-white p-4">
          <h3 className="mb-3 flex items-center gap-2 text-base font-semibold text-japhub-black">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-japhub-gray-light">
              <BarChart3 className="h-3.5 w-3.5 text-japhub-gray-dark" />
            </div>
            Por centro de custo
          </h3>
          <div className="space-y-2.5">
            {byCostCenter.map((row) => {
              const pct = row.pctConsumido ?? 0;
              const isHigh = pct >= 80;
              const isWarning = pct >= 50 && pct < 80;
              const statusBar = pct >= 100 ? 'bg-error-500' : isHigh ? 'bg-warning-500' : 'bg-japhub-gray-dark';
              return (
                <div key={row.costCenterId} className="rounded-xl border border-japhub-gray-medium/10 bg-white p-3">
                  <div className="flex justify-between gap-2 min-w-0 mb-2">
                    <span className="text-sm font-medium text-japhub-black min-w-0 flex-1 truncate">{row.costCenterName || row.costCenterCode}</span>
                    <span className={clsx(
                      'text-sm font-bold tabular-nums shrink-0 px-2 py-0.5 rounded-md',
                      isHigh ? 'text-error-700 bg-error-50' : isWarning ? 'text-warning-700 bg-warning-50' : 'text-japhub-black bg-zinc-100'
                    )}>
                      {pct.toFixed(0)}%
                    </span>
                  </div>
                  <div className="h-3 rounded-full bg-zinc-100 overflow-hidden mb-2">
                    <div className={`h-full rounded-full transition-all duration-500 ${statusBar}`} style={{ width: `${Math.min(pct, 100)}%` }} />
                  </div>
                  <div className="flex items-center justify-between text-sm tabular-nums">
                    <span className="text-japhub-gray-medium">
                      Realizado: <span className="font-semibold text-japhub-black">{formatCurrencyBRL(row.realizadoAcumulado)}</span>
                    </span>
                    <span className="text-japhub-gray-medium">
                      Orçado: <span className="font-semibold text-japhub-black">{formatCurrencyBRL(row.orcadoAcumulado)}</span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-japhub-gray-medium/15 bg-white p-4">
          <h3 className="mb-3 flex items-center gap-2 text-base font-semibold text-japhub-black">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-info-50">
              <TrendingUp className="h-3.5 w-3.5 text-info-700" />
            </div>
            Evolução mensal
          </h3>
          <div className="flex h-56 items-center justify-center rounded-xl bg-zinc-50 border border-japhub-gray-medium/10">
            <p className="text-sm text-japhub-gray-medium">Gráfico orçado vs. realizado (backend)</p>
          </div>
        </div>
        <div className="rounded-xl border border-japhub-gray-medium/15 bg-white p-4">
          <h3 className="mb-3 flex items-center gap-2 text-base font-semibold text-japhub-black">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-japhub-gray-light">
              <Building2 className="h-3.5 w-3.5 text-japhub-gray-dark" />
            </div>
            Acesso rápido
          </h3>
          <div className="space-y-2">
            {[
              { to: '/cost-centers/departments', icon: Building2, title: 'Departamentos', desc: 'Visão por setor e centro de custo', iconBg: 'bg-japhub-gray-light', iconColor: 'text-japhub-gray-dark' },
              { to: '/cost-centers/lines', icon: BarChart3, title: 'Orçado vs. Item', desc: 'Detalhe por item e categoria', iconBg: 'bg-info-50', iconColor: 'text-info-700' },
              { to: '/cost-centers/alerts', icon: AlertTriangle, title: 'Alertas', desc: 'Estouro, sem orçamento, inativo', iconBg: 'bg-warning-50', iconColor: 'text-warning-700' },
            ].map((link) => (
              <Link key={link.to} to={link.to} className="flex items-center justify-between gap-2 min-w-0 rounded-xl border border-japhub-gray-medium/15 bg-white p-3 hover:border-japhub-gray-medium/30 transition-all duration-200">
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${link.iconBg}`}>
                    <link.icon className={`h-4 w-4 ${link.iconColor}`} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-japhub-black">{link.title}</p>
                    <p className="text-sm text-japhub-gray-medium">{link.desc}</p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-japhub-gray-medium/60" />
              </Link>
            ))}
          </div>
        </div>
      </section>
    </JappayPageScaffold>
  );
};
