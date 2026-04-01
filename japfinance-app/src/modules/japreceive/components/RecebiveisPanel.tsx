import { useState, useMemo, useEffect } from 'react';
import clsx from 'clsx';
import {
  TrendingUp,
  DollarSign,
  CreditCard,
  FileText,
  Building,
  Download,
  Eye,
  BarChart3,
  PieChart,
  X,
  AlertTriangle,
  CheckSquare,
  Info,
  Edit2,
  Save,
  ArrowLeft,
} from 'lucide-react';
import { BarChart, Bar, PieChart as RePieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { UnidentifiedCard, type NaoIdentificadosView } from './UnidentifiedCard';
import { unidentifiedListCounts } from './unidentifiedMockData';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import { PageToolbar, DesignTokens } from '@japhub/shared';
import {
  jappayMetricGrid4,
  jappaySelect,
  jappaySurfaceCard,
  jappaySurfaceCardHeader,
  jappaySurfaceHeaderPadding,
  jappayStatTile,
  jappayIconTile,
} from '../../jappay/jappayUi';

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

  const previsaoDiaPixBoleto = mockReceivables
    .filter(r => r.tipo === 'Boleto/Pix' && r.dataPrevisao === '05/03/2026')
    .reduce((sum, r) => sum + r.valor, 0);
  
  const previsaoDiaCartao = mockReceivables
    .filter(r => r.tipo === 'Cartão' && r.dataPrevisao === '05/03/2026')
    .reduce((sum, r) => sum + r.valor, 0);
  
  const previsaoDiaTed = mockReceivables
    .filter(r => r.tipo === 'Transferência/Depósito' && r.dataPrevisao === '05/03/2026')
    .reduce((sum, r) => sum + r.valor, 0);
  
  const totalGeral = mockReceivables.reduce((sum, r) => sum + r.valor, 0);

  const barChartData = [
    { name: '03/03', valor: 45000 },
    { name: '04/03', valor: 25000 },
    { name: '05/03', valor: 6575 },
    { name: '06/03', valor: 12000 },
    { name: '07/03', valor: 38000 },
    { name: '10/03', valor: 15000 },
  ];

  const pieChartData = [
    { name: 'Cartão', value: 35, color: '#3f3f46' },
    { name: 'Boleto/Pix', value: 40, color: '#52525b' },
    { name: 'Crédito Fornecedor', value: 15, color: '#71717a' },
    { name: 'Transferência', value: 10, color: '#a1a1aa' },
  ];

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

  const tableCellY = compactTable ? 'py-2' : 'py-4';
  const tableCellX = compactTable ? 'px-4' : 'px-6';

  const kpiTiles = [
    { label: 'Previsão Pix/Boleto', badge: 'Hoje' as const, value: previsaoDiaPixBoleto, Icon: FileText },
    { label: 'Previsão Cartão', badge: 'Hoje' as const, value: previsaoDiaCartao, Icon: CreditCard },
    { label: 'Previsão TED', badge: 'Hoje' as const, value: previsaoDiaTed, Icon: Building },
    { label: 'Todos os recebíveis', badge: 'Total' as const, value: totalGeral, Icon: DollarSign },
  ];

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
          filters={
            !isRecebiveisLista
              ? [
                  { id: 'pending', label: 'Pendentes', icon: AlertTriangle, badge: unidentifiedListCounts.pending },
                  { id: 'resolved', label: 'Resolvidos', icon: CheckSquare, badge: unidentifiedListCounts.resolved },
                ]
              : undefined
          }
          activeFilter={naoIdentificadosView === 'pending' ? 'pending' : naoIdentificadosView === 'resolved' ? 'resolved' : undefined}
          onFilterChange={
            !isRecebiveisLista
              ? (id) => setNaoIdentificadosView(id === 'pending' ? 'pending' : 'resolved')
              : undefined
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
              <div className="flex h-10 shrink-0 items-center gap-2">
                <label className="sr-only" htmlFor="recebiveis-filter-type">
                  Tipo de recebível
                </label>
                <select
                  id="recebiveis-filter-type"
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  className={clsx(jappaySelect, 'min-w-[10rem] max-w-[12rem]')}
                >
                  <option value="todos">Todos os Tipos</option>
                  <option value="Cartão">Cartão</option>
                  <option value="Boleto/Pix">Boleto/Pix</option>
                  <option value="Crédito Fornecedor">Crédito Fornecedor</option>
                  <option value="Transferência/Depósito">Transferência/Depósito</option>
                </select>
                <label className="sr-only" htmlFor="recebiveis-filter-status">
                  Status
                </label>
                <select
                  id="recebiveis-filter-status"
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className={clsx(jappaySelect, 'min-w-[9rem] max-w-[11rem]')}
                >
                  <option value="todos">Todos Status</option>
                  <option value="Previsto">Previsto</option>
                  <option value="Recebido">Recebido</option>
                  <option value="Atrasado">Atrasado</option>
                  <option value="Conciliado">Conciliado</option>
                </select>
              </div>
            ) : undefined
          }
          rightActions={
            isRecebiveisLista ? (
              <div className="flex h-10 shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowTypesInfo(!showTypesInfo)}
                  className="inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-zinc-200 bg-white px-3 text-sm font-medium text-japhub-gray-dark transition-colors hover:border-zinc-300"
                >
                  <Info className="h-4 w-4 shrink-0 text-japhub-gray-dark" />
                  Tipos
                </button>
                <button
                  type="button"
                  onClick={() => {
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
                  }}
                  className="inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-zinc-200 bg-white px-3 text-sm font-medium text-japhub-gray-dark transition-colors hover:border-zinc-300"
                >
                  <Download className="h-4 w-4 shrink-0 text-japhub-gray-dark" />
                  Exportar
                </button>
              </div>
            ) : undefined
          }
        />
      }
      metrics={
        isRecebiveisLista ? (
          <section className={clsx(jappayMetricGrid4, 'items-stretch')}>
            {kpiTiles.map(({ label, badge, value, Icon }) => (
              <div key={label} className={clsx(jappayStatTile.base, 'min-h-[108px] justify-between')}>
                <div className="mb-2 flex items-start justify-between gap-2">
                  <div className={jappayIconTile}>
                    <Icon className="h-4 w-4 text-japhub-gray-dark" strokeWidth={2} />
                  </div>
                  <span className="shrink-0 rounded-md bg-japhub-gray-light px-2 py-0.5 text-xs font-medium text-japhub-gray-dark">
                    {badge}
                  </span>
                </div>
                <p className="text-lg font-bold tabular-nums text-japhub-black sm:text-xl">
                  R$ {value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </p>
                <p className="mt-1 text-sm text-japhub-gray-medium">{label}</p>
              </div>
            ))}
          </section>
        ) : undefined
      }
    >
      {isRecebiveisLista ? (
        <>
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

      <UnidentifiedCard
        view="main"
        listSearchTerm=""
        onNavigatePending={() => setNaoIdentificadosView('pending')}
        onNavigateResolved={() => setNaoIdentificadosView('resolved')}
      />

      {/* Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className={jappaySurfaceCard}>
          <div className={clsx(jappaySurfaceCardHeader, jappaySurfaceHeaderPadding)}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-japhub-black flex items-center gap-2">
                <BarChart3 className="w-4 h-4" />
                Previsão de Recebimentos
              </h3>
              <div className="flex flex-wrap gap-1">
                {(['dia', 'semana', 'mes'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setSelectedPeriod(p)}
                    className={periodPill(p)}
                  >
                    {p === 'dia' ? 'Dia' : p === 'semana' ? 'Semana' : 'Mês'}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="p-5">
          <ResponsiveContainer width="100%" height={250} key="receivables-bar-container">
            <BarChart data={barChartData} key="receivables-bar-chart">
              <CartesianGrid key="receivables-bar-grid" strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis key="receivables-bar-xaxis" dataKey="name" stroke="#6B7280" style={{ fontSize: '11px' }} />
              <YAxis key="receivables-bar-yaxis" stroke="#6B7280" style={{ fontSize: '11px' }} />
              <Tooltip key="receivables-bar-tooltip" />
              <Bar key="receivables-bar-data" dataKey="valor" fill="#000000" radius={[6, 6, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
          </div>
        </div>

        <div className={jappaySurfaceCard}>
          <div className={clsx(jappaySurfaceCardHeader, jappaySurfaceHeaderPadding)}>
            <h3 className="text-sm font-bold text-japhub-black flex items-center gap-2">
              <PieChart className="w-4 h-4" />
              Distribuição por Tipo
            </h3>
          </div>
          <div className="p-5">
          <ResponsiveContainer width="100%" height={250} key="receivables-pie-container">
            <RePieChart key="receivables-pie-chart">
              <Pie
                key="receivables-pie-data"
                data={pieChartData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={85}
                fill="#8884d8"
                dataKey="value"
                isAnimationActive={false}
              >
                {pieChartData.map((entry, index) => (
                  <Cell key={`receivables-pie-cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip key="receivables-pie-tooltip" />
            </RePieChart>
          </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Tabela de Recebíveis */}
      <div className={clsx(jappaySurfaceCard, 'overflow-hidden')}>
        <div className={clsx(jappaySurfaceCardHeader, 'px-6 py-4')}>
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-japhub-black">
              Lista de Recebíveis
              <span className="ml-3 text-sm font-normal text-japhub-gray-medium">
                {filteredReceivables.length} registros
              </span>
            </h2>
            <button
              type="button"
              onClick={() => setCompactTable((v) => !v)}
              className="inline-flex h-9 shrink-0 items-center rounded-lg border border-zinc-200 bg-white px-3 text-sm font-medium text-japhub-gray-dark transition-colors hover:border-zinc-300"
            >
              {compactTable ? 'Visualização: compacta' : 'Visualização: confortável'}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-zinc-200/80 border-b border-japhub-gray-medium/15">
              <tr>
                <th className={clsx(tableCellX, 'py-3 text-left text-sm font-semibold text-japhub-gray-dark')}>Tipo</th>
                <th className={clsx(tableCellX, 'py-3 text-left text-sm font-semibold text-japhub-gray-dark')}>Descrição</th>
                <th className={clsx(tableCellX, 'py-3 text-left text-sm font-semibold text-japhub-gray-dark')}>Valor</th>
                <th className={clsx(tableCellX, 'py-3 text-left text-sm font-semibold text-japhub-gray-dark')}>Previsão</th>
                <th className={clsx(tableCellX, 'py-3 text-left text-sm font-semibold text-japhub-gray-dark')}>Banco</th>
                <th className={clsx(tableCellX, 'py-3 text-left text-sm font-semibold text-japhub-gray-dark')}>Identificação</th>
                <th className={clsx(tableCellX, 'py-3 text-left text-sm font-semibold text-japhub-gray-dark')}>Status</th>
                <th className={clsx(tableCellX, 'py-3 text-center text-sm font-semibold text-japhub-gray-dark')}>Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EFEE]">
              {pagedReceivables.map((item) => (
                <tr key={item.id} className="even:bg-japhub-gray-light/40 hover:bg-japhub-gray-light transition-colors">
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

        <div className="px-6 py-4 bg-japhub-gray-light border-t border-japhub-gray-medium/15">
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
