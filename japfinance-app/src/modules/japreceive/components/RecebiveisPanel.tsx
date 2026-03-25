import { useState } from 'react';
import { TrendingUp, DollarSign, Calendar, CreditCard, FileText, Building, Download, Eye, BarChart3, PieChart, Filter, CheckCircle, HelpCircle, X, AlertTriangle, CheckSquare, Search, RefreshCw, ChevronDown, Info, Edit2, Save } from 'lucide-react';
import { BarChart, Bar, PieChart as RePieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { UnidentifiedCard } from './UnidentifiedCard';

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
  // Dados do Boleto
  empresa?: string;
  estabelecimento?: string;
  tipoDoc?: string;
  nmTitulo?: string;
  sitCobranca?: string;
  vlNominal?: number;
  vlTitulo?: number;
  saldoTitulo?: number;
  // Dados Cliente
  doc?: string;
  tipoPessoa?: string;
  razaoSocial?: string;
  endereco?: string;
  bairro?: string;
  cep?: string;
  // Dados Contato
  telefone?: string;
  email?: string;
}

// Dados expandidos dos recebíveis com informações completas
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
    doc: '12.345.678/0001-90',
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
    cep: '14.403-471',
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
];

const mockReceivables = mockReceivablesDetailed as Receivable[];

export function RecebiveisPanel() {
  const [selectedPeriod, setSelectedPeriod] = useState<'dia' | 'semana' | 'mes'>('semana');
  const [showAuditModal, setShowAuditModal] = useState(false);
  const [showTypesInfo, setShowTypesInfo] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('todos');
  const [filterType, setFilterType] = useState<string>('todos');
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedReceivable, setSelectedReceivable] = useState<any>(null);
  const [isEditingContact, setIsEditingContact] = useState(false);
  const [editedPhone, setEditedPhone] = useState('');
  const [editedEmail, setEditedEmail] = useState('');

  const openDetailsModal = (receivable: any) => {
    setSelectedReceivable(receivable);
    setEditedPhone(receivable.telefone || '');
    setEditedEmail(receivable.email || '');
    setIsEditingContact(false);
    setShowDetailsModal(true);
  };

  const saveContactChanges = () => {
    console.log('Salvando alterações:', { telefone: editedPhone, email: editedEmail });
    setIsEditingContact(false);
  };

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
    { name: 'Cartão', value: 35, color: '#3B82F6' },
    { name: 'Boleto/Pix', value: 40, color: '#10B981' },
    { name: 'Crédito Fornecedor', value: 15, color: '#F59E0B' },
    { name: 'Transferência', value: 10, color: '#8B5CF6' },
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Previsto':
        return 'bg-blue-100 text-blue-800';
      case 'Recebido':
        return 'bg-green-100 text-green-800';
      case 'Atrasado':
        return 'bg-red-100 text-red-800';
      case 'Conciliado':
        return 'bg-purple-100 text-purple-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getTipoIcon = (tipo: string) => {
    switch (tipo) {
      case 'Cartão':
        return <CreditCard className="w-5 h-5" />;
      case 'Boleto/Pix':
        return <FileText className="w-5 h-5" />;
      case 'Crédito Fornecedor':
        return <TrendingUp className="w-5 h-5" />;
      case 'Transferência/Depósito':
        return <Building className="w-5 h-5" />;
      default:
        return <DollarSign className="w-5 h-5" />;
    }
  };

  return (
    <div className="min-h-screen bg-japhub-gray-light px-4 sm:px-6 lg:px-10 py-6 lg:py-8">
      <div className="max-w-[1440px] mx-auto">
        <header className="mb-5 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-japhub-black">Recebíveis</h1>
              <p className="text-sm text-japhub-gray-medium mt-1">Consulta e gestão de recebimentos</p>
            </div>
            <button
              type="button"
              onClick={() => setShowTypesInfo(!showTypesInfo)}
              className="px-4 py-2 h-11 shrink-0 bg-white border border-japhub-gray-light hover:bg-japhub-gray-light text-japhub-gray-medium rounded-lg transition-colors flex items-center gap-2 text-sm font-medium shadow-sm"
            >
              <Info className="w-4 h-4" />
              Sobre Tipos de Recebíveis
            </button>
        </header>

        {/* Info Tipos de Recebíveis (Colapsável) */}
        {showTypesInfo && (
          <div className="bg-white rounded-xl border border-japhub-gray-light p-6 shadow-sm mb-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-japhub-black">Tipos de Recebíveis</h2>
              <button onClick={() => setShowTypesInfo(false)} className="text-japhub-gray-medium hover:text-japhub-gray-medium">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-gradient-to-br from-blue-600 to-blue-700 text-white rounded-lg p-4">
                <div className="flex items-center gap-2 mb-3">
                  <CreditCard className="w-5 h-5" />
                  <h3 className="font-bold text-sm">Cartão</h3>
                </div>
                <ul className="text-xs space-y-1 text-blue-100">
                  <li>• Parcelas futuras</li>
                  <li>• Datas previstas</li>
                  <li>• Taxas e antecipações</li>
                </ul>
              </div>

              <div className="bg-gradient-to-br from-green-600 to-green-700 text-white rounded-lg p-4">
                <div className="flex items-center gap-2 mb-3">
                  <FileText className="w-5 h-5" />
                  <h3 className="font-bold text-sm">Boleto / Pix</h3>
                </div>
                <ul className="text-xs space-y-1 text-green-100">
                  <li>• Emissão e retorno bancário</li>
                  <li>• Identificação automática</li>
                  <li>• Título baixado automaticamente</li>
                </ul>
              </div>

              <div className="bg-gradient-to-br from-orange-600 to-orange-700 text-white rounded-lg p-4">
                <div className="flex items-center gap-2 mb-3">
                  <TrendingUp className="w-5 h-5" />
                  <h3 className="font-bold text-sm">Crédito Fornecedor</h3>
                </div>
                <ul className="text-xs space-y-1 text-orange-100">
                  <li>• Rebates e bonificações</li>
                  <li>• Notas de crédito</li>
                  <li>• Não gera cobrança</li>
                </ul>
              </div>

              <div className="bg-gradient-to-br from-purple-600 to-purple-700 text-white rounded-lg p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Building className="w-5 h-5" />
                  <h3 className="font-bold text-sm">Transferência</h3>
                </div>
                <ul className="text-xs space-y-1 text-purple-100">
                  <li>• Lançamento manual</li>
                  <li>• Vinculação ao extrato</li>
                  <li>• Link com título</li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Cards de Métricas - Previsão do Dia */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {/* Previsão Pix/Boleto */}
          <div className="bg-white rounded-xl border border-japhub-gray-light p-5 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-lg bg-green-600 flex items-center justify-center">
                <FileText className="w-5 h-5 text-white" />
              </div>
              <span className="text-xs font-medium text-green-600 bg-green-50 px-2 py-1 rounded">Hoje</span>
            </div>
            <p className="text-2xl font-bold text-japhub-black">R$ {previsaoDiaPixBoleto.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
            <p className="text-xs text-japhub-gray-medium mt-1">Previsão Pix/Boleto</p>
          </div>

          {/* Previsão Cartão */}
          <div className="bg-white rounded-xl border border-japhub-gray-light p-5 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-lg bg-blue-600 flex items-center justify-center">
                <CreditCard className="w-5 h-5 text-white" />
              </div>
              <span className="text-xs font-medium text-blue-600 bg-blue-50 px-2 py-1 rounded">Hoje</span>
            </div>
            <p className="text-2xl font-bold text-japhub-black">R$ {previsaoDiaCartao.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
            <p className="text-xs text-japhub-gray-medium mt-1">Previsão Cartão</p>
          </div>

          {/* Previsão TED */}
          <div className="bg-white rounded-xl border border-japhub-gray-light p-5 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-lg bg-purple-600 flex items-center justify-center">
                <Building className="w-5 h-5 text-white" />
              </div>
              <span className="text-xs font-medium text-purple-600 bg-purple-50 px-2 py-1 rounded">Hoje</span>
            </div>
            <p className="text-2xl font-bold text-japhub-black">R$ {previsaoDiaTed.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
            <p className="text-xs text-japhub-gray-medium mt-1">Previsão TED</p>
          </div>

          {/* Total Geral */}
          <div className="bg-japhub-gray-dark rounded-xl border border-japhub-gray-light p-5 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-white" />
              </div>
              <span className="text-xs font-medium text-white bg-white/10 px-2 py-1 rounded">Total</span>
            </div>
            <p className="text-2xl font-bold text-white">R$ {totalGeral.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
            <p className="text-xs text-gray-300 mt-1">Todos os recebíveis</p>
          </div>
        </div>

        {/* Card Não Identificados - Destaque */}
        <div className="mb-6">
          <UnidentifiedCard />
        </div>

        {/* Barra de Ferramentas de Consulta */}
        <div className="bg-white rounded-xl border border-japhub-gray-light p-4 shadow-sm mb-6">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Busca */}
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-japhub-gray-medium" />
                <input
                  type="text"
                  placeholder="Buscar por descrição, banco, identificação..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full h-11 pl-10 pr-4 py-2.5 border border-japhub-gray-light rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                />
              </div>
            </div>

            {/* Filtros */}
            <div className="flex gap-2 flex-wrap lg:flex-nowrap">
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="h-11 px-4 py-2.5 border border-japhub-gray-light rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white min-w-[180px]"
              >
                <option value="todos">Todos os Tipos</option>
                <option value="Cartão">Cartão</option>
                <option value="Boleto/Pix">Boleto/Pix</option>
                <option value="Crédito Fornecedor">Crédito Fornecedor</option>
                <option value="Transferência/Depósito">Transferência/Depósito</option>
              </select>

              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="h-11 px-4 py-2.5 border border-japhub-gray-light rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white min-w-[160px]"
              >
                <option value="todos">Todos Status</option>
                <option value="Previsto">Previsto</option>
                <option value="Recebido">Recebido</option>
                <option value="Atrasado">Atrasado</option>
                <option value="Conciliado">Conciliado</option>
              </select>

              <button
                onClick={() => setShowAuditModal(true)}
                className="h-11 px-4 py-2.5 bg-japhub-gray-dark hover:bg-japhub-gray-dark text-white rounded-lg transition-colors flex items-center gap-2 text-sm font-medium whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                Exportar
              </button>

              <button
                className="h-11 px-4 py-2.5 bg-japhub-gray-light hover:bg-japhub-gray-light text-japhub-gray-medium rounded-lg transition-colors flex items-center gap-2 text-sm font-medium"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Gráficos - Layout Horizontal Compacto */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Gráfico de Barras */}
          <div className="bg-white rounded-xl border border-japhub-gray-light p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-japhub-black flex items-center gap-2">
                <BarChart3 className="w-4 h-4" />
                Previsão de Recebimentos
              </h3>
              <div className="flex gap-1">
                <button
                  onClick={() => setSelectedPeriod('dia')}
                  className={`px-3 py-1 rounded text-xs font-medium transition-all ${
                    selectedPeriod === 'dia' ? 'bg-japhub-gray-dark text-white' : 'bg-japhub-gray-light text-japhub-gray-medium hover:bg-japhub-gray-light'
                  }`}
                >
                  Dia
                </button>
                <button
                  onClick={() => setSelectedPeriod('semana')}
                  className={`px-3 py-1 rounded text-xs font-medium transition-all ${
                    selectedPeriod === 'semana' ? 'bg-japhub-gray-dark text-white' : 'bg-japhub-gray-light text-japhub-gray-medium hover:bg-japhub-gray-light'
                  }`}
                >
                  Semana
                </button>
                <button
                  onClick={() => setSelectedPeriod('mes')}
                  className={`px-3 py-1 rounded text-xs font-medium transition-all ${
                    selectedPeriod === 'mes' ? 'bg-japhub-gray-dark text-white' : 'bg-japhub-gray-light text-japhub-gray-medium hover:bg-japhub-gray-light'
                  }`}
                >
                  Mês
                </button>
              </div>
            </div>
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

          {/* Gráfico de Pizza */}
          <div className="bg-white rounded-xl border border-japhub-gray-light p-5 shadow-sm">
            <h3 className="text-sm font-bold text-japhub-black mb-4 flex items-center gap-2">
              <PieChart className="w-4 h-4" />
              Distribuição por Tipo
            </h3>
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

        {/* Tabela de Recebíveis */}
        <div className="bg-white rounded-xl border border-japhub-gray-light shadow-sm overflow-hidden">
          <div className="px-6 py-4 bg-japhub-gray-light border-b border-japhub-gray-light">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-japhub-black">
                Lista de Recebíveis
                <span className="ml-3 text-sm font-normal text-japhub-gray-medium">
                  {mockReceivables.length} registros
                </span>
              </h2>
              <div className="flex gap-2">
                <button className="px-3 py-1.5 bg-white border border-japhub-gray-light rounded-lg hover:bg-japhub-gray-light text-xs font-medium text-japhub-gray-medium">
                  Visualização: Tabela
                </button>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-japhub-gray-light border-b border-japhub-gray-light">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-japhub-gray-medium uppercase">Tipo</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-japhub-gray-medium uppercase">Descrição</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-japhub-gray-medium uppercase">Valor</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-japhub-gray-medium uppercase">Previsão</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-japhub-gray-medium uppercase">Banco</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-japhub-gray-medium uppercase">Identificação</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-japhub-gray-medium uppercase">Status</th>
                  <th className="px-6 py-3 text-center text-xs font-semibold text-japhub-gray-medium uppercase">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EFEE]">
                {mockReceivables.map((item) => (
                  <tr key={item.id} className="hover:bg-japhub-gray-light transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-10 h-10 rounded-lg bg-japhub-gray-dark flex items-center justify-center text-white">
                          {getTipoIcon(item.tipo)}
                        </div>
                        <span className="text-sm font-medium text-japhub-black">{item.tipo}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-japhub-gray-medium">{item.descricao}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm font-bold text-japhub-black">
                        R$ {item.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-japhub-gray-medium">{item.dataPrevisao}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-japhub-gray-medium">{item.banco}</span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-xs text-japhub-gray-medium font-mono">
                        {item.nsu && <div>NSU: {item.nsu}</div>}
                        {item.nossoNumero && <div>NN: {item.nossoNumero}</div>}
                        {item.txid && <div>TXID: {item.txid.substring(0, 15)}...</div>}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 text-xs font-semibold rounded-md ${getStatusColor(item.status)}`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center gap-2">
                        <button 
                          onClick={() => openDetailsModal(item)}
                          className="p-2 bg-japhub-gray-dark hover:bg-japhub-gray-dark rounded-lg transition-colors shadow-sm"
                          title="Visualizar detalhes"
                        >
                          <Eye className="w-4 h-4 text-white" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Footer com Paginação */}
          <div className="px-6 py-4 bg-japhub-gray-light border-t border-japhub-gray-light">
            <div className="flex items-center justify-between">
              <p className="text-sm text-japhub-gray-medium">
                Mostrando <span className="font-medium">1</span> a <span className="font-medium">5</span> de <span className="font-medium">5</span> resultados
              </p>
              <div className="flex gap-2">
                <button className="px-3 py-1.5 border border-japhub-gray-light rounded-lg text-sm font-medium text-japhub-gray-medium hover:bg-japhub-gray-light disabled:opacity-50 disabled:cursor-not-allowed" disabled>
                  Anterior
                </button>
                <button className="px-3 py-1.5 bg-japhub-gray-dark text-white rounded-lg text-sm font-medium">
                  1
                </button>
                <button className="px-3 py-1.5 border border-japhub-gray-light rounded-lg text-sm font-medium text-japhub-gray-medium hover:bg-japhub-gray-light disabled:opacity-50 disabled:cursor-not-allowed" disabled>
                  Próxima
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modal de Detalhes do Título */}
      {showDetailsModal && selectedReceivable && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4" onClick={() => setShowDetailsModal(false)}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            {/* Header */}
            <div className="bg-japhub-gray-dark text-white p-6 rounded-t-[24px] sticky top-0 z-10">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold">Detalhes do Título</h2>
                  <p className="text-gray-300 text-sm mt-1">{selectedReceivable.descricao}</p>
                </div>
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {/* Dados do Boleto */}
              <div className="bg-blue-50 rounded-xl border-2 border-blue-200 p-5">
                <h3 className="text-lg font-bold text-blue-900 mb-4 flex items-center gap-2">
                  <FileText className="w-5 h-5" />
                  Dados do Boleto
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div className="bg-white rounded-lg p-3 border border-blue-200">
                    <p className="text-xs text-japhub-gray-medium mb-1">Empresa</p>
                    <p className="text-sm font-bold text-japhub-black">{selectedReceivable.empresa}</p>
                  </div>
                  <div className="bg-white rounded-lg p-3 border border-blue-200">
                    <p className="text-xs text-japhub-gray-medium mb-1">Estab</p>
                    <p className="text-sm font-bold text-japhub-black">{selectedReceivable.estabelecimento}</p>
                  </div>
                  <div className="bg-white rounded-lg p-3 border border-blue-200">
                    <p className="text-xs text-japhub-gray-medium mb-1">Tipo Doc</p>
                    <p className="text-sm font-bold text-japhub-black">{selectedReceivable.tipoDoc}</p>
                  </div>
                  <div className="bg-white rounded-lg p-3 border border-blue-200">
                    <p className="text-xs text-japhub-gray-medium mb-1">NM Título</p>
                    <p className="text-sm font-bold text-japhub-black">{selectedReceivable.nmTitulo}</p>
                  </div>
                  <div className="bg-white rounded-lg p-3 border border-blue-200">
                    <p className="text-xs text-japhub-gray-medium mb-1">Sit de Cobrança</p>
                    <p className="text-sm font-bold text-japhub-black">{selectedReceivable.sitCobranca}</p>
                  </div>
                  <div className="bg-white rounded-lg p-3 border border-blue-200">
                    <p className="text-xs text-japhub-gray-medium mb-1">VL Nominal</p>
                    <p className="text-sm font-bold text-green-600">R$ {selectedReceivable.vlNominal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                  </div>
                  <div className="bg-white rounded-lg p-3 border border-blue-200">
                    <p className="text-xs text-japhub-gray-medium mb-1">VL Título</p>
                    <p className="text-sm font-bold text-green-600">R$ {selectedReceivable.vlTitulo.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                  </div>
                  <div className="bg-white rounded-lg p-3 border border-blue-200">
                    <p className="text-xs text-japhub-gray-medium mb-1">Saldo Título</p>
                    <p className="text-sm font-bold text-green-600">R$ {selectedReceivable.saldoTitulo.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                  </div>
                  <div className="bg-white rounded-lg p-3 border border-blue-200">
                    <p className="text-xs text-japhub-gray-medium mb-1">Banco</p>
                    <p className="text-sm font-bold text-japhub-black">{selectedReceivable.banco}</p>
                  </div>
                </div>
              </div>

              {/* Dados Cliente */}
              <div className="bg-purple-50 rounded-xl border-2 border-purple-200 p-5">
                <h3 className="text-lg font-bold text-purple-900 mb-4 flex items-center gap-2">
                  <Building className="w-5 h-5" />
                  Dados do Cliente
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white rounded-lg p-3 border border-purple-200">
                    <p className="text-xs text-japhub-gray-medium mb-1">CPF/CNPJ</p>
                    <p className="text-sm font-bold text-japhub-black">{selectedReceivable.doc}</p>
                  </div>
                  <div className="bg-white rounded-lg p-3 border border-purple-200">
                    <p className="text-xs text-japhub-gray-medium mb-1">Tipo Pessoa</p>
                    <p className="text-sm font-bold text-japhub-black">{selectedReceivable.tipoPessoa}</p>
                  </div>
                  <div className="bg-white rounded-lg p-3 border border-purple-200 md:col-span-2">
                    <p className="text-xs text-japhub-gray-medium mb-1">Razão Social</p>
                    <p className="text-sm font-bold text-japhub-black">{selectedReceivable.razaoSocial}</p>
                  </div>
                  <div className="bg-white rounded-lg p-3 border border-purple-200 md:col-span-2">
                    <p className="text-xs text-japhub-gray-medium mb-1">Endereço</p>
                    <p className="text-sm font-bold text-japhub-black">{selectedReceivable.endereco}</p>
                  </div>
                  <div className="bg-white rounded-lg p-3 border border-purple-200">
                    <p className="text-xs text-japhub-gray-medium mb-1">Bairro</p>
                    <p className="text-sm font-bold text-japhub-black">{selectedReceivable.bairro}</p>
                  </div>
                  <div className="bg-white rounded-lg p-3 border border-purple-200">
                    <p className="text-xs text-japhub-gray-medium mb-1">CEP</p>
                    <p className="text-sm font-bold text-japhub-black">{selectedReceivable.cep}</p>
                  </div>
                </div>
              </div>

              {/* Dados Contato - Editável */}
              <div className="bg-green-50 rounded-xl border-2 border-green-200 p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold text-green-900 flex items-center gap-2">
                    <CreditCard className="w-5 h-5" />
                    Dados de Contato
                  </h3>
                  {!isEditingContact ? (
                    <button
                      onClick={() => setIsEditingContact(true)}
                      className="px-4 py-2 h-11 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors flex items-center gap-2 text-sm font-medium"
                    >
                      <Edit2 className="w-4 h-4" />
                      Editar
                    </button>
                  ) : (
                    <div className="flex gap-2">
                      <button
                        onClick={saveContactChanges}
                        className="px-4 py-2 h-11 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors flex items-center gap-2 text-sm font-medium"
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
                        className="px-4 py-2 h-11 bg-japhub-gray-dark hover:bg-japhub-gray-dark text-white rounded-lg transition-colors text-sm font-medium"
                      >
                        Cancelar
                      </button>
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white rounded-lg p-3 border border-green-200">
                    <p className="text-xs text-japhub-gray-medium mb-2">Telefone</p>
                    {!isEditingContact ? (
                      <p className="text-sm font-bold text-japhub-black">{selectedReceivable.telefone}</p>
                    ) : (
                      <input
                        type="text"
                        value={editedPhone}
                        onChange={(e) => setEditedPhone(e.target.value)}
                        className="w-full h-11 px-3 py-2 border border-green-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 text-sm"
                        placeholder="(00) 00000-0000"
                      />
                    )}
                  </div>
                  <div className="bg-white rounded-lg p-3 border border-green-200">
                    <p className="text-xs text-japhub-gray-medium mb-2">E-mail</p>
                    {!isEditingContact ? (
                      <p className="text-sm font-bold text-japhub-black">{selectedReceivable.email}</p>
                    ) : (
                      <input
                        type="email"
                        value={editedEmail}
                        onChange={(e) => setEditedEmail(e.target.value)}
                        className="w-full h-11 px-3 py-2 border border-green-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 text-sm"
                        placeholder="email@exemplo.com"
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="bg-japhub-gray-light border-t border-japhub-gray-light p-6 rounded-b-[24px] flex justify-end">
              <button
                onClick={() => setShowDetailsModal(false)}
                className="px-6 py-3 h-11 bg-japhub-gray-dark hover:bg-japhub-gray-dark text-white rounded-lg transition-colors font-medium"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
