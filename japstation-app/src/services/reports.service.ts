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

/** Dados fictícios do dashboard executivo (próximas entregas, indicadores) quando a API não está disponível */
export function getMockExecutiveData(): ExecutiveData {
  return {
    projetosAtivos: 5,
    progressPercent: 58,
    projetosNoPrazo: 4,
    projetosAtrasados: 1,
    tarefasEntreguesNoMes: 42,
    totalTasks: 78,
    completedTasks: 45,
    projects: [
      { id: 'mock-p1', nome: 'Portal do Cliente', codigoInterno: 'PRJ-001', status: 'DESENVOLVIMENTO', saude: 'NO_TRILHO', dataTerminoPlanejada: null, prazoHard: null, progress: 60, diasRestantes: 45, pm: { id: 'pm1', name: 'Maria Silva' }, _count: { tarefas: 20, milestones: 3 } },
      { id: 'mock-p2', nome: 'App Mobile V2', codigoInterno: 'PRJ-002', status: 'DESENVOLVIMENTO', saude: 'ATENCAO', dataTerminoPlanejada: null, prazoHard: null, progress: 36, diasRestantes: 30, pm: { id: 'pm2', name: 'João Santos' }, _count: { tarefas: 14, milestones: 2 } },
      { id: 'mock-p3', nome: 'API de Pagamentos', codigoInterno: 'PRJ-003', status: 'DESENVOLVIMENTO', saude: 'EM_RISCO', dataTerminoPlanejada: null, prazoHard: null, progress: 35, diasRestantes: -2, pm: { id: 'pm3', name: 'Administrador JAPHub' }, _count: { tarefas: 12, milestones: 2 } },
      { id: 'mock-p4', nome: 'Integração ERP', codigoInterno: 'PRJ-004', status: 'PLANEJAMENTO_TECNICO', saude: 'NO_TRILHO', dataTerminoPlanejada: null, prazoHard: null, progress: 0, diasRestantes: 60, pm: { id: 'pm4', name: 'Ana Costa' }, _count: { tarefas: 8, milestones: 1 } },
      { id: 'mock-p6', nome: 'API de Relatórios', codigoInterno: 'PRJ-006', status: 'BACKLOG_IDEIAS', saude: 'NO_TRILHO', dataTerminoPlanejada: null, prazoHard: null, progress: 0, diasRestantes: 90, pm: { id: 'pm6', name: 'Carla Mendes' }, _count: { tarefas: 6, milestones: 0 } },
    ],
  };
}

export function getMockTeamPerfData(): TeamPerfItem[] {
  return [
    { userId: 'u1', name: 'Administrador JAPHub', concluidas: 12, noPrazo: 10, comAtraso: 2, pontualidade: 83, horasEst: 80, horasReais: 85 },
    { userId: 'u2', name: 'Maria Silva', concluidas: 8, noPrazo: 8, comAtraso: 0, pontualidade: 100, horasEst: 40, horasReais: 38 },
    { userId: 'u3', name: 'João Santos', concluidas: 15, noPrazo: 12, comAtraso: 3, pontualidade: 80, horasEst: 120, horasReais: 125 },
    { userId: 'u4', name: 'Ana Costa', concluidas: 6, noPrazo: 6, comAtraso: 0, pontualidade: 100, horasEst: 30, horasReais: 28 },
    { userId: 'u5', name: 'Pedro Lima', concluidas: 10, noPrazo: 7, comAtraso: 3, pontualidade: 70, horasEst: 60, horasReais: 65 },
  ];
}

/** Relatório fictício por projeto quando a API não está disponível */
export function getMockProjectReport(projectId: string): ProjectReportData {
  const names: Record<string, string> = {
    'mock-p1': 'Portal do Cliente',
    'mock-p2': 'App Mobile V2',
    'mock-p3': 'API de Pagamentos',
    'mock-p4': 'Integração ERP',
    'mock-p5': 'Dashboard Executivo',
    'mock-p6': 'API de Relatórios',
  };
  const codigos: Record<string, string> = {
    'mock-p1': 'PRJ-001',
    'mock-p2': 'PRJ-002',
    'mock-p3': 'PRJ-003',
    'mock-p4': 'PRJ-004',
    'mock-p5': 'PRJ-005',
    'mock-p6': 'PRJ-006',
  };
  return {
    id: projectId,
    nome: names[projectId] ?? 'Projeto',
    codigoInterno: codigos[projectId] ?? 'PRJ',
    pm: { name: 'Administrador JAPHub' },
    milestones: [
      { id: 'm1', nome: 'Backend v1', ordem: 1, dataFim: null, status: 'EM_ANDAMENTO', tarefas: [
        { id: 't1', titulo: 'Implementar endpoints', status: 'EM_ANDAMENTO', responsavel: { name: 'Você' }, milestone: { nome: 'Backend v1' } },
        { id: 't2', titulo: 'Testes unitários', status: 'NAO_INICIADA', responsavel: { name: null }, milestone: { nome: 'Backend v1' } },
      ]},
      { id: 'm2', nome: 'Integração', ordem: 2, dataFim: null, status: 'NAO_INICIADO', tarefas: [] },
    ],
    tarefas: [
      { id: 't1', titulo: 'Implementar endpoints', status: 'EM_ANDAMENTO', responsavel: { name: 'Você' }, milestone: { nome: 'Backend v1' } },
      { id: 't2', titulo: 'Testes unitários', status: 'NAO_INICIADA', responsavel: { name: null }, milestone: { nome: 'Backend v1' } },
      { id: 't3', titulo: 'Documentar API', status: 'CONCLUIDA', responsavel: { name: 'Maria Silva' }, milestone: null },
    ],
  };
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
