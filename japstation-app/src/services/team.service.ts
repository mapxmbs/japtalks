import { japApi } from './api';

export interface TeamMember {
  id: string;
  name: string;
  email: string | null;
  activeTasks: number;
  projectCount: number;
  role: string;
  especialidadePrincipal: string;
  especialidadesSecundarias: string[];
}

export interface TeamListResponse {
  success: boolean;
  data: TeamMember[];
}

export interface WorkloadItem {
  userId: string;
  name: string;
  capacidadeHorasSemana: number;
  alocadoHoras: number;
  disponivelHoras: number;
  percentual: number;
  status: string;
}

export interface WorkloadResponse {
  success: boolean;
  data: WorkloadItem[];
  period: string;
}

export interface MemberTaskItem {
  id: string;
  titulo: string;
  status: string;
  prazo: string | null;
  projetoId: string;
  projeto?: { id: string; nome: string };
  milestone?: { id: string; nome: string } | null;
}

export const teamService = {
  listar: () => japApi.get<TeamListResponse>('/team'),

  workload: (period?: 'week' | '2weeks' | 'month') =>
    japApi.get<WorkloadResponse>('/team/workload', { params: period ? { period } : {} }),

  getMemberTasks: (userId: string) =>
    japApi.get<{ success: boolean; data: MemberTaskItem[] }>(`/team/${userId}/tasks`),
};
