import type { Prisma } from '@prisma/client';
import { logger } from '../../utils/logger';
import { isMissingRecurringChecklistTableError } from './recurringChecklistErrors';
import { matchesSchedule, parseRecurringSchedule } from './recurringScheduleSchema';

const CHECKLIST_TITLE = 'Tarefas recorrentes';

/**
 * Cria um checklist com itens derivados de TODOS os templates ativos da lista,
 * quando a data de referência casa com o agendamento. Ignora cards espelho de delegação.
 * O parâmetro `createdById` é mantido por compatibilidade mas não filtra templates.
 */
export async function applyRecurringChecklistTemplatesOnCardCreate(
  tx: Prisma.TransactionClient,
  params: {
    cardId: string;
    listId: string;
    createdById: string;
    referenceDate: Date;
  },
): Promise<void> {
  const { cardId, listId, referenceDate } = params;

  try {
    const mirror = await tx.organizerCardDelegation.findUnique({ where: { mirrorCardId: cardId } });
    if (mirror) return;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    if (!msg.includes('organizer_card_delegations') && !msg.includes('does not exist')) throw err;
  }

  let templates: Awaited<ReturnType<typeof tx.organizerRecurringChecklistTemplate.findMany>>;
  try {
    templates = await tx.organizerRecurringChecklistTemplate.findMany({
      where: { listId, isActive: true },
      orderBy: { createdAt: 'asc' },
    });
  } catch (err: unknown) {
    if (isMissingRecurringChecklistTableError(err)) {
      logger.warn('JapDaily recurring: tabela não existe; migração pendente — card criado sem checklist recorrente.');
      return;
    }
    throw err;
  }

  const matching = templates.filter((t) => {
    const s = parseRecurringSchedule(t.schedule);
    if (!s) {
      logger.warn('JapDaily recurring: schedule inválido', { templateId: t.id });
      return false;
    }
    return matchesSchedule(s, referenceDate);
  });

  if (matching.length === 0) return;

  const maxCl = await tx.organizerChecklist.aggregate({
    where: { cardId },
    _max: { position: true },
  });
  const checklistPosition = (maxCl._max.position ?? -1) + 1;

  const checklist = await tx.organizerChecklist.create({
    data: {
      cardId,
      title: CHECKLIST_TITLE,
      position: checklistPosition,
    },
  });

  for (let i = 0; i < matching.length; i++) {
    const tpl = matching[i]!;
    await tx.organizerChecklistItem.create({
      data: {
        checklistId: checklist.id,
        text: `Tarefa recorrente: ${tpl.title}`,
        position: i,
        complexity: 'MEDIUM',
      },
    });
  }
}
