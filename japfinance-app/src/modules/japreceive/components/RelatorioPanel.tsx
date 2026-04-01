import { useMemo, useState, useImperativeHandle, forwardRef, type Ref } from 'react';
import {
  Filter,
  Download,
  Table,
  BarChart3,
  DollarSign,
  Hourglass,
  AlertTriangle,
  CheckCircle,
  FileText,
  Calendar,
  Eye,
  Clock,
  TrendingUp,
  Users,
  RotateCcw,
  Target,
  StickyNote,
  FileSpreadsheet,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  X,
} from 'lucide-react';
import clsx from 'clsx';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Cell, PieChart, Pie, Legend } from 'recharts';
import { PageToolbar, DesignTokens } from '@japhub/shared';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import { jappayToolbarIconClass } from '../../jappay/jappayUi';

interface RelatorioPanelProps {
  onBack: () => void;
  /** 'admin' = relatórios de cobrança (tabela/gráfico). 'user' = gerar e histórico de relatórios por módulo. */
  variant?: 'admin' | 'user';
  /** Variante user: oculta seta ao lado do título (voltar pelo link superior). */
  hideInlineBack?: boolean;
  embedded?: boolean;
  parentSearch?: string;
  parentViewMode?: 'table' | 'chart';
}

// ---- Tipos e dados para a variante USER (Relatórios do usuário/cobrador) ----
type TipoFiltroUser = 'mensal' | 'periodo' | 'data';
type ModuloSelecionadoUser = 'todos' | 'fila' | 'revisita' | 'metas' | 'notas' | 'desempenho';

interface RelatorioUser {
  id: number;
  titulo: string;
  modulo: string;
  periodo: string;
  dataGeracao: string;
  formato: 'PDF' | 'Excel' | 'CSV';
  tamanho: string;
  cor: 'gray' | 'green' | 'purple' | 'blue' | 'yellow' | 'orange';
}

const MODULOS_USER = [
  { id: 'todos' as const, nome: 'Todos os Módulos', icone: FileText, cor: 'gray' as const },
  { id: 'fila' as const, nome: 'Fila do Cobrador', icone: Users, cor: 'green' as const },
  { id: 'revisita' as const, nome: 'Revisita', icone: RotateCcw, cor: 'purple' as const },
  { id: 'metas' as const, nome: 'Metas', icone: Target, cor: 'blue' as const },
  { id: 'notas' as const, nome: 'Notas', icone: StickyNote, cor: 'yellow' as const },
  { id: 'desempenho' as const, nome: 'Desempenho Geral', icone: TrendingUp, cor: 'orange' as const },
];

function getCorClasseUser(cor: RelatorioUser['cor'], tipo: 'bg' | 'text' | 'border' | 'borderCard' | 'bgCard' | 'fromGradient'): string {
  const grayscale: Record<string, string> = {
    bg: 'bg-japhub-gray-medium',
    text: 'text-japhub-gray-medium',
    border: 'border-japhub-gray-medium/15',
    borderCard: 'border-japhub-gray-medium/15',
    bgCard: 'bg-white',
    fromGradient: 'bg-white',
  };
  return grayscale[tipo] || grayscale.bg;
}

interface ReportRow {
  id: number;
  estab: string;
  usuario: string;
  cliente: string;
  pessoa: string;
  tpDocumento: string;
  nDocumento: string;
  situacao: 'Pendente' | 'Vencido' | 'Pago';
  emissao: string;
  vencimento: string;
  diasVencidos: number;
  vendedor: string;
  saldo: number;
}

const EMPTY_REPORT_DATA: ReportRow[] = [
  { id: 1, estab: 'Matriz', usuario: 'João Silva', cliente: 'Bemol Comércio LTDA', pessoa: 'Jurídica', tpDocumento: 'DUP', nDocumento: '3341/1', situacao: 'Pendente', emissao: '15/01/2026', vencimento: '15/02/2026', diasVencidos: 44, vendedor: 'Carlos Mendes', saldo: 45000 },
  { id: 2, estab: 'Loja 01', usuario: 'Maria Santos', cliente: 'Magazine Luiza S/A', pessoa: 'Jurídica', tpDocumento: 'DUP SEMREG', nDocumento: '4512/2', situacao: 'Vencido', emissao: '10/12/2025', vencimento: '10/01/2026', diasVencidos: 80, vendedor: 'Ana Paula', saldo: 6575 },
  { id: 3, estab: 'Filial 03', usuario: 'Carlos Mendes', cliente: 'Carrefour Comércio LTDA', pessoa: 'Jurídica', tpDocumento: 'DUP', nDocumento: '8821/1', situacao: 'Pendente', emissao: '20/02/2026', vencimento: '20/03/2026', diasVencidos: 11, vendedor: 'Roberto Lima', saldo: 25000 },
  { id: 4, estab: 'CD Central', usuario: 'Ana Silva', cliente: 'Ambev S/A', pessoa: 'Jurídica', tpDocumento: 'NP', nDocumento: '1145/1', situacao: 'Pago', emissao: '01/01/2026', vencimento: '01/02/2026', diasVencidos: 0, vendedor: 'Paulo Souza', saldo: 0 },
  { id: 5, estab: 'Matriz', usuario: 'Paulo Santos', cliente: 'Riachuelo S/A', pessoa: 'Jurídica', tpDocumento: 'DUP', nDocumento: '7723/3', situacao: 'Pago', emissao: '05/01/2026', vencimento: '05/02/2026', diasVencidos: 0, vendedor: 'Carlos Mendes', saldo: 0 },
  { id: 6, estab: 'Loja 01', usuario: 'João Silva', cliente: 'Lojas Americanas S/A', pessoa: 'Jurídica', tpDocumento: 'DUP', nDocumento: '9910/1', situacao: 'Vencido', emissao: '01/11/2025', vencimento: '01/12/2025', diasVencidos: 120, vendedor: 'Ana Paula', saldo: 18200 },
  { id: 7, estab: 'Filial 03', usuario: 'Maria Santos', cliente: 'Casas Bahia S/A', pessoa: 'Jurídica', tpDocumento: 'NP', nDocumento: '5567/2', situacao: 'Pendente', emissao: '28/02/2026', vencimento: '30/03/2026', diasVencidos: 1, vendedor: 'Roberto Lima', saldo: 12800 },
];

const EMPTY_CHART_DATA: { name: string; saldo: number }[] = [
  { name: 'Jan', saldo: 125000 },
  { name: 'Fev', saldo: 98000 },
  { name: 'Mar', saldo: 142000 },
  { name: 'Abr', saldo: 110000 },
  { name: 'Mai', saldo: 135000 },
  { name: 'Jun', saldo: 158000 },
  { name: 'Jul', saldo: 89000 },
  { name: 'Ago', saldo: 172000 },
  { name: 'Set', saldo: 145000 },
  { name: 'Out', saldo: 163000 },
  { name: 'Nov', saldo: 118000 },
  { name: 'Dez', saldo: 195000 },
];

function formatSaldo(value: number): string {
  if (value === 0) return '-';
  return `R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

const EMPTY_HISTORICO_USER: RelatorioUser[] = [];

export interface RelatorioRef {
  viewMode: 'table' | 'chart';
  setViewMode: (m: 'table' | 'chart') => void;
  showFilters: boolean;
  toggleFilters: () => void;
  activeFiltersCount: number;
  handleExport: () => void;
}

export const RelatorioPanel = forwardRef(function RelatorioPanel(
  { onBack, variant = 'admin', hideInlineBack = false, embedded = false, parentSearch, parentViewMode }: RelatorioPanelProps,
  ref: Ref<RelatorioRef>,
) {
  const [internalViewMode, setInternalViewMode] = useState<'table' | 'chart'>('table');
  const viewMode = embedded && parentViewMode ? parentViewMode : internalViewMode;
  const setViewMode = setInternalViewMode;
  const [showFilters, setShowFilters] = useState(false);
  const [periodo, setPeriodo] = useState('2024');
  const [cliente, setCliente] = useState('Todos');
  const [filial, setFilial] = useState('Todos');
  const [empresa, setEmpresa] = useState('Todos');
  const [agruparPor, setAgruparPor] = useState('Usuario');

  // Estado da variante USER
  const [tipoFiltroUser, setTipoFiltroUser] = useState<TipoFiltroUser>('mensal');
  const [moduloSelecionadoUser, setModuloSelecionadoUser] = useState<ModuloSelecionadoUser>('todos');
  const [mesSelecionadoUser, setMesSelecionadoUser] = useState('2026-01');
  const [dataInicioUser, setDataInicioUser] = useState('');
  const [dataFimUser, setDataFimUser] = useState('');
  const [dataEspecificaUser, setDataEspecificaUser] = useState('');
  const [showPreviewUser, setShowPreviewUser] = useState(false);
  const [relatorioPreviewUser, setRelatorioPreviewUser] = useState<RelatorioUser | null>(null);
  const [historicoUser, setHistoricoUser] = useState<RelatorioUser[]>(EMPTY_HISTORICO_USER);
  const [reportData] = useState<ReportRow[]>(EMPTY_REPORT_DATA);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'Pendente' | 'Vencido' | 'Pago'>('all');
  const [selectedRow, setSelectedRow] = useState<ReportRow | null>(null);

  const effectiveSearch = embedded ? (parentSearch ?? '') : search;

  const searchFilteredData = useMemo(() => {
    if (!effectiveSearch.trim()) return reportData;
    const term = effectiveSearch.toLowerCase();
    return reportData.filter(
      (row) =>
        row.cliente.toLowerCase().includes(term) ||
        row.usuario.toLowerCase().includes(term) ||
        row.vendedor.toLowerCase().includes(term) ||
        row.estab.toLowerCase().includes(term) ||
        row.nDocumento.toLowerCase().includes(term) ||
        row.situacao.toLowerCase().includes(term)
    );
  }, [reportData, effectiveSearch]);

  const pendentes = searchFilteredData.filter((r) => r.situacao === 'Pendente').length;
  const vencidos = searchFilteredData.filter((r) => r.situacao === 'Vencido').length;
  const pagos = searchFilteredData.filter((r) => r.situacao === 'Pago').length;
  const saldoTotal = searchFilteredData.reduce((acc, r) => acc + r.saldo, 0);
  const chartDataByMonth = useMemo(() => {
    const base = EMPTY_CHART_DATA.map((d) => {
      const pendente = Math.round(d.saldo * 0.4);
      const vencido = Math.round(d.saldo * 0.25);
      const pago = d.saldo - pendente - vencido;
      return { name: d.name, pendente, vencido, pago, total: d.saldo };
    });
    if (statusFilter === 'all') return base;
    return base.map(d => ({
      ...d,
      pendente: statusFilter === 'Pendente' ? d.pendente : 0,
      vencido: statusFilter === 'Vencido' ? d.vencido : 0,
      pago: statusFilter === 'Pago' ? d.pago : 0,
      total: statusFilter === 'Pendente' ? d.pendente : statusFilter === 'Vencido' ? d.vencido : d.pago,
    }));
  }, [statusFilter]);

  const pieData = useMemo(() => {
    const data = [
      { name: 'Pendentes', value: searchFilteredData.filter(r => r.situacao === 'Pendente').reduce((s, r) => s + r.saldo, 0), fill: '#D97706' },
      { name: 'Vencidos', value: searchFilteredData.filter(r => r.situacao === 'Vencido').reduce((s, r) => s + r.saldo, 0), fill: '#DC2626' },
      { name: 'Pagos', value: searchFilteredData.filter(r => r.situacao === 'Pago').reduce((s, r) => s + r.saldo, 0) || 1, fill: '#16A34A' },
    ];
    if (statusFilter !== 'all') {
      return data.filter(d =>
        (statusFilter === 'Pendente' && d.name === 'Pendentes') ||
        (statusFilter === 'Vencido' && d.name === 'Vencidos') ||
        (statusFilter === 'Pago' && d.name === 'Pagos')
      );
    }
    return data;
  }, [searchFilteredData, statusFilter]);

  const filteredReportData = useMemo(() => {
    if (statusFilter === 'all') return searchFilteredData;
    return searchFilteredData.filter((r) => r.situacao === statusFilter);
  }, [searchFilteredData, statusFilter]);

  const handleExport = () => {
    const rows = [
      ['Estab', 'Usuário', 'Cliente', 'Pessoa', 'Tp. Documento', 'N° Documento', 'Situação', 'Emissão', 'Vencimento', 'Dias Vencidos', 'Vendedor', 'Saldo'],
      ...filteredReportData.map(r => [r.estab, r.usuario, r.cliente, r.pessoa, r.tpDocumento, r.nDocumento, r.situacao, r.emissao, r.vencimento, String(r.diasVencidos), r.vendedor, String(r.saldo)]),
    ];
    const csv = rows.map(r => r.join(';')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `relatorio-cobranca-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeFiltersCount = [periodo !== '2024', cliente !== 'Todos', filial !== 'Todos', empresa !== 'Todos'].filter(Boolean).length;

  useImperativeHandle(ref, () => ({
    viewMode,
    setViewMode,
    showFilters,
    toggleFilters: () => setShowFilters((p) => !p),
    activeFiltersCount,
    handleExport,
  }), [viewMode, showFilters, activeFiltersCount]);

  const handleGerarRelatorioUser = () => {
    let periodoStr = '';
    if (tipoFiltroUser === 'mensal') {
      const [ano, mes] = mesSelecionadoUser.split('-');
      const meses = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
      periodoStr = `${meses[parseInt(mes, 10) - 1]} ${ano}`;
    } else if (tipoFiltroUser === 'periodo') {
      periodoStr = `${dataInicioUser} - ${dataFimUser}`;
    } else {
      periodoStr = dataEspecificaUser;
    }
    const modulo = MODULOS_USER.find((m) => m.id === moduloSelecionadoUser);
    const novo: RelatorioUser = {
      id: historicoUser.length + 1,
      titulo: `Relatório de ${modulo?.nome || 'Todos os Módulos'} - ${periodoStr}`,
      modulo: moduloSelecionadoUser,
      periodo: periodoStr,
      dataGeracao: new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
      formato: 'PDF',
      tamanho: '2.1 MB',
      cor: modulo?.cor || 'gray',
    };
    setHistoricoUser([novo, ...historicoUser]);
    setRelatorioPreviewUser(novo);
    setShowPreviewUser(true);
  };

  const handleDownloadUser = (r: RelatorioUser) => {
    const rows = [
      ['Campo', 'Valor'],
      ['Título', r.titulo],
      ['Módulo', r.modulo],
      ['Período', r.periodo],
      ['Data de Geração', r.dataGeracao],
      ['Formato', r.formato],
      ['Tamanho', r.tamanho],
    ];
    const csv = rows.map(row => row.join(';')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `relatorio-${r.modulo}-${r.periodo.replace(/\s/g, '_')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const relatoriosFiltradosUser =
    moduloSelecionadoUser === 'todos'
      ? historicoUser
      : historicoUser.filter((r) => r.modulo === moduloSelecionadoUser);

  const userModuleFilters = MODULOS_USER.map((m) => ({
    id: m.id,
    label: m.nome,
    icon: m.icone,
  }));

  // ---------- Variante USER: tela de Relatórios do usuário/cobrador ----------
  if (variant === 'user') {
    return (
      <JappayPageScaffold
        toolbar={
          <PageToolbar
            filters={userModuleFilters}
            activeFilter={moduloSelecionadoUser}
            onFilterChange={(id) => setModuloSelecionadoUser(id as ModuloSelecionadoUser)}
            searchPlaceholder="Buscar relatórios..."
            searchValue={search}
            onSearchChange={setSearch}
            rightActions={
              <button
                type="button"
                onClick={handleGerarRelatorioUser}
                className="px-4 py-2 h-10 bg-japhub-gray-dark text-white rounded-lg hover:bg-japhub-black flex items-center gap-2 font-semibold transition-colors text-sm"
              >
                <FileText className="w-4 h-4" />
                Gerar Relatório
              </button>
            }
          />
        }
        metrics={
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white rounded-xl border-2 border-japhub-gray-light p-6 duration-200 transition-all">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 bg-japhub-gray-dark rounded-lg flex items-center justify-center">
                <FileText className="w-5 h-5 text-white" />
              </div>
            </div>
            <p className="text-sm text-japhub-gray-medium mb-1">Total de Relatórios</p>
            <p className="text-xl font-bold text-japhub-black">{historicoUser.length}</p>
          </div>
          <div className="bg-white rounded-xl border-2 border-japhub-gray-light p-6 duration-200 transition-all">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 bg-japhub-gray-dark rounded-lg flex items-center justify-center">
                <Download className="w-5 h-5 text-white" />
              </div>
            </div>
            <p className="text-sm text-japhub-gray-medium mb-1">Downloads este Mês</p>
            <p className="text-xl font-bold text-japhub-black">12</p>
          </div>
          <div className="bg-white rounded-xl border-2 border-japhub-gray-light p-6 duration-200 transition-all">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 bg-japhub-gray-dark rounded-lg flex items-center justify-center">
                <Calendar className="w-5 h-5 text-white" />
              </div>
            </div>
            <p className="text-sm text-japhub-gray-medium mb-1">Último Relatório</p>
            <p className="text-xl font-bold text-japhub-black">Hoje</p>
          </div>
          <div className="bg-white rounded-xl border-2 border-japhub-gray-light p-6 duration-200 transition-all">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 bg-japhub-gray-dark rounded-lg flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-white" />
              </div>
            </div>
            <p className="text-sm text-japhub-gray-medium mb-1">Módulos Disponíveis</p>
            <p className="text-xl font-bold text-japhub-black">{MODULOS_USER.length}</p>
          </div>
        </div>
        }
      >
        <div className="bg-japhub-gray-light rounded-xl border-2 border-japhub-gray-medium/15 p-6">
          <h3 className="text-2xl font-semibold text-japhub-black mb-6 flex items-center gap-2">
            <Filter className="w-6 h-6 text-japhub-gray-medium" />
            Gerar Novo Relatório
          </h3>

          <div className="mb-6">
            <label className="block text-sm font-semibold text-japhub-gray-medium mb-3">Selecione o Período</label>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { id: 'mensal' as const, label: 'Por Mês', sub: 'Relatório mensal completo', Icon: Calendar },
                { id: 'periodo' as const, label: 'Por Período', sub: 'Defina data início e fim', Icon: Filter },
                { id: 'data' as const, label: 'Data Específica', sub: 'Relatório de um dia', Icon: Clock },
              ].map(({ id, label, sub, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTipoFiltroUser(id)}
                  className={`p-4 rounded-xl border-2 transition-all text-left flex items-center gap-3 ${
                    tipoFiltroUser === id ? 'border-japhub-gray-medium/30 bg-japhub-gray-light' : 'border-japhub-gray-light bg-white hover:border-japhub-gray-medium'
                  }`}
                >
                  <div className={`w-10 h-10 ${tipoFiltroUser === id ? 'bg-japhub-gray-dark' : 'bg-japhub-gray-light'} rounded-lg flex items-center justify-center shrink-0`}>
                    <Icon className={`w-5 h-5 ${tipoFiltroUser === id ? 'text-white' : 'text-japhub-gray-medium'}`} />
                  </div>
                  <div>
                    <p className={`font-semibold ${tipoFiltroUser === id ? 'text-japhub-black' : 'text-japhub-black'}`}>{label}</p>
                    <p className="text-sm text-japhub-gray-medium">{sub}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="mb-6">
            {tipoFiltroUser === 'mensal' && (
              <div>
                <label className="block text-sm font-medium text-japhub-gray-medium mb-2">Selecione o Mês</label>
                <input
                  type="month"
                  value={mesSelecionadoUser}
                  onChange={(e) => setMesSelecionadoUser(e.target.value)}
                  className="w-full md:w-1/2 px-4 py-3 h-10 border border-japhub-gray-medium/20 rounded-lg focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 text-base"
                />
              </div>
            )}
            {tipoFiltroUser === 'periodo' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-japhub-gray-medium mb-2">Data Início</label>
                  <input
                    type="date"
                    value={dataInicioUser}
                    onChange={(e) => setDataInicioUser(e.target.value)}
                    className="w-full px-4 py-3 h-10 border border-japhub-gray-medium/20 rounded-lg focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-japhub-gray-medium mb-2">Data Fim</label>
                  <input
                    type="date"
                    value={dataFimUser}
                    onChange={(e) => setDataFimUser(e.target.value)}
                    className="w-full px-4 py-3 h-10 border border-japhub-gray-medium/20 rounded-lg focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15"
                  />
                </div>
              </div>
            )}
            {tipoFiltroUser === 'data' && (
              <div>
                <label className="block text-sm font-medium text-japhub-gray-medium mb-2">Selecione a Data</label>
                <input
                  type="date"
                  value={dataEspecificaUser}
                  onChange={(e) => setDataEspecificaUser(e.target.value)}
                  className="w-full md:w-1/2 px-4 py-3 h-10 border border-japhub-gray-medium/20 rounded-lg focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15"
                />
              </div>
            )}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleGerarRelatorioUser}
              className="px-6 py-3 h-10 bg-japhub-gray-dark text-white rounded-lg hover:bg-japhub-black flex items-center gap-2 font-semibold transition-colors text-sm"
            >
              <FileText className="w-5 h-5" />
              Gerar Relatório
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl border-2 border-japhub-gray-light">
          <div className="bg-japhub-gray-light text-japhub-gray-dark p-6 rounded-t-xl flex items-center justify-between">
            <div>
              <h3 className="text-xl font-semibold flex items-center gap-2">
                <Clock className="w-6 h-6" />
                Histórico de Relatórios
              </h3>
              <p className="text-sm text-japhub-gray-medium/30 mt-1">
                {relatoriosFiltradosUser.length} {relatoriosFiltradosUser.length === 1 ? 'relatório' : 'relatórios'}
                {moduloSelecionadoUser !== 'todos' && ` de ${MODULOS_USER.find((m) => m.id === moduloSelecionadoUser)?.nome}`}
              </p>
            </div>
          </div>
          <div className="p-6">
            {relatoriosFiltradosUser.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-20 h-20 bg-japhub-gray-light rounded-full flex items-center justify-center mx-auto mb-4">
                  <FileText className="w-10 h-10 text-japhub-gray-medium" />
                </div>
                <p className="text-japhub-gray-medium text-base mb-2">Nenhum relatório encontrado</p>
                <p className="text-japhub-gray-medium text-sm">Gere seu primeiro relatório usando os filtros acima</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {relatoriosFiltradosUser.map((relatorio) => {
                  const Icone = MODULOS_USER.find((m) => m.id === relatorio.modulo)?.icone ?? FileText;
                  return (
                    <div
                      key={relatorio.id}
                      className={`border-2 ${getCorClasseUser(relatorio.cor, 'borderCard')} ${getCorClasseUser(relatorio.cor, 'fromGradient')} rounded-xl p-5 duration-200 transition-all`}
                    >
                      <div className="flex items-start gap-4">
                        <div className="w-14 h-14 bg-japhub-gray-dark rounded-lg flex items-center justify-center flex-shrink-0">
                          <Icone className="w-7 h-7 text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-semibold text-japhub-black mb-1 truncate">{relatorio.titulo}</h4>
                          <div className="flex items-center gap-2 text-sm text-japhub-gray-medium mb-2">
                            <Calendar className="w-4 h-4" />
                            <span>{relatorio.periodo}</span>
                          </div>
                          <div className="flex items-center gap-4 text-sm text-japhub-gray-medium mb-3">
                            <span>Gerado em {relatorio.dataGeracao}</span>
                            <span>•</span>
                            <span>{relatorio.formato}</span>
                            <span>•</span>
                            <span>{relatorio.tamanho}</span>
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleDownloadUser(relatorio)}
                              className="flex-1 px-4 py-2 h-10 bg-japhub-gray-dark text-white rounded-lg hover:bg-japhub-black flex items-center justify-center gap-2 font-medium transition-colors text-sm"
                            >
                              <Download className="w-4 h-4" />
                              Baixar
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRelatorioPreviewUser(relatorio);
                                setShowPreviewUser(true);
                              }}
                              className="px-4 py-2 h-10 border-2 border-japhub-gray-light text-japhub-gray-medium rounded-lg hover:bg-japhub-gray-light flex items-center gap-2 font-medium transition-colors text-sm"
                            >
                              <Eye className="w-4 h-4" />
                              Visualizar
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {showPreviewUser && relatorioPreviewUser && (
          <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4" onClick={() => setShowPreviewUser(false)}>
            <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto scrollbar-aviso-card" onClick={(e) => e.stopPropagation()}>
              <div className="bg-white border-b border-japhub-gray-medium/15 text-japhub-gray-dark p-6 rounded-t-xl sticky top-0 z-10">
                <h2 className="text-2xl font-semibold mb-2">Visualização do Relatório</h2>
                <p className="text-japhub-gray-medium/30">{relatorioPreviewUser.titulo}</p>
              </div>
              <div className="p-6">
                <div className="bg-japhub-gray-light rounded-xl p-6 mb-6">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <p className="text-sm text-japhub-gray-medium mb-1">Período</p>
                      <p className="font-semibold text-japhub-black">{relatorioPreviewUser.periodo}</p>
                    </div>
                    <div>
                      <p className="text-sm text-japhub-gray-medium mb-1">Data de Geração</p>
                      <p className="font-semibold text-japhub-black">{relatorioPreviewUser.dataGeracao}</p>
                    </div>
                    <div>
                      <p className="text-sm text-japhub-gray-medium mb-1">Formato</p>
                      <p className="font-semibold text-japhub-black">{relatorioPreviewUser.formato}</p>
                    </div>
                    <div>
                      <p className="text-sm text-japhub-gray-medium mb-1">Tamanho</p>
                      <p className="font-semibold text-japhub-black">{relatorioPreviewUser.tamanho}</p>
                    </div>
                  </div>
                </div>
                <div className="border-2 border-japhub-gray-light rounded-xl p-6 bg-white mb-6">
                  <div className="text-center mb-8">
                    <div className="w-20 h-20 bg-japhub-gray-dark rounded-lg flex items-center justify-center mx-auto mb-4">
                      <FileText className="w-10 h-10 text-white" />
                    </div>
                    <h3 className="text-2xl font-bold text-japhub-black mb-2">{relatorioPreviewUser.titulo}</h3>
                    <p className="text-japhub-gray-medium">Usuário: João Silva • Cobrador</p>
                  </div>
                  <div className="bg-warning-50 border border-warning-200 rounded-lg p-4 flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-warning-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-semibold text-warning-900 mb-1">Prévia do Relatório</p>
                      <p className="text-sm text-warning-800">
                        Esta é uma visualização resumida. O relatório completo contém gráficos detalhados, tabelas de dados e análises aprofundadas.
                      </p>
                    </div>
                  </div>
                </div>
                <div className="flex justify-end gap-3">
                  <button type="button" onClick={() => setShowPreviewUser(false)} className="px-6 py-2 h-10 border border-japhub-gray-light text-japhub-gray-medium rounded-lg hover:bg-japhub-gray-light font-medium transition-colors">
                    Fechar
                  </button>
                  <button type="button" onClick={() => handleDownloadUser(relatorioPreviewUser)} className="px-6 py-2 h-10 bg-japhub-gray-dark text-white rounded-lg hover:bg-japhub-black font-medium transition-colors flex items-center gap-2">
                    <Download className="w-5 h-5" />
                    Baixar Relatório Completo
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </JappayPageScaffold>
    );
  }

  // ---------- Variante ADMIN: Relatórios de Cobrança (tabela/gráfico) ----------
  const [sortKey, setSortKey] = useState<keyof ReportRow | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const toggleSort = (key: keyof ReportRow) => {
    if (sortKey === key) { if (sortDir === 'asc') setSortDir('desc'); else { setSortKey(null); setSortDir('asc'); } }
    else { setSortKey(key); setSortDir('asc'); }
  };
  const sortedReportData = useMemo(() => {
    if (!sortKey) return filteredReportData;
    return [...filteredReportData].sort((a, b) => {
      const va = a[sortKey]; const vb = b[sortKey];
      let cmp = 0;
      if (typeof va === 'number' && typeof vb === 'number') cmp = va - vb;
      else cmp = String(va).localeCompare(String(vb), 'pt-BR');
      return sortDir === 'desc' ? -cmp : cmp;
    });
  }, [filteredReportData, sortKey, sortDir]);

  const pillBtn = clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive);

  const SortTh = ({ label, field, align }: { label: string; field: keyof ReportRow; align?: string }) => (
    <th
      className={clsx('px-3 py-2.5 text-xs font-bold text-zinc-600 uppercase tracking-wider whitespace-nowrap select-none cursor-pointer hover:text-zinc-900 transition-colors', align)}
      onClick={() => toggleSort(field)}
    >
      <span className={clsx('inline-flex items-center gap-1', align === 'text-right' ? 'justify-end' : '')}>
        {label}
        {sortKey === field ? (sortDir === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />) : <ArrowUpDown className="w-3 h-3 opacity-30" />}
      </span>
    </th>
  );

  const INPUT_CLS = 'h-9 rounded-lg border border-japhub-gray-medium/20 bg-white px-3 text-sm text-japhub-black focus-visible:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15';

  // ---- Conteúdo principal (KPIs + tabela/gráfico + filtros) ----
  const filtersPanel = showFilters ? (
    <div className="rounded-xl border border-japhub-gray-medium/15 bg-white p-4 mb-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-0.5">
          <label className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wider">Período</label>
          <select value={periodo} onChange={(e) => setPeriodo(e.target.value)} className={INPUT_CLS}>
            <option>2024</option><option>2025</option><option>2026</option>
          </select>
        </div>
        <div className="flex flex-col gap-0.5">
          <label className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wider">Cliente</label>
          <select value={cliente} onChange={(e) => setCliente(e.target.value)} className={INPUT_CLS}>
            <option>Todos</option><option>Bemol Comércio</option><option>Magazine Luiza</option><option>Carrefour</option>
          </select>
        </div>
        <div className="flex flex-col gap-0.5">
          <label className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wider">Filial</label>
          <select value={filial} onChange={(e) => setFilial(e.target.value)} className={INPUT_CLS}>
            <option>Todos</option><option>Matriz</option><option>Loja 01</option><option>Filial 03</option><option>CD Central</option>
          </select>
        </div>
        <div className="flex flex-col gap-0.5">
          <label className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wider">Empresa</label>
          <select value={empresa} onChange={(e) => setEmpresa(e.target.value)} className={INPUT_CLS}>
            <option>Todos</option><option>MSM</option><option>JAPURA</option>
          </select>
        </div>
        <div className="flex flex-col gap-0.5">
          <label className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wider">Agrupar por</label>
          <select value={agruparPor} onChange={(e) => setAgruparPor(e.target.value)} className={INPUT_CLS}>
            <option value="Usuario">Usuário</option><option value="Cliente">Cliente</option><option value="Estab">Estab</option>
          </select>
        </div>
        <button type="button" onClick={() => { setPeriodo('2024'); setCliente('Todos'); setFilial('Todos'); setEmpresa('Todos'); }} className="h-9 px-3 text-xs font-medium text-japhub-gray-medium hover:text-japhub-black transition-colors">
          Limpar
        </button>
      </div>
    </div>
  ) : null;

  const adminContent = (
    <>
      {filtersPanel}

      {/* KPIs clicáveis */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        {([
          { key: 'all' as const, label: 'Saldo Total', value: formatSaldo(saldoTotal) === '-' ? 'R$ 0,00' : formatSaldo(saldoTotal), Icon: DollarSign, iconBg: 'bg-info-50', iconColor: 'text-info-700', valueColor: 'text-japhub-black', ring: 'ring-info-400' },
          { key: 'Pendente' as const, label: 'Pendentes', value: String(pendentes), Icon: Hourglass, iconBg: 'bg-warning-50', iconColor: 'text-warning-700', valueColor: 'text-japhub-black', ring: 'ring-warning-400' },
          { key: 'Vencido' as const, label: 'Vencidos', value: String(vencidos), Icon: AlertTriangle, iconBg: 'bg-error-50', iconColor: 'text-error-700', valueColor: 'text-error-700', ring: 'ring-error-400' },
          { key: 'Pago' as const, label: 'Pagos', value: String(pagos), Icon: CheckCircle, iconBg: 'bg-success-50', iconColor: 'text-success-700', valueColor: 'text-japhub-black', ring: 'ring-success-400' },
        ] as const).map((c) => {
          const isActive = statusFilter === c.key;
          return (
            <button
              key={c.key}
              type="button"
              onClick={() => setStatusFilter(isActive ? 'all' : c.key)}
              className={clsx(
                'rounded-xl border bg-white p-3.5 flex items-center gap-3 text-left transition-all',
                isActive ? `ring-2 ${c.ring} ring-offset-1 border-transparent` : 'border-japhub-gray-medium/15 hover:border-japhub-gray-medium/30'
              )}
            >
              <div className={clsx('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg', c.iconBg)}>
                <c.Icon className={clsx('w-4 h-4', c.iconColor)} strokeWidth={1.5} />
              </div>
              <div className="min-w-0">
                <p className={clsx('text-lg font-semibold tabular-nums leading-tight', c.valueColor)}>{c.value}</p>
                <p className="text-xs text-japhub-gray-medium">{c.label}</p>
              </div>
            </button>
          );
        })}
      </div>

      {viewMode === 'table' ? (
        <div className="bg-white rounded-xl border border-japhub-gray-medium/15 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] text-left">
              <thead>
                <tr className="border-b border-zinc-300 bg-zinc-200/80">
                  <SortTh label="Estab" field="estab" />
                  <SortTh label="Usuário" field="usuario" />
                  <SortTh label="Cliente" field="cliente" />
                  <th className="px-3 py-2.5 text-xs font-bold text-zinc-600 uppercase tracking-wider">Pessoa</th>
                  <th className="px-3 py-2.5 text-xs font-bold text-zinc-600 uppercase tracking-wider">Doc</th>
                  <SortTh label="N° Doc" field="nDocumento" />
                  <SortTh label="Situação" field="situacao" />
                  <SortTh label="Emissão" field="emissao" />
                  <SortTh label="Vencimento" field="vencimento" />
                  <SortTh label="Dias" field="diasVencidos" align="text-right" />
                  <SortTh label="Vendedor" field="vendedor" />
                  <SortTh label="Saldo" field="saldo" align="text-right" />
                </tr>
              </thead>
              <tbody className="divide-y divide-japhub-gray-light">
                {sortedReportData.map((row) => (
                  <tr key={row.id} className="group hover:bg-japhub-gray-light/50 transition-colors cursor-pointer" onClick={() => setSelectedRow(row)}>
                    <td className="px-3 py-2 text-sm text-japhub-black">{row.estab}</td>
                    <td className="px-3 py-2 text-sm text-japhub-black max-w-[150px] truncate">{row.usuario}</td>
                    <td className="px-3 py-2 text-sm font-medium text-japhub-black max-w-[180px] truncate">{row.cliente}</td>
                    <td className="px-3 py-2 text-xs text-japhub-gray-medium">{row.pessoa}</td>
                    <td className="px-3 py-2 text-xs text-japhub-gray-medium">{row.tpDocumento}</td>
                    <td className="px-3 py-2 text-sm text-japhub-black tabular-nums">{row.nDocumento}</td>
                    <td className="px-3 py-2">
                      <span className={clsx('inline-flex items-center rounded border px-1.5 py-0.5 text-xs font-semibold',
                        row.situacao === 'Pago' ? 'bg-success-100 text-success-800 border-success-200' :
                        row.situacao === 'Pendente' ? 'bg-warning-100 text-warning-800 border-warning-200' :
                        'bg-error-100 text-error-800 border-error-200'
                      )}>
                        {row.situacao}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-sm text-japhub-black tabular-nums whitespace-nowrap">{row.emissao}</td>
                    <td className="px-3 py-2 text-sm text-japhub-black tabular-nums whitespace-nowrap">{row.vencimento}</td>
                    <td className="px-3 py-2 text-sm text-right tabular-nums">
                      {row.diasVencidos > 0 ? (
                        <span className={clsx('font-bold', row.diasVencidos >= 60 ? 'text-error-700' : row.diasVencidos >= 30 ? 'text-warning-700' : 'text-japhub-black')}>{row.diasVencidos}d</span>
                      ) : (
                        <span className="text-xs text-japhub-gray-medium">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-sm text-japhub-black max-w-[140px] truncate">{row.vendedor}</td>
                    <td className="px-3 py-2 text-sm text-right tabular-nums whitespace-nowrap">
                      <span className={row.saldo > 0 ? 'font-semibold text-japhub-black' : 'text-japhub-gray-medium'}>{row.saldo > 0 ? formatSaldo(row.saldo) : '—'}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 rounded-xl border border-japhub-gray-medium/15 bg-white p-4">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-semibold text-japhub-black">Saldo por mês</h3>
                <p className="text-xs text-japhub-gray-medium mt-0.5">
                  {statusFilter === 'all' ? 'Evolução do saldo em aberto por status' : `Filtrado: ${statusFilter}`}
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs">
                {statusFilter === 'all' && (
                  <>
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-[#D97706]" /> Pendente</span>
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-[#DC2626]" /> Vencido</span>
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-[#16A34A]" /> Pago</span>
                  </>
                )}
              </div>
            </div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartDataByMonth} barCategoryGap="20%">
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#6b7280' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#6b7280' }} axisLine={false} tickLine={false} tickFormatter={(v: number) => `${(v / 1000).toFixed(0)}k`} />
                  <RechartsTooltip
                    contentStyle={{ borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 12, boxShadow: '0 4px 12px rgba(0,0,0,.08)' }}
                    formatter={(v: number, name: string) => [formatSaldo(v), name === 'pendente' ? 'Pendente' : name === 'vencido' ? 'Vencido' : 'Pago']}
                  />
                  {(statusFilter === 'all' || statusFilter === 'Pendente') && (
                    <Bar dataKey="pendente" stackId="a" fill="#D97706" radius={statusFilter === 'Pendente' ? [4, 4, 0, 0] : [0, 0, 0, 0]} name="Pendente" />
                  )}
                  {(statusFilter === 'all' || statusFilter === 'Vencido') && (
                    <Bar dataKey="vencido" stackId="a" fill="#DC2626" radius={statusFilter === 'Vencido' ? [4, 4, 0, 0] : [0, 0, 0, 0]} name="Vencido" />
                  )}
                  {(statusFilter === 'all' || statusFilter === 'Pago') && (
                    <Bar dataKey="pago" stackId="a" fill="#16A34A" radius={[4, 4, 0, 0]} name="Pago" />
                  )}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl border border-japhub-gray-medium/15 bg-white p-4 flex flex-col">
            <div className="mb-2">
              <h3 className="text-sm font-semibold text-japhub-black">Distribuição por status</h3>
              <p className="text-xs text-japhub-gray-medium mt-0.5">Proporção dos saldos</p>
            </div>
            <div className="flex-1 min-h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="45%" innerRadius={45} outerRadius={75} paddingAngle={3} strokeWidth={0}>
                    {pieData.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Pie>
                  <RechartsTooltip contentStyle={{ borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 12, boxShadow: '0 4px 12px rgba(0,0,0,.08)' }} formatter={(v: number) => [formatSaldo(v)]} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="border-t border-japhub-gray-light pt-3 space-y-2">
              {pieData.map(d => (
                <div key={d.name} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full" style={{ backgroundColor: d.fill }} />{d.name}</span>
                  <span className="font-semibold text-japhub-black tabular-nums">{formatSaldo(d.value)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {selectedRow && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4" onClick={() => setSelectedRow(null)}>
          <div className="bg-white rounded-xl max-w-lg w-full shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between p-5 border-b border-japhub-gray-light">
              <div className="min-w-0">
                <h3 className="text-base font-bold text-japhub-black truncate">{selectedRow.cliente}</h3>
                <p className="text-sm text-japhub-gray-medium mt-0.5">Doc {selectedRow.tpDocumento} — {selectedRow.nDocumento}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0 ml-3">
                <span className={clsx('inline-flex items-center rounded border px-2 py-0.5 text-xs font-semibold',
                  selectedRow.situacao === 'Pago' ? 'bg-success-100 text-success-800 border-success-200' :
                  selectedRow.situacao === 'Pendente' ? 'bg-warning-100 text-warning-800 border-warning-200' :
                  'bg-error-100 text-error-800 border-error-200'
                )}>{selectedRow.situacao}</span>
                <button type="button" onClick={() => setSelectedRow(null)} className="p-1 rounded-lg hover:bg-japhub-gray-light transition-colors">
                  <X className="w-4 h-4 text-japhub-gray-medium" />
                </button>
              </div>
            </div>
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                {([
                  ['Estabelecimento', selectedRow.estab],
                  ['Usuário', selectedRow.usuario],
                  ['Pessoa', selectedRow.pessoa],
                  ['Vendedor', selectedRow.vendedor],
                  ['Emissão', selectedRow.emissao],
                  ['Vencimento', selectedRow.vencimento],
                ] as const).map(([l, v]) => (
                  <div key={l}>
                    <p className="text-xs text-japhub-gray-medium uppercase tracking-wider">{l}</p>
                    <p className="text-sm font-medium text-japhub-black mt-0.5">{v}</p>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between rounded-lg bg-japhub-gray-light/50 p-3">
                <div>
                  <p className="text-xs text-japhub-gray-medium">Dias Vencidos</p>
                  <p className={clsx('text-lg font-bold tabular-nums', selectedRow.diasVencidos >= 60 ? 'text-error-700' : selectedRow.diasVencidos >= 30 ? 'text-warning-700' : 'text-japhub-black')}>
                    {selectedRow.diasVencidos > 0 ? `${selectedRow.diasVencidos}d` : '—'}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-japhub-gray-medium">Saldo</p>
                  <p className="text-lg font-bold tabular-nums text-japhub-black">{selectedRow.saldo > 0 ? formatSaldo(selectedRow.saldo) : '—'}</p>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 px-5 pb-5">
              <button type="button" onClick={() => setSelectedRow(null)} className="px-4 py-2 text-sm font-medium text-japhub-gray-medium border border-japhub-gray-light rounded-lg hover:bg-japhub-gray-light transition-colors">Fechar</button>
            </div>
          </div>
        </div>
      )}
    </>
  );

  if (embedded) {
    return adminContent;
  }

  const adminViewOptions = [
    { id: 'table' as const, label: 'Tabela', icon: Table },
    { id: 'chart' as const, label: 'Gráfico', icon: BarChart3 },
  ];

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          searchPlaceholder="Buscar por cliente, vendedor..."
          searchValue={search}
          onSearchChange={setSearch}
          views={adminViewOptions}
          activeView={viewMode}
          onViewChange={(id) => setViewMode(id as 'table' | 'chart')}
          rightActions={
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={() => setShowFilters(!showFilters)} className={pillBtn}>
                <Filter className={jappayToolbarIconClass} strokeWidth={2} />
                <span className="hidden sm:inline">Filtros</span>
                {activeFiltersCount > 0 && (
                  <span className="ml-0.5 inline-flex items-center justify-center h-4 min-w-4 rounded-full bg-japhub-gray-dark text-white text-[10px] font-bold px-1">{activeFiltersCount}</span>
                )}
              </button>
              <button type="button" onClick={handleExport} className={pillBtn} title="Exportar CSV">
                <FileSpreadsheet className={jappayToolbarIconClass} strokeWidth={2} />
                <span className="hidden sm:inline">Exportar</span>
              </button>
            </div>
          }
        />
      }
    >
      {adminContent}
    </JappayPageScaffold>
  );
});
