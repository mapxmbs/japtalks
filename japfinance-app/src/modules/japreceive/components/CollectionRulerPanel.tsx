import { useState } from 'react';
import {
  ArrowLeft,
  Filter,
  Download,
  Edit,
  UserPlus,
  Mail,
  MessageCircle,
  Phone,
  Calendar,
  AlertCircle,
  CheckCircle,
} from 'lucide-react';

interface CollectionRulerPanelProps {
  onBack: () => void;
}

interface TitleItem {
  id: number;
  cliente: string;
  nDocumento: string;
  valor: number;
  vencimento: string;
  diasParaVencimento: number;
  situacao: 'D+5' | 'D+10';
  tipoCobranca: 'WhatsApp' | 'Email' | 'Ligação';
  cobrador?: string;
  status: 'Pendente' | 'Enviado' | 'Contatado' | 'Acordo';
  observacoes?: string;
}

const mockTitles: TitleItem[] = [
  { id: 1, cliente: 'Transportadora XYZ', nDocumento: '001234', valor: 45000, vencimento: '03/02/2026', diasParaVencimento: 5, situacao: 'D+5', tipoCobranca: 'WhatsApp', status: 'Enviado' },
  { id: 2, cliente: 'Auto Peças Brasil', nDocumento: '002456', valor: 12500, vencimento: '03/02/2026', diasParaVencimento: 5, situacao: 'D+5', tipoCobranca: 'Email', status: 'Enviado' },
  { id: 3, cliente: 'Frota Rápida Ltda', nDocumento: '003789', valor: 68000, vencimento: '03/02/2026', diasParaVencimento: 5, situacao: 'D+5', tipoCobranca: 'WhatsApp', status: 'Pendente' },
  { id: 4, cliente: 'Logistics Express', nDocumento: '004012', valor: 8750, vencimento: '19/01/2026', diasParaVencimento: -10, situacao: 'D+10', tipoCobranca: 'Ligação', cobrador: 'João Silva', status: 'Contatado' },
  { id: 5, cliente: 'Comércio de Pneus ABC', nDocumento: '005234', valor: 32000, vencimento: '19/01/2026', diasParaVencimento: -10, situacao: 'D+10', tipoCobranca: 'Ligação', cobrador: 'Maria Santos', status: 'Acordo' },
  { id: 6, cliente: 'Distribuidora Sul', nDocumento: '006456', valor: 15800, vencimento: '19/01/2026', diasParaVencimento: -10, situacao: 'D+10', tipoCobranca: 'Ligação', status: 'Pendente' },
  { id: 7, cliente: 'Mega Transportes', nDocumento: '007890', valor: 52000, vencimento: '03/02/2026', diasParaVencimento: 5, situacao: 'D+5', tipoCobranca: 'WhatsApp', status: 'Enviado' },
  { id: 8, cliente: 'Autopeças Center', nDocumento: '008123', valor: 9200, vencimento: '03/02/2026', diasParaVencimento: 5, situacao: 'D+5', tipoCobranca: 'Email', status: 'Pendente' },
];

const cobradoresList = ['João Silva', 'Maria Santos', 'Pedro Costa', 'Ana Oliveira'];

export function CollectionRulerPanel({ onBack }: CollectionRulerPanelProps) {
  const [titles, setTitles] = useState<TitleItem[]>(mockTitles);
  const [selectedTab, setSelectedTab] = useState<'D+5' | 'D+10' | 'Todos'>('Todos');
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedTitle, setSelectedTitle] = useState<TitleItem | null>(null);
  const [filtroCliente, setFiltroCliente] = useState('Todos');
  const [filtroStatus, setFiltroStatus] = useState('Todos');
  // Estado do modal Editar
  const [editStatus, setEditStatus] = useState<string>('');
  const [editValor, setEditValor] = useState<number>(0);
  const [editObservacoes, setEditObservacoes] = useState('');
  // Estado do modal Atribuir
  const [selectedCobrador, setSelectedCobrador] = useState<string | null>(null);

  const filteredTitles = titles.filter((title) => {
    if (selectedTab !== 'Todos' && title.situacao !== selectedTab) return false;
    if (filtroCliente !== 'Todos' && title.cliente !== filtroCliente) return false;
    if (filtroStatus !== 'Todos' && title.status !== filtroStatus) return false;
    return true;
  });

  const d5Titles = titles.filter((t) => t.situacao === 'D+5');
  const d10Titles = titles.filter((t) => t.situacao === 'D+10');
  const totalD5 = d5Titles.reduce((sum, t) => sum + t.valor, 0);
  const totalD10 = d10Titles.reduce((sum, t) => sum + t.valor, 0);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Acordo':
        return 'bg-green-100 text-green-800 border-green-300';
      case 'Enviado':
      case 'Contatado':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'Pendente':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getCollectionTypeIcon = (tipo: string) => {
    switch (tipo) {
      case 'WhatsApp':
        return <MessageCircle className="w-4 h-4" />;
      case 'Email':
        return <Mail className="w-4 h-4" />;
      case 'Ligação':
        return <Phone className="w-4 h-4" />;
      default:
        return null;
    }
  };

  const handleClearFilters = () => {
    setSelectedTab('Todos');
    setFiltroCliente('Todos');
    setFiltroStatus('Todos');
  };

  const openEditModal = (title: TitleItem) => {
    setSelectedTitle(title);
    setEditStatus(title.status);
    setEditValor(title.valor);
    setEditObservacoes(title.observacoes || '');
    setShowEditModal(true);
  };

  const handleSaveEdit = () => {
    if (!selectedTitle) return;
    setTitles((prev) =>
      prev.map((t) =>
        t.id === selectedTitle.id
          ? { ...t, status: editStatus as TitleItem['status'], valor: editValor, observacoes: editObservacoes }
          : t
      )
    );
    setShowEditModal(false);
    setSelectedTitle(null);
  };

  const openAssignModal = (title: TitleItem) => {
    setSelectedTitle(title);
    setSelectedCobrador(null);
    setShowAssignModal(true);
  };

  const handleConfirmAssign = () => {
    if (!selectedTitle || !selectedCobrador) return;
    setTitles((prev) =>
      prev.map((t) => (t.id === selectedTitle.id ? { ...t, cobrador: selectedCobrador } : t))
    );
    setShowAssignModal(false);
    setSelectedTitle(null);
    setSelectedCobrador(null);
  };

  const handleExport = () => {
    alert('Exportar Relatório: em breve integração com backend.');
  };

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
            <h1 className="text-3xl font-bold text-gray-900">Régua de Cobrança</h1>
            <p className="text-gray-600 mt-1">Gestão automatizada de cobranças por vencimento</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="flex items-center gap-2 px-4 py-2.5 bg-gray-700 text-white rounded-lg hover:bg-gray-800 transition-colors font-medium"
            >
              <Filter className="w-4 h-4" />
              Filtros Avançados
            </button>
            <button
              type="button"
              onClick={handleExport}
              className="flex items-center gap-2 px-4 py-2.5 bg-gray-700 text-white rounded-lg hover:bg-gray-800 transition-colors font-medium"
            >
              <Download className="w-4 h-4" />
              Exportar Relatório
            </button>
          </div>
        </div>
      </div>

      {/* Cards D+5 e D+10 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl border-2 border-blue-300 p-6 shadow-sm">
          <div className="flex items-start justify-between mb-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Calendar className="w-6 h-6 text-blue-600" />
                <h3 className="text-2xl font-bold text-blue-900">D+5</h3>
              </div>
              <p className="text-sm text-blue-700">Títulos a 5 dias do vencimento</p>
            </div>
            <span className="bg-blue-600 text-white px-3 py-1 rounded-full text-sm font-bold">
              {d5Titles.length} títulos
            </span>
          </div>
          <div className="bg-white rounded-lg p-4 mb-4 border border-blue-200">
            <p className="text-sm text-gray-600 mb-1">Valor Total</p>
            <p className="text-2xl font-bold text-blue-900">
              R$ {totalD5.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </p>
          </div>
          <div className="space-y-3">
            <div className="bg-white rounded-lg p-3 border border-blue-200">
              <div className="flex items-center gap-2 mb-2">
                <MessageCircle className="w-5 h-5 text-green-600" />
                <span className="font-semibold text-gray-900">WhatsApp Automático</span>
              </div>
              <p className="text-sm text-gray-600">Títulos acima de R$ 30.000</p>
              <p className="text-xs text-gray-500 mt-1">{d5Titles.filter((t) => t.valor >= 30000).length} títulos</p>
            </div>
            <div className="bg-white rounded-lg p-3 border border-blue-200">
              <div className="flex items-center gap-2 mb-2">
                <Mail className="w-5 h-5 text-blue-600" />
                <span className="font-semibold text-gray-900">Email Automático</span>
              </div>
              <p className="text-sm text-gray-600">Títulos abaixo de R$ 30.000</p>
              <p className="text-xs text-gray-500 mt-1">{d5Titles.filter((t) => t.valor < 30000).length} títulos</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSelectedTab('D+5')}
            className="w-full mt-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold"
          >
            Visualizar Títulos D+5
          </button>
        </div>

        <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl border-2 border-orange-300 p-6 shadow-sm">
          <div className="flex items-start justify-between mb-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <AlertCircle className="w-6 h-6 text-orange-600" />
                <h3 className="text-2xl font-bold text-orange-900">D+10</h3>
              </div>
              <p className="text-sm text-orange-700">Títulos vencidos há 10 dias</p>
            </div>
            <span className="bg-orange-600 text-white px-3 py-1 rounded-full text-sm font-bold">
              {d10Titles.length} títulos
            </span>
          </div>
          <div className="bg-white rounded-lg p-4 mb-4 border border-orange-200">
            <p className="text-sm text-gray-600 mb-1">Valor Total</p>
            <p className="text-2xl font-bold text-orange-900">
              R$ {totalD10.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </p>
          </div>
          <div className="space-y-3">
            <div className="bg-white rounded-lg p-3 border border-orange-200">
              <div className="flex items-center gap-2 mb-2">
                <Phone className="w-5 h-5 text-orange-600" />
                <span className="font-semibold text-gray-900">Ligação por Cobrador</span>
              </div>
              <p className="text-sm text-gray-600">Cobrança ativa personalizada</p>
              <p className="text-xs text-gray-500 mt-1">Todos os títulos D+10</p>
            </div>
            <div className="bg-white rounded-lg p-3 border border-orange-200">
              <div className="flex items-center gap-2 mb-2">
                <UserPlus className="w-5 h-5 text-purple-600" />
                <span className="font-semibold text-gray-900">Atribuir Cobrador</span>
              </div>
              <p className="text-sm text-gray-600">Distribua títulos entre a equipe</p>
              <p className="text-xs text-gray-500 mt-1">{d10Titles.filter((t) => !t.cobrador).length} sem atribuição</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSelectedTab('D+10')}
            className="w-full mt-4 py-2.5 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors font-semibold"
          >
            Visualizar Títulos D+10
          </button>
        </div>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-xl shadow-sm border-2 border-gray-200 p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Filtrar por Situação</label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setSelectedTab('Todos')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  selectedTab === 'Todos' ? 'bg-black text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Todos
              </button>
              <button
                type="button"
                onClick={() => setSelectedTab('D+5')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  selectedTab === 'D+5' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                D+5
              </button>
              <button
                type="button"
                onClick={() => setSelectedTab('D+10')}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  selectedTab === 'D+10' ? 'bg-orange-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                D+10
              </button>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Cliente</label>
            <select
              value={filtroCliente}
              onChange={(e) => setFiltroCliente(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent bg-white"
            >
              <option>Todos</option>
              {Array.from(new Set(titles.map((t) => t.cliente))).map((cliente) => (
                <option key={cliente}>{cliente}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
            <select
              value={filtroStatus}
              onChange={(e) => setFiltroStatus(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent bg-white"
            >
              <option>Todos</option>
              <option>Pendente</option>
              <option>Enviado</option>
              <option>Contatado</option>
              <option>Acordo</option>
            </select>
          </div>
          <div className="flex items-end">
            <button
              type="button"
              onClick={handleClearFilters}
              className="w-full px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors font-medium"
            >
              Limpar Filtros
            </button>
          </div>
        </div>
      </div>

      {/* Tabela */}
      <div className="bg-white rounded-xl shadow-sm border-2 border-gray-200 overflow-hidden">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-900">
            Títulos na Régua de Cobrança
            <span className="ml-3 text-sm font-normal text-gray-600">
              ({filteredTitles.length} {filteredTitles.length === 1 ? 'título' : 'títulos'})
            </span>
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px]">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">CLIENTE</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">N° DOCUMENTO</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">VALOR</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">VENCIMENTO</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">SITUAÇÃO</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">TIPO COBRANÇA</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">COBRADOR</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">STATUS</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">AÇÕES</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredTitles.map((title) => (
                <tr key={title.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{title.cliente}</td>
                  <td className="px-6 py-4 text-sm text-gray-900">{title.nDocumento}</td>
                  <td className="px-6 py-4 text-sm font-semibold text-gray-900">
                    R$ {title.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900">{title.vencimento}</td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                        title.situacao === 'D+5' ? 'bg-blue-100 text-blue-800 border-blue-300' : 'bg-orange-100 text-orange-800 border-orange-300'
                      }`}
                    >
                      {title.situacao}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      {getCollectionTypeIcon(title.tipoCobranca)}
                      <span className="text-sm text-gray-900">{title.tipoCobranca}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm">
                    {title.cobrador ? (
                      <span className="font-medium text-gray-900">{title.cobrador}</span>
                    ) : (
                      <span className="text-gray-400 italic">Não atribuído</span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(title.status)}`}>
                      {title.status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(title)}
                        className="p-2 bg-black hover:bg-gray-800 rounded-lg transition-colors"
                        title="Editar"
                      >
                        <Edit className="w-4 h-4 text-white" />
                      </button>
                      {title.situacao === 'D+10' && !title.cobrador && (
                        <button
                          type="button"
                          onClick={() => openAssignModal(title)}
                          className="p-2 bg-purple-600 hover:bg-purple-700 rounded-lg transition-colors"
                          title="Atribuir Cobrador"
                        >
                          <UserPlus className="w-4 h-4 text-white" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filteredTitles.length === 0 && (
          <div className="p-12 text-center">
            <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">Nenhum título encontrado com os filtros aplicados</p>
          </div>
        )}
      </div>

      {/* Modal Editar Título */}
      {showEditModal && selectedTitle && (
        <div
          className="fixed inset-0 bg-gray-900/50 flex items-center justify-center z-50 p-4"
          onClick={() => setShowEditModal(false)}
        >
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full" onClick={(e) => e.stopPropagation()}>
            <div className="bg-blue-600 text-white p-6 rounded-t-xl">
              <h2 className="text-2xl font-semibold">Editar Título</h2>
              <p className="text-blue-100 mt-1">
                {selectedTitle.cliente} - {selectedTitle.nDocumento}
              </p>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                  >
                    <option>Pendente</option>
                    <option>Enviado</option>
                    <option>Contatado</option>
                    <option>Acordo</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Valor</label>
                  <input
                    type="number"
                    value={editValor}
                    onChange={(e) => setEditValor(Number(e.target.value) || 0)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Observações</label>
                <textarea
                  rows={4}
                  value={editObservacoes}
                  onChange={(e) => setEditObservacoes(e.target.value)}
                  placeholder="Adicione observações sobre este título..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-y"
                />
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={handleSaveEdit}
                  className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold flex items-center justify-center gap-2"
                >
                  <CheckCircle className="w-5 h-5" />
                  Salvar Alterações
                </button>
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-6 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 font-medium"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Atribuir Cobrador */}
      {showAssignModal && selectedTitle && (
        <div
          className="fixed inset-0 bg-gray-900/50 flex items-center justify-center z-50 p-4"
          onClick={() => setShowAssignModal(false)}
        >
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <div className="bg-purple-600 text-white p-6 rounded-t-xl">
              <h2 className="text-2xl font-semibold">Atribuir Cobrador</h2>
              <p className="text-purple-100 mt-1">{selectedTitle.cliente}</p>
            </div>
            <div className="p-6">
              <p className="text-gray-600 mb-4">Selecione o cobrador responsável por este título:</p>
              <div className="space-y-2">
                {cobradoresList.map((cobrador) => (
                  <button
                    key={cobrador}
                    type="button"
                    onClick={() => setSelectedCobrador(cobrador)}
                    className={`w-full p-4 border-2 rounded-lg transition-all text-left ${
                      selectedCobrador === cobrador
                        ? 'border-purple-500 bg-purple-50'
                        : 'border-gray-200 hover:border-purple-300 hover:bg-purple-50/50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-black flex items-center justify-center text-white font-bold">
                        {cobrador.charAt(0)}
                      </div>
                      <span className="font-medium text-gray-900">{cobrador}</span>
                    </div>
                  </button>
                ))}
              </div>
              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={handleConfirmAssign}
                  disabled={!selectedCobrador}
                  className="flex-1 px-4 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Confirmar Atribuição
                </button>
                <button
                  type="button"
                  onClick={() => setShowAssignModal(false)}
                  className="px-6 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 font-medium"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
