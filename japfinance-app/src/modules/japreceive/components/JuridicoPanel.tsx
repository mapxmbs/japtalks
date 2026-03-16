import { useState } from 'react';
import { ArrowLeft, Scale, FileText, Download, Eye, X, Paperclip, CheckCircle, AlertTriangle, Ban, Clock, DollarSign, HandshakeIcon, Upload, Briefcase } from 'lucide-react';

export interface JuridicoPanelProps {
  /** Opcional: navegar para outra seção (ex.: 'dashboard') */
  onNavigate?: (section: string) => void;
}

interface TituloJuridico {
  id: number;
  cliente: string;
  doc?: string;
  valorOriginal: number;
  saldoDevedor: number;
  vencimento: string;
  dataEnvio: string;
  tipoAcao: 'Execução' | 'Monitória' | 'Cautelar' | 'Ordinária';
  statusJuridico: 'Em análise' | 'Petição elaborada' | 'Protocolado' | 'Em andamento' | 'Sentença' | 'Recurso' | 'Arquivado' | 'Incobrável';
  numeroProcesso?: string;
  advogado?: string;
  comarca?: string;
  temAcordo: boolean;
  documentos: number;
  observacoes?: string;
  diasJuridico: number;
}

const mockTitulos: TituloJuridico[] = [
  {
    id: 1,
    cliente: 'Magazine Luiza',
    doc: '47.960.950/0001-21',
    valorOriginal: 78900,
    saldoDevedor: 78900,
    vencimento: '04/02/2026',
    dataEnvio: '15/02/2026',
    tipoAcao: 'Execução',
    statusJuridico: 'Em andamento',
    numeroProcesso: '1234567-89.2026.8.01.0001',
    advogado: 'Dr. Carlos Mendes',
    comarca: 'Manaus - AM',
    temAcordo: false,
    documentos: 8,
    diasJuridico: 16
  },
  {
    id: 2,
    cliente: 'Ambev',
    doc: '07.526.557/0001-00',
    valorOriginal: 125000,
    saldoDevedor: 125000,
    vencimento: '01/02/2026',
    dataEnvio: '10/02/2026',
    tipoAcao: 'Monitória',
    statusJuridico: 'Protocolado',
    numeroProcesso: '9876543-21.2026.8.01.0001',
    advogado: 'Dra. Ana Silva',
    comarca: 'São Paulo - SP',
    temAcordo: false,
    documentos: 5,
    diasJuridico: 21
  },
  {
    id: 3,
    cliente: 'Carrefour',
    doc: '45.543.915/0001-81',
    valorOriginal: 98500,
    saldoDevedor: 60000,
    vencimento: '10/02/2026',
    dataEnvio: '20/02/2026',
    tipoAcao: 'Execução',
    statusJuridico: 'Em andamento',
    numeroProcesso: '5555555-55.2026.8.01.0001',
    advogado: 'Dr. Paulo Santos',
    comarca: 'Rio de Janeiro - RJ',
    temAcordo: true,
    documentos: 12,
    observacoes: 'Acordo judicial em andamento - 12x de R$ 5.000',
    diasJuridico: 11
  },
  {
    id: 4,
    cliente: 'Bemol',
    doc: '04.149.079/0001-34',
    valorOriginal: 45000,
    saldoDevedor: 45000,
    vencimento: '09/02/2026',
    dataEnvio: '25/02/2026',
    tipoAcao: 'Ordinária',
    statusJuridico: 'Em análise',
    advogado: 'Dr. Carlos Mendes',
    comarca: 'Manaus - AM',
    temAcordo: false,
    documentos: 3,
    diasJuridico: 6
  },
  {
    id: 5,
    cliente: 'Empresa XYZ Ltda',
    doc: '12.345.678/0001-90',
    valorOriginal: 15000,
    saldoDevedor: 15000,
    vencimento: '15/01/2026',
    dataEnvio: '01/02/2026',
    tipoAcao: 'Execução',
    statusJuridico: 'Incobrável',
    numeroProcesso: '1111111-11.2026.8.01.0001',
    advogado: 'Dr. Paulo Santos',
    comarca: 'Brasília - DF',
    temAcordo: false,
    documentos: 15,
    observacoes: 'Empresa falida - sem bens penhoráveis',
    diasJuridico: 30
  },
];

export function JuridicoPanel({ onNavigate }: JuridicoPanelProps) {
  const [selectedTitulo, setSelectedTitulo] = useState<TituloJuridico | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showDocumentModal, setShowDocumentModal] = useState(false);
  const [filterCliente, setFilterCliente] = useState('');
  const [filterDoc, setFilterDoc] = useState('');
  const [filterTipoAcao, setFilterTipoAcao] = useState('Todos');
  const [filterStatus, setFilterStatus] = useState('Todos');
  const [filterAcordo, setFilterAcordo] = useState('Todos');

  const totalCasos = mockTitulos.length;
  const emAndamento = mockTitulos.filter(t => t.statusJuridico === 'Em andamento' || t.statusJuridico === 'Protocolado').length;
  const comAcordo = mockTitulos.filter(t => t.temAcordo).length;
  const incobravelQuantidade = mockTitulos.filter(t => t.statusJuridico === 'Incobrável').length;
  const totalValor = mockTitulos.filter(t => t.statusJuridico !== 'Incobrável' && t.statusJuridico !== 'Arquivado').reduce((sum, t) => sum + t.saldoDevedor, 0);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Em análise':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'Petição elaborada':
        return 'bg-cyan-100 text-cyan-800 border-cyan-300';
      case 'Protocolado':
        return 'bg-purple-100 text-purple-800 border-purple-300';
      case 'Em andamento':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'Sentença':
        return 'bg-orange-100 text-orange-800 border-orange-300';
      case 'Recurso':
        return 'bg-indigo-100 text-indigo-800 border-indigo-300';
      case 'Arquivado':
        return 'bg-gray-100 text-gray-800 border-gray-300';
      case 'Incobrável':
        return 'bg-red-100 text-red-800 border-red-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getTipoAcaoColor = (tipo: string) => {
    switch (tipo) {
      case 'Execução':
        return 'bg-red-600';
      case 'Monitória':
        return 'bg-orange-600';
      case 'Cautelar':
        return 'bg-purple-600';
      case 'Ordinária':
        return 'bg-blue-600';
      default:
        return 'bg-gray-600';
    }
  };

  const filteredTitulos = mockTitulos.filter(titulo => {
    const matchCliente = titulo.cliente.toLowerCase().includes(filterCliente.toLowerCase());
    const matchDoc = (titulo.doc ?? '').includes(filterDoc);
    const matchTipoAcao = filterTipoAcao === 'Todos' || titulo.tipoAcao === filterTipoAcao;
    const matchStatus = filterStatus === 'Todos' || titulo.statusJuridico === filterStatus;
    const matchAcordo = filterAcordo === 'Todos' || 
      (filterAcordo === 'Com acordo' && titulo.temAcordo) ||
      (filterAcordo === 'Sem acordo' && !titulo.temAcordo);
    
    return matchCliente && matchDoc && matchTipoAcao && matchStatus && matchAcordo;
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
            <h1 className="text-[30px] font-bold text-black">JURÍDICO — Fluxo Administrativo</h1>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-[20px] border border-[#F0EFEE] p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[12px] text-[#827F7F] mb-2">Total de Casos</p>
                <p className="text-[24px] font-bold text-black">{totalCasos}</p>
                <p className="text-[12px] text-[#827F7F] mt-1">Processos ativos</p>
              </div>
              <div className="w-10 h-10 rounded-[12px] bg-black flex items-center justify-center">
                <Scale className="w-5 h-5 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-[20px] border border-[#F0EFEE] p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[12px] text-[#827F7F] mb-2">Em Andamento</p>
                <p className="text-[24px] font-bold text-yellow-600">{emAndamento}</p>
                <p className="text-[12px] text-[#827F7F] mt-1">Processos ativos</p>
              </div>
              <div className="w-10 h-10 rounded-[12px] bg-yellow-600 flex items-center justify-center">
                <Briefcase className="w-5 h-5 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-[20px] border border-[#F0EFEE] p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[12px] text-[#827F7F] mb-2">Com Acordo</p>
                <p className="text-[24px] font-bold text-purple-600">{comAcordo}</p>
                <p className="text-[12px] text-[#827F7F] mt-1">Acordos judiciais</p>
              </div>
              <div className="w-10 h-10 rounded-[12px] bg-purple-600 flex items-center justify-center">
                <HandshakeIcon className="w-5 h-5 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-[20px] border border-[#F0EFEE] p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[12px] text-[#827F7F] mb-2">Valor em Disputa</p>
                <p className="text-[20px] font-bold text-black">R$ {totalValor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
              </div>
              <div className="w-10 h-10 rounded-[12px] bg-black flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Alertas */}
        {incobravelQuantidade > 0 && (
          <div className="bg-red-50 border-2 border-red-200 rounded-[20px] p-5 mb-6">
            <div className="flex items-start gap-3">
              <Ban className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <h3 className="text-[14px] font-bold text-red-900 mb-1">Títulos Incobráveis Detectados</h3>
                <p className="text-[14px] text-red-800 mb-3">
                  {incobravelQuantidade} {incobravelQuantidade === 1 ? 'título marcado' : 'títulos marcados'} como incobrável. 
                  Esta marcação requer alçada gerencial e fica registrada na auditoria.
                </p>
                <button className="px-4 py-2 h-11 bg-red-600 text-white rounded-[12px] text-[12px] font-semibold hover:bg-red-700 transition-colors">
                  Revisar Títulos Incobráveis
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Filtros */}
        <div className="bg-white rounded-[20px] border border-[#F0EFEE] p-6 shadow-sm mb-6">
          <h3 className="text-[14px] font-bold text-black mb-4">FILTROS — JURÍDICO</h3>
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
              value={filterTipoAcao}
              onChange={(e) => setFilterTipoAcao(e.target.value)}
              className="h-11 px-4 bg-white border border-[#F0EFEE] rounded-[12px] text-[14px] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] transition-colors"
            >
              <option>Todos</option>
              <option>Execução</option>
              <option>Monitória</option>
              <option>Cautelar</option>
              <option>Ordinária</option>
            </select>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="h-11 px-4 bg-white border border-[#F0EFEE] rounded-[12px] text-[14px] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] transition-colors"
            >
              <option>Todos</option>
              <option>Em análise</option>
              <option>Petição elaborada</option>
              <option>Protocolado</option>
              <option>Em andamento</option>
              <option>Sentença</option>
              <option>Recurso</option>
              <option>Arquivado</option>
              <option>Incobrável</option>
            </select>
            <select
              value={filterAcordo}
              onChange={(e) => setFilterAcordo(e.target.value)}
              className="h-11 px-4 bg-white border border-[#F0EFEE] rounded-[12px] text-[14px] focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] transition-colors"
            >
              <option>Todos</option>
              <option>Com acordo</option>
              <option>Sem acordo</option>
            </select>
          </div>
        </div>

        {/* Tabela de Casos Jurídicos */}
        <div className="bg-white rounded-[20px] border border-[#F0EFEE] shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-[#F0EFEE] flex items-center justify-between">
            <h2 className="text-[18px] font-bold text-black">
              Casos Jurídicos
              <span className="ml-3 text-[14px] font-medium text-[#827F7F]">
                ({filteredTitulos.length} {filteredTitulos.length === 1 ? 'caso' : 'casos'})
              </span>
            </h2>
            <button className="px-4 py-2 h-11 border border-[#F0EFEE] rounded-[12px] hover:bg-[#F0EFEE] text-[14px] font-medium flex items-center gap-2">
              <Download className="w-4 h-4" />
              Exportar
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-[#F0EFEE] border-b border-[#F0EFEE]">
                <tr>
                  <th className="px-6 py-3 text-left text-[12px] font-medium text-[#827F7F] uppercase tracking-wide">Cliente</th>
                  <th className="px-6 py-3 text-left text-[12px] font-medium text-[#827F7F] uppercase tracking-wide">CPF/CNPJ</th>
                  <th className="px-6 py-3 text-left text-[12px] font-medium text-[#827F7F] uppercase tracking-wide">Valor</th>
                  <th className="px-6 py-3 text-left text-[12px] font-medium text-[#827F7F] uppercase tracking-wide">Data de Envio</th>
                  <th className="px-6 py-3 text-left text-[12px] font-medium text-[#827F7F] uppercase tracking-wide">Tipo de Ação</th>
                  <th className="px-6 py-3 text-left text-[12px] font-medium text-[#827F7F] uppercase tracking-wide">Status Jurídico</th>
                  <th className="px-6 py-3 text-left text-[12px] font-medium text-[#827F7F] uppercase tracking-wide">Processo</th>
                  <th className="px-6 py-3 text-left text-[12px] font-medium text-[#827F7F] uppercase tracking-wide">Advogado</th>
                  <th className="px-6 py-3 text-left text-[12px] font-medium text-[#827F7F] uppercase tracking-wide">Docs</th>
                  <th className="px-6 py-3 text-left text-[12px] font-medium text-[#827F7F] uppercase tracking-wide">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EFEE] bg-white">
                {filteredTitulos.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-6 py-12 text-center">
                      <Scale className="w-12 h-12 text-[#827F7F] mx-auto mb-3" />
                      <p className="text-[14px] text-[#827F7F]">Nenhum caso encontrado</p>
                    </td>
                  </tr>
                ) : (
                  filteredTitulos.map((titulo) => (
                    <tr key={titulo.id} className="hover:bg-[#F0EFEE] transition-colors">
                      <td className="px-6 py-4">
                        <p className="text-[14px] font-semibold text-black">{titulo.cliente}</p>
                      </td>
                      <td className="px-6 py-4 text-[14px] text-[#827F7F]">{titulo.doc ?? '—'}</td>
                      <td className="px-6 py-4">
                        <p className="text-[14px] font-bold text-black">
                          R$ {titulo.saldoDevedor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </p>
                      </td>
                      <td className="px-6 py-4 text-[14px] text-black">{titulo.dataEnvio}</td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 ${getTipoAcaoColor(titulo.tipoAcao)} text-white text-[12px] font-semibold rounded-md`}>
                          {titulo.tipoAcao}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 text-[12px] font-semibold rounded-md border ${getStatusColor(titulo.statusJuridico)}`}>
                          {titulo.statusJuridico}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {titulo.numeroProcesso ? (
                          <span className="text-[12px] font-mono text-[#827F7F]">{titulo.numeroProcesso}</span>
                        ) : (
                          <span className="text-[12px] text-[#827F7F]">-</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-[14px] text-[#827F7F]">{titulo.advogado || '-'}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1 text-[14px] text-[#827F7F]">
                          <Paperclip className="w-4 h-4" />
                          <span>{titulo.documentos}</span>
                        </div>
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
      </div>

      {/* Modal Detalhes */}
      {showDetailModal && selectedTitulo && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowDetailModal(false)}>
          <div className="bg-white rounded-[24px] max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-[#F0EFEE] flex items-center justify-between">
              <div>
                <h2 className="text-[20px] font-bold text-black">Detalhes do Processo Jurídico</h2>
                <p className="text-[14px] text-[#827F7F]">{selectedTitulo.cliente}</p>
              </div>
              <button onClick={() => setShowDetailModal(false)} className="text-[#827F7F] hover:text-black">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Status Badge */}
              <div className="flex items-center justify-between">
                <span className={`px-4 py-2 text-[14px] font-semibold rounded-[12px] border ${getStatusColor(selectedTitulo.statusJuridico)}`}>
                  {selectedTitulo.statusJuridico}
                </span>
                <div className="text-right">
                  <p className="text-[12px] text-[#827F7F]">Dias no Jurídico</p>
                  <p className="text-[14px] font-bold text-black">{selectedTitulo.diasJuridico} dias</p>
                </div>
              </div>

              {/* Informações do Processo */}
              <div className="bg-purple-50 rounded-[20px] p-5 border border-purple-200">
                <h3 className="text-[14px] font-bold text-black mb-4 flex items-center gap-2">
                  <Scale className="w-4 h-4" />
                  Informações do Processo
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-[12px] text-[#827F7F] mb-1">Número do Processo</p>
                    <p className="text-[14px] font-mono font-bold text-black">{selectedTitulo.numeroProcesso || 'Aguardando protocolo'}</p>
                  </div>
                  <div>
                    <p className="text-[12px] text-[#827F7F] mb-1">Tipo de Ação</p>
                    <span className={`inline-block px-3 py-1 ${getTipoAcaoColor(selectedTitulo.tipoAcao)} text-white text-[12px] font-semibold rounded-md`}>
                      {selectedTitulo.tipoAcao}
                    </span>
                  </div>
                  <div>
                    <p className="text-[12px] text-[#827F7F] mb-1">Advogado Responsável</p>
                    <p className="text-[14px] font-medium text-black">{selectedTitulo.advogado}</p>
                  </div>
                  <div>
                    <p className="text-[12px] text-[#827F7F] mb-1">Comarca</p>
                    <p className="text-[14px] font-medium text-black">{selectedTitulo.comarca}</p>
                  </div>
                </div>
              </div>

              {/* Valores */}
              <div className="border border-[#F0EFEE] rounded-[20px] p-5">
                <h3 className="text-[14px] font-bold text-black mb-4">Valores em Disputa</h3>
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

              {/* Acordo */}
              {selectedTitulo.temAcordo && (
                <div className="bg-purple-50 border border-purple-200 rounded-[20px] p-5">
                  <div className="flex items-start gap-3">
                    <HandshakeIcon className="w-5 h-5 text-purple-600 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-[14px] font-bold text-purple-900 mb-1">Acordo Judicial em Andamento</p>
                      <p className="text-[12px] text-purple-800">{selectedTitulo.observacoes}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Documentos */}
              <div className="border border-[#F0EFEE] rounded-[20px] p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-[14px] font-bold text-black flex items-center gap-2">
                    <Paperclip className="w-4 h-4" />
                    Documentos do Processo ({selectedTitulo.documentos})
                  </h3>
                  <button
                    onClick={() => setShowDocumentModal(true)}
                    className="px-3 py-1.5 h-11 bg-black text-white rounded-[12px] text-[12px] font-semibold hover:bg-[#3E3F40] transition-colors flex items-center gap-2"
                  >
                    <Upload className="w-3 h-3" />
                    Anexar
                  </button>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between p-3 bg-[#F0EFEE] rounded-[12px] hover:bg-[#F0EFEE] transition-colors">
                    <div className="flex items-center gap-3">
                      <FileText className="w-5 h-5 text-[#827F7F]" />
                      <div>
                        <p className="text-[14px] font-medium text-black">Petição Inicial.pdf</p>
                        <p className="text-[12px] text-[#827F7F]">532 KB • {selectedTitulo.dataEnvio}</p>
                      </div>
                    </div>
                    <button className="text-black hover:text-[#827F7F]">
                      <Download className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-[#F0EFEE] rounded-[12px] hover:bg-[#F0EFEE] transition-colors">
                    <div className="flex items-center gap-3">
                      <FileText className="w-5 h-5 text-[#827F7F]" />
                      <div>
                        <p className="text-[14px] font-medium text-black">Contratos e Notas Fiscais.zip</p>
                        <p className="text-[12px] text-[#827F7F]">2.3 MB • {selectedTitulo.dataEnvio}</p>
                      </div>
                    </div>
                    <button className="text-black hover:text-[#827F7F]">
                      <Download className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Timeline */}
              <div className="border border-[#F0EFEE] rounded-[20px] p-5">
                <h3 className="text-[14px] font-bold text-black mb-4 flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  Histórico do Processo
                </h3>
                <div className="space-y-4">
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-yellow-600 flex items-center justify-center flex-shrink-0">
                      <Briefcase className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="text-[14px] font-semibold text-black">Processo em andamento</p>
                      <p className="text-[12px] text-[#827F7F]">Status atual do processo</p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-purple-600 flex items-center justify-center flex-shrink-0">
                      <FileText className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="text-[14px] font-semibold text-black">Petição protocolada</p>
                      <p className="text-[12px] text-[#827F7F]">{selectedTitulo.dataEnvio}</p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-[#827F7F] flex items-center justify-center flex-shrink-0">
                      <AlertTriangle className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="text-[14px] font-semibold text-black">Título enviado ao jurídico</p>
                      <p className="text-[12px] text-[#827F7F]">{selectedTitulo.dataEnvio}</p>
                    </div>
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
              {selectedTitulo.statusJuridico !== 'Incobrável' && (
                <>
                  <button className="px-6 py-2.5 h-11 bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white text-[14px] font-semibold rounded-[12px] shadow-md hover:shadow-lg transition-all duration-200 flex items-center gap-2">
                    <HandshakeIcon className="w-4 h-4" />
                    Propor Acordo
                  </button>
                  <button className="px-6 py-2.5 h-11 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white text-[14px] font-semibold rounded-[12px] shadow-md hover:shadow-lg transition-all duration-200 flex items-center gap-2">
                    <CheckCircle className="w-4 h-4" />
                    Dar Baixa
                  </button>
                </>
              )}
              <button className="px-6 py-2.5 h-11 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white text-[14px] font-semibold rounded-[12px] shadow-md hover:shadow-lg transition-all duration-200 flex items-center gap-2">
                <Ban className="w-4 h-4" />
                Marcar Incobrável
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
