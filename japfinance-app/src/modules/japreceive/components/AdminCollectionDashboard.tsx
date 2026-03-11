import { useEffect, useMemo, useState } from 'react';
import { Calendar, CheckCircle, Clock, DollarSign, Mail, PhoneCall, Target, TrendingUp, Users } from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { japreceiveApi } from '../../../services/japreceive/japreceiveApi';
import type { CobradorResumoItem, JapReceiveDashboardStats, JapReceiveHistoricoItem } from '../../../services/japreceive/types';

export function AdminCollectionDashboard() {
  const [stats, setStats] = useState<JapReceiveDashboardStats | null>(null);
  const [historicos, setHistoricos] = useState<JapReceiveHistoricoItem[]>([]);
  const [cobradores, setCobradores] = useState<CobradorResumoItem[]>([]);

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
      });
  }, []);

  const formatMoney = (n: number) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(n);

  const totalCalls = historicos.reduce((acc, h) => acc + Number(h.tentativasContato ?? 0), 0);
  const paidCount = historicos.filter((h) => ['Pago', 'PAGO', 'PARCIAL', 'Parcial'].includes(String(h.statusCobranca))).length;
  const paidToday = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return historicos.reduce((acc, h) => {
      if (h.dataUltimaAcao.slice(0, 10) !== today) return acc;
      if (!['Pago', 'PAGO', 'PARCIAL', 'Parcial'].includes(String(h.statusCobranca))) return acc;
      return acc + Number(h.valor ?? 0);
    }, 0);
  }, [historicos]);

  const conversion = totalCalls > 0 ? (paidCount / totalCalls) * 100 : 0;
  const totalEmails = historicos.filter((h) => String(h.canalUltimoContato ?? '').toUpperCase().includes('EMAIL')).length;
  const avgAttempts = historicos.length > 0 ? totalCalls / historicos.length : 0;
  const avgMinutesFloat = Math.max(1, avgAttempts * 2.2);
  const avgMinutes = Math.floor(avgMinutesFloat);
  const avgSeconds = Math.round((avgMinutesFloat - avgMinutes) * 60);
  const activeCollectors = cobradores.filter((c) => c.totalCalls > 0 || c.collected > 0 || c.pendingTitles > 0).length;

  const perfCategory = useMemo(() => {
    const counters = { Excelente: 0, Otimo: 0, Bom: 0, Ruim: 0 };
    cobradores.forEach((c) => {
      const level = String(c.performanceLevel ?? '').toLowerCase();
      if (level.includes('excel')) counters.Excelente += 1;
      else if (level.includes('ot')) counters.Otimo += 1;
      else if (level.includes('bom')) counters.Bom += 1;
      else counters.Ruim += 1;
    });
    return [
      { id: 'p1', name: 'Excelente (>100)', value: counters.Excelente, color: '#22C55E' },
      { id: 'p2', name: 'Otimo (80-100)', value: counters.Otimo, color: '#3B82F6' },
      { id: 'p3', name: 'Bom (60-80)', value: counters.Bom, color: '#EAB308' },
      { id: 'p4', name: 'Ruim (0-60)', value: counters.Ruim, color: '#EF4444' },
    ];
  }, [cobradores]);

  const perfTotal = perfCategory.reduce((acc, item) => acc + item.value, 0);
  const percent = (v: number) => (perfTotal > 0 ? Math.round((v / perfTotal) * 100) : 0);

  const cards1 = [
    { label: 'Total Cobrado Hoje', value: formatMoney(paidToday), icon: DollarSign, trend: '+15.2%' },
    { label: 'Ligacoes Realizadas', value: String(totalCalls), icon: PhoneCall, trend: '+8.7%' },
    { label: 'Acordos Fechados', value: String(paidCount), icon: CheckCircle, trend: '+12.5%' },
    { label: 'Taxa de Conversao', value: `${conversion.toFixed(1)}%`, icon: Target, trend: '+2.1%' },
  ];

  const cards2 = [
    { label: 'E-mails Enviados', value: String(totalEmails), icon: Mail },
    { label: 'Promessas de Pagamento', value: String(stats?.cobrancasPendentes ?? 0), icon: Calendar },
    { label: 'Tempo Medio de Atendimento', value: `${avgMinutes}m ${avgSeconds}s`, icon: Clock },
    { label: 'Cobradores Ativos', value: `${activeCollectors}/${cobradores.length || 0}`, icon: Users },
  ];

  const recentActivities = [...historicos]
    .sort((a, b) => new Date(b.dataUltimaAcao).getTime() - new Date(a.dataUltimaAcao).getTime())
    .slice(0, 5);

  return (
    <div className="min-h-screen bg-transparent p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900">Dashboard de Cobranca</h1>
          <p className="text-sm text-gray-500 mt-1">Resumo geral da operacao de cobranca para administracao</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          {cards1.map((c) => {
            const Icon = c.icon;
            return (
              <div
                key={c.label}
                className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm transition-all duration-200 hover:shadow-md hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center">
                    <Icon className="w-6 h-6 text-green-600" />
                  </div>
                  <div className="text-green-600 text-sm font-semibold inline-flex items-center gap-1">
                    <TrendingUp className="w-4 h-4" />
                    {c.trend}
                  </div>
                </div>
                <p className="text-sm text-gray-600">{c.label}</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">{c.value}</p>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {cards2.map((c) => {
            const Icon = c.icon;
            return (
              <div
                key={c.label}
                className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm transition-all duration-200 hover:shadow-md hover:-translate-y-0.5"
              >
                <div className="w-12 h-12 rounded-xl bg-gray-100 flex items-center justify-center mb-3">
                  <Icon className="w-6 h-6 text-gray-700" />
                </div>
                <p className="text-sm text-gray-600">{c.label}</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">{c.value}</p>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm transition-all duration-200 hover:shadow-md">
            <h3 className="text-3xl font-semibold text-gray-900 mb-4">Atividades Recentes de Cobranca</h3>
            <div className="space-y-4">
              {recentActivities.length === 0 ? (
                <p className="text-sm text-gray-500">Nenhuma atividade recente.</p>
              ) : (
                recentActivities.map((a) => (
                  <div key={a.id} className="flex items-start gap-3 pb-4 border-b border-gray-100 last:border-0 last:pb-0 transition-colors duration-150 hover:bg-gray-50 rounded-lg px-2">
                    <div className="w-8 h-8 rounded-full bg-black flex items-center justify-center text-white text-sm font-semibold">
                      {(a.cobrador || 'A').charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm text-gray-900">
                        <span className="font-medium">{a.cobrador || 'Cobrador'}</span> {a.ultimaAcao || 'Atualizou cobranca'}
                      </p>
                      <p className="text-sm text-gray-500">{a.empresa} - {a.cliente}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm transition-all duration-200 hover:shadow-md">
            <h3 className="text-3xl font-semibold text-gray-900 mb-1">Desempenho por Categoria</h3>
            <p className="text-sm text-gray-500 mb-4">Click para ver detalhes</p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={perfCategory} dataKey="value" cx="50%" cy="50%" outerRadius={88} label={false} isAnimationActive={false}>
                    {perfCategory.map((entry) => (
                      <Cell key={entry.id} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-sm">
              {perfCategory.map((item) => (
                <div key={item.id} className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="text-gray-700">{item.name}</span>
                  <span className="font-semibold text-gray-900">{percent(item.value)}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
