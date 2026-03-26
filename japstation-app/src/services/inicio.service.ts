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

/** Dados fictícios quando a API não está disponível (evita "Rota não encontrada"). */
export function getMockDashboardData(): DashboardData {
  const now = Date.now();
  return {
    cards: {
      projetosAtivos: 5,
      projetosAtrasados: 1,
      tarefasAbertas: 24,
      prazosVencidos: 3,
      membrosSobrecarregados: 2,
      marcosProximos: 4,
      projetosQueParticipo: 4,
    },
    projetosEmRisco: [
      {
        id: 'mock-p1',
        nome: 'API de Pagamentos',
        codigoInterno: 'JAP-DEMO-02',
        status: 'EM_ANDAMENTO',
        saude: 'EM_RISCO',
        dataTerminoPlanejada: new Date(now - 86400000 * 2).toISOString(),
        prazoHard: new Date(now - 86400000 * 2).toISOString(),
        progress: 35,
        totalTarefas: 12,
        motivoRisco: 'Atrasado',
        pm: { id: 'u1', name: 'Administrador JAPHub', email: 'admin@japura.com.br' },
      },
    ],
    feedAtividade: [
      { id: 'a1', autorId: 'u1', tipoAcao: 'Criação', refTipo: 'project', refId: 'p1', projetoId: 'p1', criadoEm: new Date(now - 3600000).toISOString(), autor: { id: 'u1', name: 'Administrador JAPHub', email: 'admin@japura.com.br' } },
      { id: 'a2', autorId: 'u1', tipoAcao: 'Alteração de status', refTipo: 'task', refId: 't1', projetoId: 'p1', criadoEm: new Date(now - 1800000).toISOString(), autor: { id: 'u1', name: 'Administrador JAPHub', email: 'admin@japura.com.br' } },
      { id: 'a3', autorId: 'u1', tipoAcao: 'Atribuição', refTipo: 'task', refId: 't2', projetoId: 'p1', criadoEm: new Date(now - 600000).toISOString(), autor: { id: 'u1', name: 'Administrador JAPHub', email: 'admin@japura.com.br' } },
      { id: 'a4', autorId: 'u1', tipoAcao: 'Conclusão', refTipo: 'milestone', refId: 'm1', projetoId: 'p1', criadoEm: new Date(now - 900000).toISOString(), autor: { id: 'u1', name: 'Administrador JAPHub', email: 'admin@japura.com.br' } },
      { id: 'a5', autorId: 'u1', tipoAcao: 'Comentário', refTipo: 'task', refId: 't3', projetoId: 'p1', criadoEm: new Date(now).toISOString(), autor: { id: 'u1', name: 'Administrador JAPHub', email: 'admin@japura.com.br' } },
    ],
    proximosMarcos: [
      { id: 'm1', nome: 'Desenvolvimento Backend', projetoId: 'p1', ordem: 2, dataFim: new Date(now + 86400000 * 3).toISOString(), status: 'EM_ANDAMENTO', progress: 45, totalTarefas: 8, projeto: { id: 'p1', nome: 'Portal do Cliente v2', codigoInterno: 'JAP-DEMO-01' } },
      { id: 'm2', nome: 'Especificação API', projetoId: 'p2', ordem: 1, dataFim: new Date(now + 86400000 * 5).toISOString(), status: 'EM_ANDAMENTO', progress: 20, totalTarefas: 5, projeto: { id: 'p2', nome: 'API de Pagamentos', codigoInterno: 'JAP-DEMO-02' } },
      { id: 'm3', nome: 'Design system', projetoId: 'p3', ordem: 1, dataFim: new Date(now + 86400000 * 7).toISOString(), status: 'NAO_INICIADO', progress: 0, totalTarefas: 4, projeto: { id: 'p3', nome: 'App Mobile Inovação', codigoInterno: 'JAP-DEMO-03' } },
    ],
  };
}

export const inicioService = {
  getDashboard: () =>
    japApi.get<{ success: boolean; data: DashboardData }>('/dashboard'),
};
