import { useState } from 'react';
import { ArrowLeft, CheckCircle, XCircle, AlertCircle, RefreshCw, Download, Upload, Search, Filter, Eye, Link2, Clock, TrendingUp, FileText, Calendar, DollarSign, Building2, ChevronDown, ChevronUp, ExternalLink, CheckCheck, X } from 'lucide-react';

export interface ConciliacaoPanelProps {
  /** Opcional: navegar para outra seção (ex.: 'dashboard') */
  onNavigate?: (section: string) => void;
}

interface Transacao {
  id: number;
  tipo: 'extrato' | 'erp' | 'conciliado';
  status: 'TUDO_CONCILIADO' | 'DIVERGENTE_BANCO' | 'NAO_ENCONTRADO_NO_SISTEMA' | 'DIVERGENTE_SISTEMA' | 'PROCESSANDO';
  dataTransacao: string;
  dataProcessamento: string;
  cliente?: string;
  doc?: string;
  valor: number;
  valorSistema?: number;
  descricao: string;
  historico?: string;
  numeroDocumento?: string;
  banco?: string;
  agencia?: string;
  conta?: string;
  tituloId?: number;
  motivoErro?: string;
  sugestoesConciliacao?: number[];
  origemDrive?: boolean;
  origemERP?: boolean;
  entrada?: number;
  saida?: number;
  entrada_banco?: number;
  saida_banco?: number;
}

const mockTransacoes: Transacao[] = [
  {
    id: 1,
    tipo: 'conciliado',
    status: 'TUDO_CONCILIADO',
    dataTransacao: '05/03/2026',
    dataProcessamento: '05/03/2026 14:23',
    cliente: 'Bemol',
    doc: '04.149.079/0001-34',
    valor: 45000,
    historico: 'TED RECEBIDA - BEMOL LTDA',
    descricao: 'Conciliado automaticamente',
    numeroDocumento: '1001',
    banco: 'Banco do Brasil',
    agencia: '1234',
    conta: '12345-6',
    tituloId: 1001,
    entrada: 45000,
    saida: 0,
    origemDrive: true,
    origemERP: true
  },
  {
    id: 5,
    tipo: 'conciliado',
    status: 'TUDO_CONCILIADO',
    dataTransacao: '01/03/2026',
    dataProcessamento: '05/03/2026 11:20',
    cliente: 'Carrefour',
    doc: '45.543.915/0001-81',
    valor: 98500,
    historico: 'BOLETO LIQUIDADO',
    descricao: 'Match exato entre banco e sistema',
    numeroDocumento: '1005',
    banco: 'Caixa Econômica',
    conta: '67890-1',
    tituloId: 1005,
    entrada: 98500,
    saida: 0,
    origemDrive: true,
    origemERP: true
  },
  {
    id: 8,
    tipo: 'conciliado',
    status: 'TUDO_CONCILIADO',
    dataTransacao: '26/02/2026',
    dataProcessamento: '05/03/2026 15:40',
    cliente: 'Casas Bahia',
    doc: '59.291.534/0001-03',
    valor: 29666.67,
    historico: 'ACORDO PARCIAL - PAGAMENTO 1/3',
    descricao: 'Parcela de acordo conciliada',
    numeroDocumento: '1007',
    banco: 'Bradesco',
    conta: '11111-2',
    tituloId: 1007,
    entrada: 29666.67,
    saida: 0,
    origemDrive: true,
    origemERP: true
  },
  
  {
    id: 2,
    tipo: 'extrato',
    status: 'NAO_ENCONTRADO_NO_SISTEMA',
    dataTransacao: '04/03/2026',
    dataProcessamento: '05/03/2026 08:15',
    valor: 32500,
    historico: 'PIX RECEBIDO',
    descricao: 'Lançamento encontrado no extrato bancário, mas não localizado no sistema ERP',
    numeroDocumento: '1002',
    banco: 'Itaú',
    conta: '22222-3',
    entrada_banco: 32500,
    saida_banco: 0,
    origemDrive: true,
    origemERP: false,
    sugestoesConciliacao: [1002, 1003],
    motivoErro: 'Transação presente no extrato bancário não possui correspondência no sistema'
  },
  {
    id: 7,
    tipo: 'extrato',
    status: 'NAO_ENCONTRADO_NO_SISTEMA',
    dataTransacao: '27/02/2026',
    dataProcessamento: '05/03/2026 13:15',
    valor: 56000,
    historico: 'PIX RECEBIDO - CNPJ 12.345.678/0001-90',
    descricao: 'Pagamento não identificado no ERP',
    banco: 'Nubank',
    conta: '33333-4',
    entrada_banco: 56000,
    saida_banco: 0,
    origemDrive: true,
    origemERP: false,
    sugestoesConciliacao: [1006, 1008],
    motivoErro: 'Cliente não cadastrado ou documento não encontrado'
  },
  {
    id: 9,
    tipo: 'extrato',
    status: 'NAO_ENCONTRADO_NO_SISTEMA',
    dataTransacao: '25/02/2026',
    dataProcessamento: '05/03/2026 16:00',
    valor: 15750,
    historico: 'TED RECEBIDA - PAGAMENTO DUPLICATA',
    descricao: 'Entrada no banco sem registro no sistema',
    banco: 'Santander',
    conta: '44444-5',
    entrada_banco: 15750,
    saida_banco: 0,
    origemDrive: true,
    origemERP: false,
    motivoErro: 'Possível pagamento de cliente não cadastrado'
  },
  
  {
    id: 4,
    tipo: 'extrato',
    status: 'DIVERGENTE_BANCO',
    dataTransacao: '02/03/2026',
    dataProcessamento: '05/03/2026 10:45',
    cliente: 'Ambev',
    doc: '07.526.557/0001-00',
    valor: 125000,
    valorSistema: 125500,
    historico: 'TED RECEBIDA',
    descricao: 'Valor divergente entre banco e sistema',
    numeroDocumento: '1004',
    banco: 'Santander',
    conta: '55555-6',
    tituloId: 1004,
    entrada: 125000,
    saida: 0,
    origemDrive: true,
    origemERP: true,
    motivoErro: 'Divergência de R$ 500,00 - Banco: R$ 125.000,00 | Sistema: R$ 125.500,00'
  },
  {
    id: 10,
    tipo: 'extrato',
    status: 'DIVERGENTE_BANCO',
    dataTransacao: '24/02/2026',
    dataProcessamento: '05/03/2026 17:30',
    cliente: 'Magazine Luiza',
    doc: '47.960.950/0001-21',
    valor: 78900,
    valorSistema: 79000,
    historico: 'BOLETO LIQUIDADO COM DESCONTO',
    descricao: 'Possível desconto concedido não registrado',
    numeroDocumento: '1003',
    banco: 'Bradesco',
    conta: '66666-7',
    tituloId: 1003,
    entrada: 78900,
    saida: 0,
    origemDrive: true,
    origemERP: true,
    motivoErro: 'Diferença de R$ 100,00 - Provável desconto de pontualidade'
  },
  {
    id: 11,
    tipo: 'extrato',
    status: 'DIVERGENTE_BANCO',
    dataTransacao: '23/02/2026',
    dataProcessamento: '05/03/2026 18:00',
    cliente: 'Renner',
    doc: '92.754.738/0001-62',
    valor: 55850,
    valorSistema: 56000,
    historico: 'PIX - PAGAMENTO COM DESCONTO',
    descricao: 'Valor recebido menor que o esperado',
    numeroDocumento: '1006',
    banco: 'Itaú',
    conta: '77777-8',
    tituloId: 1006,
    entrada: 55850,
    saida: 0,
    origemDrive: true,
    origemERP: true,
    motivoErro: 'Diferença de R$ 150,00 - Verificar acordo de desconto'
  }
];

export function ConciliacaoPanel({ onNavigate }: ConciliacaoPanelProps) {
  const [activeTab, setActiveTab] = useState<'todos' | 'conciliados' | 'pendentes' | 'erros'>('todos');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterBanco, setFilterBanco] = useState<string>('Todos');
  const [filterPeriodo, setFilterPeriodo] = useState<string>('hoje');
  const [showConciliacaoModal, setShowConciliacaoModal] = useState(false);
  const [selectedTransacao, setSelectedTransacao] = useState<Transacao | null>(null);
  const [expandedTransaction, setExpandedTransaction] = useState<number | null>(null);

  const bancosDisponiveis = ['Todos', ...Array.from(new Set(mockTransacoes.filter(t => t.banco).map(t => t.banco!)))];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'TUDO_CONCILIADO':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'NAO_ENCONTRADO_NO_SISTEMA':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'DIVERGENTE_BANCO':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'DIVERGENTE_SISTEMA':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'PROCESSANDO':
        return 'bg-gray-100 text-gray-800 border-gray-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'TUDO_CONCILIADO':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'NAO_ENCONTRADO_NO_SISTEMA':
        return <AlertCircle className="w-5 h-5 text-yellow-600" />;
      case 'DIVERGENTE_BANCO':
        return <XCircle className="w-5 h-5 text-orange-600" />;
      case 'DIVERGENTE_SISTEMA':
        return <Clock className="w-5 h-5 text-blue-600" />;
      case 'PROCESSANDO':
        return <RefreshCw className="w-5 h-5 text-[#827F7F] animate-spin" />;
      default:
        return <FileText className="w-5 h-5 text-[#827F7F]" />;
    }
  };

  const filteredTransacoes = mockTransacoes.filter(transacao => {
    const matchSearch = 
      transacao.descricao.toLowerCase().includes(searchTerm.toLowerCase()) ||
      transacao.historico?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      transacao.cliente?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      transacao.doc?.includes(searchTerm) ||
      transacao.numeroDocumento?.includes(searchTerm) ||
      transacao.id.toString().includes(searchTerm);
    
    const matchBanco = filterBanco === 'Todos' || transacao.banco === filterBanco;
    
    const matchTab = 
      activeTab === 'todos' ||
      (activeTab === 'conciliados' && transacao.status === 'TUDO_CONCILIADO') ||
      (activeTab === 'pendentes' && (transacao.status === 'NAO_ENCONTRADO_NO_SISTEMA' || transacao.status === 'DIVERGENTE_BANCO' || transacao.status === 'DIVERGENTE_SISTEMA')) ||
      (activeTab === 'erros' && (transacao.status === 'NAO_ENCONTRADO_NO_SISTEMA' || transacao.status === 'DIVERGENTE_BANCO'));
    
    return matchSearch && matchBanco && matchTab;
  });

  const totalTransacoes = mockTransacoes.length;
  const totalConciliados = mockTransacoes.filter(t => t.status === 'TUDO_CONCILIADO').length;
  const totalDivergentes = mockTransacoes.filter(t => t.status === 'DIVERGENTE_BANCO' || t.status === 'DIVERGENTE_SISTEMA').length;
  const totalNaoEncontrados = mockTransacoes.filter(t => t.status === 'NAO_ENCONTRADO_NO_SISTEMA').length;
  const totalPendentes = totalDivergentes + totalNaoEncontrados;
  const totalErros = totalDivergentes + totalNaoEncontrados;
  
  const valorConciliado = mockTransacoes.filter(t => t.status === 'TUDO_CONCILIADO').reduce((sum, t) => sum + t.valor, 0);
  const valorPendente = mockTransacoes.filter(t => t.status !== 'TUDO_CONCILIADO').reduce((sum, t) => sum + t.valor, 0);
  
  const taxaConciliacao = ((totalConciliados / totalTransacoes) * 100).toFixed(1);

  return (
    <div className="min-h-screen bg-[#F0EFEE] px-10 py-8">
      <div className="max-w-[1440px] mx-auto">
        {/* Header */}
        <div className="mb-6">
          {onNavigate && (
            <button
              onClick={() => onNavigate('dashboard')}
              className="flex items-center gap-2 text-[#827F7F] hover:text-black mb-4 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span className="text-[14px] font-medium">Voltar ao Dashboard</span>
            </button>
          )}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-[30px] font-bold text-black">Conciliação Bancária</h1>
              <p className="text-[14px] text-[#827F7F] mt-1">Cruzamento automático de extratos bancários e ERP</p>
            </div>
            <div className="flex items-center gap-3">
              <button className="px-4 py-2.5 h-11 bg-white border border-[#F0EFEE] hover:bg-[#F0EFEE] text-black text-[14px] font-medium rounded-[12px] transition-all duration-200 flex items-center gap-2">
                <Upload className="w-4 h-4" />
                <span className="hidden sm:inline">Importar Extrato</span>
              </button>
              <button className="px-4 py-2.5 h-11 bg-black hover:bg-[#3E3F40] text-white text-[14px] font-semibold rounded-[12px] shadow-md hover:shadow-lg transition-all duration-200 flex items-center gap-2">
                <RefreshCw className="w-4 h-4" />
                <span className="hidden sm:inline">Processar Drive</span>
              </button>
            </div>
          </div>
        </div>

        {/* Métricas Principais */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
          <div className="bg-white rounded-[20px] border border-[#F0EFEE] p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="text-[12px] text-[#827F7F] mb-1">Total de Transações</p>
                <p className="text-[24px] font-bold text-black">{totalTransacoes}</p>
              </div>
              <div className="w-10 h-10 rounded-[12px] bg-gradient-to-br from-gray-600 to-gray-700 flex items-center justify-center">
                <FileText className="w-5 h-5 text-white" />
              </div>
            </div>
            <div className="flex items-center gap-2 text-[12px] text-[#827F7F]">
              <Calendar className="w-3 h-3" />
              <span>Hoje</span>
            </div>
          </div>

          <div className="bg-white rounded-[20px] border border-[#F0EFEE] p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="text-[12px] text-[#827F7F] mb-1">Conciliados</p>
                <p className="text-[24px] font-bold text-green-600">{totalConciliados}</p>
              </div>
              <div className="w-10 h-10 rounded-[12px] bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-white" />
              </div>
            </div>
            <div className="flex items-center gap-2 text-[12px]">
              <span className="text-[#827F7F]">Valor:</span>
              <span className="font-bold text-green-600">R$ {valorConciliado.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
            </div>
          </div>

          <div className="bg-white rounded-[20px] border border-[#F0EFEE] p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="text-[12px] text-[#827F7F] mb-1">Pendentes</p>
                <p className="text-[24px] font-bold text-yellow-600">{totalPendentes}</p>
              </div>
              <div className="w-10 h-10 rounded-[12px] bg-gradient-to-br from-yellow-500 to-yellow-600 flex items-center justify-center">
                <Clock className="w-5 h-5 text-white" />
              </div>
            </div>
            <div className="flex items-center gap-2 text-[12px]">
              <span className="text-[#827F7F]">Valor:</span>
              <span className="font-bold text-yellow-600">R$ {valorPendente.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
            </div>
          </div>

          <div className="bg-white rounded-[20px] border border-[#F0EFEE] p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="text-[12px] text-[#827F7F] mb-1">Divergências</p>
                <p className="text-[24px] font-bold text-orange-600">{totalErros}</p>
              </div>
              <div className="w-10 h-10 rounded-[12px] bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center">
                <AlertCircle className="w-5 h-5 text-white" />
              </div>
            </div>
            <div className="flex items-center gap-2 text-[12px]">
              <span className="text-[#827F7F]">Não encontrados:</span>
              <span className="font-bold text-yellow-600">{totalNaoEncontrados}</span>
              <span className="text-[#827F7F]">|</span>
              <span className="text-[#827F7F]">Valores:</span>
              <span className="font-bold text-orange-600">{totalDivergentes}</span>
            </div>
          </div>

          <div className="bg-white rounded-[20px] border border-[#F0EFEE] p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="text-[12px] text-[#827F7F] mb-1">Taxa de Conciliação</p>
                <p className="text-[24px] font-bold text-blue-600">{taxaConciliacao}%</p>
              </div>
              <div className="w-10 h-10 rounded-[12px] bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-white" />
              </div>
            </div>
            <div className="flex items-center gap-2 text-[12px]">
              <span className={`font-bold ${parseFloat(taxaConciliacao) >= 80 ? 'text-green-600' : 'text-orange-600'}`}>
                {parseFloat(taxaConciliacao) >= 80 ? 'Excelente' : 'Atenção'}
              </span>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-[20px] border border-[#F0EFEE] shadow-sm mb-6">
          <div className="border-b border-[#F0EFEE] px-6 py-3">
            <div className="flex items-center gap-2 overflow-x-auto">
              <button
                onClick={() => setActiveTab('todos')}
                className={`px-4 py-2 text-[14px] font-semibold rounded-[12px] transition-colors whitespace-nowrap ${
                  activeTab === 'todos'
                    ? 'bg-black text-white'
                    : 'text-[#827F7F] hover:text-black hover:bg-[#F0EFEE]'
                }`}
              >
                Todas ({totalTransacoes})
              </button>
              <button
                onClick={() => setActiveTab('conciliados')}
                className={`px-4 py-2 text-[14px] font-semibold rounded-[12px] transition-colors whitespace-nowrap flex items-center gap-2 ${
                  activeTab === 'conciliados'
                    ? 'bg-green-600 text-white'
                    : 'text-[#827F7F] hover:text-green-600 hover:bg-green-50'
                }`}
              >
                <CheckCircle className="w-4 h-4" />
                Conciliados ({totalConciliados})
              </button>
              <button
                onClick={() => setActiveTab('pendentes')}
                className={`px-4 py-2 text-[14px] font-semibold rounded-[12px] transition-colors whitespace-nowrap flex items-center gap-2 ${
                  activeTab === 'pendentes'
                    ? 'bg-yellow-600 text-white'
                    : 'text-[#827F7F] hover:text-yellow-600 hover:bg-yellow-50'
                }`}
              >
                <Clock className="w-4 h-4" />
                Pendentes ({totalPendentes})
              </button>
              <button
                onClick={() => setActiveTab('erros')}
                className={`px-4 py-2 text-[14px] font-semibold rounded-[12px] transition-colors whitespace-nowrap flex items-center gap-2 ${
                  activeTab === 'erros'
                    ? 'bg-orange-600 text-white'
                    : 'text-[#827F7F] hover:text-orange-600 hover:bg-orange-50'
                }`}
              >
                <AlertCircle className="w-4 h-4" />
                Divergências ({totalErros})
              </button>
            </div>
          </div>

          {/* Filters */}
          <div className="p-4 sm:p-6 border-b border-[#F0EFEE]">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="relative sm:col-span-2">
                <Search className="w-4 h-4 text-[#827F7F] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Buscar por cliente, documento, descrição ou ID..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full h-11 pl-10 pr-4 bg-white border border-[#F0EFEE] rounded-[12px] text-[14px] focus:border-black focus:ring-1 focus:ring-black transition-colors"
                />
              </div>

              <select
                value={filterBanco}
                onChange={(e) => setFilterBanco(e.target.value)}
                className="w-full h-11 px-4 bg-white border border-[#F0EFEE] rounded-[12px] text-[14px] focus:border-black focus:ring-1 focus:ring-black transition-colors"
              >
                {bancosDisponiveis.map(banco => (
                  <option key={banco} value={banco}>{banco}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Lista de Transações */}
          <div className="divide-y divide-[#F0EFEE]">
            {filteredTransacoes.length > 0 ? (
              filteredTransacoes.map((transacao) => (
                <div key={transacao.id} className="p-6 hover:bg-[#F0EFEE] transition-colors">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-4 flex-1">
                      <div className="mt-1">
                        {getStatusIcon(transacao.status)}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-4 mb-2">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <h3 className="text-[16px] font-bold text-black">{transacao.historico || transacao.descricao}</h3>
                              <span className={`px-3 py-1 text-[12px] font-semibold rounded-full border ${getStatusColor(transacao.status)}`}>
                                {transacao.status === 'TUDO_CONCILIADO' && '✓ Conciliado'}
                                {transacao.status === 'NAO_ENCONTRADO_NO_SISTEMA' && '! Não Encontrado'}
                                {transacao.status === 'DIVERGENTE_BANCO' && '⚠ Divergente'}
                                {transacao.status === 'DIVERGENTE_SISTEMA' && 'Sistema'}
                                {transacao.status === 'PROCESSANDO' && 'Processando...'}
                              </span>
                            </div>
                            
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-[14px]">
                              <div>
                                <p className="text-[12px] text-[#827F7F] mb-1">Data da Transação</p>
                                <p className="font-semibold text-black">{transacao.dataTransacao}</p>
                              </div>
                              
                              {transacao.cliente && (
                                <div>
                                  <p className="text-[12px] text-[#827F7F] mb-1">Cliente</p>
                                  <p className="font-semibold text-black">{transacao.cliente}</p>
                                  <p className="text-[12px] text-[#827F7F]">{transacao.doc}</p>
                                </div>
                              )}
                              
                              <div>
                                <p className="text-[12px] text-[#827F7F] mb-1">Valor</p>
                                <p className="text-[18px] font-bold text-black">
                                  R$ {transacao.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                </p>
                              </div>
                              
                              {transacao.banco && (
                                <div>
                                  <p className="text-[12px] text-[#827F7F] mb-1">Banco</p>
                                  <p className="font-semibold text-black">{transacao.banco}</p>
                                  {transacao.agencia && transacao.conta && (
                                    <p className="text-[12px] text-[#827F7F]">Ag: {transacao.agencia} / Cc: {transacao.conta}</p>
                                  )}
                                </div>
                              )}
                            </div>

                            {transacao.numeroDocumento && (
                              <div className="mt-3 flex items-center gap-4 text-[12px]">
                                <span className="text-[#827F7F]">Doc: <span className="font-semibold text-black">{transacao.numeroDocumento}</span></span>
                                {transacao.tituloId && (
                                  <span className="text-[#827F7F]">Título ID: <span className="font-semibold text-black">#{transacao.tituloId}</span></span>
                                )}
                              </div>
                            )}

                            {/* Origem da Informação */}
                            <div className="mt-3 flex items-center gap-2">
                              <span className="text-[12px] text-[#827F7F]">Origem:</span>
                              <div className="flex items-center gap-2">
                                {transacao.origemDrive && (
                                  <span className="px-2 py-1 bg-blue-100 text-blue-700 text-[12px] font-medium rounded">Drive</span>
                                )}
                                {transacao.origemERP && (
                                  <span className="px-2 py-1 bg-purple-100 text-purple-700 text-[12px] font-medium rounded">ERP</span>
                                )}
                              </div>
                            </div>

                            {/* Mensagem de Erro */}
                            {transacao.motivoErro && (
                              <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-[12px]">
                                <div className="flex items-start gap-2">
                                  <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" />
                                  <div>
                                    <p className="text-[12px] font-semibold text-red-900 mb-1">Motivo do Erro:</p>
                                    <p className="text-[12px] text-red-700">{transacao.motivoErro}</p>
                                  </div>
                                </div>
                              </div>
                            )}

                            {/* Sugestões de Conciliação */}
                            {transacao.sugestoesConciliacao && transacao.sugestoesConciliacao.length > 0 && (
                              <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded-[12px]">
                                <div className="flex items-start gap-2">
                                  <AlertCircle className="w-4 h-4 text-yellow-600 mt-0.5 flex-shrink-0" />
                                  <div className="flex-1">
                                    <p className="text-[12px] font-semibold text-yellow-900 mb-2">
                                      {transacao.sugestoesConciliacao.length} {transacao.sugestoesConciliacao.length === 1 ? 'sugestão encontrada' : 'sugestões encontradas'}:
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                      {transacao.sugestoesConciliacao.map((sugestao) => (
                                        <span key={sugestao} className="px-2 py-1 bg-white border border-yellow-300 text-yellow-800 text-[12px] font-medium rounded">
                                          Título #{sugestao}
                                        </span>
                                      ))}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Processamento */}
                        <div className="mt-3 pt-3 border-t border-[#F0EFEE] flex items-center justify-between">
                          <div className="flex items-center gap-2 text-[12px] text-[#827F7F]">
                            <Clock className="w-3 h-3" />
                            <span>Processado em {transacao.dataProcessamento}</span>
                          </div>
                          
                          <div className="flex items-center gap-2">
                            {transacao.status === 'TUDO_CONCILIADO' && (
                              <button
                                onClick={() => {
                                  setSelectedTransacao(transacao);
                                  setShowConciliacaoModal(true);
                                }}
                                className="px-3 py-1.5 bg-white border border-[#F0EFEE] hover:bg-[#F0EFEE] text-black text-[12px] font-medium rounded-[12px] transition-all duration-200 flex items-center gap-1"
                              >
                                <Eye className="w-3 h-3" />
                                Detalhes
                              </button>
                            )}
                            
                            {transacao.status === 'NAO_ENCONTRADO_NO_SISTEMA' && (
                              <button
                                onClick={() => {
                                  setSelectedTransacao(transacao);
                                  setShowConciliacaoModal(true);
                                }}
                                className="px-3 py-1.5 bg-gradient-to-r from-yellow-600 to-yellow-700 hover:from-yellow-700 hover:to-yellow-800 text-white text-[12px] font-semibold rounded-[12px] shadow-md transition-all duration-200 flex items-center gap-1"
                              >
                                <Link2 className="w-3 h-3" />
                                Conciliar Manualmente
                              </button>
                            )}
                            
                            {transacao.status === 'DIVERGENTE_BANCO' && (
                              <button
                                onClick={() => {
                                  setSelectedTransacao(transacao);
                                  setShowConciliacaoModal(true);
                                }}
                                className="px-3 py-1.5 bg-gradient-to-r from-orange-600 to-orange-700 hover:from-orange-700 hover:to-orange-800 text-white text-[12px] font-semibold rounded-[12px] shadow-md transition-all duration-200 flex items-center gap-1"
                              >
                                <AlertCircle className="w-3 h-3" />
                                Resolver Divergência
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-12 text-center">
                <FileText className="w-12 h-12 text-[#827F7F] mx-auto mb-4" />
                <p className="text-[14px] text-[#827F7F] mb-1">Nenhuma transação encontrada</p>
                <p className="text-[12px] text-[#827F7F]">Ajuste os filtros ou faça uma nova busca</p>
              </div>
            )}
          </div>

          {filteredTransacoes.length > 0 && (
            <div className="px-6 py-4 border-t border-[#F0EFEE] flex items-center justify-between">
              <div className="text-[14px] text-[#827F7F]">
                Mostrando {filteredTransacoes.length} {filteredTransacoes.length === 1 ? 'transação' : 'transações'}
                {filteredTransacoes.length !== mockTransacoes.length && ` de ${mockTransacoes.length} total`}
              </div>
              <button className="px-4 py-2 h-11 bg-white border border-[#F0EFEE] hover:bg-[#F0EFEE] text-black text-[14px] font-medium rounded-[12px] transition-all duration-200 flex items-center gap-2">
                <Download className="w-4 h-4" />
                Exportar Resultados
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Modal de Conciliação/Detalhes */}
      {showConciliacaoModal && selectedTransacao && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowConciliacaoModal(false)}>
          <div className="bg-white rounded-[24px] max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-[#F0EFEE] flex items-center justify-between sticky top-0 bg-white z-10 rounded-t-[24px]">
              <div>
                <h2 className="text-[20px] font-bold text-black">
                  {selectedTransacao.status === 'TUDO_CONCILIADO' ? 'Detalhes da Conciliação' : 
                   selectedTransacao.status === 'DIVERGENTE_BANCO' ? 'Resolver Divergência de Valor' :
                   selectedTransacao.status === 'NAO_ENCONTRADO_NO_SISTEMA' ? 'Conciliar Transação Não Identificada' :
                   'Detalhes da Transação'}
                </h2>
                <p className="text-[14px] text-[#827F7F]">ID: #{selectedTransacao.id} | {selectedTransacao.banco} - Conta: {selectedTransacao.conta}</p>
              </div>
              <button onClick={() => setShowConciliacaoModal(false)} className="text-[#827F7F] hover:text-black transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Status */}
              <div className="flex items-center justify-between p-4 rounded-[20px] border-2" style={{
                backgroundColor: selectedTransacao.status === 'TUDO_CONCILIADO' ? '#f0fdf4' :
                                selectedTransacao.status === 'DIVERGENTE_BANCO' ? '#fff7ed' :
                                selectedTransacao.status === 'NAO_ENCONTRADO_NO_SISTEMA' ? '#fefce8' : '#f8fafc',
                borderColor: selectedTransacao.status === 'TUDO_CONCILIADO' ? '#86efac' :
                            selectedTransacao.status === 'DIVERGENTE_BANCO' ? '#fdba74' :
                            selectedTransacao.status === 'NAO_ENCONTRADO_NO_SISTEMA' ? '#fde047' : '#e2e8f0'
              }}>
                <div className="flex items-center gap-3">
                  {getStatusIcon(selectedTransacao.status)}
                  <div>
                    <p className="text-[14px] font-bold text-black">
                      {selectedTransacao.status === 'TUDO_CONCILIADO' && '✓ Transação Conciliada com Sucesso'}
                      {selectedTransacao.status === 'NAO_ENCONTRADO_NO_SISTEMA' && '! Lançamento Não Encontrado no Sistema ERP'}
                      {selectedTransacao.status === 'DIVERGENTE_BANCO' && '⚠ Divergência de Valor Identificada'}
                      {selectedTransacao.status === 'DIVERGENTE_SISTEMA' && 'Lançamento Apenas no Sistema'}
                    </p>
                    <p className="text-[12px] text-[#827F7F]">Processado automaticamente em {selectedTransacao.dataProcessamento}</p>
                  </div>
                </div>
              </div>

              {/* Dados da Transação Bancária */}
              <div className="bg-blue-50 rounded-[20px] p-5 border border-blue-200">
                <h3 className="text-[14px] font-bold text-black mb-4 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-blue-600" />
                  Dados do Extrato Bancário (Drive)
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-[12px] text-[#827F7F] mb-1">Descrição</p>
                    <p className="text-[14px] font-semibold text-black">{selectedTransacao.descricao}</p>
                  </div>
                  <div>
                    <p className="text-[12px] text-[#827F7F] mb-1">Valor</p>
                    <p className="text-[18px] font-bold text-black">
                      R$ {selectedTransacao.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </p>
                  </div>
                  <div>
                    <p className="text-[12px] text-[#827F7F] mb-1">Data</p>
                    <p className="text-[14px] font-semibold text-black">{selectedTransacao.dataTransacao}</p>
                  </div>
                  {selectedTransacao.banco && (
                    <div>
                      <p className="text-[12px] text-[#827F7F] mb-1">Banco</p>
                      <p className="text-[14px] font-semibold text-black">{selectedTransacao.banco}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Dados do ERP */}
              {selectedTransacao.origemERP && (
                <div className="bg-purple-50 rounded-[20px] p-5 border border-purple-200">
                  <h3 className="text-[14px] font-bold text-black mb-4 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-purple-600" />
                    Dados do Sistema ERP
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    {selectedTransacao.cliente && (
                      <>
                        <div>
                          <p className="text-[12px] text-[#827F7F] mb-1">Cliente</p>
                          <p className="text-[14px] font-semibold text-black">{selectedTransacao.cliente}</p>
                        </div>
                        <div>
                          <p className="text-[12px] text-[#827F7F] mb-1">CPF/CNPJ</p>
                          <p className="text-[14px] font-semibold text-black">{selectedTransacao.doc}</p>
                        </div>
                      </>
                    )}
                    {selectedTransacao.numeroDocumento && (
                      <div>
                        <p className="text-[12px] text-[#827F7F] mb-1">Número do Documento</p>
                        <p className="text-[14px] font-semibold text-black">{selectedTransacao.numeroDocumento}</p>
                      </div>
                    )}
                    {selectedTransacao.tituloId && (
                      <div>
                        <p className="text-[12px] text-[#827F7F] mb-1">ID do Título</p>
                        <p className="text-[14px] font-semibold text-black">#{selectedTransacao.tituloId}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Erro */}
              {selectedTransacao.motivoErro && (
                <div className="bg-red-50 rounded-[20px] p-5 border border-red-200">
                  <h3 className="text-[14px] font-bold text-red-900 mb-3 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4" />
                    Detalhes do Erro
                  </h3>
                  <p className="text-[14px] text-red-700">{selectedTransacao.motivoErro}</p>
                  
                  {selectedTransacao.status !== 'TUDO_CONCILIADO' && (
                    <div className="mt-4 pt-4 border-t border-red-200">
                      <p className="text-[12px] font-semibold text-red-900 mb-2">Ações recomendadas:</p>
                      <ul className="space-y-1 text-[12px] text-red-700">
                        <li>• Verificar o formato do arquivo de extrato</li>
                        <li>• Confirmar os dados do cliente no sistema</li>
                        <li>• Processar novamente o arquivo</li>
                        <li>• Contatar o suporte técnico se o erro persistir</li>
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* Sugestões */}
              {selectedTransacao.sugestoesConciliacao && selectedTransacao.sugestoesConciliacao.length > 0 && (
                <div className="bg-yellow-50 rounded-[20px] p-5 border border-yellow-200">
                  <h3 className="text-[14px] font-bold text-yellow-900 mb-3 flex items-center gap-2">
                    <CheckCheck className="w-4 h-4" />
                    Títulos Sugeridos para Conciliação
                  </h3>
                  <div className="space-y-2">
                    {selectedTransacao.sugestoesConciliacao.map((sugestao) => (
                      <div key={sugestao} className="p-3 bg-white border border-yellow-300 rounded-[12px] flex items-center justify-between">
                        <div>
                          <p className="text-[14px] font-semibold text-black">Título #{sugestao}</p>
                          <p className="text-[12px] text-[#827F7F]">Similaridade: 92%</p>
                        </div>
                        <button className="px-3 py-1.5 h-11 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white text-[12px] font-semibold rounded-[12px] shadow-md transition-all duration-200">
                          Conciliar
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Histórico de Conciliação */}
              {selectedTransacao.status === 'TUDO_CONCILIADO' && (
                <div className="bg-[#F0EFEE] rounded-[20px] p-5 border border-[#F0EFEE]">
                  <h3 className="text-[14px] font-bold text-black mb-3">Histórico de Conciliação</h3>
                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="w-2 h-2 rounded-full bg-green-500 mt-1.5"></div>
                      <div className="flex-1">
                        <p className="text-[12px] font-semibold text-black">Conciliação Automática Realizada</p>
                        <p className="text-[12px] text-[#827F7F]">{selectedTransacao.dataProcessamento}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-2 h-2 rounded-full bg-blue-500 mt-1.5"></div>
                      <div className="flex-1">
                        <p className="text-[12px] font-semibold text-black">Extrato Processado do Drive</p>
                        <p className="text-[12px] text-[#827F7F]">{selectedTransacao.dataProcessamento}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-2 h-2 rounded-full bg-purple-500 mt-1.5"></div>
                      <div className="flex-1">
                        <p className="text-[12px] font-semibold text-black">Dados do ERP Sincronizados</p>
                        <p className="text-[12px] text-[#827F7F]">{selectedTransacao.dataProcessamento}</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-[#F0EFEE] flex gap-3 justify-end sticky bottom-0 bg-white rounded-b-[24px]">
              <button
                onClick={() => setShowConciliacaoModal(false)}
                className="px-6 py-2.5 h-11 bg-transparent border border-[#F0EFEE] hover:bg-[#F0EFEE] text-black text-[14px] font-medium rounded-[12px] transition-all duration-200"
              >
                {selectedTransacao.status === 'TUDO_CONCILIADO' ? 'Fechar' : 'Cancelar'}
              </button>
              {selectedTransacao.status !== 'TUDO_CONCILIADO' && (
                <button className="px-6 py-2.5 h-11 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white text-[14px] font-semibold rounded-[12px] shadow-md hover:shadow-lg transition-all duration-200 flex items-center gap-2">
                  <CheckCircle className="w-4 h-4" />
                  {selectedTransacao.status === 'DIVERGENTE_BANCO' ? 'Aceitar Divergência' : 'Confirmar Conciliação Manual'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
