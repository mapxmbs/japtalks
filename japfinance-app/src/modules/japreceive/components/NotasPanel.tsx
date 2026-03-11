import { useState, useEffect, useCallback } from 'react';
import { ArrowLeft, Plus, Send, CheckCircle, Clock, AlertCircle, StickyNote, Calendar, User } from 'lucide-react';
import { japreceiveApi, type JapReceiveNotaItem } from '../../../services/japreceive/japreceiveApi';

interface NotasPanelProps {
  onBack: () => void;
}

export function NotasPanel({ onBack }: NotasPanelProps) {
  const [notas, setNotas] = useState<JapReceiveNotaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newNota, setNewNota] = useState<{
    data: string;
    horario: string;
    descricao: string;
    status: 'pendente' | 'em_andamento' | 'concluido';
  }>({
    data: new Date().toLocaleDateString('pt-BR'),
    horario: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
    descricao: '',
    status: 'pendente',
  });

  const fetchNotas = useCallback(async () => {
    setLoading(true);
    try {
      const list = await japreceiveApi.getNotas();
      setNotas(list);
    } catch {
      setNotas([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotas();
  }, [fetchNotas]);

  const handleAddNota = async () => {
    if (!newNota.descricao.trim() || saving) return;
    setSaving(true);
    try {
      await japreceiveApi.postNota({
        data: newNota.data,
        horario: newNota.horario,
        descricao: newNota.descricao.trim(),
        status: newNota.status,
      });
      setNewNota({
        data: new Date().toLocaleDateString('pt-BR'),
        horario: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        descricao: '',
        status: 'pendente',
      });
      setShowAddForm(false);
      await fetchNotas();
    } catch {
      // erro tratado pelo interceptor
    } finally {
      setSaving(false);
    }
  };

  const handleEnviarNota = async (id: string) => {
    if (saving) return;
    setSaving(true);
    try {
      await japreceiveApi.patchNota(id, { status: 'enviado' });
      await fetchNotas();
    } catch {
      // erro tratado pelo interceptor
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateStatus = async (id: string, status: 'pendente' | 'em_andamento' | 'concluido') => {
    if (saving) return;
    setSaving(true);
    try {
      await japreceiveApi.patchNota(id, { status });
      await fetchNotas();
    } catch {
      // erro tratado pelo interceptor
    } finally {
      setSaving(false);
    }
  };

  const getStatusRowBg = (status: string) => {
    switch (status) {
      case 'concluido':
        return 'bg-green-50';
      case 'em_andamento':
        return 'bg-yellow-50';
      case 'enviado':
        return 'bg-blue-50';
      default:
        return 'bg-white';
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'concluido':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-green-500 px-3 py-1 text-xs font-medium text-white">
            <CheckCircle className="h-3 w-3" />
            Concluído
          </span>
        );
      case 'em_andamento':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-3 py-1 text-xs font-medium text-white">
            <Clock className="h-3 w-3" />
            Em Andamento
          </span>
        );
      case 'enviado':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-blue-500 px-3 py-1 text-xs font-medium text-white">
            <Send className="h-3 w-3" />
            Enviado ao Supervisor
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-gray-400 px-3 py-1 text-xs font-medium text-white">
            <AlertCircle className="h-3 w-3" />
            Pendente
          </span>
        );
    }
  };

  const totalNotas = notas.length;
  const notasPendentes = notas.filter((n) => n.status === 'pendente').length;
  const notasAndamento = notas.filter((n) => n.status === 'em_andamento').length;
  const notasConcluidas = notas.filter((n) => n.status === 'concluido').length;
  const notasEnviadas = notas.filter((n) => n.status === 'enviado').length;

  return (
    <div className="p-8">
      <div className="mb-8 flex items-center gap-4">
        <button type="button" onClick={onBack} className="rounded-lg p-2 transition-colors hover:bg-gray-100">
          <ArrowLeft className="h-6 w-6 text-gray-700" />
        </button>
        <div className="flex-1">
          <h2 className="text-3xl font-semibold text-gray-900">OUTROS ASSUNTOS</h2>
          <p className="mt-2 text-gray-600">
            {loading ? 'Carregando...' : `Usuário: ${notas[0]?.usuario ?? 'Cobrador'} • Registro de tarefas secundárias`}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddForm(!showAddForm)}
          disabled={saving}
          className="flex items-center gap-2 rounded-lg bg-black px-6 py-3 font-medium text-white shadow-lg transition-colors hover:bg-gray-800 disabled:opacity-50"
        >
          <Plus className="h-5 w-5" />
          Nova Nota
        </button>
      </div>

      <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-5">
        <div className="rounded-xl border-2 border-gray-200 bg-white p-6 shadow-lg">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-black">
              <StickyNote className="h-6 w-6 text-white" />
            </div>
          </div>
          <p className="mb-1 text-sm text-gray-600">Total</p>
          <p className="text-3xl font-bold text-gray-900">{totalNotas}</p>
        </div>
        <div className="rounded-xl border-2 border-gray-200 bg-white p-6 shadow-lg">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-black">
              <AlertCircle className="h-6 w-6 text-white" />
            </div>
          </div>
          <p className="mb-1 text-sm text-gray-600">Pendentes</p>
          <p className="text-3xl font-bold text-gray-600">{notasPendentes}</p>
        </div>
        <div className="rounded-xl border-2 border-gray-200 bg-white p-6 shadow-lg">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-black">
              <Clock className="h-6 w-6 text-white" />
            </div>
          </div>
          <p className="mb-1 text-sm text-gray-600">Em Andamento</p>
          <p className="text-3xl font-bold text-amber-600">{notasAndamento}</p>
        </div>
        <div className="rounded-xl border-2 border-gray-200 bg-white p-6 shadow-lg">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-black">
              <CheckCircle className="h-6 w-6 text-white" />
            </div>
          </div>
          <p className="mb-1 text-sm text-gray-600">Concluídas</p>
          <p className="text-3xl font-bold text-green-600">{notasConcluidas}</p>
        </div>
        <div className="rounded-xl border-2 border-gray-200 bg-white p-6 shadow-lg">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-black">
              <Send className="h-6 w-6 text-white" />
            </div>
          </div>
          <p className="mb-1 text-sm text-gray-600">Enviadas</p>
          <p className="text-3xl font-bold text-blue-600">{notasEnviadas}</p>
        </div>
      </div>

      {showAddForm && (
        <div className="mb-8 rounded-xl border-2 border-blue-200 bg-gradient-to-br from-blue-50 to-white p-6 shadow-lg">
          <h3 className="mb-4 flex items-center gap-2 text-xl font-semibold text-gray-900">
            <Plus className="h-5 w-5" />
            Adicionar Nova Nota
          </h3>
          <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-4">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">Data</label>
              <input
                type="text"
                value={newNota.data}
                onChange={(e) => setNewNota({ ...newNota, data: e.target.value })}
                className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-transparent focus:ring-2 focus:ring-blue-500"
                placeholder="DD/MM/AAAA"
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">Horário</label>
              <input
                type="text"
                value={newNota.horario}
                onChange={(e) => setNewNota({ ...newNota, horario: e.target.value })}
                className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-transparent focus:ring-2 focus:ring-blue-500"
                placeholder="HH:MM"
              />
            </div>
            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-gray-700">Status Inicial</label>
              <select
                value={newNota.status}
                onChange={(e) => setNewNota({ ...newNota, status: e.target.value as 'pendente' | 'em_andamento' | 'concluido' })}
                className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-transparent focus:ring-2 focus:ring-blue-500"
              >
                <option value="pendente">Pendente</option>
                <option value="em_andamento">Em Andamento</option>
                <option value="concluido">Concluído</option>
              </select>
            </div>
          </div>
          <div className="mb-4">
            <label className="mb-2 block text-sm font-medium text-gray-700">Descrição da Tarefa</label>
            <textarea
              value={newNota.descricao}
              onChange={(e) => setNewNota({ ...newNota, descricao: e.target.value })}
              className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-transparent focus:ring-2 focus:ring-blue-500"
              rows={3}
              placeholder="Descreva a tarefa secundária que está realizando..."
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-lg border border-gray-300 px-6 py-2 font-medium text-gray-700 transition-colors hover:bg-gray-50"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleAddNota}
              disabled={saving || !newNota.descricao.trim()}
              className="rounded-lg bg-blue-600 px-6 py-2 font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? 'Salvando...' : 'Adicionar Nota'}
            </button>
          </div>
        </div>
      )}

      <div className="rounded-xl border-2 border-gray-200 bg-white shadow-lg">
        <div className="flex items-center gap-3 rounded-t-xl bg-black p-4 text-white">
          <User className="h-6 w-6" />
          <div>
            <h3 className="text-xl font-semibold">{loading ? 'Carregando...' : `Usuário: ${notas[0]?.usuario ?? 'Cobrador'}`}</h3>
            <p className="text-sm text-gray-300">OUTROS ASSUNTOS</p>
          </div>
        </div>
        <div className="overflow-x-auto overflow-y-auto max-h-[50vh] scrollbar-aviso-card">
          <table className="w-full">
            <thead className="border-b-2 border-gray-300 bg-yellow-400">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-bold text-gray-900">Data</th>
                <th className="px-4 py-3 text-left text-sm font-bold text-gray-900">Horário</th>
                <th className="px-4 py-3 text-left text-sm font-bold text-gray-900">Descrição</th>
                <th className="px-4 py-3 text-center text-sm font-bold text-gray-900">Status</th>
                <th className="px-4 py-3 text-center text-sm font-bold text-gray-900">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                    Carregando notas...
                  </td>
                </tr>
              ) : notas.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                    Nenhuma nota registrada. Clique em &quot;Nova Nota&quot; para começar.
                  </td>
                </tr>
              ) : (
                notas.map((nota) => (
                  <tr key={nota.id} className={`${getStatusRowBg(nota.status)} transition-opacity hover:opacity-80`}>
                    <td className="whitespace-nowrap px-4 py-4 text-sm font-medium text-gray-900">{nota.data}</td>
                    <td className="whitespace-nowrap px-4 py-4 text-sm text-gray-900">{nota.horario}</td>
                    <td className="px-4 py-4 text-sm text-gray-900">{nota.descricao}</td>
                    <td className="px-4 py-4 text-center">
                      <div className="flex justify-center">
                        {nota.status !== 'enviado' ? (
                          <select
                            value={nota.status}
                            onChange={(e) => handleUpdateStatus(nota.id, e.target.value as 'pendente' | 'em_andamento' | 'concluido')}
                            disabled={saving}
                            className="rounded-lg border border-gray-300 px-3 py-1 text-xs font-medium focus:border-transparent focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                          >
                            <option value="pendente">Pendente</option>
                            <option value="em_andamento">Em Andamento</option>
                            <option value="concluido">Concluído</option>
                          </select>
                        ) : (
                          getStatusBadge(nota.status)
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4 text-center">
                      {nota.status !== 'enviado' && (
                        <button
                          type="button"
                          onClick={() => handleEnviarNota(nota.id)}
                          disabled={saving || nota.status === 'pendente'}
                          className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-green-700 disabled:opacity-50"
                        >
                          <Send className="h-4 w-4" />
                          Enviar ao Supervisor
                        </button>
                      )}
                      {nota.status === 'enviado' && nota.dataEnvio && (
                        <span className="text-xs text-gray-600">Enviado em {nota.dataEnvio}</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {notas.length > 0 && (
          <div className="border-t-2 border-gray-200 bg-gray-50 p-4">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2 text-gray-600">
                <Calendar className="h-4 w-4" />
                <span>
                  Total de {totalNotas} {totalNotas === 1 ? 'nota registrada' : 'notas registradas'}
                </span>
              </div>
              <div className="text-gray-600">
                {notasEnviadas > 0 && (
                  <span className="font-medium text-blue-600">
                    {notasEnviadas} {notasEnviadas === 1 ? 'nota enviada' : 'notas enviadas'} ao supervisor
                  </span>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
