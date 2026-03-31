import { useState, useEffect, useCallback, useMemo } from 'react';
import { ArrowLeft, Plus, Send, CheckCircle, Clock, AlertCircle, StickyNote, Calendar, User } from 'lucide-react';
import { PageToolbar } from '@japhub/shared';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import { japreceiveApi, type JapReceiveNotaItem } from '../../../services/japreceive/japreceiveApi';

/** Fallback quando a API falha ou retorna lista vazia (dados ilustrativos). */
const MOCK_NOTAS: JapReceiveNotaItem[] = [
  {
    id: 'mock-nota-1',
    data: '25/03/2026',
    horario: '09:30',
    descricao: 'Verificar divergência na conciliação bancária do dia 25/03',
    status: 'em_andamento',
    usuario: 'Cobrador',
  },
  {
    id: 'mock-nota-2',
    data: '24/03/2026',
    horario: '14:15',
    descricao: 'Cobrar cliente Transportadora Norte — vencido há 15 dias',
    status: 'pendente',
    usuario: 'Cobrador',
  },
  {
    id: 'mock-nota-3',
    data: '20/03/2026',
    horario: '08:45',
    descricao: 'Enviar relatório semanal de inadimplência para diretoria',
    status: 'concluido',
    usuario: 'Cobrador',
  },
  {
    id: 'mock-nota-4',
    data: '26/03/2026',
    horario: '11:20',
    descricao: 'Agendar reunião com jurídico sobre processo #5103',
    status: 'pendente',
    usuario: 'Cobrador',
  },
  {
    id: 'mock-nota-5',
    data: '27/03/2026',
    horario: '16:40',
    descricao: 'Validar baixa manual do título #4521 — R$ 15.230,00',
    status: 'em_andamento',
    usuario: 'Cobrador',
  },
  {
    id: 'mock-nota-6',
    data: '21/03/2026',
    horario: '10:05',
    descricao: 'Atualizar régua de cobrança para clientes do segmento varejo',
    status: 'concluido',
    usuario: 'Cobrador',
  },
  {
    id: 'mock-nota-7',
    data: '18/03/2026',
    horario: '13:50',
    descricao: 'Revisar acordo parcelado — Carrefour — 12x R$ 5.000',
    status: 'enviado',
    usuario: 'Cobrador',
    dataEnvio: '19/03/2026 09:00',
  },
  {
    id: 'mock-nota-8',
    data: '28/03/2026',
    horario: '15:25',
    descricao: 'Preparar apresentação de KPIs para reunião mensal',
    status: 'pendente',
    usuario: 'Cobrador',
  },
];

interface NotasPanelProps {
  onBack: () => void;
  /** Quando true, oculta a seta ao lado do título (voltar só pelo link superior do JAPReceive). */
  hideInlineBack?: boolean;
}

export function NotasPanel({ onBack, hideInlineBack = false }: NotasPanelProps) {
  const [notas, setNotas] = useState<JapReceiveNotaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('todos');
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
      setNotas(list.length === 0 ? MOCK_NOTAS : list);
    } catch {
      setNotas(MOCK_NOTAS);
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

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'concluido':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-success-500 px-3 py-1 text-sm font-medium text-white">
            <CheckCircle className="h-3 w-3" />
            Concluído
          </span>
        );
      case 'em_andamento':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-warning-500 px-3 py-1 text-sm font-medium text-white">
            <Clock className="h-3 w-3" />
            Em Andamento
          </span>
        );
      case 'enviado':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-info-500 px-3 py-1 text-sm font-medium text-white">
            <Send className="h-3 w-3" />
            Enviado ao Supervisor
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-japhub-gray-medium/30 px-3 py-1 text-sm font-medium text-white">
            <AlertCircle className="h-3 w-3" />
            Pendente
          </span>
        );
    }
  };

  const filteredNotas = useMemo(() => {
    let result = notas;
    if (statusFilter !== 'todos') {
      result = result.filter((n) => n.status === statusFilter);
    }
    if (search.trim()) {
      const lq = search.toLowerCase();
      result = result.filter((n) => n.descricao.toLowerCase().includes(lq));
    }
    return result;
  }, [notas, search, statusFilter]);

  const totalNotas = notas.length;
  const notasPendentes = notas.filter((n) => n.status === 'pendente').length;
  const notasAndamento = notas.filter((n) => n.status === 'em_andamento').length;
  const notasConcluidas = notas.filter((n) => n.status === 'concluido').length;
  const notasEnviadas = notas.filter((n) => n.status === 'enviado').length;

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          searchPlaceholder="Buscar notas..."
          searchValue={search}
          onSearchChange={setSearch}
          filters={[
            { id: 'todos', label: 'Todas', badge: totalNotas },
            { id: 'pendente', label: 'Pendentes', badge: notasPendentes },
            { id: 'em_andamento', label: 'Em Andamento', badge: notasAndamento },
            { id: 'concluido', label: 'Concluídas', badge: notasConcluidas },
            { id: 'enviado', label: 'Enviadas', badge: notasEnviadas },
          ]}
          activeFilter={statusFilter}
          onFilterChange={setStatusFilter}
          leadingSlot={
            !hideInlineBack ? (
              <button type="button" onClick={onBack} className="inline-flex h-10 w-10 items-center justify-center rounded-lg transition-colors hover:bg-japhub-gray-light">
                <ArrowLeft className="h-5 w-5 text-japhub-gray-medium" />
              </button>
            ) : undefined
          }
          rightActions={
            <button
              type="button"
              onClick={() => setShowAddForm(!showAddForm)}
              disabled={saving}
              className="flex h-10 items-center gap-2 rounded-lg bg-japhub-gray-dark px-6 font-medium text-white transition-colors hover:bg-japhub-black disabled:opacity-50"
            >
              <Plus className="h-5 w-5" />
              Nova Nota
            </button>
          }
        />
      }
    >

      {showAddForm && (
        <div className="mb-8 rounded-xl border-2 border-japhub-gray-medium/15 bg-white p-6">
          <h3 className="mb-4 flex items-center gap-2 text-xl font-semibold text-japhub-black">
            <Plus className="h-5 w-5" />
            Adicionar Nova Nota
          </h3>
          <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-4">
            <div>
              <label className="mb-2 block text-sm font-medium text-japhub-gray-medium">Data</label>
              <input
                type="text"
                value={newNota.data}
                onChange={(e) => setNewNota({ ...newNota, data: e.target.value })}
                className="w-full rounded-lg border border-japhub-gray-medium/20 px-3 py-2 h-10 bg-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15"
                placeholder="DD/MM/AAAA"
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-japhub-gray-medium">Horário</label>
              <input
                type="text"
                value={newNota.horario}
                onChange={(e) => setNewNota({ ...newNota, horario: e.target.value })}
                className="w-full rounded-lg border border-japhub-gray-medium/20 px-3 py-2 h-10 bg-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15"
                placeholder="HH:MM"
              />
            </div>
            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-japhub-gray-medium">Status Inicial</label>
              <select
                value={newNota.status}
                onChange={(e) => setNewNota({ ...newNota, status: e.target.value as 'pendente' | 'em_andamento' | 'concluido' })}
                className="w-full rounded-lg border border-japhub-gray-medium/20 px-3 py-2 h-10 bg-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15"
              >
                <option value="pendente">Pendente</option>
                <option value="em_andamento">Em Andamento</option>
                <option value="concluido">Concluído</option>
              </select>
            </div>
          </div>
          <div className="mb-4">
            <label className="mb-2 block text-sm font-medium text-japhub-gray-medium">Descrição da Tarefa</label>
            <textarea
              value={newNota.descricao}
              onChange={(e) => setNewNota({ ...newNota, descricao: e.target.value })}
              className="w-full rounded-lg border border-japhub-gray-medium/20 px-3 py-2 bg-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15"
              rows={3}
              placeholder="Descreva a tarefa secundária que está realizando..."
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-lg border border-japhub-gray-light px-6 py-2 h-10 font-medium text-japhub-gray-medium transition-colors hover:bg-japhub-gray-light"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleAddNota}
              disabled={saving || !newNota.descricao.trim()}
              className="rounded-lg bg-japhub-gray-dark px-6 py-2 h-10 font-medium text-white transition-colors hover:bg-japhub-black disabled:opacity-50"
            >
              {saving ? 'Salvando...' : 'Adicionar Nota'}
            </button>
          </div>
        </div>
      )}

      <div className="rounded-xl border-2 border-japhub-gray-light bg-white">
        <div className="flex items-center gap-3 rounded-t-xl bg-japhub-gray-light p-4 text-japhub-gray-dark">
          <User className="h-5 w-5 shrink-0" />
          <div className="min-w-0">
            <h3 className="text-xl font-semibold truncate">{loading ? 'Carregando...' : `Usuário: ${notas[0]?.usuario ?? 'Cobrador'}`}</h3>
            <p className="text-sm text-japhub-gray-medium">OUTROS ASSUNTOS</p>
          </div>
        </div>
        <div className="overflow-x-auto overflow-y-auto max-h-[50vh] scrollbar-aviso-card">
          <table className="w-full">
            <thead className="border-b-2 border-japhub-gray-light bg-japhub-gray-light">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-semibold text-japhub-gray-dark">Data</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-japhub-gray-dark">Horário</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-japhub-gray-dark">Descrição</th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-japhub-gray-dark">Status</th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-japhub-gray-dark">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EFEE]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-japhub-gray-medium">
                    Carregando notas...
                  </td>
                </tr>
              ) : filteredNotas.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-japhub-gray-medium">
                    {notas.length === 0
                      ? 'Nenhuma nota registrada. Clique em "Nova Nota" para começar.'
                      : 'Nenhuma nota encontrada para a busca.'}
                  </td>
                </tr>
              ) : (
                filteredNotas.map((nota) => (
                  <tr key={nota.id} className="even:bg-japhub-gray-light/40 hover:bg-japhub-gray-light/50 transition-colors">
                    <td className="whitespace-nowrap px-4 py-4 text-sm font-medium text-japhub-black">{nota.data}</td>
                    <td className="whitespace-nowrap px-4 py-4 text-sm text-japhub-black">{nota.horario}</td>
                    <td className="px-4 py-4 text-sm text-japhub-black max-w-[280px] break-words">{nota.descricao}</td>
                    <td className="px-4 py-4 text-center">
                      <div className="flex justify-center">
                        {nota.status !== 'enviado' ? (
                          <select
                            value={nota.status}
                            onChange={(e) => handleUpdateStatus(nota.id, e.target.value as 'pendente' | 'em_andamento' | 'concluido')}
                            disabled={saving}
                            className="rounded-lg border border-japhub-gray-medium/20 px-3 py-1 text-sm font-medium bg-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 disabled:opacity-50"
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
                          className="inline-flex items-center gap-2 rounded-lg bg-japhub-gray-dark px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-japhub-black disabled:opacity-50"
                        >
                          <Send className="h-4 w-4" />
                          Enviar ao Supervisor
                        </button>
                      )}
                      {nota.status === 'enviado' && nota.dataEnvio && (
                        <span className="text-sm text-japhub-gray-medium">Enviado em {nota.dataEnvio}</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {notas.length > 0 && (
          <div className="border-t-2 border-japhub-gray-light bg-japhub-gray-light p-4">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2 text-japhub-gray-medium">
                <Calendar className="h-4 w-4" />
                <span>
                  Total de {totalNotas} {totalNotas === 1 ? 'nota registrada' : 'notas registradas'}
                </span>
              </div>
              <div className="text-japhub-gray-medium">
                {notasEnviadas > 0 && (
                  <span className="font-medium text-japhub-gray-dark">
                    {notasEnviadas} {notasEnviadas === 1 ? 'nota enviada' : 'notas enviadas'} ao supervisor
                  </span>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </JappayPageScaffold>
  );
}
