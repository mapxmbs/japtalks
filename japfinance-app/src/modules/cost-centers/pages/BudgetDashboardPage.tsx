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
import { DesignTokens } from '@japhub/shared';
import clsx from 'clsx';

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
      <div className="space-y-6">
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm animate-pulse h-32" />
          ))}
        </section>
        <div className="rounded-2xl border border-zinc-200 bg-white p-8 shadow-md animate-pulse h-64" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Filtros — padrão Japurá */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-md">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-japhub-gray-medium" />
            <span className={clsx(DesignTokens.typography.label, '!text-japhub-text')}>Período</span>
          </div>
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as BudgetPeriod)}
            className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-japhub-text focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
          >
            {PERIOD_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-japhub-text focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
          >
            {[year, year - 1, year - 2].map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
          {period === 'month' && (
            <select
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-japhub-text focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m}>
                  {new Date(2000, m - 1).toLocaleString('pt-BR', { month: 'long' })}
                </option>
              ))}
            </select>
          )}
          {costCenterList.length > 0 && (
            <div className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-japhub-gray-medium" />
              <select
                value={selectedCostCenterIds[0] ?? ''}
                onChange={(e) => {
                  const v = e.target.value;
                  setSelectedCostCenterIds(v ? [v] : []);
                }}
                className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-japhub-text focus:border-japhub-gray-dark focus:outline-none min-w-[180px]"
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

      {/* Cards de resumo */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Total Orçado"
          value={formatCurrencyBRL(totalOrcado)}
          caption="Acumulado no período"
          icon={Wallet}
          variant="neutral"
        />
        <MetricCard
          title="Total Realizado"
          value={formatCurrencyBRL(totalRealizado)}
          caption="Pagamentos JAPPay (Pago)"
          icon={TrendingUp}
          variant="neutral"
        />
        <MetricCard
          title="Saldo Disponível"
          value={formatCurrencyBRL(totalSaldo)}
          caption="Orçado − Realizado"
          icon={Wallet}
          variant="neutral"
        />
        <MetricCard
          title="% Consumido"
          value={`${pctConsumido.toFixed(1)}%`}
          caption="Realizado ÷ Orçado acumulado"
          icon={Target}
          variant="neutral"
        />
      </section>

      {/* Barras por centro de custo */}
      {byCostCenter.length > 0 && (
        <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-md">
          <h3
            className={clsx(
              DesignTokens.typography.sectionTitle,
              '!text-japhub-text',
              'mb-4 flex items-center gap-2',
            )}
          >
            <BarChart3 className="h-5 w-5 text-japhub-gray-medium" />
            Por centro de custo
          </h3>
          <div className="space-y-4">
            {byCostCenter.map((row) => {
              const pct = row.pctConsumido ?? 0;
              const statusBar = pct >= 100 ? 'bg-red-500' : pct >= 80 ? 'bg-amber-500' : 'bg-emerald-500';
              return (
                <div key={row.costCenterId} className="flex flex-col gap-1">
                  <div className="flex justify-between text-sm">
                    <span className={clsx(DesignTokens.typography.label, '!text-japhub-text')}>
                      {row.costCenterName || row.costCenterCode}
                    </span>
                    <span className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium')}>
                      {formatCurrencyBRL(row.realizadoAcumulado)} / {formatCurrencyBRL(row.orcadoAcumulado)}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-zinc-200 overflow-hidden">
                    <div className={`h-full rounded-full transition-all ${statusBar}`} style={{ width: `${Math.min(pct, 100)}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Gráfico placeholder + link para departamentos */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-md">
          <h3 className={clsx(DesignTokens.typography.sectionTitle, '!text-japhub-text', 'mb-4')}>
            Evolução mensal
          </h3>
          <div className="h-64 flex items-center justify-center rounded-xl bg-japhub-gray-light border border-zinc-200">
            <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium')}>
              Gráfico orçado vs. realizado (backend)
            </p>
          </div>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-md">
          <h3 className={clsx(DesignTokens.typography.sectionTitle, '!text-japhub-text', 'mb-4')}>
            Acesso rápido
          </h3>
          <div className="space-y-2">
            <Link
              to="/cost-centers/departments"
              className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white p-4 shadow-sm hover:shadow-md hover:border-zinc-300 transition-all"
            >
              <div className="flex items-center gap-3">
                <div className="rounded-xl p-2.5 bg-japhub-gray-light">
                  <Building2 className="h-5 w-5 text-japhub-text" />
                </div>
                <div>
                  <p className={clsx(DesignTokens.typography.cardTitle, '!text-base !font-medium !text-japhub-text')}>
                    Departamentos
                  </p>
                  <p className={clsx(DesignTokens.typography.cardSubtitle, '!text-japhub-gray-medium')}>
                    Visão por setor e centro de custo
                  </p>
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-japhub-gray-medium" />
            </Link>
            <Link
              to="/cost-centers/lines"
              className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white p-4 shadow-sm hover:shadow-md hover:border-zinc-300 transition-all"
            >
              <div className="flex items-center gap-3">
                <div className="rounded-xl p-2.5 bg-japhub-gray-light">
                  <BarChart3 className="h-5 w-5 text-japhub-text" />
                </div>
                <div>
                  <p className={clsx(DesignTokens.typography.cardTitle, '!text-base !font-medium !text-japhub-text')}>
                    Orçado vs. Item
                  </p>
                  <p className={clsx(DesignTokens.typography.cardSubtitle, '!text-japhub-gray-medium')}>
                    Detalhe por item e categoria
                  </p>
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-japhub-gray-medium" />
            </Link>
            <Link
              to="/cost-centers/alerts"
              className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white p-4 shadow-sm hover:shadow-md hover:border-zinc-300 transition-all"
            >
              <div className="flex items-center gap-3">
                <div className="rounded-xl p-2.5 bg-japhub-gray-light">
                  <AlertTriangle className="h-5 w-5 text-japhub-text" />
                </div>
                <div>
                  <p className={clsx(DesignTokens.typography.cardTitle, '!text-base !font-medium !text-japhub-text')}>
                    Alertas
                  </p>
                  <p className={clsx(DesignTokens.typography.cardSubtitle, '!text-japhub-gray-medium')}>
                    Estouro, sem orçamento, inativo
                  </p>
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-japhub-gray-medium" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
