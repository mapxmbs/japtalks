import { Prisma } from '@prisma/client';
import { logger } from './logger';

/**
 * Prisma quando a tabela f├¡sica n├úo existe (migra├º├Áes / db push n├úo aplicados).
 * Mensagem t├¡pica: The table `public.jap_projects` does not exist in the current database.
 */
export function isJapStationTableMissingError(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2021') {
    return true;
  }
  const msg = error instanceof Error ? error.message : String(error ?? '');
  return msg.includes('does not exist in the current database') && msg.includes('jap_');
}

export function warnJapStationSchemaMissing(context: string): void {
  logger.warn(
    'JapStation: tabelas jap_* ausentes no banco. Aplique o schema: `cd backend && npx prisma db push` (ou migra├º├Áes). Resposta vazia tempor├íria.',
    { context }
  );
}

/** Payload do GET /api/japstation/dashboard quando n├úo h├í projetos ou schema incompleto. */
export function emptyJapStationDashboardResponse() {
  return {
    success: true,
    data: {
      cards: {
        projetosAtivos: 0,
        projetosAtrasados: 0,
        tarefasAbertas: 0,
        prazosVencidos: 0,
        tarefasBloqueadas: 0,
        membrosSobrecarregados: 0,
        marcosProximos: 0,
        projetosQueParticipo: 0,
      },
      projetosEmRisco: [] as unknown[],
      feedAtividade: [] as unknown[],
      proximosMarcos: [] as unknown[],
    },
  };
}
