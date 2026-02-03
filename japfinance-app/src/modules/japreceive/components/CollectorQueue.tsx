import { useState } from 'react';
import { ArrowLeft, Edit, Plus, Phone, FileText, TrendingUp, AlertCircle, CheckCircle } from 'lucide-react';

interface Cobranca {
  id: number;
  estabelecimento: string;
  usuario: string;
  cliente: string;
  pass: string;
  tipoDocto: string;
  nDocto: string;
  situacao: string;
  emissao: string;
  vencto: string;
  ano: string;
  diasVenc: number;
  dVenc: number;
  vendedor: string;
  saldo: number;
  dddAtualizado?: string;
  tipoCobranca?: string;
  situacaoCobranca?: string;
  valorRecuperado?: number;
  dataCobranca?: string;
  historico?: string;
  dataPrevisaoCliente?: string;
}

interface CobrancaReativa {
  id: number;
  data: string;
  cliente: string;
  cnp: string;
  tipoSolicitacao: string;
}

interface CollectorQueueProps {
  onBack: () => void;
}

const mockCobrancas: Cobranca[] = [
  { id: 1, estabelecimento: '06', usuario: 'KEDSON', cliente: 'RAYMUNDO NOGUEIRA', pass: '098611050001800', tipoDocto: 'DUP-SEMREG', nDocto: '254/1', situacao: 'NORMAL', emissao: '10/01/2025', vencto: '13/01/2025', ano: '2025', diasVenc: 381, dVenc: 270, vendedor: 'MAGOYA', saldo: 1290.0 },
  { id: 2, estabelecimento: '06', usuario: 'KEDSON', cliente: 'GLOBAL GHZ TRANSPORTES', pass: '206520077000037', tipoDocto: 'DUP-SEMREG', nDocto: '7/777/1', situacao: 'NORMAL', emissao: '20/01/2025', vencto: '24/01/2025', ano: '2025', diasVenc: 372, dVenc: 261, vendedor: 'NARCIDABES', saldo: 21600.0 },
  { id: 3, estabelecimento: '06', usuario: 'MAYRA', cliente: 'PARVI ECO VEÍCULOS', pass: '063590030030', tipoDocto: 'DUP', nDocto: '3525/86/1', situacao: 'NORMAL', emissao: '22/01/2025', vencto: '22/01/2025', ano: '2025', diasVenc: 372, dVenc: 261, vendedor: 'NOGSA', saldo: 71.25 },
  { id: 4, estabelecimento: '06', usuario: 'MAYRA', cliente: 'AGELIO E TIDA ME', pass: '048192305000152', tipoDocto: 'DUP-SEMREG', nDocto: '266/1', situacao: 'NORMAL', emissao: '18/01/2025', vencto: '27/01/2025', ano: '2025', diasVenc: 367, dVenc: 256, vendedor: 'MAGOYA', saldo: 142.5 },
];

const mockCobrancasReativas: CobrancaReativa[] = [
  { id: 1, data: '13/10/2025', cliente: 'RECHE GALDEANO CIA LTDA', cnp: '87134030000190', tipoSolicitacao: 'Envio de boleto prorrogado' },
];

export function CollectorQueue({ onBack }: CollectorQueueProps) {
  const [cobrancas, setCobrancas] = useState<Cobranca[]>(mockCobrancas);
  const [cobrancasReativas, setCobrancasReativas] = useState<CobrancaReativa[]>(mockCobrancasReativas);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showReativaModal, setShowReativaModal] = useState(false);
  const [selectedCobranca, setSelectedCobranca] = useState<Cobranca | null>(null);
  const [editForm, setEditForm] = useState({
    dddAtualizado: '',
    tipoCobranca: '',
    situacaoCobranca: '',
    valorRecuperado: '',
    dataCobranca: '',
    historico: '',
    dataPrevisaoCliente: '',
  });
  const [reativaForm, setReativaForm] = useState({
    data: '',
    cliente: '',
    cnp: '',
    tipoSolicitacao: '',
  });

  const totalCobrancas = cobrancas.length;
  const valorTotal = cobrancas.reduce((sum, c) => sum + c.saldo, 0);
  const cobrancasRealizadas = cobrancas.filter((c) => c.valorRecuperado && c.valorRecuperado > 0).length;
  const cobrancasPendentes = totalCobrancas - cobrancasRealizadas;

  const handleEditClick = (cobranca: Cobranca) => {
    setSelectedCobranca(cobranca);
    setEditForm({
      dddAtualizado: cobranca.dddAtualizado ?? '',
      tipoCobranca: cobranca.tipoCobranca ?? '',
      situacaoCobranca: cobranca.situacaoCobranca ?? '',
      valorRecuperado: cobranca.valorRecuperado?.toString() ?? '',
      dataCobranca: cobranca.dataCobranca ?? '',
      historico: cobranca.historico ?? '',
      dataPrevisaoCliente: cobranca.dataPrevisaoCliente ?? '',
    });
    setShowEditModal(true);
  };

  const handleSaveEdit = () => {
    if (!selectedCobranca) return;
    setCobrancas(
      cobrancas.map((c) =>
        c.id === selectedCobranca.id
          ? {
              ...c,
              dddAtualizado: editForm.dddAtualizado,
              tipoCobranca: editForm.tipoCobranca,
              situacaoCobranca: editForm.situacaoCobranca,
              valorRecuperado: parseFloat(editForm.valorRecuperado) || 0,
              dataCobranca: editForm.dataCobranca,
              historico: editForm.historico,
              dataPrevisaoCliente: editForm.dataPrevisaoCliente,
            }
          : c
      )
    );
    setShowEditModal(false);
  };

  const handleAddReativa = () => {
    if (reativaForm.data && reativaForm.cliente) {
      const newReativa: CobrancaReativa = {
        id: cobrancasReativas.length + 1,
        ...reativaForm,
      };
      setCobrancasReativas([...cobrancasReativas, newReativa]);
      setReativaForm({ data: '', cliente: '', cnp: '', tipoSolicitacao: '' });
      setShowReativaModal(false);
    }
  };

  return (
    <div className="p-8">
      <div className="mb-8 flex items-center gap-4">
        <button type="button" onClick={onBack} className="rounded-lg p-2 transition-colors hover:bg-gray-100">
          <ArrowLeft className="h-6 w-6 text-gray-700" />
        </button>
        <div>
          <h2 className="text-3xl font-semibold text-gray-900">Fila do Cobrador</h2>
          <p className="mt-2 text-gray-600">Títulos D+10 atribuídos para cobrança manual</p>
        </div>
      </div>

      <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-4">
        <div className="rounded-xl border-2 border-gray-200 bg-white p-6 shadow-lg">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-black">
              <FileText className="h-6 w-6 text-white" />
            </div>
          </div>
          <p className="mb-1 text-sm text-gray-600">Cobranças Semanais</p>
          <p className="text-3xl font-bold text-gray-900">{totalCobrancas}</p>
        </div>
        <div className="rounded-xl border-2 border-gray-200 bg-white p-6 shadow-lg">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-black">
              <TrendingUp className="h-6 w-6 text-white" />
            </div>
          </div>
          <p className="mb-1 text-sm text-gray-600">Valor a Resgatar</p>
          <p className="text-2xl font-bold text-gray-900">R$ {valorTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
        </div>
        <div className="rounded-xl border-2 border-gray-200 bg-white p-6 shadow-lg">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-black">
              <CheckCircle className="h-6 w-6 text-white" />
            </div>
          </div>
          <p className="mb-1 text-sm text-gray-600">Cobranças Realizadas</p>
          <p className="text-3xl font-bold text-green-600">{cobrancasRealizadas}</p>
        </div>
        <div className="rounded-xl border-2 border-gray-200 bg-white p-6 shadow-lg">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-black">
              <AlertCircle className="h-6 w-6 text-white" />
            </div>
          </div>
          <p className="mb-1 text-sm text-gray-600">Cobranças Pendentes</p>
          <p className="text-3xl font-bold text-red-600">{cobrancasPendentes}</p>
        </div>
      </div>

      <div className="mb-8 rounded-xl border-2 border-gray-200 bg-white shadow-lg">
        <div className="rounded-t-xl bg-black p-4 text-white">
          <h3 className="text-xl font-semibold">COBRANÇA SEMANAL 2025</h3>
        </div>
        <div className="overflow-x-auto overflow-y-auto max-h-[50vh] scrollbar-aviso-card">
          <table className="w-full">
            <thead className="border-b-2 border-gray-200 bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Estab.</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Usuário</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Cliente</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Pass</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Tp. Docto</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Nº Docto</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Vencto</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Vendedor</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700">Saldo</th>
                <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {cobrancas.map((cobranca) => (
                <tr key={cobranca.id} className="transition-colors hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm text-gray-900">{cobranca.estabelecimento}</td>
                  <td className="px-4 py-3 text-sm text-gray-900">{cobranca.usuario}</td>
                  <td className="px-4 py-3 text-sm text-gray-900">{cobranca.cliente}</td>
                  <td className="px-4 py-3 text-sm text-gray-700">{cobranca.pass}</td>
                  <td className="px-4 py-3 text-sm text-gray-700">{cobranca.tipoDocto}</td>
                  <td className="px-4 py-3 text-sm text-gray-700">{cobranca.nDocto}</td>
                  <td className="px-4 py-3 text-sm">
                    <span className="rounded bg-red-100 px-2 py-1 text-xs font-medium text-red-800">{cobranca.vencto}</span>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-700">{cobranca.vendedor}</td>
                  <td className="px-4 py-3 text-right text-sm font-semibold text-gray-900">R$ {cobranca.saldo.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                  <td className="px-4 py-3 text-center">
                    <button
                      type="button"
                      onClick={() => handleEditClick(cobranca)}
                      className="inline-flex items-center gap-1 rounded-lg bg-black px-3 py-1.5 text-sm text-white transition-colors hover:bg-gray-800"
                    >
                      <Edit className="h-4 w-4" />
                      Atualizar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-xl border-2 border-gray-200 bg-white shadow-lg">
        <div className="flex items-center justify-between rounded-t-xl bg-yellow-400 p-4 text-black">
          <h3 className="text-xl font-semibold">LIGAÇÕES REATIVAS</h3>
          <button
            type="button"
            onClick={() => setShowReativaModal(true)}
            className="flex items-center gap-2 rounded-lg bg-black px-4 py-2 text-white transition-colors hover:bg-gray-800"
          >
            <Plus className="h-5 w-5" />
            Registrar Ligação
          </button>
        </div>
        <div className="overflow-x-auto overflow-y-auto max-h-[40vh] scrollbar-aviso-card">
          <table className="w-full">
            <thead className="border-b-2 border-gray-200 bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Qnt</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Data</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Cliente</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Cnp</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Tipo solicitação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {cobrancasReativas.map((reativa, index) => (
                <tr key={reativa.id} className="transition-colors hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm text-gray-900">{index + 1}</td>
                  <td className="px-4 py-3 text-sm text-gray-900">{reativa.data}</td>
                  <td className="px-4 py-3 text-sm text-gray-900">{reativa.cliente}</td>
                  <td className="px-4 py-3 text-sm text-gray-700">{reativa.cnp}</td>
                  <td className="px-4 py-3 text-sm text-gray-700">{reativa.tipoSolicitacao}</td>
                </tr>
              ))}
              <tr className="bg-yellow-100">
                <td colSpan={5} className="px-4 py-3 text-sm font-semibold text-gray-900">
                  Total de reativa: {cobrancasReativas.length}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {showEditModal && selectedCobranca && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4"
          onClick={() => setShowEditModal(false)}
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-xl bg-white shadow-2xl scrollbar-aviso-card" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 z-10 rounded-t-xl bg-gradient-to-r from-blue-600 to-blue-700 p-6 text-white">
              <h2 className="text-2xl font-semibold">Atualizar Cobrança</h2>
              <p className="mt-1 text-blue-100">Cliente: {selectedCobranca.cliente}</p>
            </div>
            <div className="p-6">
              <div className="mb-6 rounded-lg bg-gray-50 p-4">
                <h3 className="mb-3 font-semibold text-gray-900">Informações do Título</h3>
                <div className="grid grid-cols-2 gap-4 text-sm md:grid-cols-3">
                  <div>
                    <p className="text-gray-600">Nº Documento:</p>
                    <p className="font-semibold text-gray-900">{selectedCobranca.nDocto}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Vencimento:</p>
                    <p className="font-semibold text-red-600">{selectedCobranca.vencto}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Saldo:</p>
                    <p className="font-semibold text-gray-900">R$ {selectedCobranca.saldo.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">(DDD) Telefone Atualizado</label>
                  <input
                    type="text"
                    value={editForm.dddAtualizado}
                    onChange={(e) => setEditForm({ ...editForm, dddAtualizado: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-transparent focus:ring-2 focus:ring-blue-500"
                    placeholder="(11) 99999-9999"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">Tipo da Cobrança</label>
                  <select
                    value={editForm.tipoCobranca}
                    onChange={(e) => setEditForm({ ...editForm, tipoCobranca: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-transparent focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Selecione...</option>
                    <option value="Telefone">Telefone</option>
                    <option value="WhatsApp">WhatsApp</option>
                    <option value="E-mail">E-mail</option>
                    <option value="Presencial">Presencial</option>
                  </select>
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">Situação da Cobrança</label>
                  <select
                    value={editForm.situacaoCobranca}
                    onChange={(e) => setEditForm({ ...editForm, situacaoCobranca: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-transparent focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Selecione...</option>
                    <option value="Acordo realizado">Acordo realizado</option>
                    <option value="Promessa de pagamento">Promessa de pagamento</option>
                    <option value="Sem contato">Sem contato</option>
                    <option value="Recusa de pagamento">Recusa de pagamento</option>
                    <option value="Cliente aguardando boleto">Cliente aguardando boleto</option>
                  </select>
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">Valor Recuperado</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editForm.valorRecuperado}
                    onChange={(e) => setEditForm({ ...editForm, valorRecuperado: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-transparent focus:ring-2 focus:ring-blue-500"
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">Data Cobrança</label>
                  <input
                    type="date"
                    value={editForm.dataCobranca}
                    onChange={(e) => setEditForm({ ...editForm, dataCobranca: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-transparent focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">Data Previsão Cliente</label>
                  <input
                    type="date"
                    value={editForm.dataPrevisaoCliente}
                    onChange={(e) => setEditForm({ ...editForm, dataPrevisaoCliente: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-transparent focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="mb-2 block text-sm font-medium text-gray-700">Histórico</label>
                  <textarea
                    value={editForm.historico}
                    onChange={(e) => setEditForm({ ...editForm, historico: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-transparent focus:ring-2 focus:ring-blue-500"
                    rows={4}
                    placeholder="Descreva o histórico da cobrança..."
                  />
                </div>
              </div>
              <div className="mt-6 flex justify-end gap-3">
                <button type="button" onClick={() => setShowEditModal(false)} className="rounded-lg border border-gray-300 px-6 py-2 font-medium text-gray-700 transition-colors hover:bg-gray-50">
                  Cancelar
                </button>
                <button type="button" onClick={handleSaveEdit} className="rounded-lg bg-blue-600 px-6 py-2 font-medium text-white transition-colors hover:bg-blue-700">
                  Salvar Atualização
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showReativaModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 p-4"
          onClick={() => setShowReativaModal(false)}
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl rounded-xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="rounded-t-xl bg-yellow-400 p-6 text-black">
              <h2 className="flex items-center gap-2 text-2xl font-semibold">
                <Phone className="h-6 w-6" />
                Registrar Ligação Reativa
              </h2>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">Data</label>
                  <input
                    type="text"
                    value={reativaForm.data}
                    onChange={(e) => setReativaForm({ ...reativaForm, data: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-transparent focus:ring-2 focus:ring-yellow-500"
                    placeholder="DD/MM/AAAA"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">Cliente</label>
                  <input
                    type="text"
                    value={reativaForm.cliente}
                    onChange={(e) => setReativaForm({ ...reativaForm, cliente: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-transparent focus:ring-2 focus:ring-yellow-500"
                    placeholder="Nome do cliente"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">CNP</label>
                  <input
                    type="text"
                    value={reativaForm.cnp}
                    onChange={(e) => setReativaForm({ ...reativaForm, cnp: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-transparent focus:ring-2 focus:ring-yellow-500"
                    placeholder="CNPJ/CPF"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">Tipo de Solicitação</label>
                  <textarea
                    value={reativaForm.tipoSolicitacao}
                    onChange={(e) => setReativaForm({ ...reativaForm, tipoSolicitacao: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-transparent focus:ring-2 focus:ring-yellow-500"
                    rows={3}
                    placeholder="Descreva a solicitação do cliente..."
                  />
                </div>
              </div>
              <div className="mt-6 flex justify-end gap-3">
                <button type="button" onClick={() => setShowReativaModal(false)} className="rounded-lg border border-gray-300 px-6 py-2 font-medium text-gray-700 transition-colors hover:bg-gray-50">
                  Cancelar
                </button>
                <button type="button" onClick={handleAddReativa} className="rounded-lg bg-yellow-400 px-6 py-2 font-medium text-black transition-colors hover:bg-yellow-500">
                  Registrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
