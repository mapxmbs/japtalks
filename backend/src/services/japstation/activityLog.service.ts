import { prisma } from '../../lib/prisma';
import { Prisma } from '@prisma/client';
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
  projetoId?: string | null | undefined;
  valorAnterior?: Record<string, unknown> | null;
  valorNovo?: Record<string, unknown> | null;
}

/**
 * Registra uma entrada no JapActivityLog.
 * Fire-and-forget: erros são logados mas não propagados.
 */
export async function logActivity(params: LogActivityParams): Promise<void> {
  try {
    const data: Prisma.JapActivityLogCreateInput = {
      autor: { connect: { id: params.autorId } },
      tipoAcao: params.tipoAcao,
      refTipo: params.refTipo,
      refId: params.refId,
    };
    if (params.projetoId) {
      data.projeto = { connect: { id: params.projetoId } };
    }
    if (params.valorAnterior != null) {
      data.valorAnterior = params.valorAnterior as Prisma.InputJsonValue;
    }
    if (params.valorNovo != null) {
      data.valorNovo = params.valorNovo as Prisma.InputJsonValue;
    }
    await prisma.japActivityLog.create({ data });
  } catch (err: any) {
    logger.error('Falha ao registrar activity log', {
      error: err?.message,
      params: { ...params, valorAnterior: undefined, valorNovo: undefined },
    });
  }
}
