export type TreinamentoStatus = 'AGENDADO' | 'REALIZADO' | 'CANCELADO';

export interface TreinamentoParticipante {
  userId: string;
  name: string;
  email?: string | null;
  /** null = presença ainda não lançada */
  presente: boolean | null;
}

export interface JapTreinamentoBloco {
  id: string;
  titulo: string;
  descricao: string;
  /** Quem ministrou (realizado) ou quem vai ministrar (agendado / futuro). */
  ministranteNome: string;
  /** ISO 8601 — na UI tratamos como data do calendário (sem hora). */
  dataInicio: string;
  dataFim?: string | null;
  linkGravacao: string;
  gruposConvidados: string[];
  lojas: string[];
  participantes: TreinamentoParticipante[];
  status: TreinamentoStatus;
  criadoPorNome: string;
  criadoEm: string;
}
