import { useState, useMemo, useEffect, useCallback, forwardRef, useImperativeHandle, type Ref } from 'react';
import {
  FileText, TrendingUp, UserCheck, Scale, TrendingDown, Handshake,
  Clock, Briefcase, User, Shield, DollarSign, X, MessageSquare,
  Download, Search, Filter, ChevronRight, Plus, Minus, RefreshCw,
} from 'lucide-react';
import clsx from 'clsx';
import {
  PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar,
} from 'recharts';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import { PageToolbar, DesignTokens } from '@japhub/shared';
import { jappayToolbarIconClass } from '../../jappay/jappayUi';
import {
  getAuditLogs,
  getActionLabel,
  getResourceLabel,
  type FinanceAuditEntry,
  type AuditAction,
  type AuditResource,
  type AuditFilters,
} from '../../../services/japreceive/auditService';

const reportTypes = [
  { id: 'aging',       label: 'Aging',               icon: Clock },
  { id: 'performance', label: 'Performance',         icon: UserCheck },
  { id: 'serasa',      label: 'Serasa',              icon: TrendingDown },
  { id: 'recuperacao', label: 'Recuperação',         icon: TrendingUp },
  { id: 'promessas',   label: 'Promessas',           icon: Handshake },
  { id: 'juridico',    label: 'Jurídico',            icon: Scale },
  { id: 'carteira',    label: 'Análise de Carteira', icon: Briefcase },
] as const;

const auditChartData = [
  { name: 'Baixas',       value: 347, color: '#18181B' },
  { name: 'Alterações',   value: 289, color: '#3F3F46' },
  { name: 'Negativações', value: 156, color: '#71717A' },
  { name: 'Acordos',      value: 203, color: '#A1A1AA' },
  { name: 'Cadastros',    value: 252, color: '#D4D4D8' },
];

const volumeMensalData = [
  { mes: 'Jan', operacoes: 198 },
  { mes: 'Fev', operacoes: 215 },
  { mes: 'Mar', operacoes: 247 },
  { mes: 'Abr', operacoes: 189 },
  { mes: 'Mai', operacoes: 231 },
  { mes: 'Jun', operacoes: 267 },
];

const recuperacaoMensalData = [
  { mes: 'Jan', valor: 485000 },
  { mes: 'Fev', valor: 523000 },
  { mes: 'Mar', valor: 498000 },
  { mes: 'Abr', valor: 612000 },
  { mes: 'Mai', valor: 578000 },
  { mes: 'Jun', valor: 645000 },
];

const despesasData = [
  { name: 'Folha',       value: 40, color: '#18181B' },
  { name: 'Operacional', value: 25, color: '#3F3F46' },
  { name: 'Comissões',   value: 20, color: '#71717A' },
  { name: 'Outros',      value: 15, color: '#A1A1AA' },
];

function fmtRelative(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60_000);
  if (min < 1) return 'agora';
  if (min < 60) return `${min}min atrás`;
  const hrs = Math.floor(min / 60);
  if (hrs < 24) return `${hrs}h atrás`;
  const days = Math.floor(hrs / 24);
  return `${days}d atrás`;
}

function actionBadge(action: AuditAction) {
  switch (action) {
    case 'create': return 'bg-success-100 text-success-800 border-success-200';
    case 'update': return 'bg-info-100 text-info-800 border-info-200';
    case 'delete': return 'bg-error-100 text-error-800 border-error-200';
  }
}

export interface AuditoriaRef {
  activeSection: string;
  setActiveSection: (s: 'relatorios' | 'cadastros' | 'auditoria') => void;
  handleExportAudit: () => void;
}

interface AuditoriaPanelProps {
  embedded?: boolean;
  parentSearch?: string;
}

export const AuditoriaPanel = forwardRef(function AuditoriaPanel(
  { embedded = false, parentSearch }: AuditoriaPanelProps,
  ref: Ref<AuditoriaRef>,
) {
  const [activeSection, setActiveSection] = useState<'relatorios' | 'cadastros' | 'auditoria'>('auditoria');
  const [selectedReport, setSelectedReport] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filterPeriodo, setFilterPeriodo] = useState('Últimos 30 dias');
  const [filterUnidade, setFilterUnidade] = useState('Todas as unidades');
  const [filterCarteira, setFilterCarteira] = useState('Todas as carteiras');
  const [filterStatusRel, setFilterStatusRel] = useState('Todos os status');

  const [auditActionFilter, setAuditActionFilter] = useState<AuditAction | 'all'>('all');
  const [auditResourceFilter, setAuditResourceFilter] = useState<AuditResource | 'all'>('all');
  const [auditUserFilter, setAuditUserFilter] = useState<string>('all');

  const effectiveSearch = embedded ? (parentSearch ?? '') : search;

  const auditFilters: AuditFilters = {};
  if (auditActionFilter !== 'all') auditFilters.action = auditActionFilter;
  if (auditResourceFilter !== 'all') auditFilters.resourceType = auditResourceFilter;
  if (auditUserFilter !== 'all') auditFilters.userId = auditUserFilter;

  const [allAuditLogs, setAllAuditLogs] = useState<FinanceAuditEntry[]>([]);
  const [uniqueUsers, setUniqueUsers] = useState<[string, string][]>([]);

  const fetchAuditLogs = useCallback(async () => {
    const hasFilters = Object.keys(auditFilters).length > 0;
    const logs = await getAuditLogs(hasFilters ? auditFilters : undefined);
    setAllAuditLogs(logs);
  }, [auditActionFilter, auditResourceFilter, auditUserFilter]);

  useEffect(() => { fetchAuditLogs(); }, [fetchAuditLogs]);

  useEffect(() => {
    let cancelled = false;
    getAuditLogs().then((all) => {
      if (cancelled) return;
      const map = new Map<string, string>();
      all.forEach(e => map.set(e.userId, e.userName));
      setUniqueUsers(Array.from(map.entries()));
    });
    return () => { cancelled = true; };
  }, []);

  const filteredAuditLogs = useMemo(() => {
    if (!effectiveSearch.trim()) return allAuditLogs;
    const term = effectiveSearch.toLowerCase();
    return allAuditLogs.filter(log =>
      log.userName.toLowerCase().includes(term) ||
      log.resourceLabel.toLowerCase().includes(term) ||
      getActionLabel(log.action).toLowerCase().includes(term) ||
      getResourceLabel(log.resourceType).toLowerCase().includes(term)
    );
  }, [allAuditLogs, effectiveSearch]);

  const handleExportAudit = () => {
    const rows = [
      ['ID', 'Usuário', 'Ação', 'Recurso', 'Detalhes', 'Data/Hora'],
      ...filteredAuditLogs.map(l => [l.id, l.userName, getActionLabel(l.action), `${getResourceLabel(l.resourceType)}: ${l.resourceLabel}`, JSON.stringify(l.details), new Date(l.timestamp).toLocaleString('pt-BR')]),
    ];
    const csv = rows.map(r => r.join(';')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `auditoria-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  useImperativeHandle(ref, () => ({
    activeSection,
    setActiveSection,
    handleExportAudit,
  }), [activeSection, filteredAuditLogs]);

  const INPUT_CLS = 'h-9 w-full rounded-lg border border-japhub-gray-medium/20 bg-white px-3 text-sm text-japhub-black focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15';

  const reportSubFilters = activeSection === 'relatorios' ? (
    <div className="flex items-center gap-1 ml-1 pl-2 border-l border-zinc-200/90">
      {reportTypes.map((r) => {
        const Icon = r.icon;
        const isActive = selectedReport === r.id;
        return (
          <button
            key={r.id}
            type="button"
            onClick={() => setSelectedReport(prev => prev === r.id ? null : r.id)}
            className={clsx('flex-shrink-0 h-8 inline-flex items-center gap-1.5 px-2.5 whitespace-nowrap rounded-md transition-all duration-200 text-xs font-medium outline-none',
              isActive ? 'bg-zinc-700 text-white' : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200/70'
            )}
          >
            <Icon className={clsx('w-3.5 h-3.5 flex-shrink-0', isActive ? 'text-white' : 'text-zinc-500')} />
            <span>{r.label}</span>
          </button>
        );
      })}
    </div>
  ) : null;

  const auditoriaSection = (
    <div className="space-y-4">
      {/* Filtros inline */}
      <div className="rounded-xl border border-japhub-gray-medium/15 bg-white p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-0.5 min-w-[140px]">
            <label className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wider">Ação</label>
            <select value={auditActionFilter} onChange={e => setAuditActionFilter(e.target.value as AuditAction | 'all')} className={INPUT_CLS}>
              <option value="all">Todas</option>
              <option value="create">Criação</option>
              <option value="update">Alteração</option>
              <option value="delete">Remoção</option>
            </select>
          </div>
          <div className="flex flex-col gap-0.5 min-w-[140px]">
            <label className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wider">Recurso</label>
            <select value={auditResourceFilter} onChange={e => setAuditResourceFilter(e.target.value as AuditResource | 'all')} className={INPUT_CLS}>
              <option value="all">Todos</option>
              <option value="cobrador">Cobrador</option>
              <option value="colaborador">Colaborador</option>
              <option value="titulo">Título</option>
              <option value="aviso">Aviso</option>
              <option value="relatorio">Relatório</option>
              <option value="permissao">Permissão</option>
              <option value="meta">Meta</option>
              <option value="regra">Regra</option>
            </select>
          </div>
          <div className="flex flex-col gap-0.5 min-w-[160px]">
            <label className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wider">Usuário</label>
            <select value={auditUserFilter} onChange={e => setAuditUserFilter(e.target.value)} className={INPUT_CLS}>
              <option value="all">Todos</option>
              {uniqueUsers.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
          </div>
          <button type="button" onClick={() => { setAuditActionFilter('all'); setAuditResourceFilter('all'); setAuditUserFilter('all'); }} className="h-9 px-3 text-xs font-medium text-japhub-gray-medium hover:text-japhub-black transition-colors">Limpar</button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {([
          { label: 'Operações Auditadas', value: '1.247', sub: 'Últimos 30 dias', Icon: Search, iconBg: 'bg-info-50', iconColor: 'text-info-700' },
          { label: 'Conformidade', value: '94%', sub: 'Score de conformidade', Icon: Shield, iconBg: 'bg-success-50', iconColor: 'text-success-700' },
          { label: 'Usuários Ativos', value: '23', sub: 'Com ações no período', Icon: User, iconBg: 'bg-warning-50', iconColor: 'text-warning-700' },
          { label: 'Alertas Pendentes', value: '7', sub: 'Requerem revisão', Icon: Clock, iconBg: 'bg-error-50', iconColor: 'text-error-700' },
        ] as const).map(c => (
          <div key={c.label} className="rounded-xl border border-japhub-gray-medium/15 bg-white p-3.5 flex items-center gap-3">
            <div className={clsx('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg', c.iconBg)}><c.Icon className={clsx('w-4 h-4', c.iconColor)} strokeWidth={1.5} /></div>
            <div className="min-w-0">
              <p className="text-lg font-semibold tabular-nums text-japhub-black leading-tight">{c.value}</p>
              <p className="text-xs text-japhub-gray-medium">{c.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-4">
          <h3 className="text-sm font-semibold text-japhub-black mb-3">Operações por Tipo</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={auditChartData} cx="50%" cy="50%" labelLine label={({ name, value }) => `${name} (${value})`} outerRadius={80} innerRadius={45} dataKey="value">
                {auditChartData.map((entry, index) => <Cell key={`ac-${index}`} fill={entry.color} />)}
              </Pie>
              <Tooltip formatter={(v: number) => `${v} operações`} />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-4">
          <h3 className="text-sm font-semibold text-japhub-black mb-3">Volume Mensal</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={volumeMensalData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
              <XAxis dataKey="mes" tick={{ fontSize: 11, fill: '#6b7280' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#6b7280' }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(v: number) => `${v} operações`} />
              <Bar dataKey="operacoes" fill="#18181B" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Audit Trail Table */}
      <div className="bg-white rounded-xl border border-japhub-gray-medium/15 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-japhub-gray-medium/15 flex items-center justify-between">
          <h3 className="text-sm font-bold text-japhub-black">Trilha de Auditoria</h3>
          <button type="button" onClick={handleExportAudit} className="h-8 inline-flex items-center gap-1.5 px-3 text-xs font-medium rounded-lg border border-japhub-gray-medium/15 hover:bg-japhub-gray-light transition-colors"><Download className="w-3.5 h-3.5" />CSV</button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px] text-left">
            <thead>
              <tr className="border-b border-zinc-300 bg-zinc-200/80">
                <th className="px-4 py-2.5 text-xs font-bold text-zinc-600 uppercase tracking-wider">Usuário</th>
                <th className="px-4 py-2.5 text-xs font-bold text-zinc-600 uppercase tracking-wider">Ação</th>
                <th className="px-4 py-2.5 text-xs font-bold text-zinc-600 uppercase tracking-wider">Recurso</th>
                <th className="px-4 py-2.5 text-xs font-bold text-zinc-600 uppercase tracking-wider">Detalhes</th>
                <th className="px-4 py-2.5 text-xs font-bold text-zinc-600 uppercase tracking-wider text-right">Data/Hora</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-japhub-gray-light">
              {filteredAuditLogs.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-sm text-japhub-gray-medium">Nenhum registro encontrado.</td></tr>
              ) : (
                filteredAuditLogs.map(log => (
                  <tr key={log.id} className="hover:bg-japhub-gray-light/50 transition-colors">
                    <td className="px-4 py-2.5 text-sm font-medium text-japhub-black whitespace-nowrap">{log.userName}</td>
                    <td className="px-4 py-2.5">
                      <span className={clsx('inline-flex items-center rounded border px-1.5 py-0.5 text-xs font-semibold', actionBadge(log.action))}>{getActionLabel(log.action)}</span>
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="text-sm text-japhub-black">{log.resourceLabel}</div>
                      <div className="text-xs text-japhub-gray-medium">{getResourceLabel(log.resourceType)}</div>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-japhub-gray-medium max-w-[250px] truncate">{JSON.stringify(log.details) !== '{}' ? Object.entries(log.details).map(([k, v]) => `${k}: ${v}`).join(', ') : '—'}</td>
                    <td className="px-4 py-2.5 text-xs text-japhub-gray-medium text-right whitespace-nowrap">{fmtRelative(log.timestamp)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const content = (
    <>
      {/* RELATÓRIOS */}
      {activeSection === 'relatorios' && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-6">
            <h3 className="text-base font-bold text-japhub-black mb-4">Filtros</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div><label className="block text-sm font-medium text-japhub-gray-medium mb-2">Período</label><select value={filterPeriodo} onChange={e => setFilterPeriodo(e.target.value)} className={INPUT_CLS}><option>Últimos 7 dias</option><option>Últimos 30 dias</option><option>Últimos 90 dias</option><option>Este mês</option><option>Mês anterior</option></select></div>
              <div><label className="block text-sm font-medium text-japhub-gray-medium mb-2">Unidade</label><select value={filterUnidade} onChange={e => setFilterUnidade(e.target.value)} className={INPUT_CLS}><option>Todas as unidades</option><option>Manaus - AM</option><option>São Paulo - SP</option><option>Rio de Janeiro - RJ</option><option>Belém - PA</option></select></div>
              <div><label className="block text-sm font-medium text-japhub-gray-medium mb-2">Carteira</label><select value={filterCarteira} onChange={e => setFilterCarteira(e.target.value)} className={INPUT_CLS}><option>Todas as carteiras</option><option>Varejo</option><option>Atacado</option><option>Moda</option><option>Indústria</option></select></div>
              <div><label className="block text-sm font-medium text-japhub-gray-medium mb-2">Status</label><select value={filterStatusRel} onChange={e => setFilterStatusRel(e.target.value)} className={INPUT_CLS}><option>Todos os status</option><option>A vencer</option><option>Vencido</option><option>Em cobrança</option><option>Pago</option></select></div>
            </div>
            <div className="mt-4 flex gap-2">
              <button type="button" className="px-4 py-2 h-9 bg-japhub-gray-dark text-white text-sm font-medium rounded-lg hover:bg-japhub-black flex items-center gap-1.5"><Filter className="w-3.5 h-3.5" />Aplicar</button>
              <button type="button" onClick={() => { setFilterPeriodo('Últimos 30 dias'); setFilterUnidade('Todas as unidades'); setFilterCarteira('Todas as carteiras'); setFilterStatusRel('Todos os status'); }} className="px-4 py-2 h-9 text-sm font-medium text-japhub-gray-medium border border-japhub-gray-light rounded-lg hover:bg-japhub-gray-light">Limpar</button>
            </div>
          </div>

          {selectedReport && (
            <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-japhub-black">{reportTypes.find(r => r.id === selectedReport)?.label ?? 'Relatório'}</h3>
                <button type="button" onClick={() => {
                  const label = reportTypes.find(r => r.id === selectedReport)?.label ?? 'Relatório';
                  const rows = [['Métrica', 'Valor'], ['Valor Recuperado', 'R$ 3.341.000'], ['Taxa de Recuperação', '68,5%'], ['Títulos em Aberto', '1.847'], ['Prazo Médio (dias)', '32']];
                  const csv = rows.map(r => r.join(';')).join('\n');
                  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url; a.download = `relatorio-${label.toLowerCase()}-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
                  URL.revokeObjectURL(url);
                }} className="h-8 inline-flex items-center gap-1.5 px-3 text-xs font-medium rounded-lg border border-japhub-gray-medium/15 hover:bg-japhub-gray-light"><Download className="w-3.5 h-3.5" />Exportar</button>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
                <div><p className="text-xs text-japhub-gray-medium mb-2">Recuperação Mensal (R$)</p><ResponsiveContainer width="100%" height={180}><LineChart data={recuperacaoMensalData}><CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" /><XAxis dataKey="mes" style={{ fontSize: '11px' }} /><YAxis style={{ fontSize: '11px' }} tickFormatter={(v: number) => `${(v / 1000).toFixed(0)}k`} /><Tooltip formatter={(v: number) => `R$ ${v.toLocaleString('pt-BR')}`} /><Line type="monotone" dataKey="valor" stroke="#18181B" strokeWidth={2} dot={{ r: 3 }} /></LineChart></ResponsiveContainer></div>
                <div><p className="text-xs text-japhub-gray-medium mb-2">Composição de Despesas</p><ResponsiveContainer width="100%" height={180}><PieChart><Pie data={despesasData} cx="50%" cy="50%" labelLine={false} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} outerRadius={70} dataKey="value">{despesasData.map((entry, index) => <Cell key={`d-${index}`} fill={entry.color} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer></div>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[['Valor Recuperado', 'R$ 3.341.000'], ['Taxa de Recuperação', '68,5%'], ['Títulos em Aberto', '1.847'], ['Prazo Médio', '32d']].map(([l, v]) => (
                  <div key={l} className="bg-japhub-gray-light/50 rounded-lg p-3 border border-japhub-gray-medium/15"><p className="text-xs text-japhub-gray-medium">{l}</p><p className="text-lg font-bold text-japhub-black">{v}</p></div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* CADASTROS */}
      {activeSection === 'cadastros' && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-6">
            <h2 className="text-base font-bold text-japhub-black mb-4">Cadastros</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {([
                { icon: Briefcase,  label: 'Carteiras' },
                { icon: User,       label: 'Usuários' },
                { icon: Shield,     label: 'Perfis' },
                { icon: FileText,   label: 'Tipos de título' },
                { icon: DollarSign, label: 'Tipos de recebível' },
                { icon: X,          label: 'Motivos de baixa' },
              ] as const).map((item) => {
                const Icon = item.icon;
                return (
                  <button key={item.label} type="button" className="p-5 bg-white border border-japhub-gray-medium/15 hover:bg-japhub-gray-light rounded-lg transition-colors text-left group">
                    <div className="flex items-center justify-between mb-2"><Icon className="w-6 h-6 text-japhub-gray-dark" /><ChevronRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity text-japhub-gray-medium" /></div>
                    <h3 className="text-sm font-bold text-japhub-black">{item.label}</h3>
                  </button>
                );
              })}
              <button type="button" className="p-5 bg-white border border-japhub-gray-medium/15 hover:bg-japhub-gray-light rounded-lg transition-colors text-left group col-span-1 sm:col-span-2 lg:col-span-3">
                <div className="flex items-center justify-between mb-2"><MessageSquare className="w-6 h-6 text-japhub-gray-dark" /><ChevronRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity text-japhub-gray-medium" /></div>
                <h3 className="text-sm font-bold text-japhub-black">Scripts</h3>
                <p className="text-xs text-japhub-gray-medium mt-0.5">Modelos de mensagens para cobrança</p>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AUDITORIA */}
      {activeSection === 'auditoria' && auditoriaSection}
    </>
  );

  if (embedded) return content;

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          searchPlaceholder="Buscar auditoria..."
          searchValue={search}
          onSearchChange={setSearch}
          filters={[
            { id: 'relatorios', label: 'Relatórios', icon: FileText },
            { id: 'cadastros', label: 'Cadastros', icon: Briefcase },
            { id: 'auditoria', label: 'Auditoria', icon: Search },
          ]}
          activeFilter={activeSection}
          onFilterChange={(id) => {
            setActiveSection(id as 'relatorios' | 'cadastros' | 'auditoria');
            if (id !== 'relatorios') setSelectedReport(null);
          }}
          customActions={reportSubFilters}
        />
      }
    >
      {content}
    </JappayPageScaffold>
  );
});
