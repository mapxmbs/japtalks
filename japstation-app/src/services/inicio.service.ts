import { japApi } from './api';

export interface DashboardCards {
  projetosAtivos: number;
  projetosAtrasados: number;
  tarefasAbertas: number;
  prazosVencidos: number;
  tarefasBloqueadas: number;
  membrosSobrecarregados: number;
  marcosProximos: number;
  projetosQueParticipo?: number;
}

export interface DashboardProjectRisco {
  id: string;
  nome: string;
  codigoInterno: string;
  status: string;
  saude: string;
  dataTerminoPlanejada: string | null;
  prazoHard: string | null;
  progress: number;
  totalTarefas: number;
  motivoRisco: string;
  pm?: { id: string; name: string | null; email: string | null };
}

export interface DashboardActivityItem {
  id: string;
  autorId: string;
  tipoAcao: string;
  refTipo: string;
  refId: string;
  projetoId: string | null;
  criadoEm: string;
  valorAnterior?: Record<string, unknown> | null;
  valorNovo?: Record<string, unknown> | null;
  autor?: { id: string; name: string | null; email: string | null };
}

export interface DashboardMarco {
  id: string;
  nome: string;
  projetoId: string;
  ordem: number;
  dataFim: string | null;
  status: string;
  progress: number;
  totalTarefas: number;
  projeto?: { id: string; nome: string; codigoInterno: string };
}

export interface DashboardData {
  cards: DashboardCards;
  projetosEmRisco: DashboardProjectRisco[];
  feedAtividade: DashboardActivityItem[];
  proximosMarcos: DashboardMarco[];
}

export const inicioService = {
  getDashboard: () =>
    japApi.get<{ success: boolean; data: DashboardData }>('/dashboard'),
};
