import { japApi } from './api';

export interface ExecutiveProject {
  id: string;
  nome: string;
  codigoInterno: string;
  status: string;
  saude: string;
  dataTerminoPlanejada: string | null;
  prazoHard: string | null;
  progress?: number;
  diasRestantes?: number | null;
  pm?: { id: string; name: string | null };
  _count?: { tarefas: number; milestones: number };
}

export interface ExecutiveData {
  projetosAtivos: number;
  progressPercent: number;
  projetosNoPrazo: number;
  projetosAtrasados: number;
  tarefasEntreguesNoMes: number;
  projects: ExecutiveProject[];
  totalTasks: number;
  completedTasks: number;
}

export interface ProjectReportTask {
  id: string;
  titulo: string;
  status: string;
  responsavel?: { name: string | null };
  milestone?: { nome: string } | null;
}

export interface ProjectReportMilestone {
  id: string;
  nome: string;
  ordem: number;
  dataFim: string | null;
  status: string;
  tarefas: ProjectReportTask[];
}

export interface ProjectReportData {
  id: string;
  nome: string;
  codigoInterno: string;
  pm?: { name: string | null };
  milestones: ProjectReportMilestone[];
  tarefas: ProjectReportTask[];
}

export interface TeamPerfItem {
  userId: string;
  name: string;
  concluidas: number;
  noPrazo: number;
  comAtraso: number;
  pontualidade: number;
  horasEst: number;
  horasReais: number;
}

export const reportsService = {
  executive: () =>
    japApi.get<{ success: boolean; data: ExecutiveData }>('/reports/executive'),

  project: (id: string) =>
    japApi.get<{ success: boolean; data: ProjectReportData }>(`/reports/project/${id}`),

  team: (period?: 'week' | 'month' | '3months') =>
    japApi.get<{ success: boolean; data: TeamPerfItem[]; period: string }>('/reports/team', {
      params: period ? { period } : undefined,
    }),

  shareLink: (tipo: string, refId?: string, expiresInDays?: number) =>
    japApi.post<{
      success: boolean;
      data: { token: string; url: string; expiresAt: string };
    }>('/reports/share-link', { tipo, refId, expiresInDays }),
};
