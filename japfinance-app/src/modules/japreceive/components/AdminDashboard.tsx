import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle, CheckCircle, DollarSign, Download, FileText, Phone,
  RefreshCw, Scale, Target, TrendingDown, Users, XCircle,
} from 'lucide-react';
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { useJapReceiveConfig } from '../hooks/useJapReceiveConfig';
import { japreceiveApi } from '../../../services/japreceive/japreceiveApi';
import { MetricCard } from '../../../components/ui/MetricCard';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import { PageToolbar } from '@japhub/shared';
import { jappayMetricCardClass } from '../../jappay/jappayUi';
import { CHART_COLORS } from '../utils/statusColors';
import type { CobradorResumoItem, JapReceiveDashboardCharts, JapReceiveDashboardStats } from '../../../services/japreceive/types';

const AGING_PALETTE = ['#059669', '#D97706', '#DC2626', '#7C3AED'];

const PERF_COLOR: Record<string, string> = {
  Excelente: '#059669',
  Ótimo: '#0EA5E9',
  Bom: '#D97706',
  Ruim: '#DC2626',
};

const PERF_BG: Record<string, string> = {
  Excelente: 'bg-success-100 text-success-800',
  Ótimo: 'bg-info-100 text-info-800',
  Bom: 'bg-warning-100 text-warning-800',
  Ruim: 'bg-error-100 text-error-800',
};

const formatMoney = (n: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(n);

const formatCompact = (n: number) =>
  n >= 1_000_000
    ? `${(n / 1_000_000).toFixed(1)}M`
    : n >= 1_000
      ? `${(n / 1_000).toFixed(0)}k`
      : String(n);

const TOOLTIP_STYLE = { borderRadius: '8px', border: '1px solid #E8E8E8', fontSize: '13px' };

function ChartSkeleton() {
  return (
    <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-5 animate-pulse">
      <div className="h-4 bg-japhub-gray-light rounded w-1/3 mb-2" />
      <div className="h-3 bg-japhub-gray-light rounded w-1/2 mb-4" />
      <div className="h-[220px] bg-japhub-gray-light rounded" />
    </div>
  );
}

export function AdminDashboard() {
  useJapReceiveConfig();
  const [, setSearchParams] = useSearchParams();

  const [stats, setStats] = useState<JapReceiveDashboardStats | null>(null);
  const [charts, setCharts] = useState<JapReceiveDashboardCharts | null>(null);
  const [cobradores, setCobradores] = useState<CobradorResumoItem[]>([]);
  const [loadingStats, setLoadingStats] = useState(true);
  const [loadingCharts, setLoadingCharts] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [search, setSearch] = useState('');

  const fetchAll = useCallback(() => {
    setLoadingStats(true);
    setLoadingCharts(true);

    japreceiveApi.getDashboardStats()
      .then((d) => setStats(d ?? null))
      .catch(() => setStats(null))
      .finally(() => setLoadingStats(false));

    japreceiveApi.getDashboardCharts()
      .then((d) => setCharts(d ?? null))
      .catch(() => setCharts(null))
      .finally(() => setLoadingCharts(false));

    japreceiveApi.getCobradoresResumo()
      .then((d) => setCobradores(Array.isArray(d) ? d : []))
      .catch(() => setCobradores([]));
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll, refreshKey]);

  const goTo = useCallback(
    (section: string) => setSearchParams({ section }),
    [setSearchParams],
  );

  const totalAReceber = stats?.previsaoEntrada ?? 0;
  const totalVencido = stats?.totalVencido ?? 0;
  const emCobrancaAtiva = stats?.emCobrancaAtiva ?? 0;
  const emSerasa = stats?.emSerasa ?? 0;
  const emJuridico = stats?.emJuridicoValor ?? 0;

  const agingData = (charts?.aging ?? []).map((a, i) => ({ ...a, id: `aging-${i}`, color: AGING_PALETTE[i] ?? '#94A3B8' }));
  const recuperacaoData = (charts?.recuperacao ?? []).map((r, i) => ({ ...r, id: `rec-${i}` }));
  const promessasCumpridas = charts?.promessas?.cumpridas ?? 0;
  const promessasQuebradas = charts?.promessas?.quebradas ?? 0;
  const taxaCumprimento = charts?.promessas?.taxa ?? 0;
  const promessasData = [
    { id: 'prom-1', name: 'Cumpridas', value: promessasCumpridas, color: '#059669' },
    { id: 'prom-2', name: 'Quebradas', value: promessasQuebradas, color: '#DC2626' },
  ];

  const filteredCobradores = useMemo(() => {
    if (!search.trim()) return cobradores;
    const term = search.toLowerCase();
    return cobradores.filter((c) => c.name.toLowerCase().includes(term));
  }, [cobradores, search]);

  const topCobradores = [...filteredCobradores]
    .sort((a, b) => b.performance - a.performance)
    .slice(0, 6);

  const cobradoresChartData = [...cobradores]
    .sort((a, b) => b.performance - a.performance)
    .slice(0, 5)
    .map((c) => ({
      name: c.name.split(' ')[0],
      meta: c.performance,
      color: PERF_COLOR[c.performanceLevel] ?? CHART_COLORS.neutral2,
    }));

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          searchPlaceholder="Buscar cobrador..."
          searchValue={search}
          onSearchChange={setSearch}
          filters={[
            { id: 'titulos', label: 'Títulos' },
            { id: 'collection', label: 'Cobrança' },
            { id: 'recebiveis', label: 'Recebíveis' },
            { id: 'serasa', label: 'Serasa' },
            { id: 'juridico', label: 'Jurídico' },
          ]}
          activeFilter=""
          onFilterChange={(id) => goTo(id)}
          rightActions={
            <>
              <button
                type="button"
                onClick={() => setRefreshKey((k) => k + 1)}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-japhub-gray-medium/20 bg-white px-3 text-sm font-medium text-japhub-gray-dark hover:bg-japhub-gray-light/50 transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                Atualizar
              </button>
              <button
                type="button"
                onClick={() => alert('Exportar: em breve.')}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-japhub-gray-medium/20 bg-white px-3 text-sm font-medium text-japhub-gray-dark hover:bg-japhub-gray-light/50 transition-colors"
              >
                <Download className="w-4 h-4" />
                Exportar
              </button>
            </>
          }
        />
      }
      metrics={
        <section className="grid items-stretch gap-3 grid-cols-2 lg:grid-cols-5">
          <MetricCard
            title="Total a receber"
            value={formatMoney(totalAReceber)}
            icon={DollarSign}
            layout="compact"
            isLoading={loadingStats}
            caption={stats ? `${stats.totalTitulosAbertos} títulos abertos` : undefined}
            className={jappayMetricCardClass}
            onActivate={() => goTo('titulos')}
          />
          <MetricCard
            title="Total vencido"
            value={formatMoney(totalVencido)}
            icon={TrendingDown}
            variant="danger"
            layout="compact"
            isLoading={loadingStats}
            caption={stats ? `${stats.cobrancasPendentes} pendentes` : undefined}
            className={jappayMetricCardClass}
            onActivate={() => goTo('titulos')}
          />
          <MetricCard
            title="Em cobrança ativa"
            value={formatMoney(emCobrancaAtiva)}
            icon={FileText}
            variant="warning"
            layout="compact"
            isLoading={loadingStats}
            caption={stats ? `${stats.totalCobrancas} cobranças` : undefined}
            className={jappayMetricCardClass}
            onActivate={() => goTo('collection')}
          />
          <MetricCard
            title="Em Serasa"
            value={formatMoney(emSerasa)}
            icon={AlertTriangle}
            variant="danger"
            layout="compact"
            isLoading={loadingStats}
            caption={stats ? `${stats.totalNegativados} negativados` : undefined}
            className={jappayMetricCardClass}
            onActivate={() => goTo('serasa')}
          />
          <MetricCard
            title="Em Jurídico"
            value={formatMoney(emJuridico)}
            icon={Scale}
            variant="info"
            layout="compact"
            isLoading={loadingStats}
            caption={stats ? `${stats.totalJuridico} processos` : undefined}
            className={jappayMetricCardClass}
            onActivate={() => goTo('juridico')}
          />
        </section>
      }
    >
      <div className="space-y-6">
        {/* ── KPIs operacionais ── */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: 'Cobradores', value: cobradores.length, icon: Users, color: 'text-japhub-gray-dark' },
            { label: 'Títulos abertos', value: stats?.totalTitulosAbertos ?? 0, icon: FileText, color: 'text-japhub-gray-dark' },
            { label: 'Tarefas pendentes', value: stats?.tarefasPendentes ?? 0, icon: Target, color: 'text-warning-600' },
            { label: 'Ligações reativas', value: stats?.ligacoesReativasPendentes ?? 0, icon: Phone, color: 'text-info-600' },
            { label: 'Títulos pagos', value: stats?.totalTitulosPagos ?? 0, icon: CheckCircle, color: 'text-success-600' },
            { label: 'Taxa promessas', value: `${taxaCumprimento}%`, icon: Target, color: taxaCumprimento >= 70 ? 'text-success-600' : 'text-warning-600' },
          ].map((kpi) => (
            <div key={kpi.label} className="flex items-center gap-3 rounded-xl border border-japhub-gray-medium/15 bg-white p-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-japhub-gray-light/80">
                <kpi.icon className={`w-4 h-4 ${kpi.color}`} strokeWidth={1.5} />
              </div>
              <div className="min-w-0">
                <p className={`text-xl font-semibold tabular-nums leading-tight ${kpi.color}`}>
                  {loadingStats && typeof kpi.value === 'number' ? '—' : kpi.value}
                </p>
                <p className="text-sm text-japhub-gray-medium truncate">{kpi.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* ── Gráficos 2x2 ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {loadingCharts ? (
            Array.from({ length: 4 }).map((_, i) => <ChartSkeleton key={`sk-${i}`} />)
          ) : (
            <>
              {/* Aging */}
              <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-5">
                <h3 className="text-sm font-semibold text-japhub-gray-dark">Aging</h3>
                <p className="text-sm text-japhub-gray-medium mb-3">Distribuição por faixa de atraso</p>
                <div className="flex items-center gap-6">
                  <ResponsiveContainer width="55%" height={200}>
                    <PieChart>
                      <Pie
                        data={agingData}
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        innerRadius={40}
                        dataKey="valor"
                        nameKey="name"
                        stroke="none"
                      >
                        {agingData.map((entry, i) => (
                          <Cell key={`aging-${i}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(v: number) => formatMoney(v)} contentStyle={TOOLTIP_STYLE} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="flex-1 space-y-2">
                    {agingData.map((item) => (
                      <div key={item.id} className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                          <span className="text-japhub-gray-medium">{item.name}</span>
                        </div>
                        <span className="font-semibold text-japhub-gray-dark tabular-nums">{formatMoney(item.valor)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Recuperação do mês */}
              <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-5">
                <h3 className="text-sm font-semibold text-japhub-gray-dark">Recuperação do mês</h3>
                <p className="text-sm text-japhub-gray-medium mb-3">Previsto vs realizado por semana</p>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={recuperacaoData} barGap={2}>
                    <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} vertical={false} />
                    <XAxis dataKey="name" stroke={CHART_COLORS.axis} style={{ fontSize: '13px' }} tickLine={false} axisLine={false} />
                    <YAxis stroke={CHART_COLORS.axis} style={{ fontSize: '13px' }} tickLine={false} axisLine={false} tickFormatter={formatCompact} />
                    <Tooltip formatter={(v: number) => formatMoney(v)} contentStyle={TOOLTIP_STYLE} />
                    <Legend wrapperStyle={{ fontSize: '13px', paddingTop: '8px' }} iconType="square" iconSize={10} />
                    <Bar dataKey="previsto" fill={CHART_COLORS.neutral5} name="Previsto" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="realizado" fill={CHART_COLORS.success} name="Realizado" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Promessas */}
              <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-5">
                <h3 className="text-sm font-semibold text-japhub-gray-dark">Promessas de Pagamento</h3>
                <p className="text-sm text-japhub-gray-medium mb-3">Cumpridas vs quebradas</p>
                <div className="flex items-center gap-6">
                  <div className="relative">
                    <ResponsiveContainer width={170} height={170}>
                      <PieChart>
                        <Pie
                          data={promessasData}
                          cx="50%"
                          cy="50%"
                          outerRadius={75}
                          innerRadius={50}
                          dataKey="value"
                          nameKey="name"
                          stroke="none"
                        >
                          {promessasData.map((entry, i) => (
                            <Cell key={`prom-${i}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={TOOLTIP_STYLE} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="text-2xl font-bold text-japhub-gray-dark">{taxaCumprimento}%</span>
                      <span className="text-sm text-japhub-gray-medium">taxa</span>
                    </div>
                  </div>
                  <div className="flex-1 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="w-4 h-4 text-success-600" />
                        <span className="text-sm text-japhub-gray-medium">Cumpridas</span>
                      </div>
                      <span className="text-xl font-semibold text-success-600 tabular-nums">{promessasCumpridas}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <XCircle className="w-4 h-4 text-error-600" />
                        <span className="text-sm text-japhub-gray-medium">Quebradas</span>
                      </div>
                      <span className="text-xl font-semibold text-error-600 tabular-nums">{promessasQuebradas}</span>
                    </div>
                    <div className="border-t border-japhub-gray-light pt-2">
                      <p className="text-sm text-japhub-gray-medium">
                        Total: <span className="font-semibold text-japhub-gray-dark">{promessasCumpridas + promessasQuebradas}</span>
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Performance Cobradores */}
              <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-5">
                <h3 className="text-sm font-semibold text-japhub-gray-dark">Performance dos Cobradores</h3>
                <p className="text-sm text-japhub-gray-medium mb-3">Top 5 — % da meta atingida</p>
                {cobradoresChartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={cobradoresChartData} layout="vertical" barSize={20}>
                      <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} horizontal={false} />
                      <XAxis type="number" domain={[0, 'dataMax']} stroke={CHART_COLORS.axis} style={{ fontSize: '13px' }} tickLine={false} axisLine={false} tickFormatter={(v: number) => `${v}%`} />
                      <YAxis type="category" dataKey="name" stroke={CHART_COLORS.axis} style={{ fontSize: '13px' }} tickLine={false} axisLine={false} width={70} />
                      <Tooltip formatter={(v: number) => `${v}%`} contentStyle={TOOLTIP_STYLE} />
                      <Bar dataKey="meta" name="% Meta" radius={[0, 4, 4, 0]}>
                        {cobradoresChartData.map((entry, i) => (
                          <Cell key={`cob-${i}`} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-[220px] text-sm text-japhub-gray-medium">
                    Nenhum cobrador encontrado
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* ── Ranking de Cobradores ── */}
        {topCobradores.length > 0 && (
          <div className="bg-white rounded-xl border border-japhub-gray-medium/15 overflow-hidden">
            <div className="px-5 py-4 border-b border-japhub-gray-medium/10">
              <h3 className="text-sm font-semibold text-japhub-gray-dark">Ranking de Cobradores</h3>
              <p className="text-sm text-japhub-gray-medium">Desempenho atual dos cobradores ativos</p>
            </div>
            <div className="divide-y divide-japhub-gray-medium/10">
              {topCobradores.map((c, idx) => {
                const pct = Math.min(c.performance, 100);
                const barColor = PERF_COLOR[c.performanceLevel] ?? CHART_COLORS.neutral2;
                return (
                  <div key={c.id} className="flex items-center gap-4 px-5 py-3 hover:bg-japhub-gray-light/30 transition-colors">
                    <span className="text-sm font-semibold text-japhub-gray-medium w-5 text-right tabular-nums">{idx + 1}</span>
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-japhub-gray-dark text-white text-sm font-bold">
                      {c.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-semibold text-japhub-gray-dark truncate">{c.name}</span>
                        <span className={`text-sm rounded-lg px-2 py-0.5 font-medium ${PERF_BG[c.performanceLevel] ?? 'bg-japhub-gray-light text-japhub-gray-dark'}`}>
                          {c.performanceLevel}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="flex-1 h-2 rounded-full bg-japhub-gray-light overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{ width: `${pct}%`, backgroundColor: barColor }}
                          />
                        </div>
                        <span className="text-sm font-semibold tabular-nums text-japhub-gray-dark w-12 text-right">{c.performance}%</span>
                      </div>
                    </div>
                    <div className="hidden sm:flex items-center gap-4 text-sm text-japhub-gray-medium shrink-0">
                      <span className="tabular-nums">Meta: <strong className="text-japhub-gray-dark">{formatMoney(c.meta)}</strong></span>
                      <span className="tabular-nums">Arrec: <strong className="text-success-600">{formatMoney(c.collected)}</strong></span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </JappayPageScaffold>
  );
}
