import { japApi } from './api';

export interface DashboardCards {
  projetosAtivos: number;
  projetosAtrasados: number;
  tarefasAbertas: number;
  prazosVencidos: number;
  membrosSobrecarregados: number;
  marcosProximos: number;
  /** Número de projetos em que o usuário é membro ou PM */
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
