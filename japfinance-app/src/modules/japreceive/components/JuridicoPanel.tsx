import { useState } from 'react';
import { Scale, FileText, Download, Eye, X, Paperclip, CheckCircle, AlertTriangle, Ban, Clock, DollarSign, HandshakeIcon, Upload, Briefcase } from 'lucide-react';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import { PageToolbar } from '@japhub/shared';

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
    cliente: 'Magazine Luiza S/A',
    doc: '47.960.950/0001-21',
    valorOriginal: 78900,
    saldoDevedor: 78900,
    vencimento: '04/02/2026',
    dataEnvio: '15/02/2026',
    tipoAcao: 'Execução',
    statusJuridico: 'Em andamento',
    numeroProcesso: '1234567-89.2026.8.13.0001',
    advogado: 'Dr. Carlos Mendes',
    comarca: 'Manaus - AM',
    temAcordo: false,
    documentos: 8,
    diasJuridico: 16
  },
  {
    id: 2,
    cliente: 'Ambev S/A',
    doc: '07.526.557/0001-00',
    valorOriginal: 125000,
    saldoDevedor: 125000,
    vencimento: '01/02/2026',
    dataEnvio: '10/02/2026',
    tipoAcao: 'Monitória',
    statusJuridico: 'Em andamento',
    numeroProcesso: '9876543-21.2026.8.26.0100',
    advogado: 'Dra. Ana Silva',
    comarca: 'São Paulo - SP',
    temAcordo: false,
    documentos: 5,
    diasJuridico: 21
  },
  {
    id: 3,
    cliente: 'Carrefour Comércio e Indústria',
    doc: '45.543.915/0001-81',
    valorOriginal: 98500,
    saldoDevedor: 60000,
    vencimento: '10/02/2026',
    dataEnvio: '20/02/2026',
    tipoAcao: 'Execução',
    statusJuridico: 'Sentença',
    numeroProcesso: '5555555-55.2026.8.19.0001',
    advogado: 'Dr. Paulo Santos',
    comarca: 'Rio de Janeiro - RJ',
    temAcordo: true,
    documentos: 12,
    observacoes: 'Acordo judicial em andamento - 12x de R$ 5.000',
    diasJuridico: 11
  },
  {
    id: 4,
    cliente: 'Bemol Comércio e Indústria',
    doc: '04.149.079/0001-34',
    valorOriginal: 45000,
    saldoDevedor: 45000,
    vencimento: '09/02/2026',
    dataEnvio: '25/02/2026',
    tipoAcao: 'Ordinária',
    statusJuridico: 'Em andamento',
    advogado: 'Dr. Carlos Mendes',
    comarca: 'Manaus - AM',
    temAcordo: false,
    documentos: 3,
    diasJuridico: 6
  },
  {
    id: 5,
    cliente: 'Distribuidora Tapajós Ltda',
    doc: '12.345.678/0001-90',
    valorOriginal: 15000,
    saldoDevedor: 15000,
    vencimento: '15/01/2026',
    dataEnvio: '01/02/2026',
    tipoAcao: 'Execução',
    statusJuridico: 'Arquivado',
    numeroProcesso: '1111111-11.2026.8.01.0034',
    advogado: 'Dr. Paulo Santos',
    comarca: 'Brasília - DF',
    temAcordo: false,
    documentos: 15,
    observacoes: 'Empresa falida - sem bens penhoráveis',
    diasJuridico: 30
  },
  {
    id: 6,
    cliente: 'Via Varejo S/A (Casas Bahia)',
    doc: '59.291.534/0001-67',
    valorOriginal: 210000,
    saldoDevedor: 185000,
    vencimento: '20/01/2026',
    dataEnvio: '05/02/2026',
    tipoAcao: 'Execução',
    statusJuridico: 'Recurso',
    numeroProcesso: '2468135-79.2026.8.26.0002',
    advogado: 'Dra. Fernanda Oliveira',
    comarca: 'São Paulo - SP',
    temAcordo: false,
    documentos: 22,
    observacoes: 'Recurso de apelação interposto pelo devedor',
    diasJuridico: 55
  },
  {
    id: 7,
    cliente: 'Grupo Boticário Ltda',
    doc: '04.566.821/0001-42',
    valorOriginal: 63500,
    saldoDevedor: 63500,
    vencimento: '28/01/2026',
    dataEnvio: '12/02/2026',
    tipoAcao: 'Monitória',
    statusJuridico: 'Em andamento',
    numeroProcesso: '3692581-47.2026.8.16.0001',
    advogado: 'Dr. Ricardo Lopes',
    comarca: 'Curitiba - PR',
    temAcordo: false,
    documentos: 7,
    diasJuridico: 18
  },
  {
    id: 8,
    cliente: 'Natura Cosméticos S/A',
    doc: '71.673.990/0001-77',
    valorOriginal: 142800,
    saldoDevedor: 95000,
    vencimento: '05/01/2026',
    dataEnvio: '20/01/2026',
    tipoAcao: 'Cautelar',
    statusJuridico: 'Sentença',
    numeroProcesso: '7531902-68.2026.8.26.0100',
    advogado: 'Dra. Ana Silva',
    comarca: 'São Paulo - SP',
    temAcordo: true,
    documentos: 18,
    observacoes: 'Sentença favorável - aguardando cumprimento de acordo',
    diasJuridico: 70
  },
  {
    id: 9,
    cliente: 'Havan Lojas de Departamento',
    doc: '01.532.882/0001-30',
    valorOriginal: 88200,
    saldoDevedor: 88200,
    vencimento: '10/02/2026',
    dataEnvio: '28/02/2026',
    tipoAcao: 'Execução',
    statusJuridico: 'Em andamento',
    numeroProcesso: '8520147-36.2026.8.24.0023',
    advogado: 'Dr. Marcos Ferreira',
    comarca: 'Brusque - SC',
    temAcordo: false,
    documentos: 6,
    diasJuridico: 3
  },
  {
    id: 10,
    cliente: 'Riachuelo S/A',
    doc: '33.200.056/0001-57',
    valorOriginal: 56700,
    saldoDevedor: 56700,
    vencimento: '22/01/2026',
    dataEnvio: '08/02/2026',
    tipoAcao: 'Ordinária',
    statusJuridico: 'Arquivado',
    numeroProcesso: '9641235-82.2026.8.20.0001',
    advogado: 'Dr. Carlos Mendes',
    comarca: 'Natal - RN',
    temAcordo: false,
    documentos: 10,
    observacoes: 'Processo arquivado após quitação integral',
    diasJuridico: 45
  },
];

const statusPills = [
  { id: 'todos', label: 'Todos' },
  { id: 'Em andamento', label: 'Em Andamento' },
  { id: 'Sentença', label: 'Sentença' },
  { id: 'Recurso', label: 'Recurso' },
  { id: 'Arquivado', label: 'Arquivado' },
];

export function JuridicoPanel() {
  const [selectedTitulo, setSelectedTitulo] = useState<TituloJuridico | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showDocumentModal, setShowDocumentModal] = useState(false);
  const [filterCliente, setFilterCliente] = useState('');
  const [filterDoc, setFilterDoc] = useState('');
  const [filterTipoAcao, setFilterTipoAcao] = useState('Todos');
  const [filterStatus, setFilterStatus] = useState('Todos');
  const [filterAcordo, setFilterAcordo] = useState('Todos');
  const [activeStatusPill, setActiveStatusPill] = useState('todos');

  const totalCasos = mockTitulos.length;
  const emAndamento = mockTitulos.filter(t => t.statusJuridico === 'Em andamento' || t.statusJuridico === 'Protocolado').length;
  const comAcordo = mockTitulos.filter(t => t.temAcordo).length;
  const incobravelQuantidade = mockTitulos.filter(t => t.statusJuridico === 'Incobrável').length;
  const totalValor = mockTitulos.filter(t => t.statusJuridico !== 'Incobrável' && t.statusJuridico !== 'Arquivado').reduce((sum, t) => sum + t.saldoDevedor, 0);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Em análise':
        return 'bg-info-100 text-info-800 border-info-300';
      case 'Petição elaborada':
        return 'bg-japhub-gray-light text-japhub-gray-dark border-japhub-gray-medium/30';
      case 'Protocolado':
        return 'bg-info-100 text-info-800 border-info-300';
      case 'Em andamento':
        return 'bg-info-100 text-info-800 border-info-300';
      case 'Sentença':
        return 'bg-warning-100 text-warning-800 border-warning-300';
      case 'Recurso':
        return 'bg-info-100 text-info-800 border-info-300';
      case 'Arquivado':
        return 'bg-japhub-gray-light text-japhub-gray-dark border-japhub-gray-medium/30';
      case 'Incobrável':
        return 'bg-error-100 text-error-800 border-error-300';
      default:
        return 'bg-japhub-gray-light text-japhub-gray-dark border-japhub-gray-medium/30';
    }
  };

  const getTipoAcaoColor = (_tipo: string) => {
    return 'bg-japhub-gray-light text-japhub-gray-dark border-japhub-gray-medium/15';
  };

  const filteredTitulos = mockTitulos.filter(titulo => {
    const matchCliente = titulo.cliente.toLowerCase().includes(filterCliente.toLowerCase());
    const matchDoc = (titulo.doc ?? '').includes(filterDoc);
    const matchTipoAcao = filterTipoAcao === 'Todos' || titulo.tipoAcao === filterTipoAcao;
    const matchStatus = filterStatus === 'Todos' || titulo.statusJuridico === filterStatus;
    const matchAcordo = filterAcordo === 'Todos' || 
      (filterAcordo === 'Com acordo' && titulo.temAcordo) ||
      (filterAcordo === 'Sem acordo' && !titulo.temAcordo);
    const matchPill = activeStatusPill === 'todos' || titulo.statusJuridico === activeStatusPill;
    
    return matchCliente && matchDoc && matchTipoAcao && matchStatus && matchAcordo && matchPill;
  });

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          searchPlaceholder="Buscar por nome do cliente..."
          searchValue={filterCliente}
          onSearchChange={setFilterCliente}
          filters={statusPills}
          activeFilter={activeStatusPill}
          onFilterChange={setActiveStatusPill}
          rightActions={
            <button
              type="button"
              onClick={() => {
                const rows = [
                  ['Cliente', 'CPF/CNPJ', 'Valor Original', 'Saldo Devedor', 'Vencimento', 'Data Envio', 'Tipo Ação', 'Status', 'Processo', 'Advogado', 'Comarca', 'Acordo', 'Docs', 'Dias Jurídico'],
                  ...filteredTitulos.map(t => [t.cliente, t.doc ?? '', String(t.valorOriginal), String(t.saldoDevedor), t.vencimento, t.dataEnvio, t.tipoAcao, t.statusJuridico, t.numeroProcesso ?? '', t.advogado ?? '', t.comarca ?? '', t.temAcordo ? 'Sim' : 'Não', String(t.documentos), String(t.diasJuridico)]),
                ];
                const csv = rows.map(r => r.join(';')).join('\n');
                const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `juridico-${new Date().toISOString().slice(0, 10)}.csv`;
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="flex-shrink-0 h-10 inline-flex items-center gap-2 px-3 whitespace-nowrap rounded-lg bg-white border border-japhub-gray-medium/20 text-japhub-gray-dark hover:bg-japhub-gray-light/50 text-sm font-medium transition-colors"
            >
              <Download className="w-4 h-4" />
              Exportar
            </button>
          }
        />
      }
      metrics={
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-6 hover:border-japhub-gray-medium/30 transition-all duration-200">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-japhub-gray-medium mb-2">Total de Casos</p>
                <p className="text-xl font-bold text-japhub-black">{totalCasos}</p>
                <p className="text-sm text-japhub-gray-medium mt-1">Processos ativos</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-japhub-gray-dark flex items-center justify-center">
                <Scale className="w-5 h-5 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-6 hover:border-japhub-gray-medium/30 transition-all duration-200">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-japhub-gray-medium mb-2">Em Andamento</p>
                <p className="text-xl font-bold text-info-600">{emAndamento}</p>
                <p className="text-sm text-japhub-gray-medium mt-1">Processos ativos</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-info-100 flex items-center justify-center">
                <Briefcase className="w-5 h-5 text-info-700" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-6 hover:border-japhub-gray-medium/30 transition-all duration-200">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-japhub-gray-medium mb-2">Com Acordo</p>
                <p className="text-xl font-bold text-japhub-gray-medium">{comAcordo}</p>
                <p className="text-sm text-japhub-gray-medium mt-1">Acordos judiciais</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-japhub-gray-medium flex items-center justify-center">
                <HandshakeIcon className="w-5 h-5 text-white" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-6 hover:border-japhub-gray-medium/30 transition-all duration-200">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-japhub-gray-medium mb-2">Valor em Disputa</p>
                <p className="text-xl font-bold text-japhub-black">R$ {totalValor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-japhub-gray-dark flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-white" />
              </div>
            </div>
          </div>
        </div>
      }
    >
      {/* Alertas */}
      {incobravelQuantidade > 0 && (
        <div className="bg-error-50 border-2 border-error-200 rounded-xl p-5">
          <div className="flex items-start gap-3">
            <Ban className="w-6 h-6 text-error-600 flex-shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <h3 className="text-sm font-bold text-error-900 mb-1">Títulos Incobráveis Detectados</h3>
              <p className="text-sm text-error-800 mb-3">
                {incobravelQuantidade} {incobravelQuantidade === 1 ? 'título marcado' : 'títulos marcados'} como incobrável.
                Esta marcação requer alçada gerencial e fica registrada na auditoria.
              </p>
              <button
                type="button"
                onClick={() => { setFilterStatus('Incobrável'); setActiveStatusPill('todos'); }}
                className="px-4 py-2 h-9 bg-error-600 text-white rounded-lg text-sm font-semibold hover:bg-error-700 transition-colors"
              >
                Revisar Títulos Incobráveis
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Filtros */}
      <div className="bg-white rounded-xl border border-japhub-gray-medium/15 p-6">
        <h3 className="text-sm font-bold text-japhub-black mb-4">FILTROS — JURÍDICO</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <input
            type="text"
            placeholder="CPF/CNPJ"
            value={filterDoc}
            onChange={(e) => setFilterDoc(e.target.value)}
            className="h-9 px-3 bg-white border border-japhub-gray-medium/20 rounded-lg text-sm text-japhub-gray-dark placeholder:text-japhub-gray-medium focus:outline-none focus:ring-1 focus:ring-japhub-gray-dark/15"
          />
          <select
            value={filterTipoAcao}
            onChange={(e) => setFilterTipoAcao(e.target.value)}
            className="h-9 px-3 bg-white border border-japhub-gray-medium/20 rounded-lg text-sm text-japhub-gray-dark focus:outline-none focus:ring-1 focus:ring-japhub-gray-dark/15"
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
            className="h-9 px-3 bg-white border border-japhub-gray-medium/20 rounded-lg text-sm text-japhub-gray-dark focus:outline-none focus:ring-1 focus:ring-japhub-gray-dark/15"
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
            className="h-9 px-3 bg-white border border-japhub-gray-medium/20 rounded-lg text-sm text-japhub-gray-dark focus:outline-none focus:ring-1 focus:ring-japhub-gray-dark/15"
          >
            <option>Todos</option>
            <option>Com acordo</option>
            <option>Sem acordo</option>
          </select>
        </div>
      </div>

      {/* Tabela de Casos Jurídicos */}
      <div className="bg-white rounded-xl border border-japhub-gray-medium/15 overflow-hidden">
        <div className="px-6 py-4 border-b border-japhub-gray-medium/15 flex items-center justify-between">
          <h2 className="text-xl font-bold text-japhub-black">
            Casos Jurídicos
            <span className="ml-3 text-sm font-medium text-japhub-gray-medium">
              ({filteredTitulos.length} {filteredTitulos.length === 1 ? 'caso' : 'casos'})
            </span>
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-japhub-gray-light border-b border-japhub-gray-medium/15">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-japhub-gray-dark uppercase tracking-wide">Cliente</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-japhub-gray-dark uppercase tracking-wide">CPF/CNPJ</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-japhub-gray-dark uppercase tracking-wide">Valor</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-japhub-gray-dark uppercase tracking-wide">Data de Envio</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-japhub-gray-dark uppercase tracking-wide">Tipo de Ação</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-japhub-gray-dark uppercase tracking-wide">Status Jurídico</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-japhub-gray-dark uppercase tracking-wide">Processo</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-japhub-gray-dark uppercase tracking-wide">Advogado</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-japhub-gray-dark uppercase tracking-wide">Docs</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-japhub-gray-dark uppercase tracking-wide">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EFEE] bg-white">
              {filteredTitulos.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-6 py-12 text-center">
                    <Scale className="w-12 h-12 text-japhub-gray-medium mx-auto mb-3" />
                    <p className="text-sm text-japhub-gray-medium">Nenhum caso encontrado</p>
                  </td>
                </tr>
              ) : (
                filteredTitulos.map((titulo) => (
                  <tr key={titulo.id} className="even:bg-japhub-gray-light/40 hover:bg-japhub-gray-light transition-colors">
                    <td className="px-6 py-4">
                      <p className="text-sm font-semibold text-japhub-black max-w-[200px] truncate">{titulo.cliente}</p>
                    </td>
                    <td className="px-6 py-4 text-sm text-japhub-gray-medium max-w-[200px] truncate">{titulo.doc ?? '—'}</td>
                    <td className="px-6 py-4">
                      <p className="text-sm font-bold text-japhub-black">
                        R$ {titulo.saldoDevedor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </p>
                    </td>
                    <td className="px-6 py-4 text-sm text-japhub-black">{titulo.dataEnvio}</td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 ${getTipoAcaoColor(titulo.tipoAcao)} text-sm font-semibold rounded-md border`}>
                        {titulo.tipoAcao}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 text-sm font-semibold rounded-md border ${getStatusColor(titulo.statusJuridico)}`}>
                        {titulo.statusJuridico}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {titulo.numeroProcesso ? (
                        <span className="text-sm font-sans tabular-nums text-japhub-gray-medium">{titulo.numeroProcesso}</span>
                      ) : (
                        <span className="text-sm text-japhub-gray-medium">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-japhub-gray-medium">{titulo.advogado || '-'}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1 text-sm text-japhub-gray-medium">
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
                        className="p-2 bg-japhub-gray-dark hover:bg-japhub-black rounded-lg transition-colors"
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

      {/* Modal Detalhes */}
      {showDetailModal && selectedTitulo && (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center p-4" onClick={() => setShowDetailModal(false)}>
          <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-japhub-gray-medium/15 flex items-center justify-between">
              <div className="min-w-0">
                <h2 className="text-xl font-bold text-japhub-black">Detalhes do Processo Jurídico</h2>
                <p className="text-sm text-japhub-gray-medium truncate">{selectedTitulo.cliente}</p>
              </div>
              <button onClick={() => setShowDetailModal(false)} className="text-japhub-gray-medium hover:text-japhub-black">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="flex items-center justify-between">
                <span className={`px-4 py-2 text-sm font-semibold rounded-lg border ${getStatusColor(selectedTitulo.statusJuridico)}`}>
                  {selectedTitulo.statusJuridico}
                </span>
                <div className="text-right">
                  <p className="text-sm text-japhub-gray-medium">Dias no Jurídico</p>
                  <p className="text-sm font-bold text-japhub-black">{selectedTitulo.diasJuridico} dias</p>
                </div>
              </div>

              <div className="bg-japhub-gray-light rounded-xl p-5 border border-japhub-gray-medium/15">
                <h3 className="text-sm font-bold text-japhub-black mb-4 flex items-center gap-2">
                  <Scale className="w-4 h-4" />
                  Informações do Processo
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-japhub-gray-medium mb-1">Número do Processo</p>
                    <p className="text-sm font-sans tabular-nums font-bold text-japhub-black">{selectedTitulo.numeroProcesso || 'Aguardando protocolo'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-japhub-gray-medium mb-1">Tipo de Ação</p>
                    <span className={`inline-block px-3 py-1 ${getTipoAcaoColor(selectedTitulo.tipoAcao)} text-sm font-semibold rounded-md border`}>
                      {selectedTitulo.tipoAcao}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm text-japhub-gray-medium mb-1">Advogado Responsável</p>
                    <p className="text-sm font-medium text-japhub-black">{selectedTitulo.advogado}</p>
                  </div>
                  <div>
                    <p className="text-sm text-japhub-gray-medium mb-1">Comarca</p>
                    <p className="text-sm font-medium text-japhub-black">{selectedTitulo.comarca}</p>
                  </div>
                </div>
              </div>

              <div className="border border-japhub-gray-medium/15 rounded-xl p-5">
                <h3 className="text-sm font-bold text-japhub-black mb-4">Valores em Disputa</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-japhub-gray-medium mb-1">Valor Original</p>
                    <p className="text-xl font-bold text-japhub-black">R$ {selectedTitulo.valorOriginal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                  </div>
                  <div>
                    <p className="text-sm text-japhub-gray-medium mb-1">Saldo Devedor</p>
                    <p className="text-xl font-bold text-error-600">R$ {selectedTitulo.saldoDevedor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                  </div>
                </div>
              </div>

              {selectedTitulo.temAcordo && (
                <div className="bg-japhub-gray-light border border-japhub-gray-medium/15 rounded-xl p-5">
                  <div className="flex items-start gap-3">
                    <HandshakeIcon className="w-5 h-5 text-japhub-gray-medium mt-0.5" />
                    <div className="flex-1">
                      <p className="text-sm font-bold text-japhub-gray-dark mb-1">Acordo Judicial em Andamento</p>
                      <p className="text-sm text-japhub-gray-dark">{selectedTitulo.observacoes}</p>
                    </div>
                  </div>
                </div>
              )}

              <div className="border border-japhub-gray-medium/15 rounded-xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold text-japhub-black flex items-center gap-2">
                    <Paperclip className="w-4 h-4" />
                    Documentos do Processo ({selectedTitulo.documentos})
                  </h3>
                  <button
                    onClick={() => setShowDocumentModal(true)}
                    className="px-3 py-1.5 h-8 bg-japhub-gray-dark text-white rounded-lg text-sm font-semibold hover:bg-japhub-black transition-colors flex items-center gap-2"
                  >
                    <Upload className="w-3 h-3" />
                    Anexar
                  </button>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between p-3 bg-japhub-gray-light rounded-lg hover:bg-japhub-gray-light/80 transition-colors">
                    <div className="flex items-center gap-3">
                      <FileText className="w-5 h-5 text-japhub-gray-medium" />
                      <div>
                        <p className="text-sm font-medium text-japhub-black">Petição Inicial.pdf</p>
                        <p className="text-sm text-japhub-gray-medium">532 KB • {selectedTitulo.dataEnvio}</p>
                      </div>
                    </div>
                    <button type="button" onClick={() => alert('Download em processamento...')} className="text-japhub-black hover:text-japhub-gray-medium">
                      <Download className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-japhub-gray-light rounded-lg hover:bg-japhub-gray-light/80 transition-colors">
                    <div className="flex items-center gap-3">
                      <FileText className="w-5 h-5 text-japhub-gray-medium" />
                      <div>
                        <p className="text-sm font-medium text-japhub-black">Contratos e Notas Fiscais.zip</p>
                        <p className="text-sm text-japhub-gray-medium">2.3 MB • {selectedTitulo.dataEnvio}</p>
                      </div>
                    </div>
                    <button type="button" onClick={() => alert('Download em processamento...')} className="text-japhub-black hover:text-japhub-gray-medium">
                      <Download className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="border border-japhub-gray-medium/15 rounded-xl p-5">
                <h3 className="text-sm font-bold text-japhub-black mb-4 flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  Histórico do Processo
                </h3>
                <div className="space-y-4">
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-info-100 flex items-center justify-center flex-shrink-0">
                      <Briefcase className="w-4 h-4 text-info-700" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-japhub-black">Processo em andamento</p>
                      <p className="text-sm text-japhub-gray-medium">Status atual do processo</p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-japhub-gray-medium flex items-center justify-center flex-shrink-0">
                      <FileText className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-japhub-black">Petição protocolada</p>
                      <p className="text-sm text-japhub-gray-medium">{selectedTitulo.dataEnvio}</p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-japhub-gray-medium flex items-center justify-center flex-shrink-0">
                      <AlertTriangle className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-japhub-black">Título enviado ao jurídico</p>
                      <p className="text-sm text-japhub-gray-medium">{selectedTitulo.dataEnvio}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-japhub-gray-medium/15 flex gap-3 justify-end">
              <button
                onClick={() => setShowDetailModal(false)}
                className="px-6 py-2.5 h-11 bg-transparent border border-japhub-gray-medium/15 hover:bg-japhub-gray-light text-japhub-black text-sm font-medium rounded-lg transition-colors"
              >
                Fechar
              </button>
              {selectedTitulo.statusJuridico !== 'Incobrável' && (
                <>
                  <button
                    type="button"
                    onClick={() => alert('Funcionalidade de acordo em desenvolvimento.')}
                    className="px-6 py-2.5 h-11 bg-japhub-gray-dark hover:bg-japhub-black text-white text-sm font-semibold rounded-lg transition-colors flex items-center gap-2"
                  >
                    <HandshakeIcon className="w-4 h-4" />
                    Propor Acordo
                  </button>
                  <button
                    type="button"
                    onClick={() => { alert('Baixa jurídica registrada com sucesso!'); setShowDetailModal(false); }}
                    className="px-6 py-2.5 h-11 bg-success-600 hover:bg-success-700 text-white text-sm font-semibold rounded-lg transition-colors flex items-center gap-2"
                  >
                    <CheckCircle className="w-4 h-4" />
                    Dar Baixa
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => { alert('Título marcado como incobrável.'); setShowDetailModal(false); }}
                className="px-6 py-2.5 h-11 bg-error-600 hover:bg-error-700 text-white text-sm font-semibold rounded-lg transition-colors flex items-center gap-2"
              >
                <Ban className="w-4 h-4" />
                Marcar Incobrável
              </button>
            </div>
          </div>
        </div>
      )}
    </JappayPageScaffold>
  );
}
