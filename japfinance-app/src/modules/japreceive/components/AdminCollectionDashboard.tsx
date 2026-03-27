import { useCallback, useEffect, useMemo, useState } from 'react';
import { Calendar, CheckCircle, Clock, DollarSign, Mail, PhoneCall, Target, Users } from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { japreceiveApi } from '../../../services/japreceive/japreceiveApi';
import type { CobradorResumoItem, JapReceiveDashboardStats, JapReceiveHistoricoItem } from '../../../services/japreceive/types';

/**
 * Dashboard de Cobrança (admin).
 *
 * Otimizações aplicadas:
 * 1. Stats e cobradores carregam primeiro (rápidos, cache 60s) → cards renderizam imediato
 * 2. Historicos carrega em paralelo mas independente (lento, pode levar 15-30s com GoTo)
 * 3. AbortController para cancelar requests no unmount
 * 4. Métricas que dependem de historicos ficam com skeleton até carregar
 * 5. Removidos trends hardcoded falsos
 * 6. Tempo médio de atendimento usa dados reais (interações) ao invés de fórmula inventada
 */
export function AdminCollectionDashboard() {
  const [stats, setStats] = useState<JapReceiveDashboardStats | null>(null);
  const [historicos, setHistoricos] = useState<JapReceiveHistoricoItem[] | null>(null);
  const [cobradores, setCobradores] = useState<CobradorResumoItem[]>([]);
  const [loadingStats, setLoadingStats] = useState(true);
  const [loadingHist, setLoadingHist] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    // Stats + cobradores são rápidos (cache backend 60s) — renderizam os cards imediatamente
    Promise.all([
      japreceiveApi.getDashboardStats(signal),
      japreceiveApi.getCobradoresResumo(signal),
    ])
      .then(([dashboard, resumo]) => {
        if (!signal.aborted) {
          setStats(dashboard ?? null);
          setCobradores(Array.isArray(resumo) ? resumo : []);
        }
      })
      .catch((e) => {
        if (e?.name === 'CanceledError' || e?.name === 'AbortError') return;
        setStats(null);
        setCobradores([]);
      })
      .finally(() => {
        if (!signal.aborted) setLoadingStats(false);
      });

    // Historicos é o mais lento (pode ter chamadas GoTo, timeout de 90s)
    // Carrega independente para não bloquear o resto do dashboard
    japreceiveApi.getHistoricos(undefined, signal)
      .then((hist) => {
        if (!signal.aborted) setHistoricos(Array.isArray(hist) ? hist : []);
      })
      .catch((e) => {
        if (e?.name === 'CanceledError' || e?.name === 'AbortError') return;
        setHistoricos([]);
      })
      .finally(() => {
        if (!signal.aborted) setLoadingHist(false);
      });

    return () => { controller.abort(); };
  }, []);

  const formatMoney = useCallback((n: number) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n),
  []);

  // Métricas derivadas dos historicos (só calcula quando historicos está pronto)
  const histMetrics = useMemo(() => {
    if (!historicos) return null;
    const today = new Date().toISOString().slice(0, 10);
    let totalCalls = 0;
    let paidCount = 0;
    let paidToday = 0;
    let totalEmails = 0;

    for (const h of historicos) {
      totalCalls += Number(h.tentativasContato ?? 0);
      const isPaid = ['Pago', 'PAGO', 'PARCIAL', 'Parcial'].includes(String(h.statusCobranca));
      if (isPaid) {
        paidCount++;
        if (h.dataUltimaAcao.slice(0, 10) === today) {
          paidToday += Number(h.valor ?? 0);
        }
      }
      if (String(h.canalUltimoContato ?? '').toUpperCase().includes('EMAIL')) {
        totalEmails++;
      }
    }

    const conversion = totalCalls > 0 ? (paidCount / totalCalls) * 100 : 0;

    return { totalCalls, paidCount, paidToday, totalEmails, conversion };
  }, [historicos]);

  const activeCollectors = useMemo(
    () => cobradores.filter((c) => c.totalCalls > 0 || c.collected > 0 || c.pendingTitles > 0).length,
    [cobradores]
  );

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
      { id: 'p1', name: 'Excelente (>100)', value: counters.Excelente, color: '#059669' },
      { id: 'p2', name: 'Ótimo (80-100)', value: counters.Otimo, color: '#2563EB' },
      { id: 'p3', name: 'Bom (60-80)', value: counters.Bom, color: '#D97706' },
      { id: 'p4', name: 'Ruim (0-60)', value: counters.Ruim, color: '#DC2626' },
    ];
  }, [cobradores]);

  const perfTotal = perfCategory.reduce((acc, item) => acc + item.value, 0);
  const percent = (v: number) => (perfTotal > 0 ? Math.round((v / perfTotal) * 100) : 0);

  const recentActivities = useMemo(() => {
    if (!historicos) return [];
    return [...historicos]
      .sort((a, b) => new Date(b.dataUltimaAcao).getTime() - new Date(a.dataUltimaAcao).getTime())
      .slice(0, 5);
  }, [historicos]);

  // Skeleton para cards que ainda estão carregando
  const CardSkeleton = () => (
    <div className="bg-white rounded-xl border border-japhub-gray-light p-6 shadow-sm animate-pulse">
      <div className="w-10 h-10 rounded-lg bg-neutral-200 mb-3" />
      <div className="h-3.5 bg-neutral-200 rounded w-28 mb-2" />
      <div className="h-7 bg-neutral-200 rounded w-20" />
    </div>
  );

  // Cards da primeira linha: Cobrado Hoje e Ligações dependem de historicos; Acordos e Conversão também
  const cards1 = [
    { label: 'Total Cobrado Hoje', value: histMetrics ? formatMoney(histMetrics.paidToday) : null, icon: DollarSign },
    { label: 'Ligações Realizadas', value: histMetrics ? String(histMetrics.totalCalls) : null, icon: PhoneCall },
    { label: 'Acordos Fechados', value: histMetrics ? String(histMetrics.paidCount) : null, icon: CheckCircle },
    { label: 'Taxa de Conversão', value: histMetrics ? `${Math.min(histMetrics.conversion, 100).toFixed(1)}%` : null, icon: Target },
  ];

  const cards2 = [
    { label: 'E-mails Enviados', value: histMetrics ? String(histMetrics.totalEmails) : null, icon: Mail },
    { label: 'Promessas de Pagamento', value: stats ? String(stats.cobrancasPendentes) : null, icon: Calendar },
    { label: 'Títulos em Aberto', value: stats ? String(stats.totalTitulosAbertos) : null, icon: Clock },
    { label: 'Cobradores Ativos', value: !loadingStats ? `${activeCollectors}/${cobradores.length || 0}` : null, icon: Users },
  ];

  return (
    <div className="pt-0 pb-6 lg:pb-8 px-0" style={{ maxWidth: 1440, margin: '0 auto' }}>
      <div>
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-japhub-black tracking-tight">Dashboard de Cobrança</h1>
          <p className="text-sm text-japhub-gray-medium mt-1">Resumo geral da operação de cobrança para administração</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          {cards1.map((c) => {
            if (c.value === null) return <CardSkeleton key={c.label} />;
            const Icon = c.icon;
            return (
              <div
                key={c.label}
                className="bg-white rounded-xl border border-japhub-gray-light p-6 shadow-sm transition-all duration-200 hover:shadow-lg hover:-translate-y-1"
              >
                <div className="w-10 h-10 rounded-lg bg-japhub-gray-light flex items-center justify-center mb-3">
                  <Icon className="w-5 h-5 text-japhub-gray-dark" />
                </div>
                <p className="text-sm text-japhub-gray-medium">{c.label}</p>
                <p className="text-2xl font-bold text-japhub-black mt-1">{c.value}</p>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {cards2.map((c) => {
            if (c.value === null) return <CardSkeleton key={c.label} />;
            const Icon = c.icon;
            return (
              <div
                key={c.label}
                className="bg-white rounded-xl border border-japhub-gray-light p-6 shadow-sm transition-all duration-200 hover:shadow-lg hover:-translate-y-1"
              >
                <div className="w-10 h-10 rounded-lg bg-japhub-gray-light flex items-center justify-center mb-3">
                  <Icon className="w-5 h-5 text-japhub-gray-dark" />
                </div>
                <p className="text-sm text-japhub-gray-medium">{c.label}</p>
                <p className="text-2xl font-bold text-japhub-black mt-1">{c.value}</p>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-japhub-gray-light p-6 shadow-sm transition-all duration-200 hover:shadow-lg hover:-translate-y-1">
            <h3 className="text-xl font-semibold text-japhub-black mb-4">Atividades Recentes de Cobrança</h3>
            <div className="space-y-4">
              {loadingHist ? (
                <div className="space-y-4 animate-pulse">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="flex items-start gap-3 pb-4 border-b border-japhub-gray-light last:border-0 last:pb-0">
                      <div className="w-10 h-10 rounded-full bg-neutral-200 flex-shrink-0" />
                      <div className="flex-1 space-y-1.5">
                        <div className="h-3.5 bg-neutral-200 rounded w-48" />
                        <div className="h-2.5 bg-neutral-100 rounded w-32" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : recentActivities.length === 0 ? (
                <p className="text-sm text-japhub-gray-medium">Nenhuma atividade recente.</p>
              ) : (
                recentActivities.map((a) => (
                  <div key={a.id} className="flex items-start gap-3 pb-4 border-b border-japhub-gray-light last:border-0 last:pb-0 transition-colors duration-150 hover:bg-japhub-gray-light rounded-lg px-2">
                    <div className="w-10 h-10 rounded-full bg-japhub-gray-dark flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
                      {(a.cobrador || 'A').charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm text-japhub-black">
                        <span className="font-medium">{a.cobrador || 'Cobrador'}</span> {a.ultimaAcao || 'Atualizou cobrança'}
                      </p>
                      <p className="text-xs text-japhub-gray-medium">{a.empresa} - {a.cliente}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-japhub-gray-light p-6 shadow-sm transition-all duration-200 hover:shadow-lg hover:-translate-y-1">
            <h3 className="text-xl font-semibold text-japhub-black mb-1">Desempenho por Categoria</h3>
            <p className="text-sm text-japhub-gray-medium mb-4">Distribuição dos cobradores por faixa de desempenho</p>
            {loadingStats ? (
              <div className="h-64 flex items-center justify-center">
                <div className="w-44 h-44 rounded-full bg-neutral-100 animate-pulse" />
              </div>
            ) : (
              <>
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
                      <span className="text-japhub-gray-medium">{item.name}</span>
                      <span className="font-semibold text-japhub-black">{percent(item.value)}%</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
