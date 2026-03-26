import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle, DollarSign, Download, FileText, Scale, TrendingDown, XCircle } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useJapReceiveConfig } from '../hooks/useJapReceiveConfig';
import { japreceiveApi } from '../../../services/japreceive/japreceiveApi';
import type { CobradorResumoItem, JapReceiveDashboardCharts, JapReceiveDashboardStats } from '../../../services/japreceive/types';

const AGING_COLORS = ['#059669', '#D97706', '#DC2626', '#DC2626'];

export function AdminDashboard() {
  useJapReceiveConfig();
  const [stats, setStats] = useState<JapReceiveDashboardStats | null>(null);
  const [charts, setCharts] = useState<JapReceiveDashboardCharts | null>(null);
  const [cobradores, setCobradores] = useState<CobradorResumoItem[]>([]);
  const [loadingStats, setLoadingStats] = useState(true);
  const [loadingCharts, setLoadingCharts] = useState(true);

  // Efeito 1: Cards (stats) — carrega em ~1-2s
  useEffect(() => {
    let cancelled = false;
    japreceiveApi.getDashboardStats()
      .then((data) => { if (!cancelled) setStats(data ?? null); })
      .catch(() => { if (!cancelled) setStats(null); })
      .finally(() => { if (!cancelled) setLoadingStats(false); });
    return () => { cancelled = true; };
  }, []);

  // Efeito 2: Gráficos (charts pré-computados) — carrega em ~1-2s, sem GoTo
  useEffect(() => {
    let cancelled = false;
    japreceiveApi.getDashboardCharts()
      .then((data) => { if (!cancelled) setCharts(data ?? null); })
      .catch(() => { if (!cancelled) setCharts(null); })
      .finally(() => { if (!cancelled) setLoadingCharts(false); });
    return () => { cancelled = true; };
  }, []);

  // Efeito 3: Resumo cobradores — independente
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
  const formatMoney = (n: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(n);

  // Dados dos gráficos vindos do backend (pré-computados)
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
    <div className="min-h-screen bg-japhub-gray-light px-4 sm:px-6 lg:px-10 py-6 lg:py-8">
      <div className="max-w-[1440px] mx-auto">

        {/* === Cards de métricas === */}
        <div className="mb-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {loadingStats ? (
              Array.from({ length: 5 }).map((_, i) => (
                <div key={`skel-card-${i}`} className="bg-white rounded-xl border border-neutral-200 p-6 shadow-sm animate-pulse">
                  <div className="w-10 h-10 rounded-lg bg-neutral-100 mb-3" />
                  <div className="text-center space-y-2">
                    <div className="h-5 bg-neutral-100 rounded w-2/3 mx-auto" />
                    <div className="h-3 bg-neutral-100 rounded w-1/2 mx-auto" />
                  </div>
                </div>
              ))
            ) : (
              [
                { label: 'Total a receber', value: formatMoney(totalAReceber), iconBg: 'bg-japhub-gray-light', iconColor: 'text-japhub-gray-dark', icon: DollarSign },
                { label: 'Total vencido', value: formatMoney(totalVencido), iconBg: 'bg-japhub-gray-light', iconColor: 'text-japhub-gray-dark', icon: TrendingDown },
                { label: 'Em cobrança ativa', value: formatMoney(emCobrancaAtiva), iconBg: 'bg-japhub-gray-light', iconColor: 'text-japhub-gray-dark', icon: FileText },
                { label: 'Em Serasa', value: formatMoney(emSerasa), iconBg: 'bg-japhub-gray-light', iconColor: 'text-japhub-gray-dark', icon: AlertTriangle },
                { label: 'Em Jurídico', value: formatMoney(emJuridico), iconBg: 'bg-japhub-gray-light', iconColor: 'text-japhub-gray-dark', icon: Scale },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <div key={card.label} className="bg-white rounded-xl border border-neutral-200 p-6 shadow-sm transition-all duration-200 hover:shadow-lg hover:-translate-y-1">
                    <div className="flex items-start justify-between mb-3">
                      <div className={`w-10 h-10 rounded-lg ${card.iconBg} flex items-center justify-center`}>
                        <Icon className={`w-5 h-5 ${card.iconColor}`} />
                      </div>
                    </div>
                    <div className="text-center">
                      <p className="text-lg font-bold mb-2 text-japhub-black">{card.value}</p>
                      <p className="text-xs text-japhub-gray-medium font-medium">{card.label}</p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* === Gráficos === */}
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-japhub-black mb-3">Gráficos</h2>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {loadingCharts ? (
              Array.from({ length: 3 }).map((_, i) => (
                <div key={`skel-chart-${i}`} className="bg-white rounded-xl border border-neutral-200 p-6 shadow-sm animate-pulse">
                  <div className="h-4 bg-neutral-100 rounded w-1/3 mb-4" />
                  <div className="h-[250px] bg-neutral-50 rounded flex items-center justify-center">
                    <span className="text-xs text-japhub-gray-medium">Carregando gráfico...</span>
                  </div>
                </div>
              ))
            ) : (
              <>
                {/* Aging */}
                <div className="bg-white rounded-xl border border-neutral-200 p-6 shadow-sm transition-all duration-200 hover:shadow-lg hover:-translate-y-1">
                  <h3 className="text-sm font-bold text-japhub-black mb-4">• Aging</h3>
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart id="aging-pie-chart">
                      <Pie
                        data={agingData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={false}
                        outerRadius={80}
                        dataKey="valor"
                        nameKey="name"
                        isAnimationActive={false}
                      >
                        {agingData.map((entry, index) => (
                          <Cell key={`aging-cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value: number) => `R$ ${value.toLocaleString('pt-BR')}`} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="mt-4 space-y-2">
                    {agingData.map((item) => (
                      <div key={item.id} className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                          <span className="text-japhub-gray-medium">{item.name}</span>
                        </div>
                        <span className="font-bold text-japhub-black">{formatMoney(item.valor)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recuperação do mês */}
                <div className="bg-white rounded-xl border border-neutral-200 p-6 shadow-sm transition-all duration-200 hover:shadow-lg hover:-translate-y-1">
                  <h3 className="text-sm font-bold text-japhub-black mb-4">• Recuperação do mês</h3>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={recuperacaoData} id="recuperacao-chart">
                      <CartesianGrid strokeDasharray="3 3" stroke="#F0EFEE" />
                      <XAxis dataKey="name" stroke="#827F7F" style={{ fontSize: '12px' }} />
                      <YAxis stroke="#827F7F" style={{ fontSize: '12px' }} />
                      <Tooltip formatter={(value: number) => `R$ ${value.toLocaleString('pt-BR')}`} />
                      <Bar dataKey="previsto" fill="#94A3B8" name="Previsto" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                      <Bar dataKey="realizado" fill="#000000" name="Realizado" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Promessas cumpridas x quebradas */}
                <div className="bg-white rounded-xl border border-neutral-200 p-6 shadow-sm transition-all duration-200 hover:shadow-lg hover:-translate-y-1">
                  <h3 className="text-sm font-bold text-japhub-black mb-4">• Promessas cumpridas x quebradas</h3>
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart id="promessas-pie-chart">
                      <Pie
                        data={promessasData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={false}
                        outerRadius={80}
                        innerRadius={40}
                        dataKey="value"
                        nameKey="name"
                        isAnimationActive={false}
                      >
                        {promessasData.map((entry, index) => (
                          <Cell key={`promessa-cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="mt-4 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="w-4 h-4 text-success-600" />
                        <span className="text-japhub-gray-medium">Cumpridas</span>
                      </div>
                      <span className="font-bold text-success-600">{promessasCumpridas}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <XCircle className="w-4 h-4 text-error-600" />
                        <span className="text-japhub-gray-medium">Quebradas</span>
                      </div>
                      <span className="font-bold text-error-600">{promessasQuebradas}</span>
                    </div>
                    <div className="pt-2 border-t border-japhub-gray-light">
                      <p className="text-xs text-japhub-gray-medium text-center">
                        Taxa de cumprimento: <span className="font-bold text-japhub-black">{taxaCumprimento}%</span>
                      </p>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* === Atalhos === */}
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-japhub-black mb-3">Atalhos</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { id: 'b1', label: 'Ver Cobrança', icon: FileText, iconBg: 'bg-japhub-gray-light' },
              { id: 'b2', label: 'Ver Serasa', icon: AlertTriangle, iconBg: 'bg-japhub-gray-light' },
              { id: 'b3', label: 'Ver Jurídico', icon: Scale, iconBg: 'bg-japhub-gray-light' },
              { id: 'b4', label: 'Exportar relatório', icon: Download, iconBg: 'bg-japhub-gray-light' },
            ].map((action) => {
              const Icon = action.icon;
              return (
                <div key={action.id} className="bg-white rounded-xl border border-neutral-200 p-6 shadow-sm transition-all duration-200 hover:shadow-lg hover:-translate-y-1">
                  <div className={`w-10 h-10 rounded-lg ${action.iconBg} flex items-center justify-center mb-4`}>
                    <Icon className="w-5 h-5 text-japhub-gray-dark" />
                  </div>
                  <p className="text-lg font-semibold text-japhub-black">{action.label}</p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-6 text-xs text-japhub-gray-medium">
          Cobradores monitorados: <strong className="text-japhub-black">{cobradores.length}</strong>
        </div>
      </div>
    </div>
  );
}
