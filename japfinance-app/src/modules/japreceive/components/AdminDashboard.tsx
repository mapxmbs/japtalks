import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle, DollarSign, Download, FileText, Scale, TrendingDown, XCircle } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useJapReceiveConfig } from '../hooks/useJapReceiveConfig';
import { japreceiveApi } from '../../../services/japreceive/japreceiveApi';
import type { CobradorResumoItem, JapReceiveDashboardStats, JapReceiveHistoricoItem } from '../../../services/japreceive/types';

export interface AdminDashboardProps {
  /** Callback para navegar para outra seção (ex.: cobranca -> collection, serasa, juridico) */
  onNavigate?: (view: string) => void;
}

export function AdminDashboard({ onNavigate: _onNavigate }: AdminDashboardProps) {
  void _onNavigate;
  useJapReceiveConfig();
  const [stats, setStats] = useState<JapReceiveDashboardStats | null>(null);
  const [historicos, setHistoricos] = useState<JapReceiveHistoricoItem[]>([]);
  const [cobradores, setCobradores] = useState<CobradorResumoItem[]>([]);
  const [loadingStats, setLoadingStats] = useState(true);

  useEffect(() => {
    Promise.all([
      japreceiveApi.getDashboardStats(),
      japreceiveApi.getHistoricos(),
      japreceiveApi.getCobradoresResumo(),
    ])
      .then(([dashboard, hist, resumo]) => {
        setStats(dashboard ?? null);
        setHistoricos(Array.isArray(hist) ? hist : []);
        setCobradores(Array.isArray(resumo) ? resumo : []);
      })
      .catch(() => {
        setStats(null);
        setHistoricos([]);
        setCobradores([]);
      })
      .finally(() => setLoadingStats(false));
  }, []);

  const totalAReceber = stats?.previsaoEntrada ?? 0;
  const totalVencido = stats?.totalVencido ?? totalAReceber;
  const emCobrancaAtiva = stats?.emCobrancaAtiva ?? totalAReceber;
  const emSerasa = stats?.emSerasa ?? 0;
  const emJuridico = stats?.emJuridicoValor ?? 0;
  const formatMoney = (n: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(n);

  const agingData = useMemo(() => {
    const buckets = { b0_30: 0, b31_60: 0, b61_90: 0, b90p: 0 };
    historicos.forEach((h) => {
      const v = Number(h.valor ?? 0);
      const d = Number(h.diasAtraso ?? 0);
      if (d <= 30) buckets.b0_30 += v;
      else if (d <= 60) buckets.b31_60 += v;
      else if (d <= 90) buckets.b61_90 += v;
      else buckets.b90p += v;
    });
    return [
      { id: 'aging-1', name: '0-30 dias', valor: buckets.b0_30, color: '#10B981' },
      { id: 'aging-2', name: '31-60 dias', valor: buckets.b31_60, color: '#F59E0B' },
      { id: 'aging-3', name: '61-90 dias', valor: buckets.b61_90, color: '#EF4444' },
      { id: 'aging-4', name: '+90 dias', valor: buckets.b90p, color: '#991B1B' },
    ];
  }, [historicos]);

  const recuperacaoData = useMemo(() => {
    const now = new Date();
    const startMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
    const week = [0, 0, 0, 0];
    historicos
      .filter((h) => {
        const d = new Date(h.dataUltimaAcao);
        return d >= startMonth && d <= endMonth;
      })
      .forEach((h) => {
        const day = new Date(h.dataUltimaAcao).getDate();
        const i = Math.min(3, Math.floor((day - 1) / 7));
        if (['Pago', 'PAGO', 'PARCIAL', 'Parcial'].includes(String(h.statusCobranca))) {
          week[i] += Number(h.valor ?? 0);
        }
      });
    const previsto = totalAReceber > 0 ? totalAReceber / 4 : 0;
    return [
      { id: 'rec-1', name: 'Sem 1', previsto, realizado: week[0] },
      { id: 'rec-2', name: 'Sem 2', previsto, realizado: week[1] },
      { id: 'rec-3', name: 'Sem 3', previsto, realizado: week[2] },
      { id: 'rec-4', name: 'Sem 4', previsto, realizado: week[3] },
    ];
  }, [historicos, totalAReceber]);

  const promessasCumpridas = historicos.filter((h) => ['Pago', 'PAGO'].includes(String(h.statusCobranca))).length;
  const promessasQuebradas = historicos.filter((h) => ['Negativado', 'Juridico', 'CANCELADO', 'RENEGOCIADO'].includes(String(h.statusCobranca))).length;
  const totalPromessas = promessasCumpridas + promessasQuebradas;
  const taxaCumprimento = totalPromessas > 0 ? ((promessasCumpridas / totalPromessas) * 100).toFixed(0) : '0';
  const promessasData = [
    { id: 'prom-1', name: 'Cumpridas', value: promessasCumpridas, color: '#10B981' },
    { id: 'prom-2', name: 'Quebradas', value: promessasQuebradas, color: '#EF4444' },
  ];

  return (
    <div className="min-h-screen p-6 lg:px-10 lg:py-8" style={{ maxWidth: 1440, margin: '0 auto' }}>
      <div>
        <div className="mb-8">
          <h1 className="text-[30px] font-bold text-black tracking-tight">Dashboard</h1>
          <p className="text-[14px] text-[#827F7F] mt-1">Consolidado geral de cobrança e desempenho dos cobradores</p>
        </div>

        {loadingStats && (
          <p className="text-[14px] text-[#827F7F] mb-4">Carregando estatísticas...</p>
        )}

        <div className="mb-6">
          <h2 className="text-[18px] font-semibold text-black mb-4">Cards superiores</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { label: 'Total a receber', value: formatMoney(totalAReceber), color: 'text-blue-600', iconBg: 'bg-blue-600', icon: DollarSign },
              { label: 'Total vencido', value: formatMoney(totalVencido), color: 'text-red-600', iconBg: 'bg-red-600', icon: TrendingDown },
              { label: 'Em cobrança ativa', value: formatMoney(emCobrancaAtiva), color: 'text-orange-600', iconBg: 'bg-orange-600', icon: FileText },
              { label: 'Em Serasa', value: formatMoney(emSerasa), color: 'text-yellow-600', iconBg: 'bg-yellow-600', icon: AlertTriangle },
              { label: 'Em Jurídico', value: formatMoney(emJuridico), color: 'text-purple-600', iconBg: 'bg-purple-600', icon: Scale },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div key={card.label} className="bg-white rounded-[20px] border border-gray-200 p-6 shadow-sm transition-all duration-200 hover:shadow-lg hover:-translate-y-1">
                  <div className="flex items-start justify-between mb-3">
                    <div className={`w-10 h-10 rounded-[12px] ${card.iconBg} flex items-center justify-center`}>
                      <Icon className="w-5 h-5 text-white" />
                    </div>
                  </div>
                  <div className="text-center">
                    <p className={`text-[18px] font-bold mb-2 ${card.color}`}>{card.value}</p>
                    <p className="text-[12px] text-[#827F7F] font-medium">{card.label}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mb-6">
          <h2 className="text-[18px] font-semibold text-black mb-4">Gráficos</h2>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white rounded-[20px] border border-gray-200 p-6 shadow-sm transition-all duration-200 hover:shadow-lg hover:-translate-y-1">
              <h3 className="text-[14px] font-bold text-black mb-4">• Aging</h3>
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
                  <div key={item.id} className="flex items-center justify-between text-[12px]">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="text-[#827F7F]">{item.name}</span>
                    </div>
                    <span className="font-bold text-black">{formatMoney(item.valor)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-[20px] border border-gray-200 p-6 shadow-sm transition-all duration-200 hover:shadow-lg hover:-translate-y-1">
              <h3 className="text-[14px] font-bold text-black mb-4">• Recuperação do mês</h3>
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

            <div className="bg-white rounded-[20px] border border-gray-200 p-6 shadow-sm transition-all duration-200 hover:shadow-lg hover:-translate-y-1">
              <h3 className="text-[14px] font-bold text-black mb-4">• Promessas cumpridas x quebradas</h3>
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
                <div className="flex items-center justify-between text-[12px]">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-600" />
                    <span className="text-[#827F7F]">Cumpridas</span>
                  </div>
                  <span className="font-bold text-green-600">{promessasCumpridas}</span>
                </div>
                <div className="flex items-center justify-between text-[12px]">
                  <div className="flex items-center gap-2">
                    <XCircle className="w-4 h-4 text-red-600" />
                    <span className="text-[#827F7F]">Quebradas</span>
                  </div>
                  <span className="font-bold text-red-600">{promessasQuebradas}</span>
                </div>
                <div className="pt-2 border-t border-[#F0EFEE]">
                  <p className="text-[12px] text-[#827F7F] text-center">
                    Taxa de cumprimento: <span className="font-bold text-black">{taxaCumprimento}%</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mb-6">
          <h2 className="text-[18px] font-semibold text-black mb-4">Botões</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { id: 'b1', label: 'Ver Cobrança', icon: FileText, iconBg: 'bg-blue-600' },
              { id: 'b2', label: 'Ver Serasa', icon: AlertTriangle, iconBg: 'bg-orange-500' },
              { id: 'b3', label: 'Ver Jurídico', icon: Scale, iconBg: 'bg-purple-600' },
              { id: 'b4', label: 'Exportar relatório', icon: Download, iconBg: 'bg-green-500' },
            ].map((action) => {
              const Icon = action.icon;
              return (
                <div key={action.id} className="bg-white rounded-[20px] border border-gray-200 p-6 shadow-sm transition-all duration-200 hover:shadow-lg hover:-translate-y-1">
                  <div className={`w-10 h-10 rounded-[12px] ${action.iconBg} flex items-center justify-center mb-4`}>
                    <Icon className="w-5 h-5 text-white" />
                  </div>
                  <p className="text-[18px] font-semibold text-black">{action.label}</p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-6 text-[12px] text-[#827F7F]">
          Cobradores monitorados: <strong className="text-black">{cobradores.length}</strong>
        </div>
      </div>
    </div>
  );
}
