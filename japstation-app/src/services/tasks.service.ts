import { japApi } from './api';
import type { JapTask, JapTaskCollaborator } from '@/types/japstation';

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
}

export interface TaskListItem {
  id: string;
  titulo: string;
  descricao: string | null;
  status: string;
  prioridade: string;
  prazo: string | null;
  dataInicio: string | null;
  criadoEm: string;
  tags: string[];
  projetoId: string;
  responsavelId: string | null;
  milestoneId: string | null;
  projeto?: { id: string; nome: string; codigoInterno: string; projetoPaiId: string | null; projetoPai?: { id: string; nome: string } | null };
  milestone?: { id: string; nome: string; ordem: number } | null;
  responsavel?: { id: string; name: string | null; email: string | null } | null;
  subtarefas?: { id: string }[];
  colaboradores?: JapTaskCollaborator[];
}

export interface TaskListParams {
  status?: string;
  prioridade?: string;
  search?: string;
  responsavel?: 'me';
  projetoId?: string;
}

export const tasksService = {
  listar: (params?: TaskListParams) =>
    japApi.get<{ success: boolean; data: TaskListItem[] }>('/tasks', { params }),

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

  adicionarColaborador: async (taskId: string, userId: string) => {
    const { data: envelope } = await japApi.post<{
      success: boolean;
      message?: string;
      data: { userId: string; user?: { id: string; name: string | null; picture: string | null } };
    }>(`/tasks/${encodeURIComponent(taskId)}/collaborators`, { userId });
    if (!envelope?.success || !envelope.data) {
      throw new Error(envelope?.message ?? 'Falha ao adicionar colaborador');
    }
    return envelope.data;
  },

  removerColaborador: (taskId: string, userId: string) =>
    japApi.delete<{ success: boolean; message?: string }>(
      `/tasks/${encodeURIComponent(taskId)}/collaborators/${encodeURIComponent(userId)}`
    ),

  deletar: (id: string) =>
    japApi.delete<{ success: boolean; message: string }>(`/tasks/${id}`),
};
