import { useState, useMemo } from 'react';
import {
  FileText, TrendingUp, UserCheck, Scale, TrendingDown, Handshake,
  Clock, Briefcase, User, Shield, DollarSign, X, MessageSquare,
  Download, Search, Filter, ChevronRight,
} from 'lucide-react';
import {
  PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar,
} from 'recharts';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import { PageToolbar } from '@japhub/shared';

interface AuditLog {
  id: number;
  usuario: string;
  acao: string;
  titulo: string;
  cliente: string;
  dataHora: string;
  detalhes: string;
}

const reportTypes = [
  { id: 'aging',       label: 'Aging',                   icon: Clock },
  { id: 'performance', label: 'Performance',             icon: UserCheck },
  { id: 'serasa',      label: 'Serasa',                  icon: TrendingDown },
  { id: 'recuperacao', label: 'Recuperação',             icon: TrendingUp },
  { id: 'promessas',   label: 'Promessas',               icon: Handshake },
  { id: 'juridico',    label: 'Jurídico',                icon: Scale },
  { id: 'carteira',    label: 'Análise de Carteira',     icon: Briefcase },
] as const;

const mockAuditLogs: AuditLog[] = [
  { id: 1, usuario: 'Maria Santos',    acao: 'Baixa manual',               titulo: '#4521', cliente: 'Transportadora Norte LTDA',       dataHora: '28/03/2026 14:35', detalhes: 'Baixa manual do título - R$ 15.230,00' },
  { id: 2, usuario: 'João Pereira',    acao: 'Alteração de status',        titulo: '#3897', cliente: 'Distribuidora Amazônia S/A',      dataHora: '28/03/2026 13:22', detalhes: 'Status alterado para Negativado' },
  { id: 3, usuario: 'Ana Costa',       acao: 'Exportação de relatório',    titulo: '—',     cliente: '—',                               dataHora: '28/03/2026 11:15', detalhes: 'Exportação de relatório de aging (PDF)' },
  { id: 4, usuario: 'Carlos Mendes',   acao: 'Envio para Serasa',          titulo: '#2764', cliente: 'Comercial Estrela do Norte LTDA',  dataHora: '28/03/2026 10:48', detalhes: 'Título enviado para negativação - R$ 42.870,00' },
  { id: 5, usuario: 'Fernanda Lopes',  acao: 'Criação de acordo',          titulo: '#5103', cliente: 'Indústria Paraense de Alimentos',  dataHora: '28/03/2026 10:05', detalhes: 'Acordo em 6x de R$ 8.450,00 — total R$ 50.700,00' },
  { id: 6, usuario: 'Roberto Almeida', acao: 'Edição de vencimento',       titulo: '#1938', cliente: 'Redes de Supermercados Manauara', dataHora: '28/03/2026 09:30', detalhes: 'Vencimento alterado de 15/03 para 30/03/2026' },
  { id: 7, usuario: 'Patrícia Souza',  acao: 'Cadastro de título',         titulo: '#6042', cliente: 'Grupo Bemol Ltda',                 dataHora: '28/03/2026 09:12', detalhes: 'Novo título cadastrado - R$ 27.350,00' },
  { id: 8, usuario: 'Thiago Barbosa',  acao: 'Baixa por devolução',        titulo: '#4890', cliente: 'Madeireira Tapajós EIRELI',        dataHora: '27/03/2026 17:40', detalhes: 'Baixa por devolução de mercadoria - R$ 9.180,00' },
  { id: 9, usuario: 'Maria Santos',    acao: 'Marcação como incobrável',   titulo: '#3215', cliente: 'Eletrônicos Solimões ME',          dataHora: '27/03/2026 16:55', detalhes: 'Sem bens penhoráveis — R$ 18.640,00' },
  { id: 10, usuario: 'João Pereira',   acao: 'Reversão de negativação',    titulo: '#2764', cliente: 'Comercial Estrela do Norte LTDA',  dataHora: '27/03/2026 15:20', detalhes: 'Cliente regularizou débito — retirada do Serasa' },
];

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

export function AuditoriaPanel() {
  const [activeSection, setActiveSection] = useState<'relatorios' | 'cadastros' | 'auditoria'>('relatorios');
  const [selectedReport, setSelectedReport] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filterPeriodo, setFilterPeriodo] = useState('Últimos 30 dias');
  const [filterUnidade, setFilterUnidade] = useState('Todas as unidades');
  const [filterCarteira, setFilterCarteira] = useState('Todas as carteiras');
  const [filterStatusRel, setFilterStatusRel] = useState('Todos os status');

  const filteredAuditLogs = useMemo(() => {
    if (!search.trim()) return mockAuditLogs;
    const term = search.toLowerCase();
    return mockAuditLogs.filter(log =>
      log.usuario.toLowerCase().includes(term) ||
      log.acao.toLowerCase().includes(term) ||
      log.titulo.toLowerCase().includes(term) ||
      log.cliente.toLowerCase().includes(term) ||
      log.detalhes.toLowerCase().includes(term)
    );
  }, [search]);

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
            className={`flex-shrink-0 h-8 inline-flex items-center gap-1.5 px-2.5 whitespace-nowrap rounded-md transition-all duration-200 text-xs font-medium active:scale-[0.98] outline-none ${
              isActive
                ? 'bg-zinc-700 text-white'
                : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200/70'
            }`}
          >
            <Icon className={`w-3.5 h-3.5 flex-shrink-0 ${isActive ? 'text-white' : 'text-zinc-500'}`} />
            <span>{r.label}</span>
          </button>
        );
      })}
    </div>
  ) : null;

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
      {/* RELATÓRIOS */}
      {activeSection === 'relatorios' && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-6">
            <h3 className="text-base font-bold text-japhub-black mb-4">Filtros</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-japhub-gray-medium mb-2">Período</label>
                <select
                  value={filterPeriodo}
                  onChange={e => setFilterPeriodo(e.target.value)}
                  className="w-full h-9 px-3 bg-white border border-japhub-gray-medium/20 rounded-lg text-sm text-japhub-gray-dark focus:outline-none focus:ring-1 focus:ring-japhub-gray-dark/15"
                >
                  <option>Últimos 7 dias</option>
                  <option>Últimos 30 dias</option>
                  <option>Últimos 90 dias</option>
                  <option>Este mês</option>
                  <option>Mês anterior</option>
                  <option>Personalizado</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-japhub-gray-medium mb-2">Unidade</label>
                <select
                  value={filterUnidade}
                  onChange={e => setFilterUnidade(e.target.value)}
                  className="w-full h-9 px-3 bg-white border border-japhub-gray-medium/20 rounded-lg text-sm text-japhub-gray-dark focus:outline-none focus:ring-1 focus:ring-japhub-gray-dark/15"
                >
                  <option>Todas as unidades</option>
                  <option>Manaus - AM</option>
                  <option>São Paulo - SP</option>
                  <option>Rio de Janeiro - RJ</option>
                  <option>Belém - PA</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-japhub-gray-medium mb-2">Carteira</label>
                <select
                  value={filterCarteira}
                  onChange={e => setFilterCarteira(e.target.value)}
                  className="w-full h-9 px-3 bg-white border border-japhub-gray-medium/20 rounded-lg text-sm text-japhub-gray-dark focus:outline-none focus:ring-1 focus:ring-japhub-gray-dark/15"
                >
                  <option>Todas as carteiras</option>
                  <option>Varejo</option>
                  <option>Atacado</option>
                  <option>Moda</option>
                  <option>Indústria</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-japhub-gray-medium mb-2">Status</label>
                <select
                  value={filterStatusRel}
                  onChange={e => setFilterStatusRel(e.target.value)}
                  className="w-full h-9 px-3 bg-white border border-japhub-gray-medium/20 rounded-lg text-sm text-japhub-gray-dark focus:outline-none focus:ring-1 focus:ring-japhub-gray-dark/15"
                >
                  <option>Todos os status</option>
                  <option>A vencer</option>
                  <option>Vencido</option>
                  <option>Em cobrança</option>
                  <option>Pago</option>
                </select>
              </div>
            </div>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => alert(`Filtros aplicados:\nPeríodo: ${filterPeriodo}\nUnidade: ${filterUnidade}\nCarteira: ${filterCarteira}\nStatus: ${filterStatusRel}`)}
                className="flex-1 px-6 py-2.5 h-9 bg-japhub-gray-dark hover:bg-japhub-black text-white text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                <Filter className="w-4 h-4" />
                Aplicar Filtros
              </button>
              <button
                type="button"
                onClick={() => { setFilterPeriodo('Últimos 30 dias'); setFilterUnidade('Todas as unidades'); setFilterCarteira('Todas as carteiras'); setFilterStatusRel('Todos os status'); }}
                className="px-6 py-2.5 h-9 bg-transparent border border-japhub-gray-medium/15 hover:bg-japhub-gray-light text-japhub-black text-sm font-medium rounded-lg transition-colors"
              >
                Limpar
              </button>
            </div>
          </div>

          {selectedReport && (
            <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-base font-bold text-japhub-black">
                  {reportTypes.find(r => r.id === selectedReport)?.label ?? 'Relatório'}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    const label = reportTypes.find(r => r.id === selectedReport)?.label ?? 'Relatório';
                    const rows = [
                      ['Métrica', 'Valor'],
                      ['Valor Recuperado', 'R$ 3.341.000'],
                      ['Taxa de Recuperação', '68,5%'],
                      ['Títulos em Aberto', '1.847'],
                      ['Prazo Médio (dias)', '32'],
                    ];
                    const csv = rows.map(r => r.join(';')).join('\n');
                    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `relatorio-${label.toLowerCase()}-${new Date().toISOString().slice(0, 10)}.csv`;
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                  className="px-4 py-2 h-9 bg-japhub-gray-dark text-white rounded-lg text-sm font-semibold hover:bg-japhub-black transition-colors flex items-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  Exportar PDF
                </button>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                <div>
                  <p className="text-sm text-japhub-gray-medium mb-3">Recuperação Mensal (R$)</p>
                  <ResponsiveContainer width="100%" height={200}>
                    <LineChart data={recuperacaoMensalData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                      <XAxis dataKey="mes" stroke="#6B7280" style={{ fontSize: '11px' }} />
                      <YAxis stroke="#6B7280" style={{ fontSize: '11px' }} tickFormatter={(v: number) => `${(v / 1000).toFixed(0)}k`} />
                      <Tooltip formatter={(v: number) => `R$ ${v.toLocaleString('pt-BR')}`} />
                      <Line type="monotone" dataKey="valor" stroke="#18181B" strokeWidth={2} dot={{ r: 3 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <div>
                  <p className="text-sm text-japhub-gray-medium mb-3">Composição de Despesas</p>
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie
                        data={despesasData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        dataKey="value"
                      >
                        {despesasData.map((entry, index) => (
                          <Cell key={`despesas-cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-japhub-gray-light rounded-lg p-4 border border-japhub-gray-medium/15">
                  <p className="text-sm text-japhub-gray-medium mb-1">Valor Recuperado</p>
                  <p className="text-xl font-bold text-japhub-black">R$ 3.341.000</p>
                </div>
                <div className="bg-japhub-gray-light rounded-lg p-4 border border-japhub-gray-medium/15">
                  <p className="text-sm text-japhub-gray-medium mb-1">Taxa de Recuperação</p>
                  <p className="text-xl font-bold text-japhub-black">68,5%</p>
                </div>
                <div className="bg-japhub-gray-light rounded-lg p-4 border border-japhub-gray-medium/15">
                  <p className="text-sm text-japhub-gray-medium mb-1">Títulos em Aberto</p>
                  <p className="text-xl font-bold text-japhub-black">1.847</p>
                </div>
                <div className="bg-japhub-gray-light rounded-lg p-4 border border-japhub-gray-medium/15">
                  <p className="text-sm text-japhub-gray-medium mb-1">Prazo Médio (dias)</p>
                  <p className="text-xl font-bold text-japhub-black">32</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* CADASTROS */}
      {activeSection === 'cadastros' && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-6">
            <h2 className="text-xl font-bold text-japhub-black mb-6">Cadastros</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {([
                { icon: Briefcase,    label: 'Carteiras' },
                { icon: User,         label: 'Usuários' },
                { icon: Shield,       label: 'Perfis' },
                { icon: FileText,     label: 'Tipos de título' },
                { icon: DollarSign,   label: 'Tipos de recebível' },
                { icon: X,            label: 'Motivos de baixa' },
              ] as const).map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => alert(`Cadastro de ${item.label} em desenvolvimento.`)}
                    className="p-6 bg-white border border-japhub-gray-medium/15 hover:bg-japhub-gray-light text-japhub-gray-dark rounded-lg transition-colors text-left group"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <Icon className="w-8 h-8" />
                      <ChevronRight className="w-5 h-5 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                    <h3 className="text-base font-bold">{item.label}</h3>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => alert('Gestão de scripts em desenvolvimento.')}
                className="p-6 bg-white border border-japhub-gray-medium/15 hover:bg-japhub-gray-light text-japhub-gray-dark rounded-lg transition-colors text-left group col-span-1 sm:col-span-2 lg:col-span-3"
              >
                <div className="flex items-center justify-between mb-3">
                  <MessageSquare className="w-8 h-8" />
                  <ChevronRight className="w-5 h-5 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                <h3 className="text-base font-bold">Scripts</h3>
                <p className="text-sm text-japhub-gray-medium/60 mt-1">Modelos de mensagens para cobrança</p>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AUDITORIA */}
      {activeSection === 'auditoria' && (
        <div className="space-y-6">
          {/* KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-5 hover:border-japhub-gray-medium/30 transition-all duration-200">
              <p className="text-sm text-japhub-gray-medium mb-1">Operações Auditadas</p>
              <p className="text-2xl font-bold text-japhub-black">1.247</p>
              <p className="text-xs text-japhub-gray-medium mt-1">Últimos 30 dias</p>
            </div>
            <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-5 hover:border-japhub-gray-medium/30 transition-all duration-200">
              <p className="text-sm text-japhub-gray-medium mb-1">Conformidade</p>
              <p className="text-2xl font-bold text-japhub-black">94%</p>
              <p className="text-xs text-japhub-gray-medium mt-1">Score de conformidade</p>
            </div>
            <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-5 hover:border-japhub-gray-medium/30 transition-all duration-200">
              <p className="text-sm text-japhub-gray-medium mb-1">Usuários Ativos</p>
              <p className="text-2xl font-bold text-japhub-black">23</p>
              <p className="text-xs text-japhub-gray-medium mt-1">Com ações no período</p>
            </div>
            <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-5 hover:border-japhub-gray-medium/30 transition-all duration-200">
              <p className="text-sm text-japhub-gray-medium mb-1">Alertas Pendentes</p>
              <p className="text-2xl font-bold text-japhub-black">7</p>
              <p className="text-xs text-japhub-gray-medium mt-1">Requerem revisão</p>
            </div>
          </div>

          {/* Gráficos */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-6">
              <h3 className="text-base font-bold text-japhub-black mb-4">Operações por Tipo</h3>
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={auditChartData}
                    cx="50%"
                    cy="50%"
                    labelLine
                    label={({ name, value }) => `${name} (${value})`}
                    outerRadius={95}
                    innerRadius={55}
                    dataKey="value"
                  >
                    {auditChartData.map((entry, index) => (
                      <Cell key={`audit-chart-cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: number) => `${v} operações`} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-6">
              <h3 className="text-base font-bold text-japhub-black mb-4">Volume Mensal de Operações</h3>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={volumeMensalData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis dataKey="mes" stroke="#6B7280" style={{ fontSize: '11px' }} />
                  <YAxis stroke="#6B7280" style={{ fontSize: '11px' }} />
                  <Tooltip formatter={(v: number) => `${v} operações`} />
                  <Bar dataKey="operacoes" fill="#18181B" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Trilha de Auditoria */}
          <div className="bg-white rounded-xl border border-japhub-gray-medium/15 overflow-hidden">
            <div className="px-6 py-4 border-b border-japhub-gray-medium/15 flex items-center justify-between">
              <h2 className="text-xl font-bold text-japhub-black">Trilha de Auditoria</h2>
              <button
                type="button"
                onClick={() => {
                  const rows = [
                    ['ID', 'Usuário', 'Ação', 'Título', 'Cliente', 'Data/Hora', 'Detalhes'],
                    ...filteredAuditLogs.map(l => [String(l.id), l.usuario, l.acao, l.titulo, l.cliente, l.dataHora, l.detalhes]),
                  ];
                  const csv = rows.map(r => r.join(';')).join('\n');
                  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `auditoria-${new Date().toISOString().slice(0, 10)}.csv`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="flex-shrink-0 h-10 inline-flex items-center gap-2 px-3 whitespace-nowrap rounded-lg bg-white border border-japhub-gray-medium/20 text-japhub-gray-dark hover:bg-japhub-gray-light/50 text-sm font-medium transition-colors"
              >
                <Download className="w-4 h-4" />
                Exportar
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-japhub-gray-light border-b border-japhub-gray-medium/15">
                  <tr>
                    <th className="px-6 py-3 text-left text-sm font-medium text-japhub-gray-medium uppercase tracking-wide">ID</th>
                    <th className="px-6 py-3 text-left text-sm font-medium text-japhub-gray-medium uppercase tracking-wide">Usuário</th>
                    <th className="px-6 py-3 text-left text-sm font-medium text-japhub-gray-medium uppercase tracking-wide">Ação</th>
                    <th className="px-6 py-3 text-left text-sm font-medium text-japhub-gray-medium uppercase tracking-wide">Título</th>
                    <th className="px-6 py-3 text-left text-sm font-medium text-japhub-gray-medium uppercase tracking-wide">Cliente</th>
                    <th className="px-6 py-3 text-left text-sm font-medium text-japhub-gray-medium uppercase tracking-wide">Data/Hora</th>
                    <th className="px-6 py-3 text-left text-sm font-medium text-japhub-gray-medium uppercase tracking-wide">Detalhes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EFEE] bg-white">
                  {filteredAuditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-japhub-gray-light transition-colors">
                      <td className="px-6 py-4 text-sm text-japhub-gray-medium max-w-[100px] truncate">#{log.id}</td>
                      <td className="px-6 py-4 text-sm font-semibold text-japhub-black max-w-[180px] truncate">{log.usuario}</td>
                      <td className="px-6 py-4 text-sm text-japhub-gray-medium max-w-[180px] truncate">{log.acao}</td>
                      <td className="px-6 py-4 text-sm font-sans tabular-nums text-japhub-gray-medium max-w-[100px] truncate">{log.titulo}</td>
                      <td className="px-6 py-4 text-sm text-japhub-gray-medium max-w-[180px] truncate">{log.cliente}</td>
                      <td className="px-6 py-4 text-sm text-japhub-gray-medium">{log.dataHora}</td>
                      <td className="px-6 py-4 text-sm text-japhub-gray-medium max-w-[200px] truncate">{log.detalhes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </JappayPageScaffold>
  );
}
