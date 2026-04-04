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
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { PageToolbar } from '@japhub/shared';
import { MetricCard } from '../../../components/ui/MetricCard';
import { EmptyState } from '../../../components/ui/EmptyState';
import { costCentersApi } from '../../../services/japFinanceApi';
import { japBudgetApi, type BudgetSummaryResponse, type BudgetPeriod } from '../../../services/japBudgetApi';
import { formatCurrencyBRL } from '../../../utils/transformers';
import { LoadingView } from '../../../components/ui/LoadingView';
import toast from 'react-hot-toast';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import { jappayMetricGrid4, jappayMetricCardClass, jappaySelect } from '../../jappay/jappayUi';

const BUDGET_CHART_COLORS = {
  success: '#059669',
  error: '#DC2626',
  warning: '#D97706',
  info: '#2563EB',
  neutral1: '#202121',
  neutral2: '#8A8A8A',
  neutral3: '#B0B0B0',
  grid: '#E8E8E8',
  axis: '#8A8A8A',
} as const;

const BUDGET_PIE_PALETTE = [
  '#2563EB', '#059669', '#D97706', '#DC2626', '#7C3AED', '#0891B2', '#202121', '#8A8A8A',
] as const;

const CHART_TOOLTIP_STYLE = {
  backgroundColor: '#fff',
  border: '1px solid #e4e4e7',
  borderRadius: '10px',
  fontSize: '13px',
  padding: '8px 12px',
  boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
} as const;

const PERIOD_OPTIONS: { value: BudgetPeriod; label: string }[] = [
  { value: 'month', label: 'Mês' },
  { value: 'quarter', label: 'Trimestre' },
  { value: 'year', label: 'Ano' },
];

export const BudgetDashboardPage = () => {
  const [summary, setSummary] = useState<BudgetSummaryResponse | null>(null);
  const [departments, setDepartments] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [period, setPeriod] = useState<BudgetPeriod>('year');
  const [year, setYear] = useState(new Date().getFullYear());
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [selectedCostCenterIds, setSelectedCostCenterIds] = useState<string[]>([]);

  const handlePeriodChange = useCallback((newPeriod: BudgetPeriod) => {
    setPeriod(newPeriod);
    if (newPeriod === 'quarter') {
      const quarterStarts = [1, 4, 7, 10] as const;
      setMonth((prev) => {
        const qStart = quarterStarts.find((q) => prev >= q && prev < q + 3);
        return qStart ?? 1;
      });
    }
  }, []);

  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      const [summaryRes, deptsRes] = await Promise.all([
        japBudgetApi.getSummary({
          period,
          year,
          month: period !== 'year' ? month : undefined,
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

  const consumoPieData = useMemo(() => {
    if (totalOrcado <= 0) return [];
    return [
      { name: 'Realizado', value: totalRealizado, color: BUDGET_CHART_COLORS.info },
      { name: 'Disponível', value: Math.max(totalSaldo, 0), color: BUDGET_CHART_COLORS.success },
    ].filter(d => d.value > 0);
  }, [totalOrcado, totalRealizado, totalSaldo]);

  const orcadoVsRealizadoData = useMemo(() => {
    if (!byCostCenter.length) return [];
    return byCostCenter.slice(0, 8).map((cc) => ({
      name: (cc.costCenterName || cc.costCenterCode || '').slice(0, 14),
      orcado: cc.orcadoAcumulado ?? 0,
      realizado: cc.realizadoAcumulado ?? 0,
    }));
  }, [byCostCenter]);

  const topCCPieData = useMemo(() => {
    if (!byCostCenter.length) return [];
    return byCostCenter
      .filter(cc => (cc.realizadoAcumulado ?? 0) > 0)
      .sort((a, b) => (b.realizadoAcumulado ?? 0) - (a.realizadoAcumulado ?? 0))
      .slice(0, 6)
      .map((cc, i) => ({
        name: cc.costCenterName || cc.costCenterCode || `CC ${i + 1}`,
        value: cc.realizadoAcumulado ?? 0,
        color: BUDGET_PIE_PALETTE[i % BUDGET_PIE_PALETTE.length],
      }));
  }, [byCostCenter]);

  const alertData = useMemo(() => {
    const critical = byCostCenter.filter(cc => (cc.pctConsumido ?? 0) >= 100).length;
    const high = byCostCenter.filter(cc => { const p = cc.pctConsumido ?? 0; return p >= 80 && p < 100; }).length;
    const normal = byCostCenter.filter(cc => { const p = cc.pctConsumido ?? 0; return p >= 50 && p < 80; }).length;
    const low = byCostCenter.filter(cc => (cc.pctConsumido ?? 0) < 50).length;
    return [
      { name: 'Estouro (≥100%)', value: critical, color: BUDGET_CHART_COLORS.error },
      { name: 'Alerta (80-99%)', value: high, color: BUDGET_CHART_COLORS.warning },
      { name: 'Moderado (50-79%)', value: normal, color: BUDGET_CHART_COLORS.info },
      { name: 'Normal (<50%)', value: low, color: BUDGET_CHART_COLORS.success },
    ].filter(d => d.value > 0);
  }, [byCostCenter]);

  const formatCompact = (v: number) => {
    const truncate = (n: number, decimals: number) => {
      const factor = 10 ** decimals;
      return (Math.floor(n * factor) / factor).toFixed(decimals).replace('.', ',');
    };
    if (v >= 1_000_000) return `${truncate(v / 1_000_000, 1)}M`;
    if (v >= 1_000) return `${truncate(v / 1_000, 0)}k`;
    return String(v);
  };

  if (isLoading && !summary) {
    return <LoadingView inline />;
  }

  if (!isLoading && !summary) {
    return (
      <JappayPageScaffold toolbar={null}>
        <EmptyState icon={Wallet} title="Erro ao carregar" description="Não foi possível carregar o resumo orçamentário. Tente novamente." />
      </JappayPageScaffold>
    );
  }

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          filters={PERIOD_OPTIONS.map((o) => ({ id: o.value, label: o.label }))}
          activeFilter={period}
          onFilterChange={(id) => handlePeriodChange(id as BudgetPeriod)}
          customActions={
            <div className="flex items-center gap-2">
              <select value={year} onChange={(e) => setYear(Number(e.target.value))} className={jappaySelect}>
                {[new Date().getFullYear(), new Date().getFullYear() - 1, new Date().getFullYear() - 2].map((y) => (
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
              {period === 'quarter' && (
                <select value={month} onChange={(e) => setMonth(Number(e.target.value))} className={jappaySelect}>
                  {[
                    { value: 1, label: '1º Trimestre (Jan-Mar)' },
                    { value: 4, label: '2º Trimestre (Abr-Jun)' },
                    { value: 7, label: '3º Trimestre (Jul-Set)' },
                    { value: 10, label: '4º Trimestre (Out-Dez)' },
                  ].map((q) => (
                    <option key={q.value} value={q.value}>{q.label}</option>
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
          <MetricCard layout="compact" className={jappayMetricCardClass} title="Total Realizado" value={formatCurrencyBRL(totalRealizado)} caption="Comprometido + Gasto" icon={TrendingUp} variant="info" />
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

      {/* Gráficos 2x2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Consumo geral — donut */}
        <div className="rounded-xl border border-japhub-gray-medium/15 bg-white p-4">
          <h3 className="text-base font-semibold text-japhub-black">Consumo Geral</h3>
          <p className="text-sm text-japhub-gray-medium mb-3">Realizado vs disponível do orçamento</p>
          {consumoPieData.length > 0 ? (
            <div className="flex items-center gap-6">
              <div className="relative">
                <ResponsiveContainer width={170} height={170}>
                  <PieChart>
                    <Pie data={consumoPieData} cx="50%" cy="50%" outerRadius={75} innerRadius={50} dataKey="value" nameKey="name" stroke="none">
                      {consumoPieData.map((entry, i) => (
                        <Cell key={`cg-${i}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v: number) => formatCurrencyBRL(v)} contentStyle={CHART_TOOLTIP_STYLE} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-2xl font-bold text-japhub-gray-dark">{pctConsumido.toFixed(0)}%</span>
                  <span className="text-sm text-japhub-gray-medium">consumido</span>
                </div>
              </div>
              <div className="flex-1 min-w-0 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: BUDGET_CHART_COLORS.info }} />
                    <span className="text-sm text-japhub-gray-medium">Realizado</span>
                  </div>
                  <span className="text-sm font-semibold text-japhub-gray-dark tabular-nums">{formatCurrencyBRL(totalRealizado)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: BUDGET_CHART_COLORS.success }} />
                    <span className="text-sm text-japhub-gray-medium">Disponível</span>
                  </div>
                  <span className="text-sm font-semibold text-japhub-gray-dark tabular-nums">{formatCurrencyBRL(Math.max(totalSaldo, 0))}</span>
                </div>
                <div className="border-t border-japhub-gray-light pt-2">
                  <p className="text-sm text-japhub-gray-medium">
                    Total: <span className="font-semibold text-japhub-gray-dark">{formatCurrencyBRL(totalOrcado)}</span>
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-[170px] text-sm text-japhub-gray-medium">Nenhum dado disponível</div>
          )}
        </div>

        {/* Orçado vs Realizado — barras por CC */}
        <div className="rounded-xl border border-japhub-gray-medium/15 bg-white p-4">
          <h3 className="text-base font-semibold text-japhub-black">Orçado vs Realizado</h3>
          <p className="text-sm text-japhub-gray-medium mb-3">Comparativo por centro de custo</p>
          {orcadoVsRealizadoData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={orcadoVsRealizadoData} barGap={2}>
                <CartesianGrid strokeDasharray="3 3" stroke={BUDGET_CHART_COLORS.grid} vertical={false} />
                <XAxis dataKey="name" stroke={BUDGET_CHART_COLORS.axis} style={{ fontSize: '11px' }} tickLine={false} axisLine={false} />
                <YAxis stroke={BUDGET_CHART_COLORS.axis} style={{ fontSize: '11px' }} tickLine={false} axisLine={false} tickFormatter={formatCompact} />
                <Tooltip formatter={(v: number) => formatCurrencyBRL(v)} contentStyle={CHART_TOOLTIP_STYLE} />
                <Bar dataKey="orcado" fill={BUDGET_CHART_COLORS.neutral2} name="Orçado" radius={[4, 4, 0, 0]} />
                <Bar dataKey="realizado" fill={BUDGET_CHART_COLORS.info} name="Realizado" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[220px] text-sm text-japhub-gray-medium">Nenhum centro de custo</div>
          )}
        </div>

        {/* Gastos por CC — pie */}
        <div className="rounded-xl border border-japhub-gray-medium/15 bg-white p-4">
          <h3 className="text-base font-semibold text-japhub-black">Gastos por Centro de Custo</h3>
          <p className="text-sm text-japhub-gray-medium mb-3">Distribuição do realizado</p>
          {topCCPieData.length > 0 ? (
            <div className="flex items-center gap-6">
              <ResponsiveContainer width="55%" height={200}>
                <PieChart>
                  <Pie data={topCCPieData} cx="50%" cy="50%" outerRadius={80} innerRadius={40} dataKey="value" nameKey="name" stroke="none">
                    {topCCPieData.map((entry, i) => (
                      <Cell key={`cc-${i}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: number) => formatCurrencyBRL(v)} contentStyle={CHART_TOOLTIP_STYLE} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex-1 min-w-0 space-y-2">
                {topCCPieData.map((item) => (
                  <div key={item.name} className="flex items-center justify-between text-sm gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                      <span className="text-japhub-gray-medium truncate">{item.name}</span>
                    </div>
                    <span className="font-semibold text-japhub-gray-dark tabular-nums shrink-0">{formatCurrencyBRL(item.value)}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-[200px] text-sm text-japhub-gray-medium">Nenhum gasto encontrado</div>
          )}
        </div>

        {/* Situação dos Centros — barras horizontais */}
        <div className="rounded-xl border border-japhub-gray-medium/15 bg-white p-4">
          <h3 className="text-base font-semibold text-japhub-black">Situação dos Centros</h3>
          <p className="text-sm text-japhub-gray-medium mb-3">Classificação por nível de consumo</p>
          {alertData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={alertData} layout="vertical" barSize={24}>
                <CartesianGrid strokeDasharray="3 3" stroke={BUDGET_CHART_COLORS.grid} horizontal={false} />
                <XAxis type="number" stroke={BUDGET_CHART_COLORS.axis} style={{ fontSize: '12px' }} tickLine={false} axisLine={false} allowDecimals={false} />
                <YAxis type="category" dataKey="name" stroke={BUDGET_CHART_COLORS.axis} style={{ fontSize: '12px' }} tickLine={false} axisLine={false} width={110} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Bar dataKey="value" name="Centros" radius={[0, 4, 4, 0]}>
                  {alertData.map((entry, i) => (
                    <Cell key={`al-${i}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[220px] text-sm text-japhub-gray-medium">Nenhum centro de custo</div>
          )}
        </div>
      </div>

      {/* Acesso rápido */}
      <section className="rounded-xl border border-japhub-gray-medium/15 bg-white p-4">
        <h3 className="mb-3 flex items-center gap-2 text-base font-semibold text-japhub-black">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-japhub-gray-light">
            <Building2 className="h-3.5 w-3.5 text-japhub-gray-dark" />
          </div>
          Acesso rápido
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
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
      </section>
    </JappayPageScaffold>
  );
};
