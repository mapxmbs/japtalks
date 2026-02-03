import { useState } from 'react';
import { ArrowLeft, Edit, Calendar, TrendingUp, CheckCircle, Clock } from 'lucide-react';

interface Revisita {
  id: number;
  estabelecimento: string;
  usuario: string;
  cliente: string;
  pass: string;
  tipoDocto: string;
  situacao: string;
  emissao: string;
  vencto: string;
  vendedor: string;
  saldo: number;
  status: 'pendente' | 'em_andamento' | 'concluido';
  dataPrevistaAtualizado?: string;
  tipoCobranca?: string;
  valorCobranca?: number;
  valorRecuperado?: number;
  dataRevisita?: string;
  data?: string;
  historico?: string;
}

interface RevisitaPanelProps {
  onBack: () => void;
}

const mockRevisitas: Revisita[] = [
  { id: 1, estabelecimento: '06', usuario: 'JAYNE', cliente: 'LORENZ', pass: '420925910/AP', tipoDocto: '002170', situacao: 'NORMAL', emissao: '08/05/2025', vencto: '08/08/2025', vendedor: 'MAYRA', saldo: 563.55, status: 'pendente' },
  { id: 2, estabelecimento: '06', usuario: 'JAYNE', cliente: 'LORENZ', pass: '420925910/AP', tipoDocto: '002171', situacao: 'NORMAL', emissao: '08/05/2025', vencto: '08/09/2025', vendedor: 'MAYRA', saldo: 563.55, status: 'pendente' },
  { id: 3, estabelecimento: '06', usuario: 'JAYNE', cliente: 'LORENZ', pass: '420925910/AP', tipoDocto: '002169', situacao: 'NORMAL', emissao: '08/05/2025', vencto: '08/07/2025', vendedor: 'MAYRA', saldo: 300.00, status: 'pendente' },
  { id: 4, estabelecimento: '06', usuario: 'JAYNE', cliente: 'LUCAS A', pass: '489322501/AP', tipoDocto: '78900/1', situacao: 'NORMAL', emissao: '08/05/2025', vencto: '08/05/2025', vendedor: 'MAYRA', saldo: 497.00, status: 'em_andamento', tipoCobranca: 'Telefone', historico: 'Cliente prometeu pagamento' },
  { id: 5, estabelecimento: '06', usuario: 'JAYNE', cliente: 'LUCAS A', pass: '489322501/AP', tipoDocto: '78900/2', situacao: 'NORMAL', emissao: '08/05/2025', vencto: '08/06/2025', vendedor: 'MAYRA', saldo: 497.00, status: 'pendente' },
  { id: 6, estabelecimento: '06', usuario: 'JAYNE', cliente: 'REBECA H E REBECA', pass: '117000104/AP', tipoDocto: '054592', situacao: 'NORMAL', emissao: '29/03/2025', vencto: '29/06/2025', vendedor: 'MICHAEL', saldo: 2300.00, status: 'concluido', valorRecuperado: 2300.00, tipoCobranca: 'WhatsApp', historico: 'Pagamento realizado via PIX' },
  { id: 7, estabelecimento: '06', usuario: 'JAYNE', cliente: 'BEATRIZ', pass: '600033181/AP', tipoDocto: '15390', situacao: 'NORMAL', emissao: '23/01/2025', vencto: '23/04/2025', vendedor: 'MAYRA', saldo: 499.00, status: 'em_andamento', tipoCobranca: 'Telefone', historico: 'Aguardando retorno' },
  { id: 8, estabelecimento: '06', usuario: 'JAYNE', cliente: 'BEATRIZ', pass: '600033181/AP', tipoDocto: '15388', situacao: 'NORMAL', emissao: '23/01/2025', vencto: '23/02/2025', vendedor: 'MAYRA', saldo: 190.00, status: 'pendente' },
];

export function RevisitaPanel({ onBack }: RevisitaPanelProps) {
  const [revisitas, setRevisitas] = useState<Revisita[]>(mockRevisitas);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedRevisita, setSelectedRevisita] = useState<Revisita | null>(null);
  const [editForm, setEditForm] = useState({
    dataPrevistaAtualizado: '',
    tipoCobranca: '',
    valorCobranca: '',
    valorRecuperado: '',
    dataRevisita: '',
    data: '',
    historico: '',
  });

  const semanaInicio = '06/10/25';
  const semanaFim = '11/10/25';

  const totalRevisitas = revisitas.length;
  const valorTotal = revisitas.reduce((sum, r) => sum + r.saldo, 0);
  const revisitasConcluidas = revisitas.filter((r) => r.status === 'concluido').length;
  const revisitasPendentes = revisitas.filter((r) => r.status === 'pendente').length;
  const valorRecuperadoTotal = revisitas.reduce((sum, r) => sum + (r.valorRecuperado ?? 0), 0);

  const handleEditClick = (revisita: Revisita) => {
    setSelectedRevisita(revisita);
    setEditForm({
      dataPrevistaAtualizado: revisita.dataPrevistaAtualizado ?? '',
      tipoCobranca: revisita.tipoCobranca ?? '',
      valorCobranca: revisita.valorCobranca?.toString() ?? '',
      valorRecuperado: revisita.valorRecuperado?.toString() ?? '',
      dataRevisita: revisita.dataRevisita ?? '',
      data: revisita.data ?? '',
      historico: revisita.historico ?? '',
    });
    setShowEditModal(true);
  };

  const handleSaveEdit = () => {
    if (!selectedRevisita) return;
    setRevisitas(
      revisitas.map((r) =>
        r.id === selectedRevisita.id
          ? {
              ...r,
              dataPrevistaAtualizado: editForm.dataPrevistaAtualizado,
              tipoCobranca: editForm.tipoCobranca,
              valorCobranca: parseFloat(editForm.valorCobranca) || 0,
              valorRecuperado: parseFloat(editForm.valorRecuperado) || 0,
              dataRevisita: editForm.dataRevisita,
              data: editForm.data,
              historico: editForm.historico,
              status: editForm.valorRecuperado ? 'concluido' : editForm.historico ? 'em_andamento' : 'pendente',
            }
          : r
      )
    );
    setShowEditModal(false);
  };

  const getStatusRowBg = (status: string) => {
    switch (status) {
      case 'concluido':
        return 'bg-green-50';
      case 'em_andamento':
        return 'bg-yellow-50';
      default:
        return 'bg-white';
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'concluido':
        return <span className="rounded px-2 py-1 text-xs font-medium bg-green-500 text-white">Concluído</span>;
      case 'em_andamento':
        return <span className="rounded px-2 py-1 text-xs font-medium bg-amber-500 text-white">Em Andamento</span>;
      default:
        return <span className="rounded px-2 py-1 text-xs font-medium bg-gray-400 text-white">Pendente</span>;
    }
  };

  return (
    <div className="p-8">
      <div className="mb-8 flex items-center gap-4">
        <button type="button" onClick={onBack} className="rounded-lg p-2 transition-colors hover:bg-gray-100">
          <ArrowLeft className="h-6 w-6 text-gray-700" />
        </button>
        <div className="flex-1">
          <h2 className="text-3xl font-semibold text-gray-900">REVISITA</h2>
          <p className="mt-2 text-gray-600">Semana {semanaInicio} a {semanaFim} • 2025</p>
        </div>
        <div className="text-right">
          <p className="text-sm text-gray-600">Valor Total</p>
          <p className="text-2xl font-bold text-gray-900">R$ {valorTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
        </div>
      </div>

      <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-4">
        <div className="rounded-xl border-2 border-gray-200 bg-white p-6 shadow-lg">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-black">
              <Calendar className="h-6 w-6 text-white" />
            </div>
          </div>
          <p className="mb-1 text-sm text-gray-600">Total de Revisitas</p>
          <p className="text-3xl font-bold text-gray-900">{totalRevisitas}</p>
        </div>
        <div className="rounded-xl border-2 border-gray-200 bg-white p-6 shadow-lg">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-black">
              <TrendingUp className="h-6 w-6 text-white" />
            </div>
          </div>
          <p className="mb-1 text-sm text-gray-600">Valor Recuperado</p>
          <p className="text-2xl font-bold text-green-600">R$ {valorRecuperadoTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
        </div>
        <div className="rounded-xl border-2 border-gray-200 bg-white p-6 shadow-lg">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-black">
              <CheckCircle className="h-6 w-6 text-white" />
            </div>
          </div>
          <p className="mb-1 text-sm text-gray-600">Concluídas</p>
          <p className="text-3xl font-bold text-green-600">{revisitasConcluidas}</p>
        </div>
        <div className="rounded-xl border-2 border-gray-200 bg-white p-6 shadow-lg">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-black">
              <Clock className="h-6 w-6 text-white" />
            </div>
          </div>
          <p className="mb-1 text-sm text-gray-600">Pendentes</p>
          <p className="text-3xl font-bold text-orange-600">{revisitasPendentes}</p>
        </div>
      </div>

      <div className="rounded-xl border-2 border-gray-200 bg-white shadow-lg">
        <div className="flex items-center justify-between rounded-t-xl bg-black p-4 text-white">
          <div>
            <h3 className="text-xl font-semibold">REVISITA 2025</h3>
            <p className="text-sm text-gray-300">Semana {semanaInicio} a {semanaFim}</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-300">Valor Total</p>
            <p className="text-xl font-bold">R$ {valorTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
          </div>
        </div>
        <div className="overflow-x-auto overflow-y-auto max-h-[60vh] scrollbar-aviso-card">
          <table className="w-full">
            <thead className="border-b-2 border-gray-200 bg-gray-50">
              <tr>
                <th className="px-3 py-3 text-left text-xs font-semibold text-gray-700">Est#</th>
                <th className="px-3 py-3 text-left text-xs font-semibold text-gray-700">Usuá</th>
                <th className="px-3 py-3 text-left text-xs font-semibold text-gray-700">Cliente</th>
                <th className="px-3 py-3 text-left text-xs font-semibold text-gray-700">Pass</th>
                <th className="px-3 py-3 text-left text-xs font-semibold text-gray-700">Tp Docto</th>
                <th className="px-3 py-3 text-left text-xs font-semibold text-gray-700">Situação</th>
                <th className="px-3 py-3 text-left text-xs font-semibold text-gray-700">Emissão</th>
                <th className="px-3 py-3 text-left text-xs font-semibold text-gray-700">Vencto</th>
                <th className="px-3 py-3 text-left text-xs font-semibold text-gray-700">Vendedor</th>
                <th className="px-3 py-3 text-right text-xs font-semibold text-gray-700">Saldo</th>
                <th className="px-3 py-3 text-center text-xs font-semibold text-gray-700">Status</th>
                <th className="px-3 py-3 text-center text-xs font-semibold text-gray-700">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {revisitas.map((revisita) => (
                <tr key={revisita.id} className={`${getStatusRowBg(revisita.status)} transition-opacity hover:opacity-80`}>
                  <td className="px-3 py-3 text-sm text-gray-900">{revisita.estabelecimento}</td>
                  <td className="px-3 py-3 text-sm text-gray-900">{revisita.usuario}</td>
                  <td className="px-3 py-3 text-sm font-medium text-gray-900">{revisita.cliente}</td>
                  <td className="px-3 py-3 text-sm text-gray-700">{revisita.pass}</td>
                  <td className="px-3 py-3 text-sm text-gray-700">{revisita.tipoDocto}</td>
                  <td className="px-3 py-3 text-sm text-gray-700">{revisita.situacao}</td>
                  <td className="px-3 py-3 text-sm text-gray-700">{revisita.emissao}</td>
                  <td className="px-3 py-3 text-sm">
                    <span className="rounded bg-red-100 px-2 py-1 text-xs font-medium text-red-800">{revisita.vencto}</span>
                  </td>
                  <td className="px-3 py-3 text-sm text-gray-700">{revisita.vendedor}</td>
                  <td className="px-3 py-3 text-right text-sm font-semibold text-gray-900">R$ {revisita.saldo.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                  <td className="px-3 py-3 text-center">{getStatusBadge(revisita.status)}</td>
                  <td className="px-3 py-3 text-center">
                    <button
                      type="button"
                      onClick={() => handleEditClick(revisita)}
                      className="inline-flex items-center gap-1 rounded-lg bg-black px-3 py-1.5 text-sm text-white transition-colors hover:bg-gray-800"
                    >
                      <Edit className="h-4 w-4" />
                      Atualizar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t-2 border-gray-200 bg-gray-50">
              <tr>
                <td colSpan={9} className="px-3 py-4 text-sm font-bold text-gray-900">TOTAL GERAL</td>
                <td className="px-3 py-4 text-right text-sm font-bold text-gray-900">R$ {valorTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                <td colSpan={2} />
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {showEditModal && selectedRevisita && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4"
          onClick={() => setShowEditModal(false)}
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-xl bg-white shadow-2xl scrollbar-aviso-card" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 z-10 rounded-t-xl bg-gradient-to-r from-purple-600 to-purple-700 p-6 text-white">
              <h2 className="text-2xl font-semibold">Atualizar Revisita</h2>
              <p className="mt-1 text-purple-100">Cliente: {selectedRevisita.cliente}</p>
            </div>
            <div className="p-6">
              <div className="mb-6 rounded-lg bg-gray-50 p-4">
                <h3 className="mb-3 font-semibold text-gray-900">Informações do Título</h3>
                <div className="grid grid-cols-2 gap-4 text-sm md:grid-cols-4">
                  <div>
                    <p className="text-gray-600">Tipo Documento:</p>
                    <p className="font-semibold text-gray-900">{selectedRevisita.tipoDocto}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Vencimento:</p>
                    <p className="font-semibold text-red-600">{selectedRevisita.vencto}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Saldo:</p>
                    <p className="font-semibold text-gray-900">R$ {selectedRevisita.saldo.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Status Atual:</p>
                    {getStatusBadge(selectedRevisita.status)}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">Data Prevista / Atualizado</label>
                  <input
                    type="date"
                    value={editForm.dataPrevistaAtualizado}
                    onChange={(e) => setEditForm({ ...editForm, dataPrevistaAtualizado: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-transparent focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">Tipo de Cobrança</label>
                  <select
                    value={editForm.tipoCobranca}
                    onChange={(e) => setEditForm({ ...editForm, tipoCobranca: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-transparent focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="">Selecione...</option>
                    <option value="Telefone">Telefone</option>
                    <option value="WhatsApp">WhatsApp</option>
                    <option value="E-mail">E-mail</option>
                    <option value="Presencial">Presencial</option>
                  </select>
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">Valor de Cobrança</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editForm.valorCobranca}
                    onChange={(e) => setEditForm({ ...editForm, valorCobranca: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-transparent focus:ring-2 focus:ring-purple-500"
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">Valor Recuperado</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editForm.valorRecuperado}
                    onChange={(e) => setEditForm({ ...editForm, valorRecuperado: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-transparent focus:ring-2 focus:ring-purple-500"
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">Data Revisita</label>
                  <input
                    type="date"
                    value={editForm.dataRevisita}
                    onChange={(e) => setEditForm({ ...editForm, dataRevisita: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-transparent focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">Data</label>
                  <input
                    type="date"
                    value={editForm.data}
                    onChange={(e) => setEditForm({ ...editForm, data: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-transparent focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="mb-2 block text-sm font-medium text-gray-700">Histórico</label>
                  <textarea
                    value={editForm.historico}
                    onChange={(e) => setEditForm({ ...editForm, historico: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-transparent focus:ring-2 focus:ring-purple-500"
                    rows={4}
                    placeholder="Descreva o histórico da revisita..."
                  />
                </div>
              </div>
              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="rounded-lg border border-gray-300 px-6 py-2 font-medium text-gray-700 transition-colors hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleSaveEdit}
                  className="rounded-lg bg-purple-600 px-6 py-2 font-medium text-white transition-colors hover:bg-purple-700"
                >
                  Salvar Atualização
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
