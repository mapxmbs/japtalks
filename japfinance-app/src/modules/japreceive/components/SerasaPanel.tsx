import { useState } from 'react';
import { ArrowLeft, AlertCircle, FileText, Download, Eye, CheckCircle, X, TrendingDown, UserX, RefreshCw, DollarSign, Clock, Ban, HandshakeIcon } from 'lucide-react';

export interface SerasaPanelProps {
  /** Opcional: navegar para outra seção (ex.: 'dashboard') */
  onNavigate?: (section: string) => void;
}

interface TituloSerasa {
  id: number;
  cliente: string;
  doc?: string;
  valorOriginal: number;
  saldoDevedor: number;
  vencimento: string;
  dataEntrada: string;
  status: 'Em Hibernação' | 'Negativado' | 'Em Negociação' | 'Aguardando Retirada' | 'Retirado';
  diasSerasa: number;
  protocolo?: string;
  temNegociacao: boolean;
  observacoes?: string;
}

const mockTitulos: TituloSerasa[] = [
  {
    id: 1,
    cliente: 'Bemol',
    doc: '04.149.079/0001-34',
    valorOriginal: 45000,
    saldoDevedor: 45000,
    vencimento: '09/02/2026',
    dataEntrada: '20/02/2026',
    status: 'Em Hibernação',
    diasSerasa: 11,
    temNegociacao: false
  },
  {
    id: 2,
    cliente: 'Magazine Luiza',
    doc: '47.960.950/0001-21',
    valorOriginal: 78900,
    saldoDevedor: 78900,
    vencimento: '04/02/2026',
    dataEntrada: '15/02/2026',
    status: 'Negativado',
    diasSerasa: 16,
    protocolo: 'SERASA-2026-001234',
    temNegociacao: false
  },
  {
    id: 3,
    cliente: 'Carrefour',
    doc: '45.543.915/0001-81',
    valorOriginal: 98500,
    saldoDevedor: 85000,
    vencimento: '10/02/2026',
    dataEntrada: '18/02/2026',
    status: 'Em Negociação',
    diasSerasa: 13,
    protocolo: 'SERASA-2026-001235',
    temNegociacao: true,
    observacoes: 'Cliente propôs acordo de 12x'
  },
  {
    id: 4,
    cliente: 'Ambev',
    doc: '07.526.557/0001-00',
    valorOriginal: 125000,
    saldoDevedor: 125000,
    vencimento: '01/02/2026',
    dataEntrada: '10/02/2026',
    status: 'Negativado',
    diasSerasa: 21,
    protocolo: 'SERASA-2026-001230',
    temNegociacao: false
  },
  {
    id: 5,
    cliente: 'Riachuelo',
    doc: '33.200.056/0001-12',
    valorOriginal: 32500,
    saldoDevedor: 0,
    vencimento: '14/02/2026',
    dataEntrada: '25/02/2026',
    status: 'Retirado',
    diasSerasa: 5,
    protocolo: 'SERASA-2026-001236',
    temNegociacao: true,
    observacoes: 'Pagamento realizado - aguardando retirada'
  },
];

export function SerasaPanel({ onNavigate }: SerasaPanelProps) {
  const [activeTab, setActiveTab] = useState<'hibernacao' | 'negativados'>('hibernacao');
  const [selectedTitulo, setSelectedTitulo] = useState<TituloSerasa | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [filterCliente, setFilterCliente] = useState('');
  const [filterDoc, setFilterDoc] = useState('');
  const [filterStatus, setFilterStatus] = useState('Todos');
  const [filterNegociacao, setFilterNegociacao] = useState('Todos');

  const emHibernacao = mockTitulos.filter(t => t.status === 'Em Hibernação').length;
  const negativados = mockTitulos.filter(t => t.status === 'Negativado' || t.status === 'Em Negociação' || t.status === 'Aguardando Retirada').length;
  const emNegociacao = mockTitulos.filter(t => t.temNegociacao).length;
  const totalValor = mockTitulos.filter(t => t.status !== 'Retirado').reduce((sum, t) => sum + t.saldoDevedor, 0);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Em Hibernação':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'Negativado':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'Em Negociação':
        return 'bg-purple-100 text-purple-800 border-purple-300';
      case 'Aguardando Retirada':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'Retirado':
        return 'bg-green-100 text-green-800 border-green-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const filteredTitulos = mockTitulos.filter(titulo => {
    const matchTab = activeTab === 'hibernacao' 
      ? titulo.status === 'Em Hibernação'
      : titulo.status !== 'Em Hibernação';
    
    const matchCliente = titulo.cliente.toLowerCase().includes(filterCliente.toLowerCase());
    const matchDoc = (titulo.doc ?? '').includes(filterDoc);
    const matchStatus = filterStatus === 'Todos' || titulo.status === filterStatus;
    const matchNegociacao = filterNegociacao === 'Todos' || 
      (filterNegociacao === 'Com Negociação' && titulo.temNegociacao) ||
      (filterNegociacao === 'Sem Negociação' && !titulo.temNegociacao);
    
    return matchTab && matchCliente && matchDoc && matchStatus && matchNegociacao;
  });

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
          <div>
            <h1 className="text-[30px] font-bold text-black">SERASA - Fluxo Administrativo</h1>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-[20px] border border-[#F0EFEE] p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[12px] text-[#827F7F] mb-2">Em Hibernação</p>
                <p className="text-[24px] font-bold text-yellow-600">{emHibernacao}</p>
                <p className="text-[12px] text-[#827F7F] mt-1">Aguardando negativação</p>
              </div>
              <div className="w-10 h-10 rounded-[12px] bg-yellow-600 flex items-center justify-center">
                <Clock className="w-5 h-5 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-[20px] border border-[#F0EFEE] p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[12px] text-[#827F7F] mb-2">Negativados</p>
                <p className="text-[24px] font-bold text-red-600">{negativados}</p>
                <p className="text-[12px] text-[#827F7F] mt-1">No Serasa/SPC</p>
              </div>
              <div className="w-10 h-10 rounded-[12px] bg-red-600 flex items-center justify-center">
                <UserX className="w-5 h-5 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-[20px] border border-[#F0EFEE] p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[12px] text-[#827F7F] mb-2">Em Negociação</p>
                <p className="text-[24px] font-bold text-purple-600">{emNegociacao}</p>
                <p className="text-[12px] text-[#827F7F] mt-1">Com proposta ativa</p>
              </div>
              <div className="w-10 h-10 rounded-[12px] bg-purple-600 flex items-center justify-center">
                <HandshakeIcon className="w-5 h-5 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-[20px] border border-[#F0EFEE] p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[12px] text-[#827F7F] mb-2">Valor Total</p>
                <p className="text-[20px] font-bold text-black">R$ {totalValor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
              </div>
              <div className="w-10 h-10 rounded-[12px] bg-black flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-[20px] border border-[#F0EFEE] shadow-sm mb-6">
          <div className="border-b border-[#F0EFEE]">
            <div className="flex">
              <button
                onClick={() => setActiveTab('hibernacao')}
                className={`flex-1 px-6 py-4 text-[14px] font-semibold transition-all ${
                  activeTab === 'hibernacao'
                    ? 'border-b-2 border-black text-black bg-[#F0EFEE]'
                    : 'text-[#827F7F] hover:text-black hover:bg-[#F0EFEE]'
                }`}
              >
                <div className="flex items-center justify-center gap-2">
                  <Clock className="w-5 h-5" />
                  <span>Hibernação ({emHibernacao})</span>
                </div>
                <p className="text-[12px] text-[#827F7F] mt-1">Títulos fora da régua, aguardando negativação</p>
              </button>
              <button
                onClick={() => setActiveTab('negativados')}
                className={`flex-1 px-6 py-4 text-[14px] font-semibold transition-all ${
                  activeTab === 'negativados'
                    ? 'border-b-2 border-black text-black bg-[#F0EFEE]'
                    : 'text-[#827F7F] hover:text-black hover:bg-[#F0EFEE]'
                }`}
              >
                <div className="flex items-center justify-center gap-2">
                  <UserX className="w-5 h-5" />
                  <span>Negativados ({negativados})</span>
                </div>
                <p className="text-[12px] text-[#827F7F] mt-1">Títulos já incluídos no Serasa/SPC</p>
              </button>
            </div>
          </div>

          {/* Filtros */}
          <div className="p-6 bg-[#F0EFEE] border-b border-[#F0EFEE]">
            <h3 className="text-[14px] font-bold text-black mb-4">Filtros - SERASA</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <input
                type="text"
                placeholder="Nome do cliente"
                value={filterCliente}
                onChange={(e) => setFilterCliente(e.target.value)}
                className="h-11 px-4 bg-white border border-[#F0EFEE] rounded-[12px] text-[14px] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] transition-colors"
              />
              <input
                type="text"
                placeholder="CPF/CNPJ"
                value={filterDoc}
                onChange={(e) => setFilterDoc(e.target.value)}
                className="h-11 px-4 bg-white border border-[#F0EFEE] rounded-[12px] text-[14px] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] transition-colors"
              />
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="h-11 px-4 bg-white border border-[#F0EFEE] rounded-[12px] text-[14px] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] transition-colors"
              >
                <option>Todos</option>
                <option>Em Hibernação</option>
                <option>Negativado</option>
                <option>Em Negociação</option>
                <option>Aguardando Retirada</option>
                <option>Retirado</option>
              </select>
              <select
                value={filterNegociacao}
                onChange={(e) => setFilterNegociacao(e.target.value)}
                className="h-11 px-4 bg-white border border-[#F0EFEE] rounded-[12px] text-[14px] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] transition-colors"
              >
                <option>Todos</option>
                <option>Com Negociação</option>
                <option>Sem Negociação</option>
              </select>
              <input
                type="date"
                placeholder="Data de entrada"
                className="h-11 px-4 bg-white border border-[#F0EFEE] rounded-[12px] text-[14px] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] transition-colors"
              />
            </div>
          </div>

          {/* Tabela */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-[#F0EFEE] border-b border-[#F0EFEE]">
                <tr>
                  <th className="px-6 py-3 text-left text-[12px] font-medium text-[#827F7F] uppercase tracking-wide">Cliente</th>
                  <th className="px-6 py-3 text-left text-[12px] font-medium text-[#827F7F] uppercase tracking-wide">Valor Original</th>
                  <th className="px-6 py-3 text-left text-[12px] font-medium text-[#827F7F] uppercase tracking-wide">Saldo Devedor</th>
                  <th className="px-6 py-3 text-left text-[12px] font-medium text-[#827F7F] uppercase tracking-wide">Vencimento</th>
                  <th className="px-6 py-3 text-left text-[12px] font-medium text-[#827F7F] uppercase tracking-wide">Data Entrada</th>
                  <th className="px-6 py-3 text-left text-[12px] font-medium text-[#827F7F] uppercase tracking-wide">Dias Serasa</th>
                  <th className="px-6 py-3 text-left text-[12px] font-medium text-[#827F7F] uppercase tracking-wide">Protocolo</th>
                  <th className="px-6 py-3 text-left text-[12px] font-medium text-[#827F7F] uppercase tracking-wide">Status</th>
                  <th className="px-6 py-3 text-left text-[12px] font-medium text-[#827F7F] uppercase tracking-wide">Negociação</th>
                  <th className="px-6 py-3 text-left text-[12px] font-medium text-[#827F7F] uppercase tracking-wide">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EFEE] bg-white">
                {filteredTitulos.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-6 py-12 text-center">
                      <FileText className="w-12 h-12 text-[#827F7F] mx-auto mb-3" />
                      <p className="text-[14px] text-[#827F7F]">Nenhum título encontrado</p>
                    </td>
                  </tr>
                ) : (
                  filteredTitulos.map((titulo) => (
                    <tr key={titulo.id} className="hover:bg-[#F0EFEE] transition-colors">
                      <td className="px-6 py-4">
                        <div>
                          <p className="text-[14px] font-semibold text-black">{titulo.cliente}</p>
                          <p className="text-[12px] text-[#827F7F]">{titulo.doc}</p>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-[14px] font-bold text-black">
                        R$ {titulo.valorOriginal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-6 py-4 text-[14px] font-bold text-red-600">
                        R$ {titulo.saldoDevedor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-6 py-4 text-[14px] text-black">{titulo.vencimento}</td>
                      <td className="px-6 py-4 text-[14px] text-black">{titulo.dataEntrada}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 text-[12px] font-bold rounded ${
                          titulo.diasSerasa > 15 ? 'bg-red-100 text-red-800' :
                          titulo.diasSerasa > 7 ? 'bg-yellow-100 text-yellow-800' :
                          'bg-blue-100 text-blue-800'
                        }`}>
                          {titulo.diasSerasa} dias
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {titulo.protocolo ? (
                          <span className="text-[12px] font-mono text-[#827F7F]">{titulo.protocolo}</span>
                        ) : (
                          <span className="text-[12px] text-[#827F7F]">-</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 text-[12px] font-semibold rounded-md border ${getStatusColor(titulo.status)}`}>
                          {titulo.status}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {titulo.temNegociacao ? (
                          <span className="flex items-center gap-1 text-[12px] font-semibold text-purple-700">
                            <HandshakeIcon className="w-4 h-4" />
                            Sim
                          </span>
                        ) : (
                          <span className="text-[12px] text-[#827F7F]">Não</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <button
                          onClick={() => {
                            setSelectedTitulo(titulo);
                            setShowDetailModal(true);
                          }}
                          className="p-2 bg-[#3E3F40] hover:bg-[#3E3F40] rounded-[12px] transition-all duration-200 shadow-sm"
                          title="Visualizar"
                        >
                          <Eye className="w-4 h-4 text-white" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Credit Bureau Integration */}
        <div className="bg-[#3E3F40] rounded-[20px] p-6 shadow-xl text-white">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h2 className="text-[18px] font-bold flex items-center gap-2">
                <RefreshCw className="w-5 h-5" />
                Credit Bureau Integration
              </h2>
              <p className="text-[14px] text-gray-400 mt-1">Integração automática com Serasa/SPC</p>
            </div>
            <div className="px-3 py-1 bg-green-600 rounded-md text-[12px] font-bold">
              Conectado
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white/10 rounded-[12px] p-4 backdrop-blur-sm">
              <p className="text-[12px] text-gray-400 mb-1">Última Sincronização</p>
              <p className="text-[14px] font-bold">03/03/2026 - 14:32</p>
            </div>
            <div className="bg-white/10 rounded-[12px] p-4 backdrop-blur-sm">
              <p className="text-[12px] text-gray-400 mb-1">Status API</p>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></div>
                <p className="text-[14px] font-bold">Operacional</p>
              </div>
            </div>
            <div className="bg-white/10 rounded-[12px] p-4 backdrop-blur-sm">
              <p className="text-[12px] text-gray-400 mb-1">Próxima Atualização</p>
              <p className="text-[14px] font-bold">03/03/2026 - 18:00</p>
            </div>
          </div>

          <div className="mt-4 flex gap-3">
            <button className="flex-1 px-4 py-2 h-11 bg-white/20 hover:bg-white/30 rounded-[12px] text-[14px] font-semibold transition-colors backdrop-blur-sm">
              Sincronizar Agora
            </button>
            <button className="flex-1 px-4 py-2 h-11 bg-white/20 hover:bg-white/30 rounded-[12px] text-[14px] font-semibold transition-colors backdrop-blur-sm">
              Ver Logs
            </button>
          </div>
        </div>
      </div>

      {/* Modal Detalhes */}
      {showDetailModal && selectedTitulo && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowDetailModal(false)}>
          <div className="bg-white rounded-[24px] max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-[#F0EFEE] flex items-center justify-between">
              <div>
                <h2 className="text-[20px] font-bold text-black">Detalhes do Título em Serasa</h2>
                <p className="text-[14px] text-[#827F7F]">{selectedTitulo.cliente}</p>
              </div>
              <button onClick={() => setShowDetailModal(false)} className="text-[#827F7F] hover:text-black">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Status Badge */}
              <div className="flex items-center justify-between">
                <span className={`px-4 py-2 text-[14px] font-semibold rounded-[12px] border ${getStatusColor(selectedTitulo.status)}`}>
                  {selectedTitulo.status}
                </span>
                <div className="text-right">
                  <p className="text-[12px] text-[#827F7F]">ID do Título</p>
                  <p className="text-[14px] font-bold text-black">#{selectedTitulo.id}</p>
                </div>
              </div>

              {/* Valores */}
              <div className="bg-red-50 rounded-[20px] p-5 border border-red-200">
                <h3 className="text-[14px] font-bold text-black mb-4">Informações Financeiras</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-[12px] text-[#827F7F] mb-1">Valor Original</p>
                    <p className="text-[20px] font-bold text-black">R$ {selectedTitulo.valorOriginal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                  </div>
                  <div>
                    <p className="text-[12px] text-[#827F7F] mb-1">Saldo Devedor</p>
                    <p className="text-[20px] font-bold text-red-600">R$ {selectedTitulo.saldoDevedor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                  </div>
                </div>
              </div>

              {/* Protocolo Serasa */}
              {selectedTitulo.protocolo && (
                <div className="border border-[#F0EFEE] rounded-[20px] p-5 bg-[#F0EFEE]">
                  <h3 className="text-[14px] font-bold text-black mb-3">Protocolo Serasa</h3>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[14px] font-bold text-black">{selectedTitulo.protocolo}</span>
                    <button className="px-3 py-1 h-11 bg-black text-white rounded-[12px] text-[12px] font-semibold hover:bg-[#3E3F40] transition-colors">
                      Copiar
                    </button>
                  </div>
                  <p className="text-[12px] text-[#827F7F] mt-2">Protocolo de inclusão no bureau de crédito</p>
                </div>
              )}

              {/* Cronologia */}
              <div className="border border-[#F0EFEE] rounded-[20px] p-5">
                <h3 className="text-[14px] font-bold text-black mb-4">Cronologia</h3>
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-red-600 flex items-center justify-center flex-shrink-0">
                      <TrendingDown className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="text-[14px] font-semibold text-black">Entrada em Serasa</p>
                      <p className="text-[12px] text-[#827F7F]">{selectedTitulo.dataEntrada}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-yellow-600 flex items-center justify-center flex-shrink-0">
                      <Ban className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="text-[14px] font-semibold text-black">Saiu da Cobrança Ativa</p>
                      <p className="text-[12px] text-[#827F7F]">{selectedTitulo.dataEntrada}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-[#827F7F] flex items-center justify-center flex-shrink-0">
                      <AlertCircle className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="text-[14px] font-semibold text-black">Vencimento Original</p>
                      <p className="text-[12px] text-[#827F7F]">{selectedTitulo.vencimento}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Negociação */}
              {selectedTitulo.temNegociacao && (
                <div className="bg-purple-50 border border-purple-200 rounded-[20px] p-5">
                  <div className="flex items-start gap-3">
                    <HandshakeIcon className="w-5 h-5 text-purple-600 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-[14px] font-bold text-purple-900 mb-1">Negociação em Andamento</p>
                      <p className="text-[12px] text-purple-800">{selectedTitulo.observacoes}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Informações Adicionais */}
              <div className="border border-[#F0EFEE] rounded-[20px] p-5">
                <h3 className="text-[14px] font-bold text-black mb-3">Informações Adicionais</h3>
                <div className="grid grid-cols-2 gap-4 text-[14px]">
                  <div>
                    <p className="text-[12px] text-[#827F7F]">CPF/CNPJ</p>
                    <p className="font-medium text-black">{selectedTitulo.doc}</p>
                  </div>
                  <div>
                    <p className="text-[12px] text-[#827F7F]">Dias em Serasa</p>
                    <p className="font-bold text-red-600">{selectedTitulo.diasSerasa} dias</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-[#F0EFEE] flex gap-3 justify-end">
              <button
                onClick={() => setShowDetailModal(false)}
                className="px-6 py-2.5 h-11 bg-transparent border border-[#F0EFEE] hover:bg-[#F0EFEE] text-black text-[14px] font-medium rounded-[12px] transition-all duration-200"
              >
                Fechar
              </button>
              {selectedTitulo.status === 'Em Negociação' && (
                <button className="px-6 py-2.5 h-11 bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white text-[14px] font-semibold rounded-[12px] shadow-md hover:shadow-lg transition-all duration-200 flex items-center gap-2">
                  <HandshakeIcon className="w-4 h-4" />
                  Gerenciar Negociação
                </button>
              )}
              {selectedTitulo.saldoDevedor === 0 && (
                <button className="px-6 py-2.5 h-11 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white text-[14px] font-semibold rounded-[12px] shadow-md hover:shadow-lg transition-all duration-200 flex items-center gap-2">
                  <CheckCircle className="w-4 h-4" />
                  Solicitar Retirada
                </button>
              )}
              <button className="px-6 py-2.5 h-11 bg-[#3E3F40] hover:bg-[#3E3F40] text-white text-[14px] font-semibold rounded-[12px] shadow-md hover:shadow-lg transition-all duration-200 flex items-center gap-2">
                <Download className="w-4 h-4" />
                Baixar Comprovante
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
