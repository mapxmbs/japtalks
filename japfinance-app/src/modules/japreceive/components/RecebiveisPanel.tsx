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
  ArrowLeft,
  LayoutList,
  Clock,
  CheckCircle,
  Filter,
  ChevronUp,
  ChevronDown,
  FileSpreadsheet,
} from 'lucide-react';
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

const RECEB_BAR_CHART_DATA = [
  { name: '03/03', valor: 45000 },
  { name: '04/03', valor: 25000 },
  { name: '05/03', valor: 6575 },
  { name: '06/03', valor: 12000 },
  { name: '07/03', valor: 38000 },
  { name: '10/03', valor: 15000 },
];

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

const LIST_PAGE_SIZE = 8;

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
          leadingSlot={
            !isRecebiveisLista ? (
              <button
                type="button"
                onClick={() => {
                  setNaoIdentificadosView('main');
                  setNaoIdentSearch('');
                }}
                className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg px-1 text-japhub-gray-medium transition-colors hover:bg-zinc-100 hover:text-japhub-black"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" />
                <span className="text-sm font-medium">Voltar</span>
              </button>
            ) : undefined
          }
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
              <div className="flex items-center gap-1.5">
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
              ? (id) => setNaoIdentificadosView(id === 'pending' ? 'pending' : 'resolved')
              : undefined
          }
        />
      }
      filters={
        isRecebiveisLista && !filtersCollapsed ? (
          <div className="space-y-3 rounded-xl border border-japhub-gray-medium/15 bg-white p-4">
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
      <div className="space-y-6">
      {/* Info Tipos de Recebíveis */}
      {showTypesInfo && (
        <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-bold text-japhub-black">Tipos de Recebíveis</h2>
            <button onClick={() => setShowTypesInfo(false)} className="text-japhub-gray-medium hover:text-japhub-gray-dark">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white border border-japhub-gray-medium/15 text-japhub-gray-dark rounded-lg p-3">
              <div className="flex items-center gap-2 mb-2">
                <CreditCard className="w-4 h-4" />
                <h3 className="font-bold text-sm">Cartão</h3>
              </div>
              <ul className="text-xs space-y-0.5 text-japhub-gray-medium">
                <li>• Parcelas futuras</li>
                <li>• Datas previstas</li>
                <li>• Taxas e antecipações</li>
              </ul>
            </div>
            <div className="bg-white border border-japhub-gray-medium/15 text-japhub-gray-dark rounded-lg p-3">
              <div className="flex items-center gap-2 mb-2">
                <FileText className="w-4 h-4" />
                <h3 className="font-bold text-sm">Boleto / Pix</h3>
              </div>
              <ul className="text-xs space-y-0.5 text-japhub-gray-medium">
                <li>• Emissão e retorno bancário</li>
                <li>• Identificação automática</li>
                <li>• Título baixado automaticamente</li>
              </ul>
            </div>
            <div className="bg-white border border-japhub-gray-medium/15 text-japhub-gray-dark rounded-lg p-3">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-4 h-4" />
                <h3 className="font-bold text-sm">Crédito Fornecedor</h3>
              </div>
              <ul className="text-xs space-y-0.5 text-japhub-gray-medium">
                <li>• Rebates e bonificações</li>
                <li>• Notas de crédito</li>
                <li>• Não gera cobrança</li>
              </ul>
            </div>
            <div className="bg-white border border-japhub-gray-medium/15 text-japhub-gray-dark rounded-lg p-3">
              <div className="flex items-center gap-2 mb-2">
                <Building className="w-4 h-4" />
                <h3 className="font-bold text-sm">Transferência</h3>
              </div>
              <ul className="text-xs space-y-0.5 text-japhub-gray-medium">
                <li>• Lançamento manual</li>
                <li>• Vinculação ao extrato</li>
                <li>• Link com título</li>
              </ul>
            </div>
          </div>
        </div>
      )}

        <div className="mb-3 grid grid-cols-2 gap-3 lg:grid-cols-5">
          {[
            {
              label: 'Na lista',
              display: String(receivableStats.total),
              icon: LayoutList,
              iconColor: 'text-japhub-gray-dark',
              iconBg: 'bg-japhub-gray-light',
            },
            {
              label: 'Total R$ (filtro)',
              display: formatMoney(receivableStats.totalValor),
              icon: DollarSign,
              iconColor: 'text-success-700',
              iconBg: 'bg-success-50',
            },
            {
              label: 'Previstos',
              display: String(receivableStats.previsto),
              icon: Clock,
              iconColor: 'text-info-700',
              iconBg: 'bg-info-50',
            },
            {
              label: 'Recebidos',
              display: String(receivableStats.recebido),
              icon: CheckCircle,
              iconColor: 'text-success-700',
              iconBg: 'bg-success-50',
            },
            {
              label: 'Atrasados',
              display: String(receivableStats.atrasado),
              icon: AlertTriangle,
              iconColor: 'text-error-700',
              iconBg: 'bg-error-50',
            },
          ].map((kpi) => {
            const KpiIcon = kpi.icon;
            return (
              <div
                key={kpi.label}
                className="flex items-center gap-3 rounded-xl border border-japhub-gray-medium/15 bg-white p-3 transition-all duration-200"
              >
                <div className={clsx('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg', kpi.iconBg)}>
                  <KpiIcon className={clsx('h-4 w-4', kpi.iconColor)} strokeWidth={1.5} />
                </div>
                <div className="min-w-0">
                  <p className="text-lg font-semibold tabular-nums leading-tight text-japhub-black">{kpi.display}</p>
                  <p className="truncate text-sm text-japhub-gray-medium">{kpi.label}</p>
                </div>
              </div>
            );
          })}
        </div>

      <UnidentifiedCard
        view="main"
        listSearchTerm=""
        onNavigatePending={() => setNaoIdentificadosView('pending')}
        onNavigateResolved={() => setNaoIdentificadosView('resolved')}
      />

      <div className="overflow-hidden rounded-xl border border-japhub-gray-medium/15 bg-white">
        <div className="border-b border-japhub-gray-medium/10 px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-japhub-black">Lista de recebíveis</h3>
              <p className="text-sm text-japhub-gray-medium">
                {filteredReceivables.length} registro{filteredReceivables.length === 1 ? '' : 's'} com os filtros atuais
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCompactTable((v) => !v)}
              className="inline-flex h-10 shrink-0 items-center rounded-lg border border-zinc-200 bg-white px-3 text-sm font-medium text-japhub-gray-dark transition-colors hover:border-zinc-300"
            >
              {compactTable ? 'Visualização compacta' : 'Visualização confortável'}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] text-left">
            <thead>
              <tr className="border-b border-zinc-300 bg-zinc-200/80">
                <th className="px-3 py-2.5 text-left text-xs font-bold uppercase tracking-wider text-zinc-600 whitespace-nowrap">
                  Tipo
                </th>
                <th className="px-3 py-2.5 text-left text-xs font-bold uppercase tracking-wider text-zinc-600 whitespace-nowrap">
                  Descrição
                </th>
                <th className="px-3 py-2.5 text-left text-xs font-bold uppercase tracking-wider text-zinc-600 whitespace-nowrap">
                  Valor
                </th>
                <th className="px-3 py-2.5 text-left text-xs font-bold uppercase tracking-wider text-zinc-600 whitespace-nowrap">
                  Previsão
                </th>
                <th className="px-3 py-2.5 text-left text-xs font-bold uppercase tracking-wider text-zinc-600 whitespace-nowrap">
                  Banco
                </th>
                <th className="px-3 py-2.5 text-left text-xs font-bold uppercase tracking-wider text-zinc-600 whitespace-nowrap">
                  Identificação
                </th>
                <th className="px-3 py-2.5 text-left text-xs font-bold uppercase tracking-wider text-zinc-600 whitespace-nowrap">
                  Status
                </th>
                <th className="px-3 py-2.5 text-center text-xs font-bold uppercase tracking-wider text-zinc-600 whitespace-nowrap">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-japhub-gray-light">
              {pagedReceivables.map((item) => (
                <tr key={item.id} className="transition-colors hover:bg-japhub-gray-light/50">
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
                      <span className="text-sm font-medium text-japhub-black">{item.tipo}</span>
                    </div>
                  </td>
                  <td className={clsx(tableCellX, tableCellY)}>
                    <span className="block max-w-[200px] truncate text-sm text-japhub-gray-medium">{item.descricao}</span>
                  </td>
                  <td className={clsx(tableCellX, tableCellY)}>
                    <span className="text-sm font-bold text-japhub-black">
                      R$ {item.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </span>
                  </td>
                  <td className={clsx(tableCellX, tableCellY)}>
                    <span className="text-sm text-japhub-gray-medium">{item.dataPrevisao}</span>
                  </td>
                  <td className={clsx(tableCellX, tableCellY)}>
                    <span className="text-sm text-japhub-gray-medium">{item.banco}</span>
                  </td>
                  <td className={clsx(tableCellX, tableCellY)}>
                    <div className="max-w-[200px] truncate font-sans text-sm tabular-nums text-japhub-gray-medium">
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

        <div className="border-t border-japhub-gray-medium/10 bg-japhub-gray-light/50 px-5 py-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-japhub-gray-medium">
              Mostrando{' '}
              <span className="font-medium text-japhub-gray-dark">{listRangeStart}</span> a{' '}
              <span className="font-medium text-japhub-gray-dark">{listRangeEnd}</span> de{' '}
              <span className="font-medium text-japhub-gray-dark">{filteredReceivables.length}</span> resultados
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={listPage <= 1}
                onClick={() => setListPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-japhub-gray-medium/15 px-3 py-1.5 text-sm font-medium text-japhub-gray-medium transition-colors hover:bg-japhub-gray-light disabled:cursor-not-allowed disabled:opacity-40"
              >
                Anterior
              </button>
              <span className="min-w-[4.5rem] text-center text-sm tabular-nums text-japhub-gray-dark">
                {listPage} / {totalListPages}
              </span>
              <button
                type="button"
                disabled={listPage >= totalListPages}
                onClick={() => setListPage((p) => Math.min(totalListPages, p + 1))}
                className="rounded-lg border border-japhub-gray-medium/15 px-3 py-1.5 text-sm font-medium text-japhub-gray-medium transition-colors hover:bg-japhub-gray-light disabled:cursor-not-allowed disabled:opacity-40"
              >
                Próxima
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-japhub-gray-medium/15 bg-white p-5 transition-all duration-200">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-japhub-black">Previsão de recebimentos</h3>
              <p className="text-sm text-japhub-gray-medium">Valores por data (referência)</p>
            </div>
            <div className="flex flex-wrap gap-1">
              {(['dia', 'semana', 'mes'] as const).map((p) => (
                <button key={p} type="button" onClick={() => setSelectedPeriod(p)} className={periodPill(p)}>
                  {p === 'dia' ? 'Dia' : p === 'semana' ? 'Semana' : 'Mês'}
                </button>
              ))}
            </div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={RECEB_BAR_CHART_DATA} barGap={2}>
              <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} vertical={false} />
              <XAxis
                dataKey="name"
                stroke={CHART_COLORS.axis}
                style={{ fontSize: '13px' }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                stroke={CHART_COLORS.axis}
                style={{ fontSize: '13px' }}
                tickLine={false}
                axisLine={false}
                tickFormatter={formatCompact}
              />
              <Tooltip formatter={(v: number) => formatMoney(v)} contentStyle={TOOLTIP_STYLE} />
              <Bar dataKey="valor" fill={CHART_COLORS.neutral1} name="Valor" radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-xl border border-japhub-gray-medium/15 bg-white p-5 transition-all duration-200">
          <h3 className="text-base font-semibold text-japhub-black">Distribuição por tipo</h3>
          <p className="mb-3 text-sm text-japhub-gray-medium">Percentual por forma de recebimento</p>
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
                    <span className="text-japhub-gray-medium">{item.name}</span>
                  </div>
                  <span className="font-semibold tabular-nums text-japhub-gray-dark">{item.value}%</span>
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
