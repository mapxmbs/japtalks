import { useState, useMemo, useEffect, useCallback } from 'react';
import clsx from 'clsx';
import {
  TrendingUp,
  DollarSign,
  CreditCard,
  FileText,
  Building,
  Eye,
  X,
  AlertTriangle,
  CheckSquare,
  Edit2,
  Save,
  LayoutGrid,
  Clock,
  CheckCircle,
  Filter,
  ChevronUp,
  ChevronDown,
  FileSpreadsheet,
} from 'lucide-react';
import { format, startOfWeek, endOfWeek, startOfMonth, parse, isValid } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { BarChart, Bar, PieChart as RePieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { UnidentifiedCard, type NaoIdentificadosView } from './UnidentifiedCard';
import { unidentifiedListCounts } from './unidentifiedMockData';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import { PageToolbar, DesignTokens } from '@japhub/shared';
import { jappayToolbarIconClass } from '../../jappay/jappayUi';
import { CHART_COLORS, CHART_PALETTE } from '../utils/statusColors';

const INPUT_CLS =
  'h-9 rounded-lg border border-japhub-gray-medium/20 bg-white px-3 text-sm text-japhub-black placeholder:text-japhub-gray-medium/60 focus-visible:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15';

const TOOLTIP_STYLE = { borderRadius: '8px', border: '1px solid #E8E8E8', fontSize: '13px' };

const formatMoney = (n: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(n);

const formatCompact = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 1_000 ? `${(n / 1_000).toFixed(0)}k` : String(n);

const RECEB_PIE_DATA = [
  { name: 'Cartão', value: 35 },
  { name: 'Boleto/Pix', value: 40 },
  { name: 'Crédito Fornecedor', value: 15 },
  { name: 'Transferência', value: 10 },
].map((d, i) => ({
  ...d,
  id: `receb-pie-${i}`,
  color: CHART_PALETTE[i % CHART_PALETTE.length],
}));

interface Receivable {
  id: number;
  tipo: 'Cartão' | 'Boleto/Pix' | 'Crédito Fornecedor' | 'Transferência/Depósito';
  descricao: string;
  valor: number;
  dataPrevisao: string;
  banco: string;
  nsu?: string;
  nossoNumero?: string;
  txid?: string;
  status: 'Previsto' | 'Recebido' | 'Atrasado' | 'Conciliado';
  empresa?: string;
  estabelecimento?: string;
  tipoDoc?: string;
  nmTitulo?: string;
  sitCobranca?: string;
  vlNominal?: number;
  vlTitulo?: number;
  saldoTitulo?: number;
  doc?: string;
  tipoPessoa?: string;
  razaoSocial?: string;
  endereco?: string;
  bairro?: string;
  cep?: string;
  telefone?: string;
  email?: string;
}

const mockReceivablesDetailed = [
  { 
    id: 1, 
    tipo: 'Boleto/Pix', 
    descricao: 'Pagamento Bemol - Fatura 001234', 
    valor: 45000, 
    dataPrevisao: '03/03/2026', 
    banco: 'Bradesco', 
    txid: 'E12345678901234567890123456789012', 
    status: 'Previsto',
    empresa: 'JAPURA',
    estabelecimento: 'Matriz',
    tipoDoc: 'DUP',
    nmTitulo: '3341/1',
    sitCobranca: 'NORMAL',
    vlNominal: 45000,
    vlTitulo: 45000,
    saldoTitulo: 45000,
    doc: '04.149.079/0001-34',
    tipoPessoa: 'Jurídica',
    razaoSocial: 'Bemol Comércio e Indústria LTDA',
    endereco: 'Av. Torquato Tapajós, 7950',
    bairro: 'Flores',
    cep: '69058-830',
    telefone: '(92) 3655-3000',
    email: 'financeiro@bemol.com.br'
  },
  { 
    id: 2, 
    tipo: 'Cartão', 
    descricao: 'Parcela 2/12 - Magazine Luiza', 
    valor: 6575, 
    dataPrevisao: '05/03/2026', 
    banco: 'Stone', 
    nsu: '123456789012', 
    status: 'Previsto',
    empresa: 'MSM',
    estabelecimento: 'Loja 01',
    tipoDoc: 'DUP SEMREG',
    nmTitulo: '4512/2',
    sitCobranca: 'NORMAL',
    vlNominal: 6575,
    vlTitulo: 6575,
    saldoTitulo: 6575,
    doc: '47.960.950/0001-21',
    tipoPessoa: 'Jurídica',
    razaoSocial: 'Magazine Luiza S/A',
    endereco: 'Rua Arnulfo de Lima, 2385',
    bairro: 'Vila Santa Cruz',
    cep: '14403-471',
    telefone: '(16) 3509-9000',
    email: 'cobranca@magazineluiza.com.br'
  },
  { 
    id: 3, 
    tipo: 'Transferência/Depósito', 
    descricao: 'Acordo Carrefour - Entrada', 
    valor: 25000, 
    dataPrevisao: '04/03/2026', 
    banco: 'Itaú', 
    status: 'Previsto',
    empresa: 'JAPURA',
    estabelecimento: 'Filial 03',
    tipoDoc: 'DUP',
    nmTitulo: '8821/1',
    sitCobranca: 'SPC',
    vlNominal: 25000,
    vlTitulo: 25000,
    saldoTitulo: 25000,
    doc: '45.543.915/0001-81',
    tipoPessoa: 'Jurídica',
    razaoSocial: 'Carrefour Comércio e Indústria LTDA',
    endereco: 'Av. Via Anhanguera, 4500',
    bairro: 'Km 21.5',
    cep: '05276-000',
    telefone: '(11) 3779-8000',
    email: 'acordos@carrefour.com.br'
  },
  { 
    id: 4, 
    tipo: 'Crédito Fornecedor', 
    descricao: 'Rebate Ambev - Q1 2026', 
    valor: 15000, 
    dataPrevisao: '10/03/2026', 
    banco: 'Santander', 
    status: 'Previsto',
    empresa: 'MSM',
    estabelecimento: 'CD Central',
    tipoDoc: 'NP',
    nmTitulo: '1145/1',
    sitCobranca: 'NORMAL',
    vlNominal: 15000,
    vlTitulo: 15000,
    saldoTitulo: 15000,
    doc: '02.808.708/0001-07',
    tipoPessoa: 'Jurídica',
    razaoSocial: 'Ambev S/A',
    endereco: 'Rua Dr. Renato Paes de Barros, 1017',
    bairro: 'Itaim Bibi',
    cep: '04530-001',
    telefone: '(11) 2122-1200',
    email: 'rebates@ambev.com.br'
  },
  { 
    id: 5, 
    tipo: 'Boleto/Pix', 
    descricao: 'Riachuelo - Boleto 002456', 
    valor: 32500, 
    dataPrevisao: '28/02/2026', 
    banco: 'Bradesco', 
    nossoNumero: '000012345678', 
    status: 'Recebido',
    empresa: 'JAPURA',
    estabelecimento: 'Matriz',
    tipoDoc: 'DUP',
    nmTitulo: '7723/3',
    sitCobranca: 'SERASA',
    vlNominal: 32500,
    vlTitulo: 32500,
    saldoTitulo: 0,
    doc: '33.200.056/0001-57',
    tipoPessoa: 'Jurídica',
    razaoSocial: 'Riachuelo S/A',
    endereco: 'Av. Eng. Eusébio Stevaux, 2365',
    bairro: 'Santo Amaro',
    cep: '04696-000',
    telefone: '(11) 5643-4000',
    email: 'financeiro@riachuelo.com.br'
  },
  {
    id: 6,
    tipo: 'Boleto/Pix',
    descricao: 'Lojas Americanas - Fatura 003789',
    valor: 58200,
    dataPrevisao: '07/03/2026',
    banco: 'Banco do Brasil',
    nossoNumero: '000098765432',
    status: 'Previsto',
    empresa: 'JAPURA',
    estabelecimento: 'Filial 01',
    tipoDoc: 'DUP',
    nmTitulo: '5590/1',
    sitCobranca: 'NORMAL',
    vlNominal: 58200,
    vlTitulo: 58200,
    saldoTitulo: 58200,
    doc: '33.014.556/0001-96',
    tipoPessoa: 'Jurídica',
    razaoSocial: 'B2W Companhia Digital',
    endereco: 'Rua Sacadura Cabral, 102',
    bairro: 'Gamboa',
    cep: '20081-902',
    telefone: '(21) 3037-5820',
    email: 'financeiro@americanas.com.br'
  },
  {
    id: 7,
    tipo: 'Cartão',
    descricao: 'Parcela 5/10 - Casas Bahia',
    valor: 12350,
    dataPrevisao: '05/03/2026',
    banco: 'Cielo',
    nsu: '987654321098',
    status: 'Atrasado',
    empresa: 'MSM',
    estabelecimento: 'Loja 03',
    tipoDoc: 'DUP',
    nmTitulo: '6677/5',
    sitCobranca: 'NORMAL',
    vlNominal: 12350,
    vlTitulo: 12350,
    saldoTitulo: 12350,
    doc: '59.291.534/0001-67',
    tipoPessoa: 'Jurídica',
    razaoSocial: 'Via Varejo S/A',
    endereco: 'Rua João Pessoa, 83',
    bairro: 'Centro',
    cep: '09520-010',
    telefone: '(11) 4003-4688',
    email: 'cobranca@viavarejo.com.br'
  },
  {
    id: 8,
    tipo: 'Transferência/Depósito',
    descricao: 'Natura Cosméticos - TED acordo',
    valor: 41000,
    dataPrevisao: '06/03/2026',
    banco: 'Itaú',
    status: 'Conciliado',
    empresa: 'JAPURA',
    estabelecimento: 'Matriz',
    tipoDoc: 'NP',
    nmTitulo: '9102/1',
    sitCobranca: 'NORMAL',
    vlNominal: 41000,
    vlTitulo: 41000,
    saldoTitulo: 0,
    doc: '71.673.990/0001-77',
    tipoPessoa: 'Jurídica',
    razaoSocial: 'Natura Cosméticos S/A',
    endereco: 'Rodovia Anhanguera, Km 30.5',
    bairro: 'Cajamar',
    cep: '07750-000',
    telefone: '(11) 4446-2000',
    email: 'financeiro@natura.com.br'
  },
];

const mockReceivables = mockReceivablesDetailed as Receivable[];

function parseDataPrevisaoRecebivel(s: string): Date | null {
  const d = parse(s.trim(), 'dd/MM/yyyy', new Date());
  return isValid(d) ? d : null;
}

/** Agrega valores da lista filtrada por granularidade do gráfico de previsão */
function buildForecastBarData(
  items: Receivable[],
  period: 'dia' | 'semana' | 'mes',
): { name: string; valor: number; sortKey: string }[] {
  const acc = new Map<string, { valor: number; sortKey: string; name: string }>();

  for (const r of items) {
    const d = parseDataPrevisaoRecebivel(r.dataPrevisao);
    if (!d) continue;

    let sortKey: string;
    let name: string;

    if (period === 'dia') {
      sortKey = format(d, 'yyyy-MM-dd');
      name = format(d, 'dd/MM', { locale: ptBR });
    } else if (period === 'semana') {
      const ws = startOfWeek(d, { weekStartsOn: 1 });
      const we = endOfWeek(d, { weekStartsOn: 1 });
      sortKey = format(ws, 'yyyy-MM-dd');
      name = `${format(ws, 'dd/MM', { locale: ptBR })}–${format(we, 'dd/MM', { locale: ptBR })}`;
    } else {
      const m0 = startOfMonth(d);
      sortKey = format(m0, 'yyyy-MM');
      name = format(m0, 'MMM/yy', { locale: ptBR });
    }

    const cur = acc.get(sortKey);
    if (cur) cur.valor += r.valor;
    else acc.set(sortKey, { valor: r.valor, sortKey, name });
  }

  return Array.from(acc.values())
    .sort((a, b) => a.sortKey.localeCompare(b.sortKey))
    .map(({ name, valor, sortKey }) => ({ name, valor, sortKey }));
}

const LIST_PAGE_SIZE = 8;

/** Um único cartão da página (menos caixas aninhadas, mais contraste) */
const recebPageShell = 'overflow-hidden rounded-xl border border-zinc-300 bg-white shadow-sm';

export function RecebiveisPanel() {
  const [selectedPeriod, setSelectedPeriod] = useState<'dia' | 'semana' | 'mes'>('semana');
  const [filtersCollapsed, setFiltersCollapsed] = useState(true);
  const [showTypesInfo, setShowTypesInfo] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('todos');
  const [filterType, setFilterType] = useState<string>('todos');
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedReceivable, setSelectedReceivable] = useState<Receivable | null>(null);
  const [isEditingContact, setIsEditingContact] = useState(false);
  const [editedPhone, setEditedPhone] = useState('');
  const [editedEmail, setEditedEmail] = useState('');
  const [naoIdentificadosView, setNaoIdentificadosView] = useState<NaoIdentificadosView>('main');
  const [naoIdentSearch, setNaoIdentSearch] = useState('');
  const [listPage, setListPage] = useState(1);
  const [compactTable, setCompactTable] = useState(false);

  const isRecebiveisLista = naoIdentificadosView === 'main';

  const openDetailsModal = (receivable: Receivable) => {
    setSelectedReceivable(receivable);
    setEditedPhone(receivable.telefone || '');
    setEditedEmail(receivable.email || '');
    setIsEditingContact(false);
    setShowDetailsModal(true);
  };

  const saveContactChanges = () => {
    setIsEditingContact(false);
    alert('Contato atualizado com sucesso!');
  };

  const filteredReceivables = useMemo(() => {
    let items = mockReceivables;
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      items = items.filter(r =>
        r.descricao.toLowerCase().includes(term) ||
        r.banco.toLowerCase().includes(term) ||
        r.tipo.toLowerCase().includes(term) ||
        (r.nsu && r.nsu.toLowerCase().includes(term)) ||
        (r.nossoNumero && r.nossoNumero.toLowerCase().includes(term)) ||
        (r.txid && r.txid.toLowerCase().includes(term)) ||
        (r.razaoSocial && r.razaoSocial.toLowerCase().includes(term))
      );
    }
    if (filterType !== 'todos') {
      items = items.filter(r => r.tipo === filterType);
    }
    if (filterStatus !== 'todos') {
      items = items.filter(r => r.status === filterStatus);
    }
    return items;
  }, [searchTerm, filterType, filterStatus]);

  useEffect(() => {
    setListPage(1);
  }, [searchTerm, filterType, filterStatus]);

  const totalListPages = Math.max(1, Math.ceil(filteredReceivables.length / LIST_PAGE_SIZE));

  const pagedReceivables = useMemo(() => {
    const start = (listPage - 1) * LIST_PAGE_SIZE;
    return filteredReceivables.slice(start, start + LIST_PAGE_SIZE);
  }, [filteredReceivables, listPage]);

  useEffect(() => {
    setListPage((p) => Math.min(p, totalListPages));
  }, [totalListPages]);

  const listRangeStart = filteredReceivables.length === 0 ? 0 : (listPage - 1) * LIST_PAGE_SIZE + 1;
  const listRangeEnd = Math.min(listPage * LIST_PAGE_SIZE, filteredReceivables.length);

  const receivableStats = useMemo(() => {
    const items = filteredReceivables;
    return {
      total: items.length,
      totalValor: items.reduce((s, r) => s + r.valor, 0),
      previsto: items.filter((r) => r.status === 'Previsto').length,
      recebido: items.filter((r) => r.status === 'Recebido').length,
      atrasado: items.filter((r) => r.status === 'Atrasado').length,
    };
  }, [filteredReceivables]);

  const forecastBarData = useMemo(
    () => buildForecastBarData(filteredReceivables, selectedPeriod),
    [filteredReceivables, selectedPeriod],
  );

  const forecastPeriodHint =
    selectedPeriod === 'dia' ? 'por dia' : selectedPeriod === 'semana' ? 'por semana (seg–dom)' : 'por mês';

  const activeFiltersCount =
    (filterType !== 'todos' ? 1 : 0) + (filterStatus !== 'todos' ? 1 : 0) + (searchTerm.trim() ? 1 : 0);

  const handleClearFilters = useCallback(() => {
    setFilterType('todos');
    setFilterStatus('todos');
    setSearchTerm('');
  }, []);

  const handleExportCsv = useCallback(() => {
    const rows = [
      ['Tipo', 'Descrição', 'Valor', 'Previsão', 'Banco', 'Status', 'Empresa', 'Estabelecimento', 'Razão Social'],
      ...filteredReceivables.map((r) => [
        r.tipo,
        r.descricao,
        String(r.valor),
        r.dataPrevisao,
        r.banco,
        r.status,
        r.empresa ?? '',
        r.estabelecimento ?? '',
        r.razaoSocial ?? '',
      ]),
    ];
    const csv = rows.map((r) => r.join(';')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `recebiveis-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [filteredReceivables]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Previsto':
        return 'bg-info-100 text-info-800';
      case 'Recebido':
        return 'bg-success-100 text-success-800';
      case 'Atrasado':
        return 'bg-error-100 text-error-800';
      case 'Conciliado':
        return 'bg-japhub-gray-light text-japhub-gray-dark';
      default:
        return 'bg-japhub-gray-light text-japhub-gray-dark';
    }
  };

  const tipoIconCls = compactTable ? 'h-4 w-4' : 'h-5 w-5';

  const getTipoIcon = (tipo: string) => {
    switch (tipo) {
      case 'Cartão':
        return <CreditCard className={tipoIconCls} />;
      case 'Boleto/Pix':
        return <FileText className={tipoIconCls} />;
      case 'Crédito Fornecedor':
        return <TrendingUp className={tipoIconCls} />;
      case 'Transferência/Depósito':
        return <Building className={tipoIconCls} />;
      default:
        return <DollarSign className={tipoIconCls} />;
    }
  };

  const periodPill = (p: 'dia' | 'semana' | 'mes') =>
    clsx(
      DesignTokens.projectTab.pill,
      selectedPeriod === p ? DesignTokens.projectTab.pillActive : DesignTokens.projectTab.pillInactive,
    );

  const tableCellY = compactTable ? 'py-2' : 'py-3';
  const tableCellX = compactTable ? 'px-3' : 'px-3';

  const pillBtn = clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive);

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          searchPlaceholder={
            isRecebiveisLista
              ? 'Buscar por descrição, banco, identificação...'
              : naoIdentificadosView === 'resolved'
                ? 'Buscar por ID, documento ou responsável...'
                : 'Buscar por ID, documento ou banco...'
          }
          searchValue={isRecebiveisLista ? searchTerm : naoIdentSearch}
          onSearchChange={isRecebiveisLista ? setSearchTerm : setNaoIdentSearch}
          customActions={
            isRecebiveisLista ? (
              <div className="flex h-10 shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setFiltersCollapsed((prev) => !prev)}
                  className={pillBtn}
                >
                  <Filter className={jappayToolbarIconClass} strokeWidth={2} />
                  <span className="hidden sm:inline">Filtros</span>
                  {activeFiltersCount > 0 && (
                    <span className="ml-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-japhub-gray-dark px-1 text-[10px] font-bold text-white">
                      {activeFiltersCount}
                    </span>
                  )}
                  {filtersCollapsed ? <ChevronDown className="h-3 w-3" /> : <ChevronUp className="h-3 w-3" />}
                </button>
                <button type="button" onClick={handleExportCsv} className={pillBtn} title="Exportar CSV">
                  <FileSpreadsheet className={jappayToolbarIconClass} strokeWidth={2} />
                  <span className="hidden sm:inline">Exportar</span>
                </button>
              </div>
            ) : undefined
          }
          filters={
            !isRecebiveisLista
              ? [
                  { id: 'lista', label: 'Recebíveis', icon: LayoutGrid },
                  { id: 'pending', label: 'Pendentes', icon: AlertTriangle, badge: unidentifiedListCounts.pending },
                  { id: 'resolved', label: 'Resolvidos', icon: CheckSquare, badge: unidentifiedListCounts.resolved },
                ]
              : undefined
          }
          activeFilter={
            !isRecebiveisLista
              ? naoIdentificadosView === 'pending'
                ? 'pending'
                : naoIdentificadosView === 'resolved'
                  ? 'resolved'
                  : undefined
              : undefined
          }
          onFilterChange={
            !isRecebiveisLista
              ? (id) => {
                  if (id === 'lista') {
                    setNaoIdentificadosView('main');
                    setNaoIdentSearch('');
                  } else {
                    setNaoIdentificadosView(id === 'pending' ? 'pending' : 'resolved');
                  }
                }
              : undefined
          }
        />
      }
      metrics={
        isRecebiveisLista ? (
          <section className={recebPageShell}>
            <div className="grid grid-cols-2 divide-y divide-zinc-200 bg-zinc-50 sm:grid-cols-3 lg:grid-cols-5 lg:divide-x lg:divide-y-0">
              {[
                {
                  label: 'Na lista',
                  value: String(receivableStats.total),
                  caption: 'Registros com filtros atuais',
                  Icon: LayoutGrid,
                  valueClass: 'text-zinc-900',
                },
                {
                  label: 'Total filtrado',
                  value: formatMoney(receivableStats.totalValor),
                  caption: 'Soma dos valores',
                  Icon: DollarSign,
                  valueClass: 'text-zinc-900',
                },
                {
                  label: 'Previstos',
                  value: String(receivableStats.previsto),
                  caption: 'Status previsto',
                  Icon: Clock,
                  valueClass: 'text-sky-800',
                },
                {
                  label: 'Recebidos',
                  value: String(receivableStats.recebido),
                  caption: 'Status recebido',
                  Icon: CheckCircle,
                  valueClass: 'text-emerald-800',
                },
                {
                  label: 'Atrasados',
                  value: String(receivableStats.atrasado),
                  caption: 'Status atrasado',
                  Icon: AlertTriangle,
                  valueClass: 'text-red-800',
                },
              ].map(({ label, value, caption, Icon, valueClass }) => (
                <div key={label} className="flex gap-3 px-4 py-3.5 lg:py-4">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white shadow-sm ring-1 ring-zinc-200">
                    <Icon className="h-4 w-4 text-zinc-600" strokeWidth={2} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">{label}</p>
                    <p className={clsx('mt-0.5 text-lg font-semibold tabular-nums', valueClass)}>{value}</p>
                    <p className="mt-0.5 text-xs leading-snug text-zinc-600">{caption}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : undefined
      }
      filters={
        isRecebiveisLista && !filtersCollapsed ? (
          <div className="space-y-3 rounded-xl border border-zinc-300 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm text-japhub-gray-medium">Filtros aplicados à lista</span>
              <button type="button" onClick={handleClearFilters} className={pillBtn}>
                <X className="h-3 w-3" />
                <span>Limpar</span>
              </button>
            </div>
            <div>
              <h3 className="mb-2 text-sm font-medium uppercase tracking-wider text-japhub-gray-medium">Tipo e status</h3>
              <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
                <div className="flex flex-col gap-0.5">
                  <label htmlFor="recebiveis-filter-type" className="text-sm text-japhub-gray-medium">
                    Tipo
                  </label>
                  <select
                    id="recebiveis-filter-type"
                    value={filterType}
                    onChange={(e) => setFilterType(e.target.value)}
                    className={INPUT_CLS}
                  >
                    <option value="todos">Todos os tipos</option>
                    <option value="Cartão">Cartão</option>
                    <option value="Boleto/Pix">Boleto/Pix</option>
                    <option value="Crédito Fornecedor">Crédito Fornecedor</option>
                    <option value="Transferência/Depósito">Transferência/Depósito</option>
                  </select>
                </div>
                <div className="flex flex-col gap-0.5">
                  <label htmlFor="recebiveis-filter-status" className="text-sm text-japhub-gray-medium">
                    Status
                  </label>
                  <select
                    id="recebiveis-filter-status"
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className={INPUT_CLS}
                  >
                    <option value="todos">Todos os status</option>
                    <option value="Previsto">Previsto</option>
                    <option value="Recebido">Recebido</option>
                    <option value="Atrasado">Atrasado</option>
                    <option value="Conciliado">Conciliado</option>
                  </select>
                </div>
              </div>
            </div>
            <div>
              <button type="button" onClick={() => setShowTypesInfo((v) => !v)} className={pillBtn}>
                <FileText className={jappayToolbarIconClass} strokeWidth={2} />
                <span>{showTypesInfo ? 'Ocultar' : 'Ver'} tipos de recebível</span>
              </button>
            </div>
          </div>
        ) : undefined
      }
    >
      {isRecebiveisLista ? (
        <>
      <div className={recebPageShell}>
      {/* Info Tipos de Recebíveis */}
      {showTypesInfo && (
        <div className="border-b border-zinc-200 bg-zinc-50/80 p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-zinc-900">Tipos de recebíveis</h2>
            <button
              type="button"
              onClick={() => setShowTypesInfo(false)}
              className="rounded-lg p-1.5 text-zinc-500 transition-colors hover:bg-zinc-200 hover:text-zinc-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-lg border border-zinc-200 bg-white p-3 text-zinc-800 shadow-sm">
              <div className="flex items-center gap-2 mb-2">
                <CreditCard className="w-4 h-4" />
                <h3 className="font-bold text-sm">Cartão</h3>
              </div>
              <ul className="space-y-0.5 text-xs text-zinc-600">
                <li>• Parcelas futuras</li>
                <li>• Datas previstas</li>
                <li>• Taxas e antecipações</li>
              </ul>
            </div>
            <div className="rounded-lg border border-zinc-200 bg-white p-3 text-zinc-800 shadow-sm">
              <div className="flex items-center gap-2 mb-2">
                <FileText className="w-4 h-4" />
                <h3 className="font-bold text-sm">Boleto / Pix</h3>
              </div>
              <ul className="space-y-0.5 text-xs text-zinc-600">
                <li>• Emissão e retorno bancário</li>
                <li>• Identificação automática</li>
                <li>• Título baixado automaticamente</li>
              </ul>
            </div>
            <div className="rounded-lg border border-zinc-200 bg-white p-3 text-zinc-800 shadow-sm">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-4 h-4" />
                <h3 className="font-bold text-sm">Crédito Fornecedor</h3>
              </div>
              <ul className="space-y-0.5 text-xs text-zinc-600">
                <li>• Rebates e bonificações</li>
                <li>• Notas de crédito</li>
                <li>• Não gera cobrança</li>
              </ul>
            </div>
            <div className="rounded-lg border border-zinc-200 bg-white p-3 text-zinc-800 shadow-sm">
              <div className="flex items-center gap-2 mb-2">
                <Building className="w-4 h-4" />
                <h3 className="font-bold text-sm">Transferência</h3>
              </div>
              <ul className="space-y-0.5 text-xs text-zinc-600">
                <li>• Lançamento manual</li>
                <li>• Vinculação ao extrato</li>
                <li>• Link com título</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      <UnidentifiedCard
        view="main"
        listSearchTerm=""
        onNavigatePending={() => setNaoIdentificadosView('pending')}
        onNavigateResolved={() => setNaoIdentificadosView('resolved')}
      />

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-zinc-100/90 px-4 py-3">
          <div>
            <h3 className="text-sm font-semibold text-zinc-900">Lista de recebíveis</h3>
            <p className="text-xs text-zinc-600">
              {filteredReceivables.length} registro{filteredReceivables.length === 1 ? '' : 's'} com os filtros atuais
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCompactTable((v) => !v)}
            className={clsx(
              pillBtn,
              'h-9 border-zinc-300 bg-white text-xs font-medium text-zinc-800 shadow-sm hover:bg-zinc-50',
            )}
          >
            {compactTable ? 'Compacta' : 'Confortável'}
          </button>
        </div>

        <div className="overflow-x-auto bg-white">
          <table className="w-full min-w-[960px] text-left">
            <thead>
              <tr className="border-b-2 border-zinc-300 bg-zinc-200">
                <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-bold uppercase tracking-wider text-zinc-700">
                  Tipo
                </th>
                <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-bold uppercase tracking-wider text-zinc-700">
                  Descrição
                </th>
                <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-bold uppercase tracking-wider text-zinc-700">
                  Valor
                </th>
                <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-bold uppercase tracking-wider text-zinc-700">
                  Previsão
                </th>
                <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-bold uppercase tracking-wider text-zinc-700">
                  Banco
                </th>
                <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-bold uppercase tracking-wider text-zinc-700">
                  Identificação
                </th>
                <th className="whitespace-nowrap px-3 py-2.5 text-left text-xs font-bold uppercase tracking-wider text-zinc-700">
                  Status
                </th>
                <th className="whitespace-nowrap px-3 py-2.5 text-center text-xs font-bold uppercase tracking-wider text-zinc-700">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {pagedReceivables.map((item) => (
                <tr key={item.id} className="transition-colors hover:bg-zinc-50">
                  <td className={clsx(tableCellX, tableCellY)}>
                    <div className="flex items-center gap-2">
                      <div
                        className={clsx(
                          'flex shrink-0 items-center justify-center rounded-lg bg-japhub-gray-dark text-white',
                          compactTable ? 'h-8 w-8' : 'h-10 w-10',
                        )}
                      >
                        {getTipoIcon(item.tipo)}
                      </div>
                      <span className="text-sm font-medium text-zinc-900">{item.tipo}</span>
                    </div>
                  </td>
                  <td className={clsx(tableCellX, tableCellY)}>
                    <span className="block max-w-[200px] truncate text-sm text-zinc-700">{item.descricao}</span>
                  </td>
                  <td className={clsx(tableCellX, tableCellY)}>
                    <span className="text-sm font-semibold tabular-nums text-zinc-900">
                      R$ {item.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </span>
                  </td>
                  <td className={clsx(tableCellX, tableCellY)}>
                    <span className="text-sm text-zinc-600">{item.dataPrevisao}</span>
                  </td>
                  <td className={clsx(tableCellX, tableCellY)}>
                    <span className="text-sm text-zinc-700">{item.banco}</span>
                  </td>
                  <td className={clsx(tableCellX, tableCellY)}>
                    <div className="max-w-[200px] truncate font-sans text-sm tabular-nums text-zinc-600">
                      {item.nsu && <div>NSU: {item.nsu}</div>}
                      {item.nossoNumero && <div>NN: {item.nossoNumero}</div>}
                      {item.txid && <div>TXID: {item.txid.substring(0, 15)}...</div>}
                    </div>
                  </td>
                  <td className={clsx(tableCellX, tableCellY)}>
                    <span className={`rounded-md px-2.5 py-1 text-sm font-semibold ${getStatusColor(item.status)}`}>
                      {item.status}
                    </span>
                  </td>
                  <td className={clsx(tableCellX, tableCellY)}>
                    <div className="flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => openDetailsModal(item)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-japhub-gray-dark text-white transition-colors hover:bg-japhub-black"
                        title="Visualizar detalhes"
                      >
                        <Eye className="h-4 w-4 shrink-0 text-white" strokeWidth={2} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border-t border-zinc-200 bg-zinc-50 px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-zinc-600">
              Mostrando{' '}
              <span className="font-semibold text-zinc-900">{listRangeStart}</span> a{' '}
              <span className="font-semibold text-zinc-900">{listRangeEnd}</span> de{' '}
              <span className="font-semibold text-zinc-900">{filteredReceivables.length}</span> resultados
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={listPage <= 1}
                onClick={() => setListPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-700 shadow-sm transition-colors hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Anterior
              </button>
              <span className="min-w-[4.5rem] text-center text-sm tabular-nums font-medium text-zinc-900">
                {listPage} / {totalListPages}
              </span>
              <button
                type="button"
                disabled={listPage >= totalListPages}
                onClick={() => setListPage((p) => Math.min(totalListPages, p + 1))}
                className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-700 shadow-sm transition-colors hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Próxima
              </button>
            </div>
          </div>
        </div>

      <div className="grid grid-cols-1 border-t border-zinc-200 lg:grid-cols-2 lg:divide-x lg:divide-zinc-200">
        <div className="p-4 lg:p-5">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-zinc-900">Previsão de recebimentos</h3>
              <p className="text-xs text-zinc-600">
                Soma dos valores da lista filtrada, {forecastPeriodHint}
              </p>
            </div>
            <div className="flex flex-wrap gap-1">
              {(['dia', 'semana', 'mes'] as const).map((p) => (
                <button key={p} type="button" onClick={() => setSelectedPeriod(p)} className={periodPill(p)}>
                  {p === 'dia' ? 'Dia' : p === 'semana' ? 'Semana' : 'Mês'}
                </button>
              ))}
            </div>
          </div>
          {forecastBarData.length === 0 ? (
            <div className="flex h-[220px] items-center justify-center rounded-lg border border-dashed border-zinc-300 bg-zinc-50 text-sm text-zinc-600">
              Nenhum registro com data de previsão válida nos filtros atuais.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={forecastBarData} barGap={2}>
                <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} vertical={false} />
                <XAxis
                  dataKey="name"
                  stroke={CHART_COLORS.axis}
                  style={{ fontSize: '12px' }}
                  tickLine={false}
                  axisLine={false}
                  interval={0}
                  angle={selectedPeriod === 'semana' ? -28 : 0}
                  textAnchor={selectedPeriod === 'semana' ? 'end' : 'middle'}
                  height={selectedPeriod === 'semana' ? 56 : 32}
                />
                <YAxis
                  stroke={CHART_COLORS.axis}
                  style={{ fontSize: '13px' }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={formatCompact}
                />
                <Tooltip formatter={(v: number) => formatMoney(v)} contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="valor" name="Valor" radius={[4, 4, 0, 0]} isAnimationActive={false}>
                  {forecastBarData.map((entry, index) => (
                    <Cell key={`receb-bar-${entry.sortKey}`} fill={CHART_PALETTE[index % CHART_PALETTE.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="p-4 lg:p-5">
          <h3 className="text-sm font-semibold text-zinc-900">Distribuição por tipo</h3>
          <p className="mb-3 text-xs text-zinc-600">Percentual por forma de recebimento</p>
          <div className="flex items-center gap-6">
            <ResponsiveContainer width="55%" height={200}>
              <RePieChart>
                <Pie
                  data={RECEB_PIE_DATA}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  innerRadius={40}
                  dataKey="value"
                  nameKey="name"
                  stroke="none"
                  isAnimationActive={false}
                >
                  {RECEB_PIE_DATA.map((entry) => (
                    <Cell key={entry.id} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => [`${v}%`, 'Participação']} />
              </RePieChart>
            </ResponsiveContainer>
            <div className="min-w-0 flex-1 space-y-2">
              {RECEB_PIE_DATA.map((item) => (
                <div key={item.id} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <div className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="text-zinc-600">{item.name}</span>
                  </div>
                  <span className="font-semibold tabular-nums text-zinc-900">{item.value}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      </div>

      {/* Modal de Detalhes do Título */}
      {showDetailsModal && selectedReceivable && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4" onClick={() => setShowDetailsModal(false)}>
          <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="bg-white border-b border-japhub-gray-medium/15 text-japhub-gray-dark p-6 rounded-t-xl sticky top-0 z-10">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold">Detalhes do Título</h2>
                  <p className="text-japhub-gray-medium text-sm mt-1">{selectedReceivable.descricao}</p>
                </div>
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className="p-2 hover:bg-japhub-gray-light rounded-lg transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {/* Dados do Boleto */}
              <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-5">
                <h3 className="text-xl font-bold text-japhub-black mb-4 flex items-center gap-2">
                  <FileText className="w-5 h-5" />
                  Dados do Boleto
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div className="bg-white rounded-lg p-3 border border-japhub-gray-medium/15">
                    <p className="text-sm text-japhub-gray-medium mb-1">Empresa</p>
                    <p className="text-sm font-bold text-japhub-black">{selectedReceivable.empresa}</p>
                  </div>
                  <div className="bg-white rounded-lg p-3 border border-japhub-gray-medium/15">
                    <p className="text-sm text-japhub-gray-medium mb-1">Estab</p>
                    <p className="text-sm font-bold text-japhub-black">{selectedReceivable.estabelecimento}</p>
                  </div>
                  <div className="bg-white rounded-lg p-3 border border-japhub-gray-medium/15">
                    <p className="text-sm text-japhub-gray-medium mb-1">Tipo Doc</p>
                    <p className="text-sm font-bold text-japhub-black">{selectedReceivable.tipoDoc}</p>
                  </div>
                  <div className="bg-white rounded-lg p-3 border border-japhub-gray-medium/15">
                    <p className="text-sm text-japhub-gray-medium mb-1">NM Título</p>
                    <p className="text-sm font-bold text-japhub-black">{selectedReceivable.nmTitulo}</p>
                  </div>
                  <div className="bg-white rounded-lg p-3 border border-japhub-gray-medium/15">
                    <p className="text-sm text-japhub-gray-medium mb-1">Sit de Cobrança</p>
                    <p className="text-sm font-bold text-japhub-black">{selectedReceivable.sitCobranca}</p>
                  </div>
                  <div className="bg-white rounded-lg p-3 border border-japhub-gray-medium/15">
                    <p className="text-sm text-japhub-gray-medium mb-1">VL Nominal</p>
                    <p className="text-sm font-bold text-success-600">R$ {(selectedReceivable.vlNominal ?? 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                  </div>
                  <div className="bg-white rounded-lg p-3 border border-japhub-gray-medium/15">
                    <p className="text-sm text-japhub-gray-medium mb-1">VL Título</p>
                    <p className="text-sm font-bold text-success-600">R$ {(selectedReceivable.vlTitulo ?? 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                  </div>
                  <div className="bg-white rounded-lg p-3 border border-japhub-gray-medium/15">
                    <p className="text-sm text-japhub-gray-medium mb-1">Saldo Título</p>
                    <p className="text-sm font-bold text-success-600">R$ {(selectedReceivable.saldoTitulo ?? 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                  </div>
                  <div className="bg-white rounded-lg p-3 border border-japhub-gray-medium/15">
                    <p className="text-sm text-japhub-gray-medium mb-1">Banco</p>
                    <p className="text-sm font-bold text-japhub-black">{selectedReceivable.banco}</p>
                  </div>
                </div>
              </div>

              {/* Dados Cliente */}
              <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-5">
                <h3 className="text-xl font-bold text-japhub-black mb-4 flex items-center gap-2">
                  <Building className="w-5 h-5" />
                  Dados do Cliente
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white rounded-lg p-3 border border-japhub-gray-medium/15">
                    <p className="text-sm text-japhub-gray-medium mb-1">CPF/CNPJ</p>
                    <p className="text-sm font-bold text-japhub-black">{selectedReceivable.doc}</p>
                  </div>
                  <div className="bg-white rounded-lg p-3 border border-japhub-gray-medium/15">
                    <p className="text-sm text-japhub-gray-medium mb-1">Tipo Pessoa</p>
                    <p className="text-sm font-bold text-japhub-black">{selectedReceivable.tipoPessoa}</p>
                  </div>
                  <div className="bg-white rounded-lg p-3 border border-japhub-gray-medium/15 md:col-span-2">
                    <p className="text-sm text-japhub-gray-medium mb-1">Razão Social</p>
                    <p className="text-sm font-bold text-japhub-black">{selectedReceivable.razaoSocial}</p>
                  </div>
                  <div className="bg-white rounded-lg p-3 border border-japhub-gray-medium/15 md:col-span-2">
                    <p className="text-sm text-japhub-gray-medium mb-1">Endereço</p>
                    <p className="text-sm font-bold text-japhub-black">{selectedReceivable.endereco}</p>
                  </div>
                  <div className="bg-white rounded-lg p-3 border border-japhub-gray-medium/15">
                    <p className="text-sm text-japhub-gray-medium mb-1">Bairro</p>
                    <p className="text-sm font-bold text-japhub-black">{selectedReceivable.bairro}</p>
                  </div>
                  <div className="bg-white rounded-lg p-3 border border-japhub-gray-medium/15">
                    <p className="text-sm text-japhub-gray-medium mb-1">CEP</p>
                    <p className="text-sm font-bold text-japhub-black">{selectedReceivable.cep}</p>
                  </div>
                </div>
              </div>

              {/* Dados Contato */}
              <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-bold text-japhub-black flex items-center gap-2">
                    <CreditCard className="w-5 h-5" />
                    Dados de Contato
                  </h3>
                  {!isEditingContact ? (
                    <button
                      onClick={() => setIsEditingContact(true)}
                      className="px-4 py-2 h-9 bg-japhub-gray-dark hover:bg-japhub-black text-white rounded-lg transition-colors flex items-center gap-2 text-sm font-medium"
                    >
                      <Edit2 className="w-4 h-4" />
                      Editar
                    </button>
                  ) : (
                    <div className="flex gap-2">
                      <button
                        onClick={saveContactChanges}
                        className="px-4 py-2 h-9 bg-japhub-gray-dark hover:bg-japhub-black text-white rounded-lg transition-colors flex items-center gap-2 text-sm font-medium"
                      >
                        <Save className="w-4 h-4" />
                        Salvar
                      </button>
                      <button
                        onClick={() => {
                          setIsEditingContact(false);
                          setEditedPhone(selectedReceivable.telefone || '');
                          setEditedEmail(selectedReceivable.email || '');
                        }}
                        className="px-4 py-2 h-9 bg-japhub-gray-dark hover:bg-japhub-black text-white rounded-lg transition-colors text-sm font-medium"
                      >
                        Cancelar
                      </button>
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white rounded-lg p-3 border border-japhub-gray-medium/15">
                    <p className="text-sm text-japhub-gray-medium mb-2">Telefone</p>
                    {!isEditingContact ? (
                      <p className="text-sm font-bold text-japhub-black">{selectedReceivable.telefone}</p>
                    ) : (
                      <input
                        type="text"
                        value={editedPhone}
                        onChange={(e) => setEditedPhone(e.target.value)}
                        className="w-full rounded-lg px-3 py-2 border border-japhub-gray-medium/20 bg-white text-japhub-gray-dark placeholder:text-japhub-gray-medium focus:outline-none focus:ring-1 focus:ring-japhub-gray-dark/15 text-sm"
                        placeholder="(00) 00000-0000"
                      />
                    )}
                  </div>
                  <div className="bg-white rounded-lg p-3 border border-japhub-gray-medium/15">
                    <p className="text-sm text-japhub-gray-medium mb-2">E-mail</p>
                    {!isEditingContact ? (
                      <p className="text-sm font-bold text-japhub-black">{selectedReceivable.email}</p>
                    ) : (
                      <input
                        type="email"
                        value={editedEmail}
                        onChange={(e) => setEditedEmail(e.target.value)}
                        className="w-full rounded-lg px-3 py-2 border border-japhub-gray-medium/20 bg-white text-japhub-gray-dark placeholder:text-japhub-gray-medium focus:outline-none focus:ring-1 focus:ring-japhub-gray-dark/15 text-sm"
                        placeholder="email@exemplo.com"
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-japhub-gray-light border-t border-japhub-gray-medium/15 p-6 rounded-b-xl flex justify-end">
              <button
                onClick={() => setShowDetailsModal(false)}
                className="px-6 py-3 h-11 bg-japhub-gray-dark hover:bg-japhub-black text-white rounded-lg transition-colors font-medium"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
        </>
      ) : (
        <UnidentifiedCard
          view={naoIdentificadosView}
          listSearchTerm={naoIdentSearch}
          onNavigatePending={() => setNaoIdentificadosView('pending')}
          onNavigateResolved={() => setNaoIdentificadosView('resolved')}
        />
      )}
    </JappayPageScaffold>
  );
}
