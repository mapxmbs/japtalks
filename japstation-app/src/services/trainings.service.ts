import { japApi } from './api';
import type { JapTreinamentoBloco, TreinamentoStatus } from '@/types/treinamentos';

export type { TreinamentoStatus } from '@/types/treinamentos';

export interface CreateTreinamentoPayload {
  titulo: string;
  descricao?: string;
  ministranteNome?: string;
  dataInicio: string;
  dataFim?: string | null;
  linkGravacao?: string;
  gruposConvidados?: string[];
  lojas?: string[];
  status?: TreinamentoStatus;
  participantUserIds?: string[];
}

export interface UpdateTreinamentoPayload {
  titulo?: string;
  descricao?: string;
  ministranteNome?: string;
  dataInicio?: string;
  dataFim?: string | null;
  linkGravacao?: string;
  gruposConvidados?: string[];
  lojas?: string[];
  status?: TreinamentoStatus;
  addParticipantUserIds?: string[];
  removeParticipantUserIds?: string[];
}

export interface EngajamentoData {
  kpis: {
    usuariosTreinados: number;
    taxaMediaPresenca: number;
    totalBlocosAtivos: number;
    totalRealizados: number;
  };
  topParticipantes: { userId: string; name: string; presencas: number; convites: number }[];
  topFaltosos: { userId: string; name: string; faltas: number; convites: number }[];
  topLojas: { name: string; presencas: number; convites: number }[];
  topGrupos: { name: string; presencas: number; convites: number }[];
}

export interface JapUser {
  id: string;
  name: string | null;
  email: string;
}

type ApiRes<T> = { success: boolean; data: T };

export const trainingsService = {
  listar: (params?: { status?: TreinamentoStatus; q?: string }) =>
    japApi.get<ApiRes<JapTreinamentoBloco[]>>('/trainings', { params }),

  detalhe: (id: string) =>
    japApi.get<ApiRes<JapTreinamentoBloco>>(`/trainings/${id}`),

  criar: (data: CreateTreinamentoPayload) =>
    japApi.post<ApiRes<JapTreinamentoBloco>>('/trainings', data),

  atualizar: (id: string, data: UpdateTreinamentoPayload) =>
    japApi.patch<ApiRes<JapTreinamentoBloco>>(`/trainings/${id}`, data),

  excluir: (id: string) =>
    japApi.delete<{ success: boolean; message: string }>(`/trainings/${id}`),

  marcarPresenca: (blocoId: string, userId: string, presente: boolean | null) =>
    japApi.patch<ApiRes<{ userId: string; presente: boolean | null }>>(
      `/trainings/${blocoId}/participants/${userId}/presence`,
      { presente },
    ),

  engajamento: () =>
    japApi.get<ApiRes<EngajamentoData>>('/trainings/engagement'),

  listarUsuarios: () =>
    japApi.get<ApiRes<JapUser[]>>('/trainings/users'),
};
