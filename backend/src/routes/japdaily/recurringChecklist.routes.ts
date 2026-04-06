import { Router, Response } from 'express';
import type { Prisma } from '@prisma/client';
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

/** Admin app, admin do quadro ou gestor do setor (área) podem criar regra para outros membros do quadro. */
async function canManageRecurringForOthersInBoard(req: AuthRequest, boardId: string): Promise<boolean> {
  if (isAdmin(req)) return true;
  const role = await getBoardRole(boardId, req.user!.id);
  if (role === 'ADMIN') return true;
  const board = await prisma.organizerBoard.findUnique({
    where: { id: boardId },
    select: { area: { select: { managerId: true } } },
  });
  return board?.area?.managerId === req.user!.id;
}

async function buildRecurringListWhere(req: AuthRequest): Promise<Prisma.OrganizerRecurringChecklistTemplateWhereInput> {
  const uid = req.user!.id;
  if (isAdmin(req)) return {};

  const boardAdminBoardIds = (
    await prisma.organizerBoardMember.findMany({
      where: { userId: uid, role: 'ADMIN' },
      select: { boardId: true },
    })
  ).map(m => m.boardId);

  const managedAreaIds = (await prisma.dailyArea.findMany({
    where: { managerId: uid },
    select: { id: true },
  })).map(a => a.id);

  const boardsFromAreas =
    managedAreaIds.length > 0
      ? (
          await prisma.organizerBoard.findMany({
            where: { areaId: { in: managedAreaIds } },
            select: { id: true },
          })
        ).map(b => b.id)
      : [];

  const elevatedBoardIds = [...new Set([...boardAdminBoardIds, ...boardsFromAreas])];
  if (elevatedBoardIds.length === 0) {
    return { userId: uid };
  }
  return {
    OR: [{ userId: uid }, { boardId: { in: elevatedBoardIds } }],
  };
}

const TEMPLATE_INCLUDE = {
  board: { select: { id: true, name: true } },
  list: { select: { id: true, name: true, boardId: true } },
  user: { select: { id: true, name: true, email: true } },
} as const;

router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const where = await buildRecurringListWhere(req);
    const rows = await prisma.organizerRecurringChecklistTemplate.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      include: TEMPLATE_INCLUDE,
    });
    res.json({ success: true, data: rows });
  } catch (err: unknown) {
    sendRecurringRouteError(res, err);
  }
});

router.post('/', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { boardId, listId, title, schedule, isActive, ownerUserId } = req.body as {
      boardId?: string;
      listId?: string;
      title?: string;
      schedule?: unknown;
      isActive?: boolean;
      /** Para quem a regra vale (ao criar card). Só gestor/admin do quadro ou app admin pode definir outro usuário. */
      ownerUserId?: string;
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

    let templateOwnerId = req.user!.id;
    const requested = typeof ownerUserId === 'string' && ownerUserId.trim() ? ownerUserId.trim() : undefined;
    if (requested && requested !== req.user!.id) {
      if (!(await canManageRecurringForOthersInBoard(req, boardId))) {
        res.status(403).json({
          success: false,
          message: 'Apenas administradores do app, administradores do quadro ou gestores do setor podem criar regras para outros usuários.',
        });
        return;
      }
      const member = await prisma.organizerBoardMember.findUnique({
        where: { boardId_userId: { boardId, userId: requested } },
      });
      if (!member) {
        res.status(400).json({
          success: false,
          message: 'O usuário escolhido precisa ser membro do quadro.',
        });
        return;
      }
      templateOwnerId = requested;
    }

    const row = await prisma.organizerRecurringChecklistTemplate.create({
      data: {
        userId: templateOwnerId,
        boardId,
        listId,
        title: title.trim(),
        schedule: parsed.data as object,
        isActive: isActive !== false,
      },
      include: TEMPLATE_INCLUDE,
    });
    res.status(201).json({ success: true, data: row });
  } catch (err: unknown) {
    sendRecurringRouteError(res, err);
  }
});

router.patch('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = req.params['id']!;
    const existing = await prisma.organizerRecurringChecklistTemplate.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ success: false, message: 'Regra não encontrada.' });
      return;
    }
    const canEdit =
      existing.userId === req.user!.id || (await canManageRecurringForOthersInBoard(req, existing.boardId));
    if (!canEdit) {
      res.status(403).json({ success: false, message: 'Sem permissão para editar esta regra.' });
      return;
    }

    const { boardId, listId, title, schedule, isActive, ownerUserId } = req.body as {
      boardId?: string;
      listId?: string;
      title?: string;
      schedule?: unknown;
      isActive?: boolean;
      ownerUserId?: string;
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

    let newTemplateUserId: string | undefined;
    if (ownerUserId !== undefined) {
      const requested = typeof ownerUserId === 'string' && ownerUserId.trim() ? ownerUserId.trim() : req.user!.id;
      if (requested !== existing.userId) {
        if (!(await canManageRecurringForOthersInBoard(req, nextBoardId))) {
          res.status(403).json({
            success: false,
            message: 'Apenas gestores ou administradores podem atribuir a regra a outro usuário.',
          });
          return;
        }
        const member = await prisma.organizerBoardMember.findUnique({
          where: { boardId_userId: { boardId: nextBoardId, userId: requested } },
        });
        if (!member) {
          res.status(400).json({ success: false, message: 'O usuário escolhido precisa ser membro do quadro.' });
          return;
        }
        newTemplateUserId = requested;
      }
    }

    const row = await prisma.organizerRecurringChecklistTemplate.update({
      where: { id },
      data: {
        ...(boardId !== undefined && { boardId: nextBoardId }),
        ...(listId !== undefined && { listId: nextListId }),
        ...(title !== undefined && { title: title.trim() }),
        ...(scheduleJson !== undefined && { schedule: scheduleJson }),
        ...(isActive !== undefined && { isActive }),
        ...(newTemplateUserId !== undefined && { userId: newTemplateUserId }),
      },
      include: TEMPLATE_INCLUDE,
    });
    res.json({ success: true, data: row });
  } catch (err: unknown) {
    sendRecurringRouteError(res, err);
  }
});

router.delete('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = req.params['id']!;
    const existing = await prisma.organizerRecurringChecklistTemplate.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ success: false, message: 'Regra não encontrada.' });
      return;
    }
    const canDelete =
      existing.userId === req.user!.id || (await canManageRecurringForOthersInBoard(req, existing.boardId));
    if (!canDelete) {
      res.status(403).json({ success: false, message: 'Sem permissão para excluir esta regra.' });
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
