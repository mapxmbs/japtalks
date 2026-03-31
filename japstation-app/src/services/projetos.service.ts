import { japApi } from './api';
import type { JapProject } from '@/types/japstation';

export type ProjectListFilter = 'todos' | 'macros' | 'meus' | 'favoritos' | 'arquivo';

export interface ListProjectsParams {
  filter?: ProjectListFilter;
  search?: string;
}

export interface ListProjectsResponse {
  success: boolean;
  data: (JapProject & {
    _count?: { tarefas: number; milestones: number };
    pm?: { id: string; name: string | null; email: string | null };
    favorito?: boolean;
    pinned?: boolean;
  })[];
}

export interface CreateProjectPayload {
  nome: string;
  descricaoCurta?: string | null;
  categoria?: string | null;
  tags?: string[];
  setores?: string[];
  complexidade?: string | null;
  ferramentas?: string[];
  stakeholders?: string[];
  orcamentoLancamento?: number | null;
  custoManutencao?: number | null;
  dataInicio?: string | null;
  dataTerminoPlanejada?: string | null;
  prazoHard?: string | null;
  pmId: string;
  membros?: string[];
  objetivo?: string | null;
  criteriosSucesso?: string[];
  riscos?: { descricao: string; nivel: string }[];
  corCard?: string | null;
  /** Criar como projeto macro (só admin/head na UI) */
  ehProjetoMacro?: boolean;
  projetoMacroId?: string | null;
  projetoPaiId?: string | null;
  repositoriosGithub?: { url: string; descricao?: string }[] | null;
  [key: string]: unknown;
}

export const projetosService = {
  listar: (params?: ListProjectsParams) =>
    japApi.get<ListProjectsResponse>('/projects', { params }),

  criar: (data: CreateProjectPayload) =>
    japApi.post<{ success: boolean; data: JapProject }>('/projects', data),

  buscarPorId: (id: string) =>
    japApi.get<{ success: boolean; data: JapProject }>(`/projects/${id}`),

  atualizar: (id: string, data: Partial<CreateProjectPayload>) =>
    japApi.patch<{ success: boolean; data: JapProject }>(`/projects/${id}`, data),

  arquivar: (id: string) =>
    japApi.post<{ success: boolean; message?: string }>(`/projects/${id}/archive`),

  setPrefs: (id: string, prefs: { favorito?: boolean; pinned?: boolean }) =>
    japApi.patch<{ success: boolean; data: { favorito: boolean; pinned: boolean } }>(`/projects/${id}/prefs`, prefs),

  getLogs: (id: string) =>
    japApi.get<{ success: boolean; data: JapActivityLogItem[] }>(`/projects/${id}/logs`),

  getMembers: (id: string) =>
    japApi.get<{
      success: boolean;
      data: {
        userId: string;
        role: string;
        atribuicao?: string | null;
        user: { id: string; name: string | null; email: string | null };
        activeTasks: number;
      }[];
    }>(`/projects/${id}/members`),

  addMember: (
    projectId: string,
    body: { userId: string; role?: string; atribuicao?: string | null }
  ) =>
    japApi.post<{ success: boolean; data: unknown }>(`/projects/${projectId}/members`, body),

  updateMember: (
    projectId: string,
    userId: string,
    body: { role?: string; atribuicao?: string | null }
  ) =>
    japApi.patch<{ success: boolean; data: unknown }>(`/projects/${projectId}/members/${userId}`, body),

  removeMember: (projectId: string, userId: string) =>
    japApi.delete<{ success: boolean; message?: string }>(`/projects/${projectId}/members/${userId}`),

  excluir: (id: string) =>
    japApi.delete<{ success: boolean; message?: string }>(`/projects/${id}`),
};

export interface JapActivityLogItem {
  id: string;
  autorId: string;
  tipoAcao: string;
  refTipo: string;
  refId: string;
  valorAnterior: Record<string, unknown> | null;
  valorNovo: Record<string, unknown> | null;
  projetoId: string | null;
  criadoEm: string;
  autor?: { id: string; name: string | null; email: string | null };
}
