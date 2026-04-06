import { Router, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { authenticateToken, AuthRequest } from '../../middleware/auth';
import { requireModuleAccess } from '../../middleware/modulePermission';
import {
  isMissingRecurringChecklistTableError,
  RECURRING_CHECKLIST_MIGRATION_HINT,
} from '../../services/japdaily/recurringChecklistErrors';
import { RecurringScheduleSchema } from '../../services/japdaily/recurringScheduleSchema';
import { logger } from '../../utils/logger';

const router = Router();

function sendRecurringRouteError(res: Response, err: unknown): void {
  if (isMissingRecurringChecklistTableError(err)) {
    res.status(503).json({
      success: false,
      code: 'MIGRATION_REQUIRED',
      message: 'Tabela de tarefas recorrentes ainda não existe neste banco. Aplique a migração.',
      hint: RECURRING_CHECKLIST_MIGRATION_HINT,
    });
    return;
  }
  const msg = err instanceof Error ? err.message : String(err);
  logger.error('recurringChecklist.routes', { error: msg });
  res.status(500).json({ success: false, message: msg });
}
router.use(authenticateToken);
router.use(requireModuleAccess('japdaily'));

function isAdmin(req: AuthRequest): boolean {
  return req.user!.role === 'admin';
}

async function getBoardRole(boardId: string, userId: string): Promise<'ADMIN' | 'MEMBER' | null> {
  const member = await prisma.organizerBoardMember.findUnique({
    where: { boardId_userId: { boardId, userId } },
  });
  return (member?.role ?? null) as 'ADMIN' | 'MEMBER' | null;
}

async function requireBoardWriteAccess(req: AuthRequest, res: Response, boardId: string): Promise<boolean> {
  if (isAdmin(req)) return true;
  const role = await getBoardRole(boardId, req.user!.id);
  if (!role) {
    res.status(403).json({ success: false, message: 'Acesso negado: você não é membro deste quadro.' });
    return false;
  }
  return true;
}

async function assertListBelongsToBoard(listId: string, boardId: string): Promise<boolean> {
  const list = await prisma.organizerList.findUnique({ where: { id: listId }, select: { boardId: true } });
  return list?.boardId === boardId;
}

router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const rows = await prisma.organizerRecurringChecklistTemplate.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      include: {
        board: { select: { id: true, name: true } },
        list: { select: { id: true, name: true, boardId: true } },
      },
    });
    res.json({ success: true, data: rows });
  } catch (err: unknown) {
    sendRecurringRouteError(res, err);
  }
});

router.post('/', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { boardId, listId, title, schedule, isActive } = req.body as {
      boardId?: string;
      listId?: string;
      title?: string;
      schedule?: unknown;
      isActive?: boolean;
    };
    if (!boardId || !listId || !title?.trim()) {
      res.status(400).json({ success: false, message: 'boardId, listId e title são obrigatórios.' });
      return;
    }
    if (!(await requireBoardWriteAccess(req, res, boardId))) return;
    if (!(await assertListBelongsToBoard(listId, boardId))) {
      res.status(400).json({ success: false, message: 'A lista não pertence ao quadro informado.' });
      return;
    }

    const parsed = RecurringScheduleSchema.safeParse(schedule);
    if (!parsed.success) {
      res.status(400).json({ success: false, message: 'schedule inválido.', details: parsed.error.flatten() });
      return;
    }

    const row = await prisma.organizerRecurringChecklistTemplate.create({
      data: {
        userId,
        boardId,
        listId,
        title: title.trim(),
        schedule: parsed.data as object,
        isActive: isActive !== false,
      },
      include: {
        board: { select: { id: true, name: true } },
        list: { select: { id: true, name: true, boardId: true } },
      },
    });
    res.status(201).json({ success: true, data: row });
  } catch (err: unknown) {
    sendRecurringRouteError(res, err);
  }
});

router.patch('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const id = req.params['id']!;
    const existing = await prisma.organizerRecurringChecklistTemplate.findFirst({
      where: { id, userId },
    });
    if (!existing) {
      res.status(404).json({ success: false, message: 'Regra não encontrada.' });
      return;
    }

    const { boardId, listId, title, schedule, isActive } = req.body as {
      boardId?: string;
      listId?: string;
      title?: string;
      schedule?: unknown;
      isActive?: boolean;
    };

    const nextBoardId = boardId ?? existing.boardId;
    const nextListId = listId ?? existing.listId;

    if (!(await requireBoardWriteAccess(req, res, nextBoardId))) return;
    if (!(await assertListBelongsToBoard(nextListId, nextBoardId))) {
      res.status(400).json({ success: false, message: 'A lista não pertence ao quadro informado.' });
      return;
    }

    let scheduleJson: object | undefined;
    if (schedule !== undefined) {
      const parsed = RecurringScheduleSchema.safeParse(schedule);
      if (!parsed.success) {
        res.status(400).json({ success: false, message: 'schedule inválido.', details: parsed.error.flatten() });
        return;
      }
      scheduleJson = parsed.data as object;
    }

    if (title !== undefined && !title.trim()) {
      res.status(400).json({ success: false, message: 'title não pode ser vazio.' });
      return;
    }

    const row = await prisma.organizerRecurringChecklistTemplate.update({
      where: { id },
      data: {
        ...(boardId !== undefined && { boardId: nextBoardId }),
        ...(listId !== undefined && { listId: nextListId }),
        ...(title !== undefined && { title: title.trim() }),
        ...(scheduleJson !== undefined && { schedule: scheduleJson }),
        ...(isActive !== undefined && { isActive }),
      },
      include: {
        board: { select: { id: true, name: true } },
        list: { select: { id: true, name: true, boardId: true } },
      },
    });
    res.json({ success: true, data: row });
  } catch (err: unknown) {
    sendRecurringRouteError(res, err);
  }
});

router.delete('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const id = req.params['id']!;
    const existing = await prisma.organizerRecurringChecklistTemplate.findFirst({
      where: { id, userId },
    });
    if (!existing) {
      res.status(404).json({ success: false, message: 'Regra não encontrada.' });
      return;
    }
    if (!(await requireBoardWriteAccess(req, res, existing.boardId))) return;

    await prisma.organizerRecurringChecklistTemplate.delete({ where: { id } });
    res.json({ success: true });
  } catch (err: unknown) {
    sendRecurringRouteError(res, err);
  }
});

export default router;
