import { japApi } from './api';
import type { JapTask } from '@/types/japstation';

export interface CreateTaskPayload {
  projetoId: string;
  titulo: string;
  descricao?: string | null;
  milestoneId?: string | null;
  responsavelId?: string | null;
  revisadoPorId?: string | null;
  status?: string;
  prioridade?: string;
  prazo?: string | null;
  dataInicio?: string | null;
  estimativaHoras?: number | null;
  tags?: string[];
  checklist?: unknown;
}

export interface JapComment {
  id: string;
  conteudo: string;
  autorId: string;
  criadoEm: string;
  autor?: { id: string; name: string | null };
}

export interface TaskFull extends JapTask {
  dependencias?: { dependeDeId: string; dependeDe: { id: string; titulo: string } }[];
  comentarios?: JapComment[];
  colaboradores?: { userId: string; user: { id: string; name: string | null } }[];
}

export const tasksService = {
  criar: (data: CreateTaskPayload) =>
    japApi.post<{ success: boolean; data: JapTask }>('/tasks', data),

  buscarPorId: (id: string) =>
    japApi.get<{ success: boolean; data: TaskFull }>(`/tasks/${id}`),

  atualizar: (id: string, data: Partial<CreateTaskPayload> & { checklist?: unknown }) =>
    japApi.patch<{ success: boolean; data: JapTask }>(`/tasks/${id}`, data),

  atualizarStatus: (id: string, status: string) =>
    japApi.patch<{ success: boolean; data: JapTask }>(`/tasks/${id}/status`, { status }),

  addComment: (id: string, conteudo: string) =>
    japApi.post<{ success: boolean; data: JapComment }>(`/tasks/${id}/comments`, { conteudo }),

  timerStart: (id: string) =>
    japApi.post<{ success: boolean; data: { taskId: string; startedAt: string } }>(`/tasks/${id}/timer/start`),

  timerStop: (id: string) =>
    japApi.post<{ success: boolean; data: unknown }>(`/tasks/${id}/timer/stop`),

  addDependency: (id: string, dependeDeId: string) =>
    japApi.post<{ success: boolean; data: TaskFull }>(`/tasks/${id}/dependencies`, { dependeDeId }),

  removeDependency: (id: string, dependeDeId: string) =>
    japApi.delete<{ success: boolean }>(`/tasks/${id}/dependencies/${dependeDeId}`),
};
