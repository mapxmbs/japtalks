import React, { useState } from 'react';
import { List, LayoutGrid, GanttChart, ChevronDown, ChevronUp, CheckSquare, Plus } from 'lucide-react';
import clsx from 'clsx';
import { useProjects } from '@/context/ProjectsContext';
import type { TaskStatus, TaskPriority } from '@/types/project';

const STATUS_OPTIONS: { value: TaskStatus; label: string }[] = [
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

interface PlanTabProps {
  projectId: string;
}

export const PlanTab: React.FC<PlanTabProps> = ({ projectId }) => {
  const { getMilestones, getTasks, addMilestone, addTask, getProject } = useProjects();
  const project = getProject(projectId);
  const milestones = getMilestones(projectId);
  const allTasks = getTasks(projectId);
  const [view, setView] = useState<'lista' | 'board' | 'gantt'>('lista');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [showNewMilestone, setShowNewMilestone] = useState(false);
  const [newMilestoneName, setNewMilestoneName] = useState('');
  const [showNewTask, setShowNewTask] = useState(false);
  const [newTaskMarcoId, setNewTaskMarcoId] = useState('');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskResponsibleId, setNewTaskResponsibleId] = useState('');
  const [newTaskDueDate, setNewTaskDueDate] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<TaskPriority>('media');

  const toggle = (id: string) => setExpanded((e) => ({ ...e, [id]: !e[id] }));

  const tasksByMilestone = React.useMemo(() => {
    const map: Record<string, typeof allTasks> = {};
    milestones.forEach((ms) => {
      map[ms.id] = allTasks.filter((t) => t.milestoneId === ms.id);
    });
    return map;
  }, [milestones, allTasks]);

  const handleAddMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMilestoneName.trim()) return;
    const order = milestones.length + 1;
    addMilestone(projectId, newMilestoneName.trim(), order);
    setNewMilestoneName('');
    setShowNewMilestone(false);
  };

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
    setNewTaskMarcoId('');
    setShowNewTask(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'lista', label: 'Lista', icon: List },
            { id: 'board', label: 'Board', icon: LayoutGrid },
            { id: 'gantt', label: 'Gantt', icon: GanttChart },
          ].map((v) => {
            const Icon = v.icon;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => setView(v.id as 'lista' | 'board' | 'gantt')}
                className={clsx(
                  'inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border transition-colors',
                  view === v.id
                    ? 'bg-japhub-gray-dark text-white border-japhub-gray-dark'
                    : 'bg-white text-japhub-text border-gray-200 hover:border-japhub-gray-medium'
                )}
              >
                <Icon className="w-4 h-4" />
                {v.label}
              </button>
            );
          })}
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setShowNewMilestone(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 bg-white text-japhub-text text-sm font-medium hover:bg-gray-50"
          >
            <Plus className="w-4 h-4" />
            Novo marco
          </button>
          <button
            type="button"
            onClick={() => {
              setShowNewTask(true);
              if (milestones.length && !newTaskMarcoId) setNewTaskMarcoId(milestones[0].id);
            }}
            disabled={milestones.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-japhub-gray-dark text-white text-sm font-medium hover:bg-japhub-black disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            Nova tarefa
          </button>
        </div>
      </div>

      {showNewMilestone && (
        <form
          onSubmit={handleAddMilestone}
          className="bg-white rounded-2xl shadow-md border border-gray-200 p-4 flex flex-wrap items-end gap-3"
        >
          <div className="flex-1 min-w-[200px]">
            <label className="block text-sm font-medium text-japhub-text mb-1">Nome do marco</label>
            <input
              type="text"
              value={newMilestoneName}
              onChange={(e) => setNewMilestoneName(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-4 py-2 text-japhub-text"
              placeholder="Ex: Inicialização"
              autoFocus
            />
          </div>
          <button type="submit" className="px-4 py-2 rounded-xl bg-japhub-gray-dark text-white text-sm font-medium">
            Criar marco
          </button>
          <button
            type="button"
            onClick={() => { setShowNewMilestone(false); setNewMilestoneName(''); }}
            className="px-4 py-2 rounded-xl border border-gray-200 text-japhub-text text-sm"
          >
            Cancelar
          </button>
        </form>
      )}

      {showNewTask && (
        <form
          onSubmit={handleAddTask}
          className="bg-white rounded-2xl shadow-md border border-gray-200 p-6 space-y-4"
        >
          <h3 className="text-sm font-semibold text-japhub-text">Nova tarefa</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-japhub-text mb-1">Título *</label>
              <input
                type="text"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-4 py-2 text-japhub-text"
                placeholder="O que precisa ser feito?"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-japhub-text mb-1">Marco</label>
              <select
                value={newTaskMarcoId}
                onChange={(e) => setNewTaskMarcoId(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-4 py-2 text-japhub-text"
              >
                <option value="">Selecione o marco</option>
                {milestones.map((ms) => (
                  <option key={ms.id} value={ms.id}>{ms.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-japhub-text mb-1">Responsável</label>
              <select
                value={newTaskResponsibleId}
                onChange={(e) => setNewTaskResponsibleId(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-4 py-2 text-japhub-text"
              >
                <option value="">Nenhum</option>
                {project?.members.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-japhub-text mb-1">Prazo</label>
              <input
                type="date"
                value={newTaskDueDate}
                onChange={(e) => setNewTaskDueDate(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-4 py-2 text-japhub-text"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-japhub-text mb-1">Prioridade</label>
              <select
                value={newTaskPriority}
                onChange={(e) => setNewTaskPriority(e.target.value as TaskPriority)}
                className="w-full border border-gray-200 rounded-xl px-4 py-2 text-japhub-text"
              >
                {PRIORITY_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex gap-2">
            <button type="submit" className="px-4 py-2 rounded-xl bg-japhub-gray-dark text-white text-sm font-medium">
              Criar tarefa
            </button>
            <button
              type="button"
              onClick={() => { setShowNewTask(false); setNewTaskTitle(''); setNewTaskMarcoId(''); }}
              className="px-4 py-2 rounded-xl border border-gray-200 text-japhub-text text-sm"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {view === 'lista' && (
        <div className="bg-white rounded-2xl shadow-md border border-gray-200 overflow-hidden">
          {milestones.length === 0 ? (
            <div className="px-6 py-8 text-center text-japhub-gray-medium">
              Nenhum marco ainda. Use &quot;Novo marco&quot; para criar o primeiro.
            </div>
          ) : (
            milestones.map((ms) => {
              const tasks = tasksByMilestone[ms.id] ?? [];
              const isExp = expanded[ms.id] ?? true;
              return (
                <div key={ms.id} className="border-b border-gray-200 last:border-b-0">
                  <button
                    type="button"
                    onClick={() => toggle(ms.id)}
                    className="w-full flex items-center justify-between px-6 py-4 text-left hover:bg-gray-50"
                  >
                    <div className="flex items-center gap-3">
                      {isExp ? (
                        <ChevronDown className="w-5 h-5 text-japhub-gray-medium" />
                      ) : (
                        <ChevronUp className="w-5 h-5 text-japhub-gray-medium" />
                      )}
                      <span className="font-medium text-japhub-text">
                        Marco {ms.order}: {ms.name}
                      </span>
                      <span className="text-sm text-japhub-gray-medium">
                        {ms.completedTasks}/{ms.totalTasks} concluídas
                      </span>
                    </div>
                    {(ms.startDate || ms.endDate) && (
                      <span className="text-sm text-japhub-gray-medium">
                        {ms.startDate ?? '–'} – {ms.endDate ?? '–'}
                      </span>
                    )}
                  </button>
                  {isExp && (
                    <div className="px-6 pb-4 pl-14">
                      {tasks.length > 0 ? (
                        <ul className="space-y-2">
                          {tasks.map((t) => (
                            <li
                              key={t.id}
                              className="flex items-center gap-2 text-sm text-japhub-text"
                            >
                              <CheckSquare
                                className={clsx(
                                  'w-4 h-4 flex-shrink-0',
                                  t.status === 'concluida' ? 'text-green-600' : 'text-gray-400'
                                )}
                              />
                              {t.title}
                              {t.responsibleName && (
                                <span className="text-japhub-gray-medium">· {t.responsibleName}</span>
                              )}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-japhub-gray-medium">Nenhuma tarefa neste marco.</p>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {view === 'board' && (
        <div className="bg-white rounded-2xl shadow-md border border-gray-200 p-8 text-center text-japhub-gray-medium">
          Visualização em board (Kanban) por status — em construção.
        </div>
      )}

      {view === 'gantt' && (
        <div className="bg-white rounded-2xl shadow-md border border-gray-200 p-8 text-center text-japhub-gray-medium">
          Visualização Gantt — em construção.
        </div>
      )}
    </div>
  );
};
