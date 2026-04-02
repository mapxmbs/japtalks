import { japApi } from './api';

export interface TeamMember {
  id: string;
  name: string;
  email: string | null;
  picture?: string | null;
  activeTasks: number;
  projectCount: number;
  role: string;
  especialidadePrincipal: string;
  especialidadesSecundarias: string[];
  apelido: string | null;
  dataAniversario: string | null;
  dataInicioEmpresa: string | null;
  statusMessage: string | null;
}

export interface TeamListResponse {
  success: boolean;
  data: TeamMember[];
}

export interface TasksByStatus {
  NAO_INICIADA: number;
  EM_ANDAMENTO: number;
  EM_REVISAO: number;
  BLOQUEADA: number;
  CONCLUIDA: number;
}

export interface WorkloadItem {
  userId: string;
  name: string;
  picture?: string | null;
  totalTarefas: number;
  totalProjetos: number;
  tasksByStatus: TasksByStatus;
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

export interface MemberProfile {
  id: string;
  name: string;
  email: string | null;
  picture?: string | null;
  apelido: string | null;
  dataAniversario: string | null;
  dataInicioEmpresa: string | null;
  statusMessage: string | null;
}

export interface MemberProfileStats extends MemberProfile {
  tarefasConcluidas: number;
  tarefasAtrasadas: number;
  notasFeitas: number;
  projetos: Array<{ id: string; nome: string; status: string }>;
}

export interface UpdateProfilePayload {
  apelido?: string;
  dataAniversario?: string;
  dataInicioEmpresa?: string;
  statusMessage?: string;
}

export interface AccessMember {
  id: string;
  userId: string;
  name: string;
  email: string | null;
  role: string;
  japRole: string;
  hasAccess: boolean;
  isActive: boolean;
  addedAt: string;
}

/** Usuário da plataforma ainda sem acesso ativo ao JapStation (lista para convite). */
export interface AccessCandidate {
  id: string;
  name: string;
  email: string | null;
  role: string;
}

function accessRowsToTeamMembers(rows: AccessMember[]): TeamMember[] {
  return rows
    .filter((a) => a.hasAccess && a.isActive)
    .map((a) => ({
      id: a.userId,
      name: a.name,
      email: a.email,
      activeTasks: 0,
      projectCount: 0,
      role: a.role,
      especialidadePrincipal: a.role,
      especialidadesSecundarias: [] as string[],
      apelido: null,
      dataAniversario: null,
      dataInicioEmpresa: null,
      statusMessage: null,
    }))
    .sort((x, y) => x.name.localeCompare(y.name, 'pt-BR', { sensitivity: 'base' }));
}

/**
 * Lista utilizadores que podem ser PM/membros de projeto (só com acesso ativo ao módulo JapStation).
 * Usa GET /team/directory; se falhar (ex.: deploy antigo), faz fallback em GET /team/access.
 */
export async function fetchTeamForProjectForm(): Promise<TeamMember[]> {
  try {
    const res = await japApi.get<TeamListResponse>('/team/directory');
    if (res.data?.success !== true) throw new Error('directory not ok');
    const list = Array.isArray(res.data.data) ? res.data.data : [];
    return list;
  } catch (first) {
    try {
      const res = await japApi.get<{ success: boolean; data: AccessMember[] }>('/team/access');
      if (res.data?.success !== true) throw first;
      return accessRowsToTeamMembers(res.data.data ?? []);
    } catch {
      throw first;
    }
  }
}

export const teamService = {
  listar: () => japApi.get<TeamListResponse>('/team'),

  /** Utilizadores com acesso ao JapStation (para PM e membros ao criar/editar projeto). */
  listDirectory: () => japApi.get<TeamListResponse>('/team/directory'),

  workload: (period?: 'all' | 'week' | '2weeks' | 'month' | 'currentYear' | '2027' | '2028') =>
    japApi.get<WorkloadResponse>('/team/workload', { params: period ? { period } : {} }),

  getMemberTasks: (userId: string) =>
    japApi.get<{ success: boolean; data: MemberTaskItem[] }>(`/team/${userId}/tasks`),

  // Perfil do próprio usuário autenticado
  getOwnProfile: () =>
    japApi.get<{ success: boolean; data: MemberProfile }>('/team/profile'),

  updateOwnProfile: (payload: UpdateProfilePayload) =>
    japApi.patch<{ success: boolean; data: MemberProfile }>('/team/profile', payload),

  // Perfil + stats de outro membro
  getMemberProfile: (userId: string) =>
    japApi.get<{ success: boolean; data: MemberProfileStats }>(`/team/${userId}/profile`),

  // Gestão de acessos (admin)
  listAccess: () =>
    japApi.get<{ success: boolean; data: AccessMember[] }>('/team/access'),

  /** Candidatos a receber acesso (admin/head). */
  listAccessCandidates: () =>
    japApi.get<{ success: boolean; data: AccessCandidate[] }>('/team/access/candidates'),

  grantAccess: (payload: { userId: string; role?: string } | { email: string; role?: string }) =>
    japApi.post<{ success: boolean; data: AccessMember }>('/team/access', payload),

  updateAccess: (userId: string, hasAccess: boolean, japRole?: string) =>
    japApi.patch<{ success: boolean; data: { userId: string; hasAccess: boolean; japRole: string } }>(
      `/team/access/${userId}`,
      { hasAccess, ...(japRole !== undefined && { japRole }) }
    ),

  revokeAccess: (userId: string) =>
    japApi.delete<{ success: boolean; message: string }>(`/team/access/${userId}`),
};
