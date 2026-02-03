import { useState } from 'react';
import {
  ArrowLeft,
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
} from 'lucide-react';

interface RelatorioPanelProps {
  onBack: () => void;
  /** 'admin' = relatórios de cobrança (tabela/gráfico). 'user' = gerar e histórico de relatórios por módulo. */
  variant?: 'admin' | 'user';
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
  const map: Record<RelatorioUser['cor'], Record<string, string>> = {
    gray: { bg: 'bg-gray-500', text: 'text-gray-600', border: 'border-gray-200', borderCard: 'border-gray-200', bgCard: 'bg-gray-50', fromGradient: 'from-gray-50' },
    green: { bg: 'bg-green-500', text: 'text-green-600', border: 'border-green-200', borderCard: 'border-green-200', bgCard: 'bg-green-50', fromGradient: 'from-green-50' },
    purple: { bg: 'bg-purple-500', text: 'text-purple-600', border: 'border-purple-200', borderCard: 'border-purple-200', bgCard: 'bg-purple-50', fromGradient: 'from-purple-50' },
    blue: { bg: 'bg-blue-500', text: 'text-blue-600', border: 'border-blue-200', borderCard: 'border-blue-200', bgCard: 'bg-blue-50', fromGradient: 'from-blue-50' },
    yellow: { bg: 'bg-yellow-500', text: 'text-yellow-600', border: 'border-yellow-200', borderCard: 'border-yellow-200', bgCard: 'bg-yellow-50', fromGradient: 'from-yellow-50' },
    orange: { bg: 'bg-orange-500', text: 'text-orange-600', border: 'border-orange-200', borderCard: 'border-orange-200', bgCard: 'bg-orange-50', fromGradient: 'from-orange-50' },
  };
  return map[cor]?.[tipo] || map.gray[tipo];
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

const mockReportData: ReportRow[] = [
  {
    id: 1,
    estab: 'Filial 01',
    usuario: 'Carlos Silva',
    cliente: 'Transportadora XYZ',
    pessoa: 'João Santos',
    tpDocumento: 'Duplicata',
    nDocumento: '001234',
    situacao: 'Pendente',
    emissao: '15/01/2025',
    vencimento: '15/02/2025',
    diasVencidos: 13,
    vendedor: 'Maria Costa',
    saldo: 5420.5,
  },
  {
    id: 2,
    estab: 'Filial 02',
    usuario: 'Ana Paula',
    cliente: 'Frota Rápida Ltda',
    pessoa: 'Pedro Oliveira',
    tpDocumento: 'NF',
    nDocumento: '002456',
    situacao: 'Vencido',
    emissao: '10/01/2025',
    vencimento: '10/02/2025',
    diasVencidos: 18,
    vendedor: 'João Alves',
    saldo: 8750.0,
  },
  {
    id: 3,
    estab: 'Filial 01',
    usuario: 'Carlos Silva',
    cliente: 'Auto Peças Brasil',
    pessoa: 'Lucas Ferreira',
    tpDocumento: 'Boleto',
    nDocumento: '003789',
    situacao: 'Pago',
    emissao: '05/01/2025',
    vencimento: '05/02/2025',
    diasVencidos: 0,
    vendedor: 'Maria Costa',
    saldo: 0,
  },
  {
    id: 4,
    estab: 'Filial 03',
    usuario: 'Roberto Mendes',
    cliente: 'Logistics Express',
    pessoa: 'Ana Silva',
    tpDocumento: 'Duplicata',
    nDocumento: '004012',
    situacao: 'Pendente',
    emissao: '20/01/2025',
    vencimento: '20/02/2025',
    diasVencidos: 8,
    vendedor: 'Paulo Santos',
    saldo: 3200.0,
  },
  {
    id: 5,
    estab: 'Filial 02',
    usuario: 'Ana Paula',
    cliente: 'Comércio de Pneus ABC',
    pessoa: 'Carlos Mendes',
    tpDocumento: 'NF',
    nDocumento: '005234',
    situacao: 'Vencido',
    emissao: '01/01/2025',
    vencimento: '01/02/2025',
    diasVencidos: 27,
    vendedor: 'João Alves',
    saldo: 12500.0,
  },
];

const chartData = [
  { name: 'Carlos Silva', saldo: 5420.5 },
  { name: 'Ana Paula', saldo: 21250.0 },
  { name: 'Roberto Mendes', saldo: 3200.0 },
];

function formatSaldo(value: number): string {
  if (value === 0) return '-';
  return `R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

const HISTORICO_INICIAL_USER: RelatorioUser[] = [
  { id: 1, titulo: 'Relatório de Revisitas - Janeiro 2026', modulo: 'revisita', periodo: 'Janeiro 2026', dataGeracao: '25/01/2026 14:30', formato: 'PDF', tamanho: '2.4 MB', cor: 'purple' },
  { id: 2, titulo: 'Relatório de Metas - Janeiro 2026', modulo: 'metas', periodo: 'Janeiro 2026', dataGeracao: '24/01/2026 10:15', formato: 'Excel', tamanho: '1.8 MB', cor: 'blue' },
  { id: 3, titulo: 'Relatório de Fila do Cobrador - Semana 3', modulo: 'fila', periodo: '15/01/2026 - 21/01/2026', dataGeracao: '22/01/2026 16:45', formato: 'PDF', tamanho: '3.1 MB', cor: 'green' },
  { id: 4, titulo: 'Relatório de Desempenho Geral - Janeiro 2026', modulo: 'desempenho', periodo: 'Janeiro 2026', dataGeracao: '20/01/2026 09:20', formato: 'Excel', tamanho: '4.2 MB', cor: 'orange' },
];

export function RelatorioPanel({ onBack, variant = 'admin' }: RelatorioPanelProps) {
  const [viewMode, setViewMode] = useState<'table' | 'chart'>('table');
  const [showFilters, setShowFilters] = useState(true);
  const [periodo, setPeriodo] = useState('2024');
  const [cliente, setCliente] = useState('Todos');
  const [filial, setFilial] = useState('Todos');
  const [empresa, setEmpresa] = useState('Todos');
  const [agruparPor, setAgruparPor] = useState('Usuario');
  const [metricaSelecionada, setMetricaSelecionada] = useState('Saldo');

  // Estado da variante USER
  const [tipoFiltroUser, setTipoFiltroUser] = useState<TipoFiltroUser>('mensal');
  const [moduloSelecionadoUser, setModuloSelecionadoUser] = useState<ModuloSelecionadoUser>('todos');
  const [mesSelecionadoUser, setMesSelecionadoUser] = useState('2026-01');
  const [dataInicioUser, setDataInicioUser] = useState('');
  const [dataFimUser, setDataFimUser] = useState('');
  const [dataEspecificaUser, setDataEspecificaUser] = useState('');
  const [showPreviewUser, setShowPreviewUser] = useState(false);
  const [relatorioPreviewUser, setRelatorioPreviewUser] = useState<RelatorioUser | null>(null);
  const [historicoUser, setHistoricoUser] = useState<RelatorioUser[]>(HISTORICO_INICIAL_USER);

  const pendentes = mockReportData.filter((r) => r.situacao === 'Pendente').length;
  const vencidos = mockReportData.filter((r) => r.situacao === 'Vencido').length;
  const pagos = mockReportData.filter((r) => r.situacao === 'Pago').length;
  const saldoTotal = mockReportData.reduce((acc, r) => acc + r.saldo, 0);
  const maxChartValue = Math.max(...chartData.map((d) => d.saldo), 1);

  const handleExport = () => {
    // Em produção: chamar API para exportar (CSV/Excel)
    alert('Exportar: em breve integração com backend.');
  };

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
    alert(`Baixando relatório: ${r.titulo}\nFormato: ${r.formato}\nTamanho: ${r.tamanho}`);
  };

  const relatoriosFiltradosUser =
    moduloSelecionadoUser === 'todos'
      ? historicoUser
      : historicoUser.filter((r) => r.modulo === moduloSelecionadoUser);

  // ---------- Variante USER: tela de Relatórios do usuário/cobrador ----------
  if (variant === 'user') {
    return (
      <div className="p-8">
        <div className="mb-8 flex items-center gap-4">
          <button type="button" onClick={onBack} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <ArrowLeft className="w-6 h-6 text-gray-700" />
          </button>
          <div className="flex-1">
            <h2 className="text-3xl font-semibold text-gray-900">RELATÓRIOS</h2>
            <p className="text-gray-600 mt-2">Gere e baixe relatórios detalhados de todos os módulos</p>
          </div>
          <div className="flex items-center gap-3 bg-white rounded-xl border-2 border-gray-200 p-4 shadow-md">
            <div className="w-12 h-12 bg-black rounded-xl flex items-center justify-center">
              <FileText className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="font-semibold text-gray-900">João Silva</p>
              <p className="text-sm text-gray-600">Cobrador</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl border-2 border-gray-200 p-6 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-black rounded-xl flex items-center justify-center">
                <FileText className="w-6 h-6 text-white" />
              </div>
            </div>
            <p className="text-sm text-gray-600 mb-1">Total de Relatórios</p>
            <p className="text-3xl font-bold text-gray-900">{historicoUser.length}</p>
          </div>
          <div className="bg-white rounded-xl border-2 border-gray-200 p-6 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-black rounded-xl flex items-center justify-center">
                <Download className="w-6 h-6 text-white" />
              </div>
            </div>
            <p className="text-sm text-gray-600 mb-1">Downloads este Mês</p>
            <p className="text-3xl font-bold text-blue-600">12</p>
          </div>
          <div className="bg-white rounded-xl border-2 border-gray-200 p-6 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-black rounded-xl flex items-center justify-center">
                <Calendar className="w-6 h-6 text-white" />
              </div>
            </div>
            <p className="text-sm text-gray-600 mb-1">Último Relatório</p>
            <p className="text-lg font-bold text-green-600">Hoje</p>
          </div>
          <div className="bg-white rounded-xl border-2 border-gray-200 p-6 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-black rounded-xl flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
            </div>
            <p className="text-sm text-gray-600 mb-1">Módulos Disponíveis</p>
            <p className="text-3xl font-bold text-purple-600">{MODULOS_USER.length}</p>
          </div>
        </div>

        <div className="bg-gradient-to-br from-blue-50 to-white rounded-xl border-2 border-blue-200 p-8 shadow-lg mb-8">
          <h3 className="text-2xl font-semibold text-gray-900 mb-6 flex items-center gap-2">
            <Filter className="w-6 h-6 text-blue-600" />
            Gerar Novo Relatório
          </h3>

          <div className="mb-6">
            <label className="block text-sm font-semibold text-gray-700 mb-3">Selecione o Módulo</label>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              {MODULOS_USER.map((modulo) => {
                const Icone = modulo.icone;
                const selected = moduloSelecionadoUser === modulo.id;
                return (
                  <button
                    key={modulo.id}
                    type="button"
                    onClick={() => setModuloSelecionadoUser(modulo.id)}
                    className={`p-4 rounded-xl border-2 transition-all flex flex-col items-center gap-2 ${
                      selected ? `${getCorClasseUser(modulo.cor, 'border')} shadow-md scale-105 ${getCorClasseUser(modulo.cor, 'bgCard')}` : 'border-gray-200 bg-white hover:border-gray-300'
                    }`}
                  >
                    <div className={`w-12 h-12 ${selected ? 'bg-black' : 'bg-gray-200'} rounded-xl flex items-center justify-center`}>
                      <Icone className={`w-6 h-6 ${selected ? 'text-white' : 'text-gray-600'}`} />
                    </div>
                    <span className={`text-xs font-medium text-center ${selected ? getCorClasseUser(modulo.cor, 'text') : 'text-gray-600'}`}>
                      {modulo.nome}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mb-6">
            <label className="block text-sm font-semibold text-gray-700 mb-3">Selecione o Período</label>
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
                    tipoFiltroUser === id ? 'border-blue-300 bg-gradient-to-br from-blue-50 to-white shadow-md' : 'border-gray-200 bg-white hover:border-gray-300'
                  }`}
                >
                  <div className={`w-10 h-10 ${tipoFiltroUser === id ? 'bg-black' : 'bg-gray-200'} rounded-lg flex items-center justify-center shrink-0`}>
                    <Icon className={`w-5 h-5 ${tipoFiltroUser === id ? 'text-white' : 'text-gray-600'}`} />
                  </div>
                  <div>
                    <p className={`font-semibold ${tipoFiltroUser === id ? 'text-blue-600' : 'text-gray-900'}`}>{label}</p>
                    <p className="text-xs text-gray-600">{sub}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="mb-6">
            {tipoFiltroUser === 'mensal' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Selecione o Mês</label>
                <input
                  type="month"
                  value={mesSelecionadoUser}
                  onChange={(e) => setMesSelecionadoUser(e.target.value)}
                  className="w-full md:w-1/2 px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-lg"
                />
              </div>
            )}
            {tipoFiltroUser === 'periodo' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Data Início</label>
                  <input
                    type="date"
                    value={dataInicioUser}
                    onChange={(e) => setDataInicioUser(e.target.value)}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Data Fim</label>
                  <input
                    type="date"
                    value={dataFimUser}
                    onChange={(e) => setDataFimUser(e.target.value)}
                    className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
            )}
            {tipoFiltroUser === 'data' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Selecione a Data</label>
                <input
                  type="date"
                  value={dataEspecificaUser}
                  onChange={(e) => setDataEspecificaUser(e.target.value)}
                  className="w-full md:w-1/2 px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            )}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleGerarRelatorioUser}
              className="px-8 py-3 bg-black text-white rounded-lg hover:bg-gray-800 flex items-center gap-2 font-semibold shadow-lg transition-colors text-lg"
            >
              <FileText className="w-5 h-5" />
              Gerar Relatório
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl border-2 border-gray-200 shadow-lg">
          <div className="bg-black text-white p-6 rounded-t-xl flex items-center justify-between">
            <div>
              <h3 className="text-xl font-semibold flex items-center gap-2">
                <Clock className="w-6 h-6" />
                Histórico de Relatórios
              </h3>
              <p className="text-sm text-gray-300 mt-1">
                {relatoriosFiltradosUser.length} {relatoriosFiltradosUser.length === 1 ? 'relatório' : 'relatórios'}
                {moduloSelecionadoUser !== 'todos' && ` de ${MODULOS_USER.find((m) => m.id === moduloSelecionadoUser)?.nome}`}
              </p>
            </div>
          </div>
          <div className="p-6">
            {relatoriosFiltradosUser.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <FileText className="w-10 h-10 text-gray-400" />
                </div>
                <p className="text-gray-600 text-lg mb-2">Nenhum relatório encontrado</p>
                <p className="text-gray-500 text-sm">Gere seu primeiro relatório usando os filtros acima</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {relatoriosFiltradosUser.map((relatorio) => {
                  const Icone = MODULOS_USER.find((m) => m.id === relatorio.modulo)?.icone ?? FileText;
                  return (
                    <div
                      key={relatorio.id}
                      className={`border-2 ${getCorClasseUser(relatorio.cor, 'borderCard')} bg-gradient-to-br ${getCorClasseUser(relatorio.cor, 'fromGradient')} to-white rounded-xl p-5 shadow-md hover:shadow-lg transition-shadow`}
                    >
                      <div className="flex items-start gap-4">
                        <div className="w-14 h-14 bg-black rounded-xl flex items-center justify-center flex-shrink-0">
                          <Icone className="w-7 h-7 text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-semibold text-gray-900 mb-1 truncate">{relatorio.titulo}</h4>
                          <div className="flex items-center gap-2 text-sm text-gray-600 mb-2">
                            <Calendar className="w-4 h-4" />
                            <span>{relatorio.periodo}</span>
                          </div>
                          <div className="flex items-center gap-4 text-xs text-gray-500 mb-3">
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
                              className="flex-1 px-4 py-2 bg-black text-white rounded-lg hover:bg-gray-800 flex items-center justify-center gap-2 font-medium transition-colors text-sm"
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
                              className="px-4 py-2 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 flex items-center gap-2 font-medium transition-colors text-sm"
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
          <div className="fixed inset-0 bg-gray-900/50 flex items-center justify-center z-50 p-4" onClick={() => setShowPreviewUser(false)}>
            <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto scrollbar-aviso-card" onClick={(e) => e.stopPropagation()}>
              <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6 rounded-t-xl sticky top-0 z-10">
                <h2 className="text-2xl font-semibold mb-2">Visualização do Relatório</h2>
                <p className="text-blue-100">{relatorioPreviewUser.titulo}</p>
              </div>
              <div className="p-8">
                <div className="bg-gray-50 rounded-lg p-6 mb-6">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Período</p>
                      <p className="font-semibold text-gray-900">{relatorioPreviewUser.periodo}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Data de Geração</p>
                      <p className="font-semibold text-gray-900">{relatorioPreviewUser.dataGeracao}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Formato</p>
                      <p className="font-semibold text-gray-900">{relatorioPreviewUser.formato}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Tamanho</p>
                      <p className="font-semibold text-gray-900">{relatorioPreviewUser.tamanho}</p>
                    </div>
                  </div>
                </div>
                <div className="border-2 border-gray-200 rounded-lg p-8 bg-white mb-6">
                  <div className="text-center mb-8">
                    <div className="w-20 h-20 bg-black rounded-xl flex items-center justify-center mx-auto mb-4">
                      <FileText className="w-10 h-10 text-white" />
                    </div>
                    <h3 className="text-2xl font-bold text-gray-900 mb-2">{relatorioPreviewUser.titulo}</h3>
                    <p className="text-gray-600">Usuário: João Silva • Cobrador</p>
                  </div>
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-semibold text-yellow-900 mb-1">Prévia do Relatório</p>
                      <p className="text-sm text-yellow-800">
                        Esta é uma visualização resumida. O relatório completo contém gráficos detalhados, tabelas de dados e análises aprofundadas.
                      </p>
                    </div>
                  </div>
                </div>
                <div className="flex justify-end gap-3">
                  <button type="button" onClick={() => setShowPreviewUser(false)} className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium transition-colors">
                    Fechar
                  </button>
                  <button type="button" onClick={() => handleDownloadUser(relatorioPreviewUser)} className="px-6 py-2 bg-black text-white rounded-lg hover:bg-gray-800 font-medium transition-colors flex items-center gap-2">
                    <Download className="w-5 h-5" />
                    Baixar Relatório Completo
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ---------- Variante ADMIN: Relatórios de Cobrança (tabela/gráfico) ----------
  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="mb-8">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4 transition-colors font-medium"
        >
          <ArrowLeft className="w-5 h-5" />
          Voltar
        </button>
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Relatórios de Cobrança</h1>
            <p className="text-gray-600 mt-1">Dados desde 2013 (Sanpro)</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-2 px-4 py-2.5 bg-black text-white rounded-lg hover:bg-gray-800 transition-colors font-medium"
            >
              <Filter className="w-4 h-4" />
              {showFilters ? 'Ocultar Filtros' : 'Exibir Filtros'}
            </button>
            <button
              type="button"
              onClick={handleExport}
              className="flex items-center gap-2 px-4 py-2.5 bg-black text-white rounded-lg hover:bg-gray-800 transition-colors font-medium"
            >
              <Download className="w-4 h-4" />
              Exportar
            </button>
          </div>
        </div>
      </div>

      {showFilters && (
        <div className="bg-white rounded-xl shadow-sm border-2 border-gray-200 p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Período</label>
              <select
                value={periodo}
                onChange={(e) => setPeriodo(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent bg-white"
              >
                <option>2024</option>
                <option>2023</option>
                <option>2022</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Cliente</label>
              <select
                value={cliente}
                onChange={(e) => setCliente(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent bg-white"
              >
                <option>Todos</option>
                <option>Transportadora XYZ</option>
                <option>Frota Rápida Ltda</option>
                <option>Auto Peças Brasil</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Filiais</label>
              <select
                value={filial}
                onChange={(e) => setFilial(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent bg-white"
              >
                <option>Todos</option>
                <option>Filial 01</option>
                <option>Filial 02</option>
                <option>Filial 03</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Empresa</label>
              <select
                value={empresa}
                onChange={(e) => setEmpresa(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent bg-white"
              >
                <option>Todos</option>
                <option>Japurá Pneus</option>
                <option>Japurá Logística</option>
              </select>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border-2 border-gray-200 p-6 mb-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-wrap items-end gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Agrupar por:</label>
              <select
                value={agruparPor}
                onChange={(e) => setAgruparPor(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent bg-white"
              >
                <option value="Usuario">Usuário</option>
                <option value="Cliente">Cliente</option>
                <option value="Estab">Estab</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Métricas:</label>
              <div className="flex flex-wrap gap-2">
                {['Saldo', 'Ano', 'Estab', 'Pessoa', 'Situação'].map((metrica) => (
                  <button
                    key={metrica}
                    type="button"
                    onClick={() => setMetricaSelecionada(metrica)}
                    className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                      metricaSelecionada === metrica
                        ? 'bg-black text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {metrica}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 bg-gray-100 rounded-lg p-1">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-2 rounded-lg transition-colors ${
                viewMode === 'table' ? 'bg-black text-white' : 'text-gray-600 hover:text-gray-900'
              }`}
              title="Visualizar Tabela"
            >
              <Table className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('chart')}
              className={`p-2 rounded-lg transition-colors ${
                viewMode === 'chart' ? 'bg-black text-white' : 'text-gray-600 hover:text-gray-900'
              }`}
              title="Visualizar Gráfico"
            >
              <BarChart3 className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Cards de resumo */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        <div className="bg-blue-50 rounded-xl border-2 border-blue-200 p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-blue-700" />
            </div>
            <p className="text-sm font-medium text-gray-700">Saldo Total</p>
          </div>
          <p className="text-2xl font-bold text-blue-800">
            {formatSaldo(saldoTotal) === '-' ? 'R$ 0,00' : formatSaldo(saldoTotal)}
          </p>
        </div>
        <div className="bg-yellow-50 rounded-xl border-2 border-yellow-200 p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-yellow-100 flex items-center justify-center">
              <Hourglass className="w-5 h-5 text-yellow-700" />
            </div>
            <p className="text-sm font-medium text-gray-700">Títulos Pendentes</p>
          </div>
          <p className="text-2xl font-bold text-yellow-800">{pendentes}</p>
        </div>
        <div className="bg-red-50 rounded-xl border-2 border-red-200 p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-red-700" />
            </div>
            <p className="text-sm font-medium text-gray-700">Títulos Vencidos</p>
          </div>
          <p className="text-2xl font-bold text-red-800">{vencidos}</p>
        </div>
        <div className="bg-green-50 rounded-xl border-2 border-green-200 p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
              <CheckCircle className="w-5 h-5 text-green-700" />
            </div>
            <p className="text-sm font-medium text-gray-700">Títulos Pagos</p>
          </div>
          <p className="text-2xl font-bold text-green-800">{pagos}</p>
        </div>
      </div>

      {viewMode === 'table' ? (
        <div className="bg-white rounded-xl shadow-sm border-2 border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px]">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">ESTAB</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">USUÁRIO</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">CLIENTE</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">PESSOA</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">T.P. DOCUMENTO</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">N° DOCUMENTO</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">SITUAÇÃO</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">EMISSÃO</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">VENCIMENTO</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">DIAS VENCIDOS</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">VENDEDOR</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">SALDO</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {mockReportData.map((row) => (
                  <tr key={row.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-sm text-gray-900">{row.estab}</td>
                    <td className="px-6 py-4 text-sm text-gray-900">{row.usuario}</td>
                    <td className="px-6 py-4 text-sm text-gray-900">{row.cliente}</td>
                    <td className="px-6 py-4 text-sm text-gray-900">{row.pessoa}</td>
                    <td className="px-6 py-4 text-sm text-gray-900">{row.tpDocumento}</td>
                    <td className="px-6 py-4 text-sm text-gray-900">{row.nDocumento}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          row.situacao === 'Pago'
                            ? 'bg-green-100 text-green-800 border border-green-200'
                            : row.situacao === 'Pendente'
                              ? 'bg-yellow-100 text-yellow-800 border border-yellow-200'
                              : 'bg-red-100 text-red-800 border border-red-200'
                        }`}
                      >
                        {row.situacao}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">{row.emissao}</td>
                    <td className="px-6 py-4 text-sm text-gray-900">{row.vencimento}</td>
                    <td className="px-6 py-4 text-sm">
                      {row.diasVencidos > 0 ? (
                        <span className="text-red-600 font-semibold">{row.diasVencidos}</span>
                      ) : (
                        <span className="text-gray-500">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">{row.vendedor}</td>
                    <td className="px-6 py-4 text-sm font-semibold text-gray-900">
                      {row.saldo > 0 ? formatSaldo(row.saldo) : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border-2 border-gray-200 p-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-6">Desempenho por Cobrador - Saldo</h3>
          <div className="space-y-6">
            {chartData.map((item, index) => {
              const pct = (item.saldo / maxChartValue) * 100;
              return (
                <div key={index}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-700">{item.name}</span>
                    <span className="text-sm font-bold text-gray-900">{formatSaldo(item.saldo)}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-8 overflow-hidden">
                    <div
                      className="bg-blue-500 h-8 rounded-full flex items-center justify-end px-3 transition-all duration-500 min-w-[4rem]"
                      style={{ width: `${Math.max(pct, 4)}%` }}
                    >
                      <span className="text-white text-xs font-semibold">{pct.toFixed(1)}%</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
