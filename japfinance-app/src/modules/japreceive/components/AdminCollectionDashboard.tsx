import { useEffect, useMemo, useState } from 'react';
import { Calendar, CheckCircle, ChevronDown, ChevronUp, Clock, DollarSign, Mail, PhoneCall, Target, TrendingUp, Users } from 'lucide-react';
import clsx from 'clsx';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { japreceiveApi } from '../../../services/japreceive/japreceiveApi';
import type { CobradorResumoItem, JapReceiveDashboardStats, JapReceiveHistoricoItem } from '../../../services/japreceive/types';
import { LoadingView } from '../../../components/ui/LoadingView';

const MOCK_STATS: JapReceiveDashboardStats = {
  previsaoEntrada: 486_200,
  totalVencido: 127_800,
  totalTitulosAbertos: 342,
  totalCobrancas: 380,
  cobrancasPendentes: 28,
  tarefasPendentes: 14,
  totalNegativados: 12,
  totalJuridico: 6,
  totalTitulosPagos: 210,
  ligacoesReativasPendentes: 5,
};

const MOCK_COBRADORES: CobradorResumoItem[] = [
  { id: 'mc1', name: 'Ricardo A.', email: 'ricardo.a@japura.br', avatar: 'RA', meta: 85000, collected: 62350.8, performance: 73.4, performanceLevel: 'Bom', totalCalls: 45, successRate: 68, pendingTitles: 18, notes: '', metaCumprida: false, lastUpdate: '2026-03-31T14:22:00' },
  { id: 'mc2', name: 'Carla M.', email: 'carla.m@japura.br', avatar: 'CM', meta: 120000, collected: 118750, performance: 99.0, performanceLevel: 'Excelente', totalCalls: 32, successRate: 94, pendingTitles: 5, notes: '', metaCumprida: false, lastUpdate: '2026-03-31T15:10:00' },
  { id: 'mc3', name: 'Fernando C.', email: 'fernando.c@japura.br', avatar: 'FC', meta: 95000, collected: 41200, performance: 43.4, performanceLevel: 'Ruim', totalCalls: 58, successRate: 40, pendingTitles: 34, notes: '', metaCumprida: false, lastUpdate: '2026-03-31T11:45:00' },
  { id: 'mc4', name: 'Juliana R.', email: 'juliana.r@japura.br', avatar: 'JR', meta: 75000, collected: 75000, performance: 100, performanceLevel: 'Excelente', totalCalls: 22, successRate: 95, pendingTitles: 0, notes: '', metaCumprida: true, lastUpdate: '2026-03-31T16:02:00' },
  { id: 'mc5', name: 'Bruno T.', email: 'bruno.t@japura.br', avatar: 'BT', meta: 110000, collected: 89400, performance: 81.3, performanceLevel: 'Ótimo', totalCalls: 40, successRate: 78, pendingTitles: 12, notes: '', metaCumprida: false, lastUpdate: '2026-03-31T13:08:00' },
  { id: 'mc6', name: 'Patrícia L.', email: 'patricia.l@japura.br', avatar: 'PL', meta: 60000, collected: 23800, performance: 39.7, performanceLevel: 'Ruim', totalCalls: 10, successRate: 35, pendingTitles: 22, notes: '', metaCumprida: false, lastUpdate: '2026-03-30T17:30:00' },
];

type HistoricoMockRow = Omit<
  JapReceiveHistoricoItem,
  'vencimento' | 'diasAtraso' | 'estabelecimento' | 'situacaoTitulo' | 'cobradorId' | 'reguaAtual'
>;

function mockHistorico(row: HistoricoMockRow): JapReceiveHistoricoItem {
  return {
    vencimento: '2026-03-15',
    diasAtraso: 12,
    estabelecimento: 'Matriz',
    situacaoTitulo: 'normal',
    cobradorId: `cob-${row.id}`,
    reguaAtual: 'D+7',
    ...row,
  };
}

const MOCK_HISTORICOS: JapReceiveHistoricoItem[] = [
  mockHistorico({
    id: 'mh1',
    cobrador: 'Ricardo Almeida',
    cliente: 'Distribuidora Central Sul',
    empresa: 'MSM',
    ultimaAcao: 'realizou ligação de cobrança',
    statusCobranca: 'Pendente',
    valor: 12890.5,
    dataUltimaAcao: new Date().toISOString(),
    tentativasContato: 3,
    canalUltimoContato: 'Telefone',
  }),
  mockHistorico({
    id: 'mh2',
    cobrador: 'Carla Mendes',
    cliente: 'Construtora Horizonte',
    empresa: 'JAPURA',
    ultimaAcao: 'fechou acordo de pagamento',
    statusCobranca: 'Pago',
    valor: 45200,
    dataUltimaAcao: new Date().toISOString(),
    tentativasContato: 2,
    canalUltimoContato: 'Email',
  }),
  mockHistorico({
    id: 'mh3',
    cobrador: 'Fernando Costa',
    cliente: 'Supermercados Ideal',
    empresa: 'MSM',
    ultimaAcao: 'enviou boleto atualizado',
    statusCobranca: 'Pendente',
    valor: 8750,
    dataUltimaAcao: new Date(Date.now() - 3600000).toISOString(),
    tentativasContato: 5,
    canalUltimoContato: 'Telefone',
  }),
  mockHistorico({
    id: 'mh4',
    cobrador: 'Juliana Rocha',
    cliente: 'Eletro Solar LTDA',
    empresa: 'JAPURA',
    ultimaAcao: 'confirmou baixa bancária',
    statusCobranca: 'Pago',
    valor: 22100,
    dataUltimaAcao: new Date(Date.now() - 7200000).toISOString(),
    tentativasContato: 1,
    canalUltimoContato: 'Email',
  }),
  mockHistorico({
    id: 'mh5',
    cobrador: 'Bruno Tavares',
    cliente: 'Farmácias Popular',
    empresa: 'MSM',
    ultimaAcao: 'atualizou SPC do cliente',
    statusCobranca: 'Pendente',
    valor: 6300,
    dataUltimaAcao: new Date(Date.now() - 10800000).toISOString(),
    tentativasContato: 4,
    canalUltimoContato: 'Telefone',
  }),
  mockHistorico({
    id: 'mh6',
    cobrador: 'Carla Mendes',
    cliente: 'Auto Peças Norte',
    empresa: 'MSM',
    ultimaAcao: 'negociou parcelamento em 3x',
    statusCobranca: 'PARCIAL',
    valor: 15600,
    dataUltimaAcao: new Date(Date.now() - 14400000).toISOString(),
    tentativasContato: 6,
    canalUltimoContato: 'Email',
  }),
  mockHistorico({
    id: 'mh7',
    cobrador: 'Ricardo Almeida',
    cliente: 'JR Materiais',
    empresa: 'JAPURA',
    ultimaAcao: 'encaminhou para jurídico',
    statusCobranca: 'Pendente',
    valor: 34500,
    dataUltimaAcao: new Date(Date.now() - 18000000).toISOString(),
    tentativasContato: 8,
    canalUltimoContato: 'Telefone',
  }),
];

const PERF_COLORS = {
  excelente: '#059669',
  otimo: '#2563EB',
  bom: '#D97706',
  ruim: '#DC2626',
};

interface AdminCollectionDashboardProps {
  onNavigate?: (tabId: string) => void;
}

export function AdminCollectionDashboard({ onNavigate }: AdminCollectionDashboardProps) {
  const [stats, setStats] = useState<JapReceiveDashboardStats | null>(null);
  const [historicos, setHistoricos] = useState<JapReceiveHistoricoItem[] | null>(null);
  const [cobradores, setCobradores] = useState<CobradorResumoItem[]>([]);
  const [loadingStats, setLoadingStats] = useState(true);
  const [loadingHist, setLoadingHist] = useState(true);
  const [expandedPerf, setExpandedPerf] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    Promise.all([
      japreceiveApi.getDashboardStats(signal),
      japreceiveApi.getCobradoresResumo(signal),
    ])
      .then(([dashboard, resumo]) => {
        if (!signal.aborted) {
          setStats(dashboard ?? MOCK_STATS);
          const mapped = Array.isArray(resumo) ? resumo : [];
          setCobradores(mapped.length > 0 ? mapped : MOCK_COBRADORES);
        }
      })
      .catch((e) => {
        if (e?.name === 'CanceledError' || e?.name === 'AbortError') return;
        setStats(MOCK_STATS);
        setCobradores(MOCK_COBRADORES);
      })
      .finally(() => {
        if (!signal.aborted) setLoadingStats(false);
      });

    japreceiveApi.getHistoricos(undefined, signal)
      .then((hist) => {
        if (!signal.aborted) {
          const mapped = Array.isArray(hist) ? hist : [];
          setHistoricos(mapped.length > 0 ? mapped : MOCK_HISTORICOS);
        }
      })
      .catch((e) => {
        if (e?.name === 'CanceledError' || e?.name === 'AbortError') return;
        setHistoricos(MOCK_HISTORICOS);
      })
      .finally(() => {
        if (!signal.aborted) setLoadingHist(false);
      });

    return () => { controller.abort(); };
  }, []);

  const fmtMoney = (n: number) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);

  const fmtCompact = (n: number) => {
    if (n >= 1_000_000) return `R$ ${(n / 1_000_000).toFixed(1)}M`;
    if (n >= 1_000) return `R$ ${(n / 1_000).toFixed(1)}k`;
    return fmtMoney(n);
  };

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
        if (h.dataUltimaAcao.slice(0, 10) === today) paidToday += Number(h.valor ?? 0);
      }
      if (String(h.canalUltimoContato ?? '').toUpperCase().includes('EMAIL')) totalEmails++;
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
      { id: 'p1', name: 'Excelente', range: '>100%', value: counters.Excelente, color: PERF_COLORS.excelente },
      { id: 'p2', name: 'Ótimo', range: '80-100%', value: counters.Otimo, color: PERF_COLORS.otimo },
      { id: 'p3', name: 'Bom', range: '60-80%', value: counters.Bom, color: PERF_COLORS.bom },
      { id: 'p4', name: 'Abaixo', range: '<60%', value: counters.Ruim, color: PERF_COLORS.ruim },
    ];
  }, [cobradores]);

  const perfTotal = perfCategory.reduce((acc, item) => acc + item.value, 0);

  const cobradoresByPerf = useMemo(() => {
    const groups: Record<string, CobradorResumoItem[]> = { p1: [], p2: [], p3: [], p4: [] };
    cobradores.forEach((c) => {
      const level = String(c.performanceLevel ?? '').toLowerCase();
      if (level.includes('excel')) groups.p1.push(c);
      else if (level.includes('ot')) groups.p2.push(c);
      else if (level.includes('bom')) groups.p3.push(c);
      else groups.p4.push(c);
    });
    return groups;
  }, [cobradores]);

  const cobradorBarData = useMemo(() =>
    cobradores.map(c => ({
      name: c.name.split(' ')[0],
      cobrado: c.collected,
      meta: c.meta,
      pct: c.meta > 0 ? Math.round((c.collected / c.meta) * 100) : 0,
    }))
  , [cobradores]);

  const recentActivities = useMemo(() => {
    if (!historicos) return [];
    return [...historicos]
      .sort((a, b) => new Date(b.dataUltimaAcao).getTime() - new Date(a.dataUltimaAcao).getTime())
      .slice(0, 6);
  }, [historicos]);

  const fmtRelative = (iso: string) => {
    const diff = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Agora';
    if (mins < 60) return `${mins}min atrás`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h atrás`;
    return `${Math.floor(hrs / 24)}d atrás`;
  };

  const statusColor = (s: string) => {
    const lower = s.toLowerCase();
    if (lower === 'pago') return 'bg-success-100 text-success-800 border-success-200';
    if (lower === 'parcial') return 'bg-info-100 text-info-800 border-info-200';
    return 'bg-warning-100 text-warning-800 border-warning-200';
  };

  type CardDef = { label: string; value: string | null; icon: typeof DollarSign; iconBg: string; iconColor: string; action?: string };

  const cards: CardDef[] = [
    { label: 'Cobrado Hoje', value: histMetrics ? fmtCompact(histMetrics.paidToday) : null, icon: DollarSign, iconBg: 'bg-success-50', iconColor: 'text-success-700', action: 'admin-relatorios' },
    { label: 'Ligações', value: histMetrics ? String(histMetrics.totalCalls) : null, icon: PhoneCall, iconBg: 'bg-violet-50', iconColor: 'text-violet-700', action: 'cobradores' },
    { label: 'Acordos Fechados', value: histMetrics ? String(histMetrics.paidCount) : null, icon: CheckCircle, iconBg: 'bg-info-50', iconColor: 'text-info-700', action: 'admin-relatorios' },
    { label: 'Conversão', value: histMetrics ? `${Math.min(histMetrics.conversion, 100).toFixed(1)}%` : null, icon: Target, iconBg: 'bg-warning-50', iconColor: 'text-warning-700' },
    { label: 'E-mails Enviados', value: histMetrics ? String(histMetrics.totalEmails) : null, icon: Mail, iconBg: 'bg-cyan-50', iconColor: 'text-cyan-700' },
    { label: 'Promessas', value: stats ? String(stats.cobrancasPendentes) : null, icon: Calendar, iconBg: 'bg-amber-50', iconColor: 'text-amber-700', action: 'admin-regua' },
    { label: 'Títulos Abertos', value: stats ? String(stats.totalTitulosAbertos) : null, icon: Clock, iconBg: 'bg-error-50', iconColor: 'text-error-700' },
    { label: 'Cobradores Ativos', value: !loadingStats ? `${activeCollectors}/${cobradores.length || 0}` : null, icon: Users, iconBg: 'bg-zinc-100', iconColor: 'text-zinc-700', action: 'cobradores' },
  ];

  if (loadingStats && loadingHist) return <LoadingView inline />;

  return (
    <div className="space-y-4">
      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {cards.map((c) => {
          const Icon = c.icon;
          const isClickable = !!c.action && !!onNavigate;
          const Wrapper = isClickable ? 'button' : 'div';
          return (
            <Wrapper
              key={c.label}
              type={isClickable ? 'button' : undefined}
              onClick={isClickable ? () => onNavigate!(c.action!) : undefined}
              className={clsx(
                'rounded-xl border border-japhub-gray-medium/15 bg-white p-3.5 flex items-center gap-3 text-left transition-all',
                isClickable && 'hover:border-japhub-gray-medium/30 hover:shadow-sm cursor-pointer group'
              )}
            >
              <div className={clsx('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg', c.iconBg)}>
                <Icon className={clsx('w-4 h-4', c.iconColor)} strokeWidth={1.5} />
              </div>
              <div className="min-w-0 flex-1">
                {c.value === null ? (
                  <div className="h-5 w-16 bg-japhub-gray-light rounded animate-pulse" />
                ) : (
                  <p className="text-lg font-semibold tabular-nums text-japhub-black leading-tight">{c.value}</p>
                )}
                <p className="text-xs text-japhub-gray-medium truncate">{c.label}</p>
              </div>
              {isClickable && (
                <span className="text-japhub-gray-medium/0 group-hover:text-japhub-gray-medium transition-colors text-sm">→</span>
              )}
            </Wrapper>
          );
        })}
      </div>

      {/* Gráfico de barras + Pizza */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Desempenho por cobrador — ocupa 3/5 */}
        <div className="lg:col-span-3 rounded-xl border border-japhub-gray-medium/15 bg-white p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-semibold text-japhub-black">Desempenho por cobrador</h3>
              <p className="text-xs text-japhub-gray-medium mt-0.5">Meta vs cobrado no período</p>
            </div>
            <div className="flex items-center gap-3 text-xs text-japhub-gray-medium">
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-zinc-300" />Meta</span>
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-japhub-gray-dark" />Cobrado</span>
            </div>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={cobradorBarData} barCategoryGap="20%">
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#6b7280' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#6b7280' }} axisLine={false} tickLine={false} tickFormatter={(v: number) => `${(v / 1000).toFixed(0)}k`} />
                <Tooltip
                  contentStyle={{ borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 12, boxShadow: '0 4px 12px rgba(0,0,0,.08)' }}
                  formatter={(v: number, name: string) => [fmtMoney(v), name === 'cobrado' ? 'Cobrado' : 'Meta']}
                />
                <Bar dataKey="meta" radius={[4, 4, 0, 0]} fill="#d4d4d8" name="Meta" />
                <Bar dataKey="cobrado" radius={[4, 4, 0, 0]} name="Cobrado">
                  {cobradorBarData.map((entry, i) => (
                    <Cell key={i} fill={entry.pct >= 100 ? PERF_COLORS.excelente : entry.pct >= 70 ? '#3f3f46' : PERF_COLORS.bom} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Desempenho por categoria — ocupa 2/5 */}
        <div className="lg:col-span-2 rounded-xl border border-japhub-gray-medium/15 bg-white p-4">
          <h3 className="text-sm font-semibold text-japhub-black mb-1">Distribuição de desempenho</h3>
          <p className="text-xs text-japhub-gray-medium mb-3">{perfTotal} cobradores avaliados</p>
          {loadingStats ? (
            <LoadingView inline />
          ) : (
            <>
              <div className="h-40 flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={perfCategory} dataKey="value" cx="50%" cy="50%" innerRadius={38} outerRadius={65} paddingAngle={3} label={false} isAnimationActive={false}>
                      {perfCategory.map((entry) => (
                        <Cell key={entry.id} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 12, boxShadow: '0 4px 12px rgba(0,0,0,.08)' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-1 mt-2">
                {perfCategory.map((item) => {
                  const isExpanded = expandedPerf === item.id;
                  const members = cobradoresByPerf[item.id] ?? [];
                  return (
                    <div key={item.id}>
                      <button
                        type="button"
                        onClick={() => setExpandedPerf(isExpanded ? null : item.id)}
                        className={clsx(
                          'w-full flex items-center gap-2 py-1.5 px-2 rounded-lg text-left transition-colors',
                          isExpanded ? 'bg-japhub-gray-light/60' : 'hover:bg-japhub-gray-light/40'
                        )}
                      >
                        <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: item.color }} />
                        <span className="text-sm text-japhub-black font-medium flex-1">{item.name}</span>
                        <span className="text-xs text-japhub-gray-medium">{item.range}</span>
                        <span className="text-sm font-bold text-japhub-black tabular-nums w-6 text-right">{item.value}</span>
                        {members.length > 0 ? (
                          isExpanded ? <ChevronUp className="w-3.5 h-3.5 text-japhub-gray-medium" /> : <ChevronDown className="w-3.5 h-3.5 text-japhub-gray-medium" />
                        ) : (
                          <span className="w-3.5" />
                        )}
                      </button>
                      {isExpanded && members.length > 0 && (
                        <div className="ml-5 mt-1 mb-1 space-y-1">
                          {members.map((c) => {
                            const pct = c.meta > 0 ? (c.collected / c.meta) * 100 : 0;
                            return (
                              <div key={c.id} className="flex items-center gap-2 py-1 px-2 rounded-md bg-white border border-japhub-gray-medium/10">
                                <div className="w-6 h-6 rounded-full flex items-center justify-center text-white text-[9px] font-bold flex-shrink-0" style={{ backgroundColor: item.color }}>
                                  {c.avatar}
                                </div>
                                <span className="text-sm text-japhub-black font-medium flex-1 truncate">{c.name}</span>
                                <span className={clsx('text-xs font-bold tabular-nums', pct >= 100 ? 'text-success-600' : pct >= 70 ? 'text-japhub-black' : 'text-warning-600')}>
                                  {pct.toFixed(0)}%
                                </span>
                                <span className="text-xs text-japhub-gray-medium tabular-nums">{fmtMoney(c.collected)}</span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                      {isExpanded && members.length === 0 && (
                        <p className="ml-5 mt-1 mb-1 text-xs text-japhub-gray-medium py-1 px-2">Nenhum cobrador nesta categoria</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Ranking + Atividades recentes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Ranking de cobradores */}
        <div className="rounded-xl border border-japhub-gray-medium/15 bg-white p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-japhub-black flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-success-600" />
              Ranking de Cobradores
            </h3>
            {onNavigate && (
              <button type="button" onClick={() => onNavigate('cobradores')} className="text-xs text-japhub-gray-medium hover:text-japhub-black transition-colors underline underline-offset-2">
                Ver todos
              </button>
            )}
          </div>
          {loadingStats ? (
            <LoadingView inline />
          ) : (
            <div className="space-y-2">
              {[...cobradores]
                .sort((a, b) => b.collected - a.collected)
                .slice(0, 6)
                .map((c, idx) => {
                  const pct = c.meta > 0 ? (c.collected / c.meta) * 100 : 0;
                  const pctClamped = Math.min(pct, 100);
                  return (
                    <div key={c.id} className="flex items-center gap-3 py-2 px-2 rounded-lg hover:bg-japhub-gray-light/40 transition-colors">
                      <span className={clsx(
                        'w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0',
                        idx === 0 ? 'bg-amber-100 text-amber-800' :
                        idx === 1 ? 'bg-zinc-200 text-zinc-700' :
                        idx === 2 ? 'bg-orange-100 text-orange-800' :
                        'bg-japhub-gray-light text-japhub-gray-medium'
                      )}>
                        {idx + 1}
                      </span>
                      <div className="w-7 h-7 rounded-full bg-japhub-gray-dark flex items-center justify-center text-white text-[10px] font-bold flex-shrink-0">
                        {c.avatar}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between mb-0.5">
                          <p className="text-sm font-medium text-japhub-black truncate">{c.name}</p>
                          <span className={clsx('text-xs font-bold tabular-nums ml-2 flex-shrink-0',
                            pct >= 100 ? 'text-success-600' : pct >= 70 ? 'text-japhub-black' : 'text-warning-600'
                          )}>
                            {pct.toFixed(0)}%
                          </span>
                        </div>
                        <div className="h-1 bg-japhub-gray-light rounded-full overflow-hidden">
                          <div
                            className={clsx('h-full rounded-full transition-all',
                              pct >= 100 ? 'bg-success-500' : pct >= 70 ? 'bg-japhub-gray-dark' : 'bg-warning-500'
                            )}
                            style={{ width: `${pctClamped}%` }}
                          />
                        </div>
                        <div className="flex justify-between mt-0.5">
                          <span className="text-[10px] text-japhub-gray-medium tabular-nums">{fmtMoney(c.collected)}</span>
                          <span className="text-[10px] text-japhub-gray-medium tabular-nums">Meta: {fmtMoney(c.meta)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>

        {/* Atividades Recentes */}
        <div className="rounded-xl border border-japhub-gray-medium/15 bg-white p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-japhub-black flex items-center gap-2">
              <Clock className="w-4 h-4 text-info-600" />
              Atividades Recentes
            </h3>
            {recentActivities.length > 0 && (
              <span className="text-xs text-japhub-gray-medium">{recentActivities.length} últimas</span>
            )}
          </div>
          {loadingHist ? (
            <LoadingView inline />
          ) : recentActivities.length === 0 ? (
            <div className="py-8 text-center">
              <Clock className="w-8 h-8 text-japhub-gray-medium/30 mx-auto mb-2" />
              <p className="text-sm text-japhub-gray-medium">Nenhuma atividade recente</p>
            </div>
          ) : (
            <div className="space-y-1">
              {recentActivities.map((a) => (
                <div key={a.id} className="flex items-start gap-2.5 py-2 px-2 rounded-lg hover:bg-japhub-gray-light/40 transition-colors">
                  <div className="w-7 h-7 rounded-full bg-japhub-gray-dark flex items-center justify-center text-white text-[10px] font-bold flex-shrink-0 mt-0.5">
                    {(a.cobrador || 'A').charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-japhub-black leading-snug">
                      <span className="font-medium">{a.cobrador || 'Cobrador'}</span>{' '}
                      <span className="text-japhub-gray-medium">{a.ultimaAcao || 'atualizou cobrança'}</span>
                    </p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs text-japhub-gray-medium truncate">{a.empresa} · {a.cliente}</span>
                      <span className={clsx('inline-flex rounded border px-1 py-0.5 text-[10px] font-semibold flex-shrink-0', statusColor(a.statusCobranca))}>
                        {a.statusCobranca}
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] text-japhub-gray-medium whitespace-nowrap flex-shrink-0 mt-1">
                    {fmtRelative(a.dataUltimaAcao)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
