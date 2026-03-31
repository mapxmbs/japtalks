import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle, DollarSign, FileText, Scale, TrendingDown, XCircle } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useJapReceiveConfig } from '../hooks/useJapReceiveConfig';
import { japreceiveApi } from '../../../services/japreceive/japreceiveApi';
import { MetricCard } from '../../../components/ui/MetricCard';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import { PageToolbar } from '@japhub/shared';
import { jappayMetricGrid4, jappayMetricCardClass } from '../../jappay/jappayUi';
import type { CobradorResumoItem, JapReceiveDashboardCharts, JapReceiveDashboardStats } from '../../../services/japreceive/types';

const AGING_COLORS = ['#202121', '#6B7280', '#D97706', '#DC2626'];

const formatMoney = (n: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(n);

export function AdminDashboard() {
  useJapReceiveConfig();
  const [stats, setStats] = useState<JapReceiveDashboardStats | null>(null);
  const [charts, setCharts] = useState<JapReceiveDashboardCharts | null>(null);
  const [cobradores, setCobradores] = useState<CobradorResumoItem[]>([]);
  const [loadingStats, setLoadingStats] = useState(true);
  const [loadingCharts, setLoadingCharts] = useState(true);

  useEffect(() => {
    let cancelled = false;
    japreceiveApi.getDashboardStats()
      .then((data) => { if (!cancelled) setStats(data ?? null); })
      .catch(() => { if (!cancelled) setStats(null); })
      .finally(() => { if (!cancelled) setLoadingStats(false); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    japreceiveApi.getDashboardCharts()
      .then((data) => { if (!cancelled) setCharts(data ?? null); })
      .catch(() => { if (!cancelled) setCharts(null); })
      .finally(() => { if (!cancelled) setLoadingCharts(false); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    japreceiveApi.getCobradoresResumo()
      .then((data) => { if (!cancelled) setCobradores(Array.isArray(data) ? data : []); })
      .catch(() => { if (!cancelled) setCobradores([]); });
    return () => { cancelled = true; };
  }, []);

  const totalAReceber = stats?.previsaoEntrada ?? 0;
  const totalVencido = stats?.totalVencido ?? totalAReceber;
  const emCobrancaAtiva = stats?.emCobrancaAtiva ?? totalAReceber;
  const emSerasa = stats?.emSerasa ?? 0;
  const emJuridico = stats?.emJuridicoValor ?? 0;

  const agingData = (charts?.aging ?? []).map((a, i) => ({ ...a, id: `aging-${i}`, color: AGING_COLORS[i] ?? '#94A3B8' }));
  const recuperacaoData = (charts?.recuperacao ?? []).map((r, i) => ({ ...r, id: `rec-${i}` }));
  const promessasCumpridas = charts?.promessas?.cumpridas ?? 0;
  const promessasQuebradas = charts?.promessas?.quebradas ?? 0;
  const taxaCumprimento = charts?.promessas?.taxa ?? 0;
  const promessasData = [
    { id: 'prom-1', name: 'Cumpridas', value: promessasCumpridas, color: '#059669' },
    { id: 'prom-2', name: 'Quebradas', value: promessasQuebradas, color: '#DC2626' },
  ];

  return (
    <JappayPageScaffold
      toolbar={<PageToolbar />}
      metrics={
        <section className={jappayMetricGrid4}>
          <MetricCard
            title="Total a receber"
            value={formatMoney(totalAReceber)}
            icon={DollarSign}
            layout="compact"
            isLoading={loadingStats}
            className={jappayMetricCardClass}
          />
          <MetricCard
            title="Total vencido"
            value={formatMoney(totalVencido)}
            icon={TrendingDown}
            layout="compact"
            isLoading={loadingStats}
            caption={stats ? `${stats.totalTitulosAbertos} títulos abertos` : undefined}
            className={jappayMetricCardClass}
          />
          <MetricCard
            title="Em cobrança ativa"
            value={formatMoney(emCobrancaAtiva)}
            icon={FileText}
            layout="compact"
            isLoading={loadingStats}
            caption={stats ? `${stats.cobrancasPendentes} pendentes` : undefined}
            className={jappayMetricCardClass}
          />
          <MetricCard
            title="Em Serasa"
            value={formatMoney(emSerasa)}
            icon={AlertTriangle}
            layout="compact"
            isLoading={loadingStats}
            caption={stats ? `${stats.totalNegativados} negativados` : undefined}
            className={jappayMetricCardClass}
          />
          <MetricCard
            title="Em Jurídico"
            value={formatMoney(emJuridico)}
            icon={Scale}
            layout="compact"
            isLoading={loadingStats}
            className={jappayMetricCardClass}
          />
        </section>
      }
    >
      <div className="space-y-6">
        {/* ── Gráficos ── */}
        <div>
          <h2 className="text-sm font-semibold text-japhub-black uppercase tracking-wide mb-3">Gráficos</h2>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {loadingCharts ? (
              Array.from({ length: 3 }).map((_, i) => (
                <div key={`skel-chart-${i}`} className="bg-white rounded-xl border border-japhub-gray-medium/15 p-5 animate-pulse">
                  <div className="h-4 bg-japhub-gray-light rounded w-1/3 mb-2" />
                  <div className="h-3 bg-japhub-gray-light rounded w-1/2 mb-4" />
                  <div className="h-[220px] bg-japhub-gray-light rounded" />
                </div>
              ))
            ) : (
              <>
                {/* Aging */}
                <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-5">
                  <h3 className="text-sm font-semibold text-japhub-black">Aging</h3>
                  <p className="text-sm text-japhub-gray-medium mb-3">Distribuição por faixa de atraso</p>
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie
                        data={agingData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={false}
                        outerRadius={75}
                        dataKey="valor"
                        nameKey="name"
                        isAnimationActive={false}
                        stroke="none"
                      >
                        {agingData.map((entry, index) => (
                          <Cell key={`aging-cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value: number) => formatMoney(value)}
                        contentStyle={{ borderRadius: '8px', border: '1px solid #E5E7EB', fontSize: '12px' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="space-y-1.5 mt-2">
                    {agingData.map((item) => (
                      <div key={item.id} className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: item.color }} />
                          <span className="text-japhub-gray-medium">{item.name}</span>
                        </div>
                        <span className="font-semibold text-japhub-black tabular-nums">{formatMoney(item.valor)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recuperação do mês */}
                <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-5">
                  <h3 className="text-sm font-semibold text-japhub-black">Recuperação do mês</h3>
                  <p className="text-sm text-japhub-gray-medium mb-3">Previsto vs realizado por semana</p>
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={recuperacaoData} barGap={2}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#F0EFEE" vertical={false} />
                      <XAxis dataKey="name" stroke="#827F7F" style={{ fontSize: '11px' }} tickLine={false} axisLine={false} />
                      <YAxis stroke="#827F7F" style={{ fontSize: '11px' }} tickLine={false} axisLine={false} tickFormatter={(v: number) => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v)} />
                      <Tooltip
                        formatter={(value: number) => formatMoney(value)}
                        contentStyle={{ borderRadius: '8px', border: '1px solid #E5E7EB', fontSize: '12px' }}
                      />
                      <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} iconType="square" iconSize={10} />
                      <Bar dataKey="previsto" fill="#D1D5DB" name="Previsto" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                      <Bar dataKey="realizado" fill="#202121" name="Realizado" radius={[3, 3, 0, 0]} isAnimationActive={false} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Promessas cumpridas x quebradas */}
                <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-5">
                  <h3 className="text-sm font-semibold text-japhub-black">Promessas</h3>
                  <p className="text-sm text-japhub-gray-medium mb-3">Títulos pagos vs inadimplentes</p>
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie
                        data={promessasData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={false}
                        outerRadius={75}
                        innerRadius={45}
                        dataKey="value"
                        nameKey="name"
                        isAnimationActive={false}
                        stroke="none"
                      >
                        {promessasData.map((entry, index) => (
                          <Cell key={`promessa-cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ borderRadius: '8px', border: '1px solid #E5E7EB', fontSize: '12px' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="space-y-1.5 mt-2">
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="w-3.5 h-3.5 text-success-600" />
                        <span className="text-japhub-gray-medium">Cumpridas</span>
                      </div>
                      <span className="font-semibold text-success-600 tabular-nums">{promessasCumpridas}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <XCircle className="w-3.5 h-3.5 text-error-600" />
                        <span className="text-japhub-gray-medium">Quebradas</span>
                      </div>
                      <span className="font-semibold text-error-600 tabular-nums">{promessasQuebradas}</span>
                    </div>
                    <div className="pt-2 mt-1 border-t border-japhub-gray-light">
                      <p className="text-sm text-japhub-gray-medium text-center">
                        Taxa: <span className="font-semibold text-japhub-black">{taxaCumprimento}%</span>
                      </p>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* ── Resumo operacional ── */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-japhub-gray-medium border-t border-japhub-gray-medium/15 pt-4">
          <span>Cobradores: <strong className="text-japhub-black">{cobradores.length}</strong></span>
          <span>Títulos abertos: <strong className="text-japhub-black">{stats?.totalTitulosAbertos ?? '—'}</strong></span>
          <span>Tarefas pendentes: <strong className="text-japhub-black">{stats?.tarefasPendentes ?? '—'}</strong></span>
          <span>Ligações reativas: <strong className="text-japhub-black">{stats?.ligacoesReativasPendentes ?? '—'}</strong></span>
          <span>Títulos pagos: <strong className="text-japhub-black">{stats?.totalTitulosPagos ?? '—'}</strong></span>
        </div>
      </div>
    </JappayPageScaffold>
  );
}
