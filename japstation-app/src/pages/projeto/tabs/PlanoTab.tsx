import React, { useState } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Lock, ChevronDown, ChevronRight, Plus, Link2 } from 'lucide-react';
import clsx from 'clsx';
import type { JapProject, JapMilestone, JapTask } from '@/types/japstation';
import { milestonesService } from '@/services/milestones.service';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { ModalTarefa } from '@/components/tarefas/ModalTarefa';
import { ModalNovoMilestone } from '@/components/projeto/ModalNovoMilestone';
import toast from 'react-hot-toast';
import { DesignTokens } from '@/constants/designTokens';

const MILESTONE_STATUS_LABELS: Record<string, string> = {
  BLOQUEADO: 'Bloqueado',
  NAO_INICIADO: 'Não iniciado',
  EM_ANDAMENTO: 'Em andamento',
  CONCLUIDO: 'Concluído',
};

const TASK_STATUS_VARIANT: Record<string, 'default' | 'success' | 'warning' | 'danger' | 'neutral'> = {
  NAO_INICIADA: 'neutral',
  EM_ANDAMENTO: 'default',
  EM_REVISAO: 'warning',
  BLOQUEADA: 'danger',
  CONCLUIDA: 'success',
  CANCELADA: 'neutral',
};

const PRIORITY_COLOR: Record<string, string> = {
  BAIXA: 'text-zinc-500',
  MEDIA: 'text-amber-600',
  ALTA: 'text-orange-600',
  CRITICA: 'text-red-600',
};

interface PlanoTabProps {
  project: JapProject;
  onRefresh: () => void;
}

function SortableMilestoneCard({
  milestone,
  project,
  isLocked,
  previousName,
  onToggle,
  isOpen,
  onTaskClick,
  onAddTask,
  index,
}: {
  milestone: JapMilestone;
  project: JapProject;
  isLocked: boolean;
  previousName?: string;
  onToggle: () => void;
  isOpen: boolean;
  onTaskClick: (task: JapTask) => void;
  onAddTask: (milestoneId: string) => void;
index: number;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: milestone.id,
    disabled: milestone.status === 'CONCLUIDO',
  });
  const style = transform ? { transform: CSS.Transform.toString(transform), transition } : undefined;
  const tarefas = (project.tarefas ?? []).filter((t) => t.milestoneId === milestone.id);
  const total = tarefas.length;
  const done = tarefas.filter((t) => t.status === 'CONCLUIDA').length;
  const pct = total ? Math.round((done / total) * 100) : 0;

  return (
    <div ref={setNodeRef} style={style} className={clsx(isDragging && 'opacity-50')}>
      <div
        className={clsx(
          'rounded-xl border bg-white overflow-hidden',
          isLocked ? 'border-zinc-200 bg-zinc-50/50' : 'border-zinc-200'
        )}
        title={isLocked ? `Aguardando conclusão de: ${previousName ?? 'marco anterior'}` : undefined}
      >
        <div className="flex items-center gap-2 p-4">
          {milestone.status !== 'CONCLUIDO' && (
            <div className="cursor-grab touch-none" {...attributes} {...listeners}>
              <span className="inline-block h-5 w-5 rounded border border-zinc-300 bg-zinc-100 text-zinc-500 text-xs flex items-center justify-center">⋮⋮</span>
            </div>
          )}
          <button type="button" onClick={onToggle} className="p-1 rounded hover:bg-zinc-100 text-zinc-600">
            {isOpen ? <ChevronDown className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
          </button>
          {isLocked && <Lock className="h-5 w-5 text-zinc-400 flex-shrink-0" />}
          <div className="flex-1 min-w-0">
            <span className="font-medium text-zinc-900">{milestone.ordem}. {milestone.nome}</span>
            <div className="flex items-center gap-3 mt-1">
              <div className="w-24">
                <ProgressBar value={pct} max={100} className="text-xs" />
              </div>
              <span className="text-xs text-zinc-500">
                {milestone.dataInicio ? new Date(milestone.dataInicio).toLocaleDateString('pt-BR') : '—'} – {milestone.dataFim ? new Date(milestone.dataFim).toLocaleDateString('pt-BR') : '—'}
              </span>
              <Badge variant="neutral">{MILESTONE_STATUS_LABELS[milestone.status] ?? milestone.status}</Badge>
            </div>
          </div>
        </div>
        {isOpen && (
          <div className="border-t border-zinc-100 px-4 pb-4">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-zinc-500 border-b border-zinc-100">
                  <th className="py-2 font-medium">Tarefa</th>
                  <th className="py-2 font-medium">Responsável</th>
                  <th className="py-2 font-medium">Status</th>
                  <th className="py-2 font-medium">Prioridade</th>
                  <th className="py-2 font-medium">Prazo</th>
                  <th className="py-2 w-8" />
                </tr>
              </thead>
              <tbody>
                {tarefas.map((t) => (
                  <tr
                    key={t.id}
                    onClick={() => onTaskClick(t)}
                    className="border-b border-zinc-50 hover:bg-zinc-50/50 cursor-pointer"
                  >
                    <td className="py-2 font-medium text-zinc-900">{t.titulo}</td>
                    <td className="py-2">
                      <Avatar size="sm" initials={t.responsavel?.name?.slice(0, 2).toUpperCase() ?? '—'} />
                    </td>
                    <td className="py-2">
                      <Badge variant={TASK_STATUS_VARIANT[t.status] ?? 'neutral'}>{t.status}</Badge>
                    </td>
                    <td className={clsx('py-2', PRIORITY_COLOR[t.prioridade] ?? 'text-zinc-600')}>{t.prioridade}</td>
                    <td className="py-2 text-zinc-600">{t.prazo ? new Date(t.prazo).toLocaleDateString('pt-BR') : '—'}</td>
                    <td className="py-2">{(t as JapTask & { dependencias?: unknown[] }).dependencias?.length ? <Link2 className="h-4 w-4 text-zinc-400" /> : null}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button
              type="button"
              onClick={() => onAddTask(milestone.id)}
              className="mt-2 inline-flex items-center gap-1 text-sm text-zinc-600 hover:text-zinc-900"
            >
              <Plus className="h-4 w-4" /> Tarefa
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function PlanoTab({ project, onRefresh }: PlanoTabProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [modalTaskId, setModalTaskId] = useState<string | undefined>(undefined);
  const [modalMilestoneId, setModalMilestoneId] = useState<string | undefined>(undefined);
  const [showNovoMilestone, setShowNovoMilestone] = useState(false);
  const [milestones, setMilestones] = useState<JapMilestone[]>(() => project.milestones ?? []);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = milestones.findIndex((m) => m.id === active.id);
    const newIndex = milestones.findIndex((m) => m.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    const reordered = arrayMove(milestones, oldIndex, newIndex);
    const moved = reordered[newIndex] as JapMilestone;
    milestonesService.reordenar(moved.id, newIndex + 1).then(() => {
      setMilestones(reordered.map((m, i) => ({ ...m, ordem: i + 1 })));
      toast.success('Ordem atualizada.');
    }).catch(() => toast.error('Erro ao reordenar.'));
  };

  const handleTaskClick = (task: JapTask) => setModalTaskId(task.id);
  const handleAddTask = (milestoneId: string) => {
    setModalTaskId(undefined);
    setModalMilestoneId(milestoneId);
  };
  const handleMilestoneCreated = () => {
    setShowNovoMilestone(false);
    onRefresh();
  };

  React.useEffect(() => {
    setMilestones(project.milestones ?? []);
  }, [project.milestones]);

  return (
    <div className="space-y-4">
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={milestones.map((m) => m.id)} strategy={verticalListSortingStrategy}>
          {milestones.map((m, i) => {
            const prev = milestones[i - 1];
            const isLocked = m.status === 'BLOQUEADO' && prev != null && prev.status !== 'CONCLUIDO';
            return (
              <SortableMilestoneCard
                key={m.id}
                milestone={m}
                project={project}
                isLocked={isLocked}
                previousName={prev?.nome}
                onToggle={() => setExpandedId((id) => (id === m.id ? null : m.id))}
                isOpen={expandedId === m.id}
                onTaskClick={handleTaskClick}
                onAddTask={handleAddTask}
                index={i}
              />
            );
          })}
        </SortableContext>
      </DndContext>
      <button
        type="button"
        onClick={() => setShowNovoMilestone(true)}
        className={clsx('inline-flex items-center gap-2', DesignTokens.border.radiusSmall, 'border-0 bg-zinc-100', 'px-4 py-2 shadow-sm', DesignTokens.typography.bodySmall, 'font-medium', DesignTokens.text.secondary, 'hover:bg-zinc-200/80', DesignTokens.animation.transition)}
      >
        <Plus className="h-4 w-4" /> Milestone
      </button>

      {(modalTaskId !== undefined || modalMilestoneId !== undefined) && (
        <ModalTarefa
          taskId={modalTaskId}
          projetoId={project.id}
          milestoneId={modalMilestoneId ?? null}
          members={project.membros ?? []}
          milestones={project.milestones ?? []}
          projectTasks={project.tarefas ?? []}
          onClose={() => { setModalTaskId(undefined); setModalMilestoneId(undefined); }}
          onSave={onRefresh}
        />
      )}
      {showNovoMilestone && (
        <ModalNovoMilestone
          projectId={project.id}
          nextOrder={(project.milestones?.length ?? 0) + 1}
          onClose={() => setShowNovoMilestone(false)}
          onCreated={handleMilestoneCreated}
        />
      )}
    </div>
  );
}
