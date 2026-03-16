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

/** Dados vindos da API; inicial vazio até integração. */
const EMPTY_REVISITAS: Revisita[] = [];

export function RevisitaPanel({ onBack }: RevisitaPanelProps) {
  const [revisitas, setRevisitas] = useState<Revisita[]>(EMPTY_REVISITAS);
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
        return <span className="rounded px-2 py-1 text-[12px] font-medium bg-green-500 text-white">Concluído</span>;
      case 'em_andamento':
        return <span className="rounded px-2 py-1 text-[12px] font-medium bg-amber-500 text-white">Em Andamento</span>;
      default:
        return <span className="rounded px-2 py-1 text-[12px] font-medium bg-[#827F7F] text-white">Pendente</span>;
    }
  };

  return (
    <div className="p-8">
      <div className="mb-8 flex items-center gap-4">
        <button type="button" onClick={onBack} className="rounded-[12px] p-2 transition-colors hover:bg-[#F0EFEE]">
          <ArrowLeft className="h-6 w-6 text-[#827F7F]" />
        </button>
        <div className="flex-1">
          <h2 className="text-[30px] font-semibold text-black">REVISITA</h2>
          <p className="mt-2 text-[#827F7F]">Semana {semanaInicio} a {semanaFim} • 2025</p>
        </div>
        <div className="text-right">
          <p className="text-[14px] text-[#827F7F]">Valor Total</p>
          <p className="text-[24px] font-bold text-black">R$ {valorTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
        </div>
      </div>

      <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-4">
        <div className="rounded-[20px] border-2 border-[#F0EFEE] bg-white p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 duration-200 transition-all">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-black">
              <Calendar className="h-5 w-5 text-white" />
            </div>
          </div>
          <p className="mb-1 text-[14px] text-[#827F7F]">Total de Revisitas</p>
          <p className="text-[24px] font-bold text-black">{totalRevisitas}</p>
        </div>
        <div className="rounded-[20px] border-2 border-[#F0EFEE] bg-white p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 duration-200 transition-all">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-black">
              <TrendingUp className="h-5 w-5 text-white" />
            </div>
          </div>
          <p className="mb-1 text-[14px] text-[#827F7F]">Valor Recuperado</p>
          <p className="text-[24px] font-bold text-green-600">R$ {valorRecuperadoTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
        </div>
        <div className="rounded-[20px] border-2 border-[#F0EFEE] bg-white p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 duration-200 transition-all">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-black">
              <CheckCircle className="h-5 w-5 text-white" />
            </div>
          </div>
          <p className="mb-1 text-[14px] text-[#827F7F]">Concluídas</p>
          <p className="text-[24px] font-bold text-green-600">{revisitasConcluidas}</p>
        </div>
        <div className="rounded-[20px] border-2 border-[#F0EFEE] bg-white p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 duration-200 transition-all">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-black">
              <Clock className="h-5 w-5 text-white" />
            </div>
          </div>
          <p className="mb-1 text-[14px] text-[#827F7F]">Pendentes</p>
          <p className="text-[24px] font-bold text-orange-600">{revisitasPendentes}</p>
        </div>
      </div>

      <div className="rounded-[20px] border-2 border-[#F0EFEE] bg-white shadow-sm">
        <div className="flex items-center justify-between rounded-t-[20px] bg-black p-4 text-white">
          <div>
            <h3 className="text-[20px] font-semibold">REVISITA 2025</h3>
            <p className="text-[14px] text-gray-300">Semana {semanaInicio} a {semanaFim}</p>
          </div>
          <div className="text-right">
            <p className="text-[14px] text-gray-300">Valor Total</p>
            <p className="text-[20px] font-bold">R$ {valorTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
          </div>
        </div>
        <div className="overflow-x-auto overflow-y-auto max-h-[60vh] scrollbar-aviso-card">
          <table className="w-full">
            <thead className="border-b-2 border-[#F0EFEE] bg-[#F0EFEE]">
              <tr>
                <th className="px-3 py-3 text-left text-[12px] font-semibold text-[#827F7F]">Est#</th>
                <th className="px-3 py-3 text-left text-[12px] font-semibold text-[#827F7F]">Usuá</th>
                <th className="px-3 py-3 text-left text-[12px] font-semibold text-[#827F7F]">Cliente</th>
                <th className="px-3 py-3 text-left text-[12px] font-semibold text-[#827F7F]">Pass</th>
                <th className="px-3 py-3 text-left text-[12px] font-semibold text-[#827F7F]">Tp Docto</th>
                <th className="px-3 py-3 text-left text-[12px] font-semibold text-[#827F7F]">Situação</th>
                <th className="px-3 py-3 text-left text-[12px] font-semibold text-[#827F7F]">Emissão</th>
                <th className="px-3 py-3 text-left text-[12px] font-semibold text-[#827F7F]">Vencto</th>
                <th className="px-3 py-3 text-left text-[12px] font-semibold text-[#827F7F]">Vendedor</th>
                <th className="px-3 py-3 text-right text-[12px] font-semibold text-[#827F7F]">Saldo</th>
                <th className="px-3 py-3 text-center text-[12px] font-semibold text-[#827F7F]">Status</th>
                <th className="px-3 py-3 text-center text-[12px] font-semibold text-[#827F7F]">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EFEE]">
              {revisitas.map((revisita) => (
                <tr key={revisita.id} className={`${getStatusRowBg(revisita.status)} transition-opacity hover:opacity-80`}>
                  <td className="px-3 py-3 text-[14px] text-black">{revisita.estabelecimento}</td>
                  <td className="px-3 py-3 text-[14px] text-black">{revisita.usuario}</td>
                  <td className="px-3 py-3 text-[14px] font-medium text-black">{revisita.cliente}</td>
                  <td className="px-3 py-3 text-[14px] text-[#827F7F]">{revisita.pass}</td>
                  <td className="px-3 py-3 text-[14px] text-[#827F7F]">{revisita.tipoDocto}</td>
                  <td className="px-3 py-3 text-[14px] text-[#827F7F]">{revisita.situacao}</td>
                  <td className="px-3 py-3 text-[14px] text-[#827F7F]">{revisita.emissao}</td>
                  <td className="px-3 py-3 text-[14px]">
                    <span className="rounded bg-red-100 px-2 py-1 text-[12px] font-medium text-red-800">{revisita.vencto}</span>
                  </td>
                  <td className="px-3 py-3 text-[14px] text-[#827F7F]">{revisita.vendedor}</td>
                  <td className="px-3 py-3 text-right text-[14px] font-semibold text-black">R$ {revisita.saldo.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                  <td className="px-3 py-3 text-center">{getStatusBadge(revisita.status)}</td>
                  <td className="px-3 py-3 text-center">
                    <button
                      type="button"
                      onClick={() => handleEditClick(revisita)}
                      className="inline-flex items-center gap-1 rounded-[12px] bg-black px-3 py-1.5 text-[14px] text-white transition-colors hover:bg-gray-800"
                    >
                      <Edit className="h-4 w-4" />
                      Atualizar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t-2 border-[#F0EFEE] bg-[#F0EFEE]">
              <tr>
                <td colSpan={9} className="px-3 py-4 text-[14px] font-bold text-black">TOTAL GERAL</td>
                <td className="px-3 py-4 text-right text-[14px] font-bold text-black">R$ {valorTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                <td colSpan={2} />
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {showEditModal && selectedRevisita && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setShowEditModal(false)}
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-[24px] bg-white shadow-2xl scrollbar-aviso-card" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 z-10 rounded-t-[24px] bg-gradient-to-r from-purple-600 to-purple-700 p-6 text-white">
              <h2 className="text-[24px] font-semibold">Atualizar Revisita</h2>
              <p className="mt-1 text-purple-100">Cliente: {selectedRevisita.cliente}</p>
            </div>
            <div className="p-6">
              <div className="mb-6 rounded-[20px] bg-[#F0EFEE] p-4">
                <h3 className="mb-3 font-semibold text-black">Informações do Título</h3>
                <div className="grid grid-cols-2 gap-4 text-[14px] md:grid-cols-4">
                  <div>
                    <p className="text-[#827F7F]">Tipo Documento:</p>
                    <p className="font-semibold text-black">{selectedRevisita.tipoDocto}</p>
                  </div>
                  <div>
                    <p className="text-[#827F7F]">Vencimento:</p>
                    <p className="font-semibold text-red-600">{selectedRevisita.vencto}</p>
                  </div>
                  <div>
                    <p className="text-[#827F7F]">Saldo:</p>
                    <p className="font-semibold text-black">R$ {selectedRevisita.saldo.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                  </div>
                  <div>
                    <p className="text-[#827F7F]">Status Atual:</p>
                    {getStatusBadge(selectedRevisita.status)}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-[14px] font-medium text-[#827F7F]">Data Prevista / Atualizado</label>
                  <input
                    type="date"
                    value={editForm.dataPrevistaAtualizado}
                    onChange={(e) => setEditForm({ ...editForm, dataPrevistaAtualizado: e.target.value })}
                    className="w-full rounded-[12px] border border-[#F0EFEE] px-4 py-2 h-11 focus:border-transparent focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-[14px] font-medium text-[#827F7F]">Tipo de Cobrança</label>
                  <select
                    value={editForm.tipoCobranca}
                    onChange={(e) => setEditForm({ ...editForm, tipoCobranca: e.target.value })}
                    className="w-full rounded-[12px] border border-[#F0EFEE] px-4 py-2 h-11 focus:border-transparent focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="">Selecione...</option>
                    <option value="Telefone">Telefone</option>
                    <option value="WhatsApp">WhatsApp</option>
                    <option value="E-mail">E-mail</option>
                    <option value="Presencial">Presencial</option>
                  </select>
                </div>
                <div>
                  <label className="mb-2 block text-[14px] font-medium text-[#827F7F]">Valor de Cobrança</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editForm.valorCobranca}
                    onChange={(e) => setEditForm({ ...editForm, valorCobranca: e.target.value })}
                    className="w-full rounded-[12px] border border-[#F0EFEE] px-4 py-2 h-11 focus:border-transparent focus:ring-2 focus:ring-purple-500"
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-[14px] font-medium text-[#827F7F]">Valor Recuperado</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editForm.valorRecuperado}
                    onChange={(e) => setEditForm({ ...editForm, valorRecuperado: e.target.value })}
                    className="w-full rounded-[12px] border border-[#F0EFEE] px-4 py-2 h-11 focus:border-transparent focus:ring-2 focus:ring-purple-500"
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-[14px] font-medium text-[#827F7F]">Data Revisita</label>
                  <input
                    type="date"
                    value={editForm.dataRevisita}
                    onChange={(e) => setEditForm({ ...editForm, dataRevisita: e.target.value })}
                    className="w-full rounded-[12px] border border-[#F0EFEE] px-4 py-2 h-11 focus:border-transparent focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-[14px] font-medium text-[#827F7F]">Data</label>
                  <input
                    type="date"
                    value={editForm.data}
                    onChange={(e) => setEditForm({ ...editForm, data: e.target.value })}
                    className="w-full rounded-[12px] border border-[#F0EFEE] px-4 py-2 h-11 focus:border-transparent focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="mb-2 block text-[14px] font-medium text-[#827F7F]">Histórico</label>
                  <textarea
                    value={editForm.historico}
                    onChange={(e) => setEditForm({ ...editForm, historico: e.target.value })}
                    className="w-full rounded-[12px] border border-[#F0EFEE] px-4 py-2 focus:border-transparent focus:ring-2 focus:ring-purple-500"
                    rows={4}
                    placeholder="Descreva o histórico da revisita..."
                  />
                </div>
              </div>
              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="rounded-[12px] border border-[#F0EFEE] px-6 py-2 h-11 font-medium text-[#827F7F] transition-colors hover:bg-[#F0EFEE]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleSaveEdit}
                  className="rounded-[12px] bg-purple-600 px-6 py-2 h-11 font-medium text-white transition-colors hover:bg-purple-700"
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
