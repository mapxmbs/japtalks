import React, { useState } from 'react';
import { Calendar, User, Paperclip, MessageSquare, Plus } from 'lucide-react';
import clsx from 'clsx';
import { useProjects } from '@/context/ProjectsContext';
import type { TaskStatus, TaskPriority } from '@/types/project';

const STATUS_OPTIONS: { id: string; label: string }[] = [
  { id: 'todas', label: 'Todas' },
  { id: 'vencidas', label: 'Vencidas' },
  { id: 'ativas', label: 'Ativas' },
  { id: 'planejadas', label: 'Planejadas' },
];

const TASK_STATUS_OPTIONS: { value: TaskStatus; label: string }[] = [
  { value: 'nao_iniciada', label: 'Não iniciada' },
  { value: 'em_andamento', label: 'Em andamento' },
  { value: 'em_revisao', label: 'Em revisão' },
  { value: 'bloqueada', label: 'Bloqueada' },
  { value: 'concluida', label: 'Concluída' },
];
const PRIORITY_OPTIONS: { value: TaskPriority; label: string }[] = [
  { value: 'baixa', label: 'Baixa' },
  { value: 'media', label: 'Média' },
  { value: 'alta', label: 'Alta' },
  { value: 'critica', label: 'Crítica' },
];

function formatDueDate(d?: string) {
  if (!d) return '–';
  try {
    const [y, m, day] = d.split('-');
    const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    const mi = parseInt(m, 10) - 1;
    return `${day} ${months[mi]}`;
  } catch {
    return d;
  }
}

interface TarefasTabProps {
  projectId: string;
}

export const TarefasTab: React.FC<TarefasTabProps> = ({ projectId }) => {
  const { getTasks, getMilestones, addTask, updateTask, getProject } = useProjects();
  const project = getProject(projectId);
  const tasks = getTasks(projectId);
  const milestones = getMilestones(projectId);
  const [filter, setFilter] = useState('todas');
  const [showCompleted, setShowCompleted] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(tasks[0]?.id ?? null);
  const [showNewTask, setShowNewTask] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskMarcoId, setNewTaskMarcoId] = useState(milestones[0]?.id ?? '');
  const [newTaskResponsibleId, setNewTaskResponsibleId] = useState('');
  const [newTaskDueDate, setNewTaskDueDate] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<TaskPriority>('media');

  const filteredTasks = React.useMemo(() => {
    let list = tasks;
    if (!showCompleted) list = list.filter((t) => t.status !== 'concluida');
    if (filter === 'vencidas') list = list.filter((t) => t.dueDate && new Date(t.dueDate) < new Date() && t.status !== 'concluida');
    if (filter === 'ativas') list = list.filter((t) => ['nao_iniciada', 'em_andamento', 'em_revisao', 'bloqueada'].includes(t.status));
    if (filter === 'planejadas') list = list.filter((t) => t.dueDate && new Date(t.dueDate) >= new Date());
    return list;
  }, [tasks, filter, showCompleted]);

  const selectedTask = selectedTaskId ? tasks.find((t) => t.id === selectedTaskId) : null;
  const completedCount = tasks.filter((t) => t.status === 'concluida').length;
  const overdueCount = tasks.filter((t) => t.dueDate && new Date(t.dueDate) < new Date() && t.status !== 'concluida').length;

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim() || !newTaskMarcoId) return;
    const member = project?.members.find((m) => m.id === newTaskResponsibleId);
    addTask(projectId, {
      title: newTaskTitle.trim(),
      status: 'nao_iniciada',
      priority: newTaskPriority,
      milestoneId: newTaskMarcoId,
      responsibleId: newTaskResponsibleId || undefined,
      responsibleName: member?.name,
      dueDate: newTaskDueDate || undefined,
    });
    setNewTaskTitle('');
    setNewTaskResponsibleId('');
    setNewTaskDueDate('');
    setShowNewTask(false);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex gap-2">
            {STATUS_OPTIONS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={clsx(
                  'px-3 py-1.5 rounded-lg text-sm font-medium',
                  filter === f.id ? 'bg-japhub-gray-dark text-white' : 'bg-gray-100 text-japhub-gray-medium hover:bg-gray-200'
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-japhub-gray-medium">
              <input
                type="checkbox"
                checked={showCompleted}
                onChange={(e) => setShowCompleted(e.target.checked)}
                className="rounded border-gray-300"
              />
              Mostrar concluídas
            </label>
            <button
              type="button"
              onClick={() => { setShowNewTask(true); setNewTaskMarcoId(milestones[0]?.id ?? ''); }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-japhub-gray-dark text-white text-sm font-medium hover:bg-japhub-black"
            >
              <Plus className="w-4 h-4" />
              Nova tarefa
            </button>
          </div>
        </div>
        <div className="text-sm text-japhub-gray-medium mb-2">
          Total: {tasks.length} · Concluídas: {completedCount} · Atrasadas: {overdueCount}
        </div>

        {showNewTask && (
          <form
            onSubmit={handleAddTask}
            className="bg-white rounded-2xl shadow-md border border-gray-200 p-4 space-y-3"
          >
            <input
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Título da tarefa"
              className="w-full border border-gray-200 rounded-xl px-4 py-2 text-japhub-text"
              autoFocus
              required
            />
            <div className="flex flex-wrap gap-2">
              <select
                value={newTaskMarcoId}
                onChange={(e) => setNewTaskMarcoId(e.target.value)}
                className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm text-japhub-text"
              >
                {milestones.map((ms) => (
                  <option key={ms.id} value={ms.id}>{ms.name}</option>
                ))}
              </select>
              <select
                value={newTaskResponsibleId}
                onChange={(e) => setNewTaskResponsibleId(e.target.value)}
                className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm text-japhub-text"
              >
                <option value="">Responsável</option>
                {project?.members.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
              <input
                type="date"
                value={newTaskDueDate}
                onChange={(e) => setNewTaskDueDate(e.target.value)}
                className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm text-japhub-text"
              />
              <select
                value={newTaskPriority}
                onChange={(e) => setNewTaskPriority(e.target.value as TaskPriority)}
                className="border border-gray-200 rounded-lg px-3 py-1.5 text-sm text-japhub-text"
              >
                {PRIORITY_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
              <button type="submit" className="px-4 py-1.5 rounded-lg bg-japhub-gray-dark text-white text-sm font-medium">
                Criar
              </button>
              <button
                type="button"
                onClick={() => setShowNewTask(false)}
                className="px-4 py-1.5 rounded-lg border border-gray-200 text-sm"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}

        <div className="bg-white rounded-2xl shadow-md border border-gray-200 divide-y divide-gray-200">
          {filteredTasks.length === 0 ? (
            <div className="px-5 py-8 text-center text-japhub-gray-medium text-sm">
              Nenhuma tarefa encontrada.
            </div>
          ) : (
            filteredTasks.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedTaskId(t.id)}
                className={clsx(
                  'w-full text-left px-5 py-4 hover:bg-gray-50 transition-colors',
                  selectedTaskId === t.id && 'bg-japhub-gray-light/50 border-l-4 border-l-japhub-gray-dark'
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-japhub-gray-medium flex items-center gap-2">
                      <Calendar className="w-4 h-4 flex-shrink-0" />
                      {formatDueDate(t.dueDate)}
                    </p>
                    <p className="font-medium text-japhub-black mt-0.5">{t.title}</p>
                    <p className="text-sm text-japhub-gray-medium mt-1 flex items-center gap-3">
                      <span className="flex items-center gap-1">
                        <User className="w-3.5 h-3.5" />
                        {t.responsibleName ?? 'Sem responsável'}
                      </span>
                      {(t.attachmentsCount ?? 0) > 0 && (
                        <span className="flex items-center gap-1">
                          <Paperclip className="w-3.5 h-3.5" />
                          {t.attachmentsCount} anexos
                        </span>
                      )}
                    </p>
                  </div>
                  <span
                    className={clsx(
                      'text-xs font-medium px-2 py-1 rounded',
                      t.status === 'concluida' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-japhub-gray-medium'
                    )}
                  >
                    {TASK_STATUS_OPTIONS.find((o) => o.value === t.status)?.label ?? t.status}
                  </span>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-md border border-gray-200 p-6">
        <h3 className="text-sm font-semibold text-japhub-gray-medium mb-4">Detalhe da tarefa</h3>
        {selectedTask ? (
          <>
            <div className="space-y-3 mb-4">
              <div>
                <label className="block text-xs font-medium text-japhub-gray-medium mb-1">Status</label>
                <select
                  value={selectedTask.status}
                  onChange={(e) =>
                    updateTask(projectId, selectedTask.id, { status: e.target.value as TaskStatus })
                  }
                  className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 text-japhub-text"
                >
                  {TASK_STATUS_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-japhub-gray-medium mb-1">Responsável</label>
                <select
                  value={selectedTask.responsibleId ?? ''}
                  onChange={(e) => {
                    const id = e.target.value;
                    const member = project?.members.find((m) => m.id === id);
                    updateTask(projectId, selectedTask.id, {
                      responsibleId: id || undefined,
                      responsibleName: member?.name,
                    });
                  }}
                  className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 text-japhub-text"
                >
                  <option value="">Nenhum</option>
                  {project?.members.map((m) => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <p className="font-medium text-japhub-text mb-1">{selectedTask.title}</p>
            <p className="text-sm text-japhub-gray-medium mb-4">
              Responsável: {selectedTask.responsibleName ?? '–'} · Prazo: {formatDueDate(selectedTask.dueDate)}
            </p>
            <div className="prose prose-sm max-w-none text-japhub-gray-medium mb-4">
              <p>
                {selectedTask.description ?? 'Descrição em rich text: instruções, links, aprovação/rejeição. Checklist interno antes de avançar para Em Revisão.'}
              </p>
            </div>
            <div className="border-t border-gray-200 pt-4">
              <p className="text-xs font-medium text-japhub-gray-medium mb-2 flex items-center gap-1">
                <MessageSquare className="w-3.5 h-3.5" />
                Notas da tarefa
              </p>
              <textarea
                placeholder="Digite uma nota, mencione @nome ou cole uma imagem"
                className="w-full min-h-[80px] border border-gray-200 rounded-xl p-3 text-sm placeholder:text-gray-400"
                rows={3}
              />
              <button type="button" className="mt-2 px-4 py-2 rounded-xl bg-japhub-gray-dark text-white text-sm font-medium">
                Enviar
              </button>
            </div>
          </>
        ) : (
          <p className="text-sm text-japhub-gray-medium">Selecione uma tarefa na lista.</p>
        )}
      </div>
    </div>
  );
};
