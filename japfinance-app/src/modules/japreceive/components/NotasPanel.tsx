import { useState, useEffect, useCallback } from 'react';
import { ArrowLeft, Plus, Send, CheckCircle, Clock, AlertCircle, StickyNote, Calendar, User } from 'lucide-react';
import { japreceiveApi, type JapReceiveNotaItem } from '../../../services/japreceive/japreceiveApi';

interface NotasPanelProps {
  onBack: () => void;
  /** Quando true, oculta a seta ao lado do título (voltar só pelo link superior do JAPReceive). */
  hideInlineBack?: boolean;
}

export function NotasPanel({ onBack, hideInlineBack = false }: NotasPanelProps) {
  const pagePad = hideInlineBack ? 'px-6 sm:px-8 pb-8 pt-0' : 'p-8';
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
          <span className="inline-flex items-center gap-1 rounded-full bg-green-500 px-3 py-1 text-[12px] font-medium text-white">
            <CheckCircle className="h-3 w-3" />
            Concluído
          </span>
        );
      case 'em_andamento':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-3 py-1 text-[12px] font-medium text-white">
            <Clock className="h-3 w-3" />
            Em Andamento
          </span>
        );
      case 'enviado':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-blue-500 px-3 py-1 text-[12px] font-medium text-white">
            <Send className="h-3 w-3" />
            Enviado ao Supervisor
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-gray-400 px-3 py-1 text-[12px] font-medium text-white">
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
    <div className={pagePad}>
      <div className={`flex items-center gap-4 ${hideInlineBack ? 'mb-6' : 'mb-8'}`}>
        {!hideInlineBack && (
          <button type="button" onClick={onBack} className="rounded-[12px] p-2 transition-colors hover:bg-[#F0EFEE]">
            <ArrowLeft className="h-5 w-5 text-[#827F7F]" />
          </button>
        )}
        <div className="flex-1">
          <h2 className="text-[30px] font-semibold text-black">OUTROS ASSUNTOS</h2>
          <p className="mt-2 text-[#827F7F]">
            {loading ? 'Carregando...' : `Usuário: ${notas[0]?.usuario ?? 'Cobrador'} • Registro de tarefas secundárias`}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddForm(!showAddForm)}
          disabled={saving}
          className="flex items-center gap-2 rounded-[12px] bg-black px-6 py-3 h-11 font-medium text-white shadow-sm transition-colors hover:bg-gray-800 disabled:opacity-50"
        >
          <Plus className="h-5 w-5" />
          Nova Nota
        </button>
      </div>

      <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-5">
        <div className="rounded-[20px] border-2 border-[#F0EFEE] bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-black">
              <StickyNote className="h-5 w-5 text-white" />
            </div>
          </div>
          <p className="mb-1 text-[14px] text-[#827F7F]">Total</p>
          <p className="text-[24px] font-bold text-black">{totalNotas}</p>
        </div>
        <div className="rounded-[20px] border-2 border-[#F0EFEE] bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-black">
              <AlertCircle className="h-5 w-5 text-white" />
            </div>
          </div>
          <p className="mb-1 text-[14px] text-[#827F7F]">Pendentes</p>
          <p className="text-[24px] font-bold text-[#827F7F]">{notasPendentes}</p>
        </div>
        <div className="rounded-[20px] border-2 border-[#F0EFEE] bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-black">
              <Clock className="h-5 w-5 text-white" />
            </div>
          </div>
          <p className="mb-1 text-[14px] text-[#827F7F]">Em Andamento</p>
          <p className="text-[24px] font-bold text-amber-600">{notasAndamento}</p>
        </div>
        <div className="rounded-[20px] border-2 border-[#F0EFEE] bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-black">
              <CheckCircle className="h-5 w-5 text-white" />
            </div>
          </div>
          <p className="mb-1 text-[14px] text-[#827F7F]">Concluídas</p>
          <p className="text-[24px] font-bold text-green-600">{notasConcluidas}</p>
        </div>
        <div className="rounded-[20px] border-2 border-[#F0EFEE] bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-black">
              <Send className="h-5 w-5 text-white" />
            </div>
          </div>
          <p className="mb-1 text-[14px] text-[#827F7F]">Enviadas</p>
          <p className="text-[24px] font-bold text-blue-600">{notasEnviadas}</p>
        </div>
      </div>

      {showAddForm && (
        <div className="mb-8 rounded-[20px] border-2 border-blue-200 bg-gradient-to-br from-blue-50 to-white p-6 shadow-sm">
          <h3 className="mb-4 flex items-center gap-2 text-[20px] font-semibold text-black">
            <Plus className="h-5 w-5" />
            Adicionar Nova Nota
          </h3>
          <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-4">
            <div>
              <label className="mb-2 block text-[14px] font-medium text-[#827F7F]">Data</label>
              <input
                type="text"
                value={newNota.data}
                onChange={(e) => setNewNota({ ...newNota, data: e.target.value })}
                className="w-full rounded-[12px] border border-[#F0EFEE] px-4 py-2 h-11 focus:border-transparent focus:ring-2 focus:ring-blue-500"
                placeholder="DD/MM/AAAA"
              />
            </div>
            <div>
              <label className="mb-2 block text-[14px] font-medium text-[#827F7F]">Horário</label>
              <input
                type="text"
                value={newNota.horario}
                onChange={(e) => setNewNota({ ...newNota, horario: e.target.value })}
                className="w-full rounded-[12px] border border-[#F0EFEE] px-4 py-2 h-11 focus:border-transparent focus:ring-2 focus:ring-blue-500"
                placeholder="HH:MM"
              />
            </div>
            <div className="md:col-span-2">
              <label className="mb-2 block text-[14px] font-medium text-[#827F7F]">Status Inicial</label>
              <select
                value={newNota.status}
                onChange={(e) => setNewNota({ ...newNota, status: e.target.value as 'pendente' | 'em_andamento' | 'concluido' })}
                className="w-full rounded-[12px] border border-[#F0EFEE] px-4 py-2 h-11 focus:border-transparent focus:ring-2 focus:ring-blue-500"
              >
                <option value="pendente">Pendente</option>
                <option value="em_andamento">Em Andamento</option>
                <option value="concluido">Concluído</option>
              </select>
            </div>
          </div>
          <div className="mb-4">
            <label className="mb-2 block text-[14px] font-medium text-[#827F7F]">Descrição da Tarefa</label>
            <textarea
              value={newNota.descricao}
              onChange={(e) => setNewNota({ ...newNota, descricao: e.target.value })}
              className="w-full rounded-[12px] border border-[#F0EFEE] px-4 py-2 focus:border-transparent focus:ring-2 focus:ring-blue-500"
              rows={3}
              placeholder="Descreva a tarefa secundária que está realizando..."
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-[12px] border border-[#F0EFEE] px-6 py-2 h-11 font-medium text-[#827F7F] transition-colors hover:bg-[#F0EFEE]"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleAddNota}
              disabled={saving || !newNota.descricao.trim()}
              className="rounded-[12px] bg-blue-600 px-6 py-2 h-11 font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? 'Salvando...' : 'Adicionar Nota'}
            </button>
          </div>
        </div>
      )}

      <div className="rounded-[20px] border-2 border-[#F0EFEE] bg-white shadow-sm">
        <div className="flex items-center gap-3 rounded-t-[20px] bg-black p-4 text-white">
          <User className="h-5 w-5" />
          <div>
            <h3 className="text-[20px] font-semibold">{loading ? 'Carregando...' : `Usuário: ${notas[0]?.usuario ?? 'Cobrador'}`}</h3>
            <p className="text-[14px] text-white/70">OUTROS ASSUNTOS</p>
          </div>
        </div>
        <div className="overflow-x-auto overflow-y-auto max-h-[50vh] scrollbar-aviso-card">
          <table className="w-full">
            <thead className="border-b-2 border-[#F0EFEE] bg-yellow-400">
              <tr>
                <th className="px-4 py-3 text-left text-[14px] font-bold text-black">Data</th>
                <th className="px-4 py-3 text-left text-[14px] font-bold text-black">Horário</th>
                <th className="px-4 py-3 text-left text-[14px] font-bold text-black">Descrição</th>
                <th className="px-4 py-3 text-center text-[14px] font-bold text-black">Status</th>
                <th className="px-4 py-3 text-center text-[14px] font-bold text-black">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EFEE]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-[#827F7F]">
                    Carregando notas...
                  </td>
                </tr>
              ) : notas.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-[#827F7F]">
                    Nenhuma nota registrada. Clique em &quot;Nova Nota&quot; para começar.
                  </td>
                </tr>
              ) : (
                notas.map((nota) => (
                  <tr key={nota.id} className={`${getStatusRowBg(nota.status)} transition-opacity hover:opacity-80`}>
                    <td className="whitespace-nowrap px-4 py-4 text-[14px] font-medium text-black">{nota.data}</td>
                    <td className="whitespace-nowrap px-4 py-4 text-[14px] text-black">{nota.horario}</td>
                    <td className="px-4 py-4 text-[14px] text-black">{nota.descricao}</td>
                    <td className="px-4 py-4 text-center">
                      <div className="flex justify-center">
                        {nota.status !== 'enviado' ? (
                          <select
                            value={nota.status}
                            onChange={(e) => handleUpdateStatus(nota.id, e.target.value as 'pendente' | 'em_andamento' | 'concluido')}
                            disabled={saving}
                            className="rounded-[12px] border border-[#F0EFEE] px-3 py-1 text-[12px] font-medium focus:border-transparent focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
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
                          className="inline-flex items-center gap-2 rounded-[12px] bg-green-600 px-4 py-2 text-[14px] font-medium text-white transition-colors hover:bg-green-700 disabled:opacity-50"
                        >
                          <Send className="h-4 w-4" />
                          Enviar ao Supervisor
                        </button>
                      )}
                      {nota.status === 'enviado' && nota.dataEnvio && (
                        <span className="text-[12px] text-[#827F7F]">Enviado em {nota.dataEnvio}</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {notas.length > 0 && (
          <div className="border-t-2 border-[#F0EFEE] bg-[#F0EFEE] p-4">
            <div className="flex items-center justify-between text-[14px]">
              <div className="flex items-center gap-2 text-[#827F7F]">
                <Calendar className="h-4 w-4" />
                <span>
                  Total de {totalNotas} {totalNotas === 1 ? 'nota registrada' : 'notas registradas'}
                </span>
              </div>
              <div className="text-[#827F7F]">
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
