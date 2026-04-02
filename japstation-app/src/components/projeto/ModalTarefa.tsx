import React, { useState, useRef } from 'react';
import { X } from 'lucide-react';
import toast from 'react-hot-toast';
import { Modal } from '@/components/ui/Modal';
import { tasksService } from '@/services/tasks.service';
import type { JapTask } from '@/types/japstation';
import type { JapProjectMember } from '@/types/japstation';
import { Badge } from '@/components/ui/Badge';
import { formatDateBR } from '@/utils/formatDate';

interface ModalTarefaProps {
  task: JapTask | Partial<JapTask> & { projetoId: string };
  projectId: string;
  members: JapProjectMember[];
  onClose: () => void;
  onSaved: () => void;
}

const STATUS_LABELS: Record<string, string> = {
  NAO_INICIADA: 'Não iniciada',
  EM_ANDAMENTO: 'Em andamento',
  EM_REVISAO: 'Em revisão',
  BLOQUEADA: 'Bloqueada',
  CONCLUIDA: 'Concluída',
  CANCELADA: 'Cancelada',
};

export function ModalTarefa({ task, projectId, members, onClose, onSaved }: ModalTarefaProps) {
  const isNew = !task.id;
  const [titulo, setTitulo] = useState(task.titulo ?? '');
  const [responsavelId, setResponsavelId] = useState(task.responsavelId ?? '');
  const [loading, setLoading] = useState(false);
  const submitLockRef = useRef(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitLockRef.current) return;
    const t = titulo.trim();
    if (!t) {
      toast.error('Título é obrigatório.');
      return;
    }
    submitLockRef.current = true;
    setLoading(true);
    if (isNew) {
      tasksService.criar({ projetoId: projectId, titulo: t, milestoneId: task.milestoneId ?? null, responsavelId: responsavelId || undefined }).then(() => {
        toast.success('Tarefa criada.');
        onSaved();
      }).catch(() => {
        toast.error('Erro ao criar tarefa.');
      }).finally(() => {
        submitLockRef.current = false;
        setLoading(false);
      });
    } else {
      tasksService.atualizar(task.id!, { titulo: t, responsavelId: responsavelId || undefined }).then(() => {
        toast.success('Tarefa atualizada.');
        onSaved();
      }).catch(() => {
        toast.error('Erro ao atualizar tarefa.');
      }).finally(() => {
        submitLockRef.current = false;
        setLoading(false);
      });
    }
  };

  return (
    <Modal open onClose={onClose}>
      <div className="flex items-center justify-between border-b border-zinc-200 pb-4 mb-4">
        <h2 className="text-lg font-semibold text-zinc-900">{isNew ? 'Nova tarefa' : 'Tarefa'}</h2>
        <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-zinc-100 text-zinc-500">
          <X className="w-5 h-5" />
        </button>
      </div>
      {!isNew && (
        <div className="flex flex-wrap gap-2 mb-4">
          <Badge variant="neutral">{STATUS_LABELS[task.status ?? ''] ?? task.status}</Badge>
          {task.prazo && <span className="text-sm text-zinc-500">Prazo: {formatDateBR(task.prazo)}</span>}
        </div>
      )}
      <form onSubmit={handleSubmit}>
        <label className="block text-sm font-medium text-zinc-700 mb-1">Título *</label>
        <input
          type="text"
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
          className="w-full border border-zinc-300 rounded-lg px-3 py-2 text-zinc-900 mb-4"
          placeholder="Nome da tarefa"
        />
        <label className="block text-sm font-medium text-zinc-700 mb-1">Responsável</label>
        <select
          value={responsavelId}
          onChange={(e) => setResponsavelId(e.target.value)}
          className="w-full border border-zinc-300 rounded-lg px-3 py-2 text-zinc-900 mb-4"
        >
          <option value="">Nenhum</option>
          {members.map((m) => (
            <option key={m.userId} value={m.userId}>{m.user?.name ?? m.userId}</option>
          ))}
        </select>
        {!isNew && task.descricao && (
          <div className="mb-4">
            <label className="block text-sm font-medium text-zinc-700 mb-1">Descrição</label>
            <p className="text-sm text-zinc-600 whitespace-pre-wrap">{task.descricao}</p>
          </div>
        )}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-zinc-300 text-zinc-700 text-sm font-medium hover:bg-zinc-50">
            Cancelar
          </button>
          <button type="submit" disabled={loading} className="px-4 py-2 rounded-lg bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 disabled:opacity-50">
            {loading ? 'Salvando...' : isNew ? 'Criar' : 'Salvar'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
