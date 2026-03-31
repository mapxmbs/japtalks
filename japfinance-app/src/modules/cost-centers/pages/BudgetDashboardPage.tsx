import { useCallback, useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Wallet,
  TrendingUp,
  AlertTriangle,
  Building2,
  BarChart3,
  ChevronRight,
  Calendar,
  Target,
} from 'lucide-react';
import { MetricCard } from '../../../components/ui/MetricCard';
import { costCentersApi } from '../../../services/japFinanceApi';
import { japBudgetApi, type BudgetSummaryResponse, type BudgetPeriod } from '../../../services/japBudgetApi';
import { formatCurrencyBRL } from '../../../utils/transformers';
import toast from 'react-hot-toast';

const PERIOD_OPTIONS: { value: BudgetPeriod; label: string }[] = [
  { value: 'month', label: 'Mês' },
  { value: 'quarter', label: 'Trimestre' },
  { value: 'year', label: 'Ano' },
];

const selectClass = 'rounded-lg border border-japhub-gray-medium/20 bg-white px-2.5 py-1.5 text-sm text-japhub-gray-dark focus:border-japhub-gray-medium/40 focus-visible:outline-none';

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
        list.push({
          id: cc.id,
          code: cc.code || '',
          name: cc.description || cc.code || d.name,
        });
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
      <div className="space-y-4">
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="rounded-xl border border-japhub-gray-medium/15 bg-white p-4 animate-pulse h-28" />
          ))}
        </section>
        <div className="rounded-xl border border-japhub-gray-medium/15 bg-white animate-pulse h-64" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <section className="rounded-xl border border-japhub-gray-medium/15 bg-white p-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            <Calendar className="h-4 w-4 text-japhub-gray-medium" />
            <span className="text-xs font-medium text-japhub-gray-dark">Período</span>
          </div>
          <select value={period} onChange={(e) => setPeriod(e.target.value as BudgetPeriod)} className={selectClass}>
            {PERIOD_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          <select value={year} onChange={(e) => setYear(Number(e.target.value))} className={selectClass}>
            {[year, year - 1, year - 2].map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
          {period === 'month' && (
            <select value={month} onChange={(e) => setMonth(Number(e.target.value))} className={selectClass}>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m}>
                  {new Date(2000, m - 1).toLocaleString('pt-BR', { month: 'long' })}
                </option>
              ))}
            </select>
          )}
          {costCenterList.length > 0 && (
            <div className="flex items-center gap-1.5">
              <Building2 className="h-4 w-4 text-japhub-gray-medium" />
              <select
                value={selectedCostCenterIds[0] ?? ''}
                onChange={(e) => {
                  const v = e.target.value;
                  setSelectedCostCenterIds(v ? [v] : []);
                }}
                className={`${selectClass} min-w-[160px]`}
              >
                <option value="">Todos os centros</option>
                {costCenterList.map((cc) => (
                  <option key={cc.id} value={cc.id}>{cc.name || cc.code}</option>
                ))}
              </select>
            </div>
          )}
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard title="Total Orçado" value={formatCurrencyBRL(totalOrcado)} caption="Acumulado no período" icon={Wallet} layout="compact" />
        <MetricCard title="Total Realizado" value={formatCurrencyBRL(totalRealizado)} caption="Pagamentos JAPPay (Pago)" icon={TrendingUp} layout="compact" />
        <MetricCard title="Saldo Disponível" value={formatCurrencyBRL(totalSaldo)} caption="Orçado − Realizado" icon={Wallet} layout="compact" />
        <MetricCard title="% Consumido" value={`${pctConsumido.toFixed(1)}%`} caption="Realizado ÷ Orçado acumulado" icon={Target} layout="compact" />
      </section>

      {byCostCenter.length > 0 && (
        <section className="rounded-xl border border-japhub-gray-medium/15 bg-white p-4">
          <h3 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-japhub-gray-dark">
            <BarChart3 className="h-4 w-4 text-japhub-gray-medium" />
            Por centro de custo
          </h3>
          <div className="space-y-3">
            {byCostCenter.map((row) => {
              const pct = row.pctConsumido ?? 0;
              const statusBar = pct >= 100 ? 'bg-red-500' : pct >= 80 ? 'bg-amber-500' : 'bg-emerald-500';
              return (
                <div key={row.costCenterId} className="flex flex-col gap-1">
                  <div className="flex justify-between">
                    <span className="text-xs font-medium text-japhub-gray-dark">
                      {row.costCenterName || row.costCenterCode}
                    </span>
                    <span className="text-xs tabular-nums text-japhub-gray-medium">
                      {formatCurrencyBRL(row.realizadoAcumulado)} / {formatCurrencyBRL(row.orcadoAcumulado)}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-japhub-gray-light overflow-hidden">
                    <div className={`h-full rounded-full transition-all ${statusBar}`} style={{ width: `${Math.min(pct, 100)}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-japhub-gray-medium/15 bg-white p-4">
          <h3 className="mb-3 text-sm font-semibold text-japhub-gray-dark">
            Evolução mensal
          </h3>
          <div className="flex h-56 items-center justify-center rounded-lg bg-japhub-gray-light/40 border border-japhub-gray-medium/10">
            <p className="text-xs text-japhub-gray-medium">
              Gráfico orçado vs. realizado (backend)
            </p>
          </div>
        </div>
        <div className="rounded-xl border border-japhub-gray-medium/15 bg-white p-4">
          <h3 className="mb-3 text-sm font-semibold text-japhub-gray-dark">
            Acesso rápido
          </h3>
          <div className="space-y-2">
            {[
              { to: '/cost-centers/departments', icon: Building2, title: 'Departamentos', desc: 'Visão por setor e centro de custo' },
              { to: '/cost-centers/lines', icon: BarChart3, title: 'Orçado vs. Item', desc: 'Detalhe por item e categoria' },
              { to: '/cost-centers/alerts', icon: AlertTriangle, title: 'Alertas', desc: 'Estouro, sem orçamento, inativo' },
            ].map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="flex items-center justify-between rounded-lg border border-japhub-gray-medium/12 bg-white p-3 hover:bg-japhub-gray-light/30 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-japhub-gray-light/80">
                    <link.icon className="h-3.5 w-3.5 text-japhub-gray-medium" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-japhub-gray-dark">{link.title}</p>
                    <p className="text-xs text-japhub-gray-medium">{link.desc}</p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-japhub-gray-medium/60" />
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
