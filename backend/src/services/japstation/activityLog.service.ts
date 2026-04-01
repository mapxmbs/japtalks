import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';

export type RefTipo = 'project' | 'task' | 'milestone' | 'member' | 'comment';

export type TipoAcao =
  | 'criou'
  | 'atualizou'
  | 'removeu'
  | 'arquivou'
  | 'reabriu'
  | 'mudou status'
  | 'adicionou membro'
  | 'removeu membro'
  | 'atualizou membro'
  | 'comentou';

interface LogActivityParams {
  autorId: string;
  tipoAcao: TipoAcao;
  refTipo: RefTipo;
  refId: string;
  projetoId?: string | null;
  valorAnterior?: Record<string, unknown> | null;
  valorNovo?: Record<string, unknown> | null;
}

/**
 * Registra uma entrada no JapActivityLog.
 * Fire-and-forget: erros são logados mas não propagados.
 */
export async function logActivity(params: LogActivityParams): Promise<void> {
  try {
    await prisma.japActivityLog.create({
      data: {
        autorId: params.autorId,
        tipoAcao: params.tipoAcao,
        refTipo: params.refTipo,
        refId: params.refId,
        projetoId: params.projetoId ?? null,
        valorAnterior: params.valorAnterior ?? undefined,
        valorNovo: params.valorNovo ?? undefined,
      },
    });
  } catch (err: any) {
    logger.error('Falha ao registrar activity log', {
      error: err?.message,
      params: { ...params, valorAnterior: undefined, valorNovo: undefined },
    });
  }
}
