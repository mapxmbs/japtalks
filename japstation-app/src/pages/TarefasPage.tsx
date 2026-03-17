import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckSquare, ListTodo, LayoutGrid, AlertTriangle, Calendar, FolderKanban } from 'lucide-react';
import clsx from 'clsx';

const TABS = [
  { id: 'minhas', label: 'Minhas tarefas', icon: CheckSquare },
  { id: 'vencidas', label: 'Prazos vencidos', icon: AlertTriangle },
  { id: 'delegadas', label: 'Delegadas por mim', icon: ListTodo },
  { id: 'board', label: 'Board geral', icon: LayoutGrid },
] as const;

type TabId = (typeof TABS)[number]['id'];

interface MockTask {
  id: string;
  titulo: string;
  status: string;
  prazo: string | null;
  projetoNome: string;
  responsavel: string;
  prioridade: 'BAIXA' | 'MEDIA' | 'ALTA';
}

const NOW = new Date();
const iso = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 24 * 60 * 60 * 1000);

/** Dados fictícios de tarefas para visualização em todas as abas */
function getMockTasks(): MockTask[] {
  return [
    { id: 't1', titulo: 'Revisar especificação da API', status: 'EM_ANDAMENTO', prazo: iso(addDays(NOW, 2)), projetoNome: 'API de Pagamentos', responsavel: 'Você', prioridade: 'ALTA' },
    { id: 't2', titulo: 'Implementar endpoint de listagem', status: 'EM_ANDAMENTO', prazo: iso(addDays(NOW, 5)), projetoNome: 'API de Pagamentos', responsavel: 'Você', prioridade: 'MEDIA' },
    { id: 't3', titulo: 'Testes E2E do fluxo de login', status: 'NAO_INICIADA', prazo: iso(addDays(NOW, 7)), projetoNome: 'Portal do Cliente', responsavel: 'Você', prioridade: 'MEDIA' },
    { id: 't4', titulo: 'Documentar decisões de arquitetura', status: 'EM_REVISAO', prazo: iso(addDays(NOW, -1)), projetoNome: 'Portal do Cliente', responsavel: 'Você', prioridade: 'BAIXA' },
    { id: 't5', titulo: 'Configurar pipeline CI/CD', status: 'EM_ANDAMENTO', prazo: iso(addDays(NOW, -3)), projetoNome: 'App Mobile V2', responsavel: 'Você', prioridade: 'ALTA' },
    { id: 't6', titulo: 'Ajustes de layout no dashboard', status: 'NAO_INICIADA', prazo: iso(addDays(NOW, -2)), projetoNome: 'Dashboard Executivo', responsavel: 'Maria Silva', prioridade: 'MEDIA' },
    { id: 't7', titulo: 'Integrar gateway de pagamento', status: 'EM_ANDAMENTO', prazo: iso(addDays(NOW, 4)), projetoNome: 'API de Pagamentos', responsavel: 'João Santos', prioridade: 'ALTA' },
    { id: 't8', titulo: 'Reunião de alinhamento semanal', status: 'CONCLUIDA', prazo: iso(NOW), projetoNome: 'Portal do Cliente', responsavel: 'Você', prioridade: 'BAIXA' },
  ];
}

export const TarefasPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const viewFromUrl = searchParams.get('view') as TabId | null;
  const initialTab: TabId = viewFromUrl && TABS.some((t) => t.id === viewFromUrl) ? viewFromUrl : 'minhas';
  const [tab, setTab] = useState<TabId>(initialTab);
  useEffect(() => {
    const v = searchParams.get('view') as TabId | null;
    if (v && TABS.some((t) => t.id === v)) setTab(v);
  }, [searchParams]);

  const mockTasks = useMemo(() => getMockTasks(), []);
  const hoje = iso(NOW);
  const vencidas = useMemo(() => mockTasks.filter((t) => t.prazo && t.prazo < hoje && t.status !== 'CONCLUIDA'), [mockTasks, hoje]);
  const minhas = useMemo(() => mockTasks.filter((t) => t.responsavel === 'Você'), [mockTasks]);
  const delegadas = useMemo(() => mockTasks.filter((t) => t.responsavel !== 'Você'), [mockTasks]);

  const setTabAndUrl = (id: TabId) => {
    setTab(id);
    if (id === 'minhas') setSearchParams({});
    else setSearchParams({ view: id });
  };

  const listToShow = tab === 'minhas' ? minhas : tab === 'vencidas' ? vencidas : delegadas;
  const listLabel = tab === 'minhas' ? 'Minhas tarefas' : tab === 'vencidas' ? 'Tarefas com prazo vencido' : tab === 'board' ? 'Todas (board)' : 'Tarefas delegadas por mim';
  const showList = tab !== 'board';

  return (
    <div className="space-y-6 md:space-y-8">
      <div className="bg-white rounded-2xl shadow-card border border-gray-200 p-6">
        <h2 className="text-lg font-bold text-japhub-text mb-4">Tarefas</h2>
        <p className="text-sm text-japhub-gray-medium mb-6">
          Fluxo: Não Iniciada → Em Andamento → Em Revisão → Concluída. Bloqueada por dependência; apenas o Revisado por pode marcar como Concluída.
          Ações em massa: alterar status, reatribuir, mover, tags, arquivar/cancelar.
        </p>

        <div className="flex flex-wrap gap-2 border-b border-zinc-300 pb-4 mb-6">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={(e) => { e.preventDefault(); setTabAndUrl(t.id); }}
                className={clsx(
                  'inline-flex items-center gap-2 min-w-0 px-4 py-2.5 rounded-xl text-sm font-medium transition-all border shadow-sm',
                  tab === t.id
                    ? 'bg-japhub-text text-white border-zinc-700 shadow-md'
                    : 'bg-zinc-200 text-zinc-800 border-zinc-300 hover:bg-zinc-300'
                )}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span className="truncate">{t.label}</span>
                {t.id === 'vencidas' && vencidas.length > 0 && (
                  <span className="ml-1 min-w-[20px] h-5 px-1.5 rounded-full bg-red-100 text-red-800 text-xs font-semibold flex items-center justify-center">
                    {vencidas.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {showList ? (
          <div className="min-h-[280px]">
            <p className="text-sm font-medium text-zinc-600 mb-3">{listLabel} ({listToShow.length})</p>
            {listToShow.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-200 flex items-center justify-center bg-japhub-gray-light/50 min-h-[240px]">
                <div className="text-center text-japhub-gray-medium">
                  <CheckSquare className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p className="text-sm font-medium">Nenhuma tarefa nesta visualização.</p>
                </div>
              </div>
            ) : (
              <ul className="space-y-2">
                {listToShow.map((task) => {
                  const estaVencida = task.prazo && task.prazo < hoje && task.status !== 'CONCLUIDA';
                  return (
                    <li
                      key={task.id}
                      className={clsx(
                        'flex flex-wrap items-center gap-3 rounded-xl border p-3 transition-colors',
                        estaVencida ? 'border-red-200 bg-red-50/50' : 'border-zinc-200 bg-white hover:bg-zinc-50'
                      )}
                    >
                      <CheckSquare className={clsx('w-5 h-5 flex-shrink-0', task.status === 'CONCLUIDA' ? 'text-green-600' : 'text-zinc-400')} />
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-zinc-900 truncate">{task.titulo}</p>
                        <p className="text-xs text-zinc-500 flex items-center gap-2 mt-0.5">
                          <FolderKanban className="w-3.5 h-3.5" />
                          {task.projetoNome}
                          <span className="text-zinc-400">·</span>
                          {task.responsavel}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {task.prazo && (
                          <span className={clsx('inline-flex items-center gap-1 text-xs', estaVencida ? 'text-red-700 font-medium' : 'text-zinc-500')}>
                            <Calendar className="w-3.5 h-3.5" />
                            {new Date(task.prazo + 'T12:00:00').toLocaleDateString('pt-BR')}
                          </span>
                        )}
                        <span className={clsx(
                          'px-2 py-0.5 rounded text-xs font-medium',
                          task.prioridade === 'ALTA' && 'bg-red-100 text-red-800',
                          task.prioridade === 'MEDIA' && 'bg-amber-100 text-amber-800',
                          task.prioridade === 'BAIXA' && 'bg-zinc-100 text-zinc-600'
                        )}>
                          {task.prioridade}
                        </span>
                        <span className="text-xs text-zinc-500 capitalize">{task.status.replace('_', ' ').toLowerCase()}</span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        ) : (
          <div className="min-h-[280px] rounded-xl border border-dashed border-gray-200 flex items-center justify-center bg-japhub-gray-light/50">
            <div className="text-center text-japhub-gray-medium">
              <LayoutGrid className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p className="text-sm font-medium">Board geral</p>
              <p className="text-xs mt-1">Visualização em colunas (Kanban) por status — em breve.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
