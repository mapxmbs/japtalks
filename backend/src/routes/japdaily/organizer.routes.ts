import { Router, Response } from 'express';
import type { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { authenticateToken, AuthRequest } from '../../middleware/auth';
import { requireModuleAccess } from '../../middleware/modulePermission';
import { NotificationService } from '../../services/notificationService';
import { applyRecurringChecklistTemplatesOnCardCreate } from '../../services/japdaily/organizerRecurringChecklistApply';

const router = Router();
router.use(authenticateToken);
router.use(requireModuleAccess('japdaily'));

// ── Helpers ──────────────────────────────────────────────────────────────────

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

async function requireBoardAdminAccess(req: AuthRequest, res: Response, boardId: string): Promise<boolean> {
  if (isAdmin(req)) return true;
  const role = await getBoardRole(boardId, req.user!.id);
  if (role !== 'ADMIN') {
    res.status(403).json({ success: false, message: 'Acesso negado: apenas administradores do quadro podem realizar esta ação.' });
    return false;
  }
  return true;
}

async function getBoardIdFromList(listId: string): Promise<string | null> {
  const list = await prisma.organizerList.findUnique({ where: { id: listId }, select: { boardId: true } });
  return list?.boardId ?? null;
}

async function getBoardIdFromCard(cardId: string): Promise<string | null> {
  const card = await prisma.organizerCard.findUnique({
    where: { id: cardId },
    select: { list: { select: { boardId: true } } },
  });
  return card?.list?.boardId ?? null;
}

async function getBoardAndCardFromChecklist(checklistId: string): Promise<{ boardId: string | null; cardId: string | null }> {
  const cl = await prisma.organizerChecklist.findUnique({
    where: { id: checklistId },
    select: { cardId: true, card: { select: { list: { select: { boardId: true } } } } },
  });
  return { boardId: cl?.card?.list?.boardId ?? null, cardId: cl?.cardId ?? null };
}

async function getBoardAndCardFromChecklistItem(itemId: string): Promise<{ boardId: string | null; cardId: string | null }> {
  const row = await prisma.organizerChecklistItem.findUnique({
    where: { id: itemId },
    select: { checklist: { select: { cardId: true, card: { select: { list: { select: { boardId: true } } } } } } },
  });
  return { boardId: row?.checklist?.card?.list?.boardId ?? null, cardId: row?.checklist?.cardId ?? null };
}

/** Card criado como espelho de uma delegação (restrições de edição). */
async function getMirrorDelegationByMirrorCardId(cardId: string) {
  try {
    return await prisma.organizerCardDelegation.findUnique({
      where: { mirrorCardId: cardId },
    });
  } catch (err) {
    if (isMissingOrganizerOptionalTableError(err)) return null;
    throw err;
  }
}

async function isMirrorCard(cardId: string): Promise<boolean> {
  const d = await getMirrorDelegationByMirrorCardId(cardId);
  return !!d;
}

async function completeDelegationForUser(
  delegationId: string,
  userId: string,
  isAdminUser: boolean,
): Promise<{ ok: false; status: number; message: string } | { ok: true }> {
  let del: Awaited<ReturnType<typeof prisma.organizerCardDelegation.findUnique>>;
  try {
    del = await prisma.organizerCardDelegation.findUnique({ where: { id: delegationId } });
  } catch (err) {
    if (isMissingOrganizerOptionalTableError(err)) {
      return {
        ok: false,
        status: 503,
        message:
          'Tabela de delegações não existe neste banco. Execute no backend: npm run db:japdaily-organizer-bootstrap (ou aplique as migrações Prisma do organizer).',
      };
    }
    throw err;
  }
  if (!del) return { ok: false, status: 404, message: 'Delegação não encontrada.' };
  if (!isAdminUser && del.assigneeUserId !== userId) {
    return { ok: false, status: 403, message: 'Apenas o responsável pode concluir.' };
  }
  if (del.status !== 'PENDING') {
    return { ok: false, status: 400, message: 'Delegação já finalizada.' };
  }
  const now = new Date();
  await prisma.$transaction([
    prisma.organizerCardDelegation.update({
      where: { id: delegationId },
      data: { status: 'DONE', completedAt: now, extensionStatus: 'NONE' },
    }),
    prisma.organizerCard.update({
      where: { id: del.sourceCardId },
      data: { completed: true, completedAt: now },
    }),
    ...(del.mirrorCardId
      ? [
          prisma.organizerCard.update({
            where: { id: del.mirrorCardId },
            data: { completed: true, completedAt: now },
          }),
        ]
      : []),
  ]);
  return { ok: true };
}

async function notifyDelegationCompletedToAssigner(
  delegationId: string,
  assignedByUserId: string,
  finisherUserId: string,
): Promise<void> {
  try {
    const finisher = await prisma.user.findUnique({
      where: { id: finisherUserId },
      select: { name: true, email: true },
    });
    const finisherLabel = (finisher?.name && finisher.name.trim()) || finisher?.email || 'O responsável';
    await NotificationService.createNotification({
      userId: assignedByUserId,
      title: 'Delegação concluída (JAP Daily)',
      message: `${finisherLabel} marcou como concluída a tarefa que você havia delegado.`,
      type: 'success',
      data: { resourceType: 'organizer_delegation', resourceId: delegationId, actionUrl: '/japdaily' },
    });
  } catch {
    /* best effort */
  }
}

async function notifyChecklistItemAssigned(params: {
  assignmentId: string;
  assigneeUserId: string;
  assignerLabel: string;
  cardTitle: string;
  itemText: string;
  boardName: string;
}): Promise<void> {
  try {
    await NotificationService.createNotification({
      userId: params.assigneeUserId,
      title: 'Item de checklist atribuído (JAP Daily)',
      message: `${params.assignerLabel} atribuiu a você "${params.itemText}" no card "${params.cardTitle}" (${params.boardName}).`,
      type: 'action',
      data: {
        resourceType: 'organizer_checklist_item_assignment',
        resourceId: params.assignmentId,
        actionUrl: '/japdaily',
      },
    });
  } catch {
    /* best effort */
  }
}

async function notifyChecklistItemDoneToAssigner(params: {
  assignmentId: string;
  assignedByUserId: string;
  finisherLabel: string;
  cardTitle: string;
  itemText: string;
}): Promise<void> {
  try {
    await NotificationService.createNotification({
      userId: params.assignedByUserId,
      title: 'Item de checklist concluído (JAP Daily)',
      message: `${params.finisherLabel} concluiu "${params.itemText}" no card "${params.cardTitle}".`,
      type: 'success',
      data: {
        resourceType: 'organizer_checklist_item_assignment',
        resourceId: params.assignmentId,
        actionUrl: '/japdaily',
      },
    });
  } catch {
    /* best effort */
  }
}

/** Quem atribuiu marca o item como feito — avisa o responsável. */
async function notifyChecklistItemDoneByAssignerToAssignee(params: {
  assignmentId: string;
  assigneeUserId: string;
  assignerLabel: string;
  cardTitle: string;
  itemText: string;
}): Promise<void> {
  try {
    await NotificationService.createNotification({
      userId: params.assigneeUserId,
      title: 'Item marcado como concluído (JAP Daily)',
      message: `${params.assignerLabel} concluiu "${params.itemText}" no card "${params.cardTitle}" (você era o responsável).`,
      type: 'success',
      data: {
        resourceType: 'organizer_checklist_item_assignment',
        resourceId: params.assignmentId,
        actionUrl: '/japdaily',
      },
    });
  } catch {
    /* best effort */
  }
}

async function notifyChecklistItemCommentToCounterpart(params: {
  assignmentId: string;
  assigneeUserId: string;
  assignedByUserId: string;
  commenterId: string;
  authorLabel: string;
  cardTitle: string;
  itemText: string;
  snippet: string;
}): Promise<void> {
  let targetUserId: string | null = null;
  if (params.commenterId === params.assigneeUserId) targetUserId = params.assignedByUserId;
  else if (params.commenterId === params.assignedByUserId) targetUserId = params.assigneeUserId;
  if (!targetUserId || targetUserId === params.commenterId) return;
  try {
    const preview = params.snippet.trim().slice(0, 180);
    await NotificationService.createNotification({
      userId: targetUserId,
      title: 'Novo comentário no item (JAP Daily)',
      message: `${params.authorLabel} em "${params.itemText}" (${params.cardTitle}): ${preview || '(comentário)'}`,
      type: 'action',
      data: {
        resourceType: 'organizer_checklist_item_assignment',
        resourceId: params.assignmentId,
        actionUrl: '/japdaily',
      },
    });
  } catch {
    /* best effort */
  }
}

/** Comentário em card que participa de delegação cross-board — avisa a outra parte. */
async function notifyCardCommentOnDelegationIfAny(params: {
  cardId: string;
  commenterId: string;
  authorLabel: string;
  cardTitle: string;
  snippet: string;
}): Promise<void> {
  let del:
    | (Awaited<ReturnType<typeof prisma.organizerCardDelegation.findUnique>> & {
        assigneeUserId: string;
        assignedByUserId: string;
      })
    | null = null;
  try {
    del = await getMirrorDelegationByMirrorCardId(params.cardId);
    if (!del) {
      del = await prisma.organizerCardDelegation.findUnique({ where: { sourceCardId: params.cardId } });
    }
  } catch {
    return;
  }
  if (!del) return;
  let targetUserId: string | null = null;
  if (params.commenterId === del.assigneeUserId) targetUserId = del.assignedByUserId;
  else if (params.commenterId === del.assignedByUserId) targetUserId = del.assigneeUserId;
  if (!targetUserId || targetUserId === params.commenterId) return;
  try {
    const preview = params.snippet.trim().slice(0, 180);
    await NotificationService.createNotification({
      userId: targetUserId,
      title: 'Novo comentário na tarefa delegada (JAP Daily)',
      message: `${params.authorLabel} no card "${params.cardTitle}": ${preview || '(comentário)'}`,
      type: 'action',
      data: {
        resourceType: 'organizer_delegation',
        resourceId: del.id,
        actionUrl: '/japdaily',
      },
    });
  } catch {
    /* best effort */
  }
}

// ── Includes ─────────────────────────────────────────────────────────────────

/** Limite de linhas no hub global (histórico + pendentes) — evita respostas gigantes. */
const DELEGATION_HUB_MAX_ROWS = 50;

function hubDelegationMergedSortMs(row: {
  updatedAt: Date | string;
  completedAt?: Date | string | null;
  createdAt: Date | string;
}): number {
  const t = row.completedAt ?? row.updatedAt ?? row.createdAt;
  return +new Date(t);
}

const DELEGATION_FULL = {
  sourceCard: {
    select: {
      id: true,
      title: true,
      list: { select: { board: { select: { id: true, name: true } } } },
    },
  },
  mirrorCard: { select: { id: true, title: true, completed: true, dueDate: true } },
  targetBoard: { select: { id: true, name: true } },
  assignee: { select: { id: true, name: true, email: true } },
  assignedBy: { select: { id: true, name: true, email: true } },
} as const;

const CHECKLIST_ITEM_DETAIL_INCLUDE = {
  assignment: {
    include: {
      assignee: { select: { id: true, name: true, email: true } },
      assignedBy: { select: { id: true, name: true, email: true } },
    },
  },
  comments: {
    include: { user: { select: { id: true, name: true } } },
    orderBy: { createdAt: 'desc' as const },
  },
  attachments: {
    include: { uploadedBy: { select: { id: true, name: true } } },
    orderBy: { createdAt: 'desc' as const },
  },
} as const;

/** Tabelas opcionais do organizer (migração/bootstrap ainda não aplicados no Postgres). */
function isMissingOrganizerOptionalTableError(err: unknown): boolean {
  if (typeof err === 'object' && err !== null && 'code' in err) {
    const code = (err as { code?: string }).code;
    if (code === 'P2021' || code === 'P2010') {
      const msg = err instanceof Error ? err.message : String(err);
      if (
        msg.includes('organizer_checklist_item_') ||
        msg.includes('organizer_card_delegations') ||
        msg.includes('organizer_board_join_requests')
      ) {
        return true;
      }
    }
  }
  const msg = err instanceof Error ? err.message : String(err);
  if (/operator does not exist.*Org\w+Status|operator does not exist.*OrgBoardMemberRole/i.test(msg)) {
    return true;
  }
  if (!/does not exist|relation .* does not exist/i.test(msg)) return false;
  return (
    msg.includes('organizer_checklist_item_assignments') ||
    msg.includes('organizer_checklist_item_comments') ||
    msg.includes('organizer_checklist_item_attachments') ||
    msg.includes('organizer_card_delegations') ||
    msg.includes('organizer_board_join_requests')
  );
}

/** Resposta de item com assignment/comentários/anexos; fallback sem JOIN se tabelas ainda não existirem no DB. */
async function findChecklistItemForResponse(itemId: string) {
  try {
    return await prisma.organizerChecklistItem.findUnique({
      where: { id: itemId },
      include: CHECKLIST_ITEM_DETAIL_INCLUDE,
    });
  } catch (err) {
    if (!isMissingOrganizerOptionalTableError(err)) throw err;
    const row = await prisma.organizerChecklistItem.findUnique({ where: { id: itemId } });
    if (!row) return null;
    return {
      ...row,
      assignment: null,
      comments: [] as [],
      attachments: [] as [],
    };
  }
}

/** Itens de checklist sem assignment/comentários/anexos — evita JOIN em tabelas que podem não existir no DB legado. */
const CHECKLISTS_CARD_INCLUDE_LIGHT = {
  orderBy: { position: 'asc' as const },
  include: {
    items: { orderBy: { position: 'asc' as const } },
  },
} as const;

/** Resposta de card ao criar/editar — checklists só com itens básicos (sem JOIN em organizer_checklist_item_*). */
const CARD_INCLUDE_LIGHT = {
  assignedTo: { select: { id: true, name: true, email: true } },
  createdBy: { select: { id: true, name: true } },
  labels: { include: { label: true } },
  checklists: CHECKLISTS_CARD_INCLUDE_LIGHT,
  comments: { include: { user: { select: { id: true, name: true } } }, orderBy: { createdAt: 'desc' as const } },
  attachments: { include: { uploadedBy: { select: { id: true, name: true } } }, orderBy: { createdAt: 'desc' as const } },
} as const;

const CI_ASSIGNMENT_HUB_INCLUDE_LIGHT = {
  checklistItem: {
    select: {
      id: true, text: true, checked: true, complexity: true, completedAt: true, createdAt: true,
      _count: { select: { comments: true, attachments: true } },
      checklist: {
        select: {
          title: true,
          card: {
            select: {
              id: true,
              title: true,
              list: { select: { board: { select: { id: true, name: true } } } },
            },
          },
        },
      },
    },
  },
  assignee: { select: { id: true, name: true, email: true } },
  assignedBy: { select: { id: true, name: true, email: true } },
} as const;

/** Cards no detalhe do quadro — leve, delegation só com id (detalhes carregados on-demand no card full). */
const BOARD_CARD_SUMMARY_INCLUDE = {
  assignedTo: { select: { id: true, name: true, picture: true } },
  labels: { include: { label: true } },
  _count: { select: { comments: true, attachments: true, checklists: true } },
  delegationAsSource: { select: { id: true } },
  delegationAsMirror: { select: { id: true } },
} as const;

const BOARD_DETAIL_INCLUDE_LIGHT = {
  area: { select: { id: true, label: true, managerId: true } },
  createdBy: { select: { id: true, name: true, email: true } },
  members: {
    include: { user: { select: { id: true, name: true, email: true, picture: true } } },
    orderBy: { addedAt: 'asc' as const },
  },
  labels: true,
  lists: {
    orderBy: { position: 'asc' as const },
    include: {
      cards: {
        orderBy: { position: 'asc' as const },
        include: BOARD_CARD_SUMMARY_INCLUDE,
      },
    },
  },
  joinRequests: {
    where: { status: 'PENDING' as const },
    include: { user: { select: { id: true, name: true, email: true } } },
    orderBy: { createdAt: 'desc' as const },
  },
} as const;

async function findBoardDetailLightForResponse(where: Prisma.OrganizerBoardWhereUniqueInput) {
  return prisma.organizerBoard.findUnique({ where, include: BOARD_DETAIL_INCLUDE_LIGHT });
}

const CARD_FULL_INCLUDE = {
  assignedTo: { select: { id: true, name: true, email: true } },
  createdBy: { select: { id: true, name: true } },
  labels: { include: { label: true } },
  checklists: {
    orderBy: { position: 'asc' as const },
    include: {
      items: {
        orderBy: { position: 'asc' as const },
        include: CHECKLIST_ITEM_DETAIL_INCLUDE,
      },
    },
  },
  comments: { include: { user: { select: { id: true, name: true } } }, orderBy: { createdAt: 'desc' as const } },
  attachments: { include: { uploadedBy: { select: { id: true, name: true } } }, orderBy: { createdAt: 'desc' as const } },
  delegationAsSource: {
    include: {
      targetBoard: { select: { id: true, name: true } },
      mirrorCard: { select: { id: true, title: true, completed: true, dueDate: true } },
      assignee: { select: { id: true, name: true, email: true } },
      assignedBy: { select: { id: true, name: true, email: true } },
    },
  },
  delegationAsMirror: { include: DELEGATION_FULL },
} as const;

const MSG_ORGANIZER_DELEGATION_TABLE_MISSING =
  'A tabela organizer_card_delegations não existe neste banco. Na pasta backend execute: npm run db:japdaily-organizer-bootstrap (ou aplique as migrações Prisma do organizer).';

// ── Boards ────────────────────────────────────────────────────────────────────

router.get('/boards', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const admin = isAdmin(req);

    // Modo minimal: só id+name+areaId, sem membros nem contagens (usado em dropdowns)
    if (req.query['minimal'] === 'true') {
      const rows: any[] = admin
        ? await prisma.$queryRaw`
            SELECT id, name, area_id AS "areaId"
            FROM organizer_boards
            WHERE is_active = true
            ORDER BY name ASC
          `
        : await prisma.$queryRaw`
            SELECT b.id, b.name, b.area_id AS "areaId"
            FROM organizer_boards b
            JOIN daily_areas a ON a.id = b.area_id
            WHERE b.is_active = true
              AND (
                a.manager_id = ${userId}
                OR EXISTS (
                  SELECT 1 FROM organizer_board_members m
                  WHERE m.board_id = b.id AND m.user_id = ${userId}
                )
              )
            ORDER BY b.name ASC
          `;
      res.json({ success: true, data: rows });
      return;
    }

    // Queries de boards e membros em paralelo para reduzir latência
    const [boardRows, memberRows]: [any[], any[]] = await Promise.all([
      admin
        ? prisma.$queryRaw`
            SELECT b.*, a.id AS "areaId2", a.label AS "areaLabel", a.manager_id AS "areaMgrId",
                   u.id AS "creatorId", u.name AS "creatorName",
                   (SELECT count(*)::int FROM organizer_lists l WHERE l.board_id = b.id) AS "listCount"
            FROM organizer_boards b
            JOIN daily_areas a ON a.id = b.area_id
            JOIN users u ON u.id = b.created_by_id
            WHERE b.is_active = true
            ORDER BY b.updated_at DESC
          `
        : prisma.$queryRaw`
            SELECT b.*, a.id AS "areaId2", a.label AS "areaLabel", a.manager_id AS "areaMgrId",
                   u.id AS "creatorId", u.name AS "creatorName",
                   (SELECT count(*)::int FROM organizer_lists l WHERE l.board_id = b.id) AS "listCount"
            FROM organizer_boards b
            JOIN daily_areas a ON a.id = b.area_id
            JOIN users u ON u.id = b.created_by_id
            WHERE b.is_active = true
              AND (
                a.manager_id = ${userId}
                OR EXISTS (
                  SELECT 1 FROM organizer_board_members m WHERE m.board_id = b.id AND m.user_id = ${userId}
                )
              )
            ORDER BY b.updated_at DESC
          `,
      admin
        ? prisma.$queryRaw`
            SELECT m.id, m.board_id AS "boardId", m.user_id AS "userId", m.role, m.added_at AS "addedAt",
                   u.id AS "uId", u.name AS "uName", u.picture AS "uPicture"
            FROM organizer_board_members m
            JOIN users u ON u.id = m.user_id
            WHERE m.board_id IN (SELECT id FROM organizer_boards WHERE is_active = true)
          `
        : prisma.$queryRaw`
            SELECT m.id, m.board_id AS "boardId", m.user_id AS "userId", m.role, m.added_at AS "addedAt",
                   u.id AS "uId", u.name AS "uName", u.picture AS "uPicture"
            FROM organizer_board_members m
            JOIN users u ON u.id = m.user_id
            WHERE m.board_id IN (
              SELECT b.id FROM organizer_boards b
              JOIN daily_areas a ON a.id = b.area_id
              WHERE b.is_active = true
                AND (
                  a.manager_id = ${userId}
                  OR EXISTS (
                    SELECT 1 FROM organizer_board_members m2 WHERE m2.board_id = b.id AND m2.user_id = ${userId}
                  )
                )
            )
          `,
    ]);

    const membersByBoard = new Map<string, any[]>();
    for (const m of memberRows) {
      const list = membersByBoard.get(m.boardId) ?? [];
      list.push({ id: m.id, boardId: m.boardId, userId: m.userId, role: m.role, addedAt: m.addedAt, user: { id: m.uId, name: m.uName, picture: m.uPicture ?? null } });
      membersByBoard.set(m.boardId, list);
    }

    const data = boardRows.map(b => ({
      id: b.id,
      name: b.name,
      description: b.description,
      coverImage: b.cover_image,
      boardColor: b.board_color,
      areaId: b.area_id,
      createdById: b.created_by_id,
      isActive: b.is_active,
      visibility: b.visibility,
      createdAt: b.created_at,
      updatedAt: b.updated_at,
      area: { id: b.areaId2, label: b.areaLabel, managerId: b.areaMgrId },
      createdBy: { id: b.creatorId, name: b.creatorName },
      members: membersByBoard.get(b.id) ?? [],
      cardCount: 0,
      listCount: b.listCount ?? 0,
      memberCount: (membersByBoard.get(b.id) ?? []).length,
    }));

    res.json({ success: true, data });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/boards', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, description, coverImage, boardColor, areaId, visibility, memberIds } = req.body;
    if (!name || !areaId) { res.status(400).json({ success: false, message: 'name and areaId are required.' }); return; }

    const memberCreates: { userId: string; role: 'ADMIN' | 'MEMBER' }[] = [{ userId: req.user!.id, role: 'ADMIN' }];
    if (Array.isArray(memberIds)) {
      for (const uid of memberIds) {
        if (uid !== req.user!.id) memberCreates.push({ userId: uid, role: 'MEMBER' });
      }
    }

    const created = await prisma.organizerBoard.create({
      data: {
        name,
        description: description || null,
        coverImage: coverImage || null,
        boardColor: boardColor || null,
        areaId,
        visibility: visibility || 'private',
        createdById: req.user!.id,
        members: { create: memberCreates },
      },
    });
    const board = await findBoardDetailLightForResponse({ id: created.id });

    res.status(201).json({ success: true, data: board });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/boards/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const boardId = req.params['id']!;
    const userId = req.user!.id;
    const isAppAdmin = isAdmin(req);

    // Modo slim: lista+membros+área sem cards — usado em modais de seleção (ex: Tarefas recorrentes)
    if (req.query['slim'] === 'true') {
      const slim = await prisma.organizerBoard.findUnique({
        where: { id: boardId },
        include: {
          area: { select: { id: true, label: true, managerId: true } },
          members: {
            include: { user: { select: { id: true, name: true, email: true, picture: true } } },
            orderBy: { addedAt: 'asc' as const },
          },
          lists: {
            orderBy: { position: 'asc' as const },
            select: { id: true, name: true, position: true },
          },
        },
      });
      if (!slim) { res.status(404).json({ success: false, message: 'Board not found.' }); return; }
      const memberEntry = slim.members.find(m => m.userId === userId);
      const isAreaManager = slim.area?.managerId === userId;
      if (!isAppAdmin && !memberEntry && !isAreaManager) {
        res.status(403).json({ success: false, message: 'Access denied.' }); return;
      }
      res.json({ success: true, data: slim });
      return;
    }

    const board = await findBoardDetailLightForResponse({ id: boardId });
    if (!board) { res.status(404).json({ success: false, message: 'Board not found.' }); return; }

    const memberEntry = board.members.find(m => m.userId === userId);
    const isAreaManager = board.area?.managerId === userId;

    if (!isAppAdmin && !memberEntry && !isAreaManager) {
      res.status(403).json({ success: false, message: 'Access denied.' }); return;
    }

    const canSeeAllLists = isAppAdmin || isAreaManager || memberEntry?.role === 'ADMIN';

    if (!canSeeAllLists && board.lists) {
      (board as any).lists = board.lists.filter((l: any) =>
        l.cards?.some((c: any) => c.assignedToId === userId || c.createdById === userId),
      );
    }

    res.json({ success: true, data: board });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.patch('/boards/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const boardId = req.params['id']!;
    if (!(await requireBoardAdminAccess(req, res, boardId))) return;

    const { name, description, coverImage, boardColor, isActive, visibility } = req.body;
    await prisma.organizerBoard.update({
      where: { id: boardId },
      data: {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description }),
        ...(coverImage !== undefined && { coverImage }),
        ...(boardColor !== undefined && { boardColor }),
        ...(isActive !== undefined && { isActive }),
        ...(visibility !== undefined && { visibility }),
      },
    });
    const board = await findBoardDetailLightForResponse({ id: boardId });
    res.json({ success: true, data: board });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/boards/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const boardId = req.params['id']!;
    if (!(await requireBoardAdminAccess(req, res, boardId))) return;

    await prisma.organizerBoard.delete({ where: { id: boardId } });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── Members ──────────────────────────────────────────────────────────────────

router.post('/boards/:id/members', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const boardId = req.params['id']!;
    if (!(await requireBoardAdminAccess(req, res, boardId))) return;

    const { userIds, role } = req.body;
    if (!userIds?.length) { res.status(400).json({ success: false, message: 'userIds required.' }); return; }

    const memberRole = (role === 'ADMIN' ? 'ADMIN' : 'MEMBER') as 'ADMIN' | 'MEMBER';
    const creates = (userIds as string[]).map(userId =>
      prisma.organizerBoardMember.upsert({
        where: { boardId_userId: { boardId, userId } },
        create: { boardId, userId, role: memberRole },
        update: { role: memberRole },
      })
    );
    await Promise.all(creates);

    const board = await findBoardDetailLightForResponse({ id: boardId });
    res.json({ success: true, data: board });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.patch('/boards/:id/members/:userId/role', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const boardId = req.params['id']!;
    if (!(await requireBoardAdminAccess(req, res, boardId))) return;

    const { role } = req.body;
    if (!['ADMIN', 'MEMBER'].includes(role)) {
      res.status(400).json({ success: false, message: 'role must be ADMIN or MEMBER.' }); return;
    }

    await prisma.organizerBoardMember.update({
      where: { boardId_userId: { boardId, userId: req.params['userId']! } },
      data: { role },
    });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/boards/:id/members/:userId', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const boardId = req.params['id']!;
    const targetUserId = req.params['userId']!;

    if (!isAdmin(req) && req.user!.id !== targetUserId) {
      const role = await getBoardRole(boardId, req.user!.id);
      if (role !== 'ADMIN') {
        res.status(403).json({ success: false, message: 'Apenas admins do quadro podem remover membros.' }); return;
      }
    }

    await prisma.organizerBoardMember.delete({ where: { boardId_userId: { boardId, userId: targetUserId } } });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── Join Requests ────────────────────────────────────────────────────────────

router.post('/boards/:id/join-request', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const boardId = req.params['id']!;
    const userId = req.user!.id;
    const { message } = req.body;

    const existing = await prisma.organizerBoardMember.findUnique({
      where: { boardId_userId: { boardId, userId } },
    });
    if (existing) { res.status(400).json({ success: false, message: 'Você já é membro deste quadro.' }); return; }

    const pendingReq = await prisma.organizerBoardJoinRequest.findFirst({
      where: { boardId, userId, status: 'PENDING' },
    });
    if (pendingReq) { res.status(400).json({ success: false, message: 'Você já tem uma solicitação pendente.' }); return; }

    const joinReq = await prisma.organizerBoardJoinRequest.create({
      data: { boardId, userId, message: message || null },
      include: { user: { select: { id: true, name: true, email: true } }, board: { select: { id: true, name: true } } },
    });

    res.status(201).json({ success: true, data: joinReq });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/boards/:id/join-requests', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const boardId = req.params['id']!;
    if (!(await requireBoardAdminAccess(req, res, boardId))) return;

    const requests = await prisma.organizerBoardJoinRequest.findMany({
      where: { boardId },
      include: {
        user: { select: { id: true, name: true, email: true } },
        reviewedBy: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    res.json({ success: true, data: requests });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.patch('/join-requests/:requestId', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const requestId = req.params['requestId']!;
    const { action } = req.body;
    if (!['accept', 'reject'].includes(action)) {
      res.status(400).json({ success: false, message: 'action must be accept or reject.' }); return;
    }

    const joinReq = await prisma.organizerBoardJoinRequest.findUnique({ where: { id: requestId } });
    if (!joinReq) { res.status(404).json({ success: false, message: 'Solicitação não encontrada.' }); return; }
    if (joinReq.status !== 'PENDING') { res.status(400).json({ success: false, message: 'Solicitação já foi processada.' }); return; }

    if (!(await requireBoardAdminAccess(req, res, joinReq.boardId))) return;

    if (action === 'accept') {
      await prisma.$transaction([
        prisma.organizerBoardJoinRequest.update({
          where: { id: requestId },
          data: { status: 'ACCEPTED', reviewedById: req.user!.id, reviewedAt: new Date() },
        }),
        prisma.organizerBoardMember.create({
          data: { boardId: joinReq.boardId, userId: joinReq.userId, role: 'MEMBER' },
        }),
      ]);
    } else {
      await prisma.organizerBoardJoinRequest.update({
        where: { id: requestId },
        data: { status: 'REJECTED', reviewedById: req.user!.id, reviewedAt: new Date() },
      });
    }

    res.json({ success: true, message: action === 'accept' ? 'Solicitação aceita.' : 'Solicitação rejeitada.' });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── Share Personal List → Board (batch) ─────────────────────────────────────

router.post('/boards/:boardId/share-personal-list', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const boardId = req.params['boardId']!;
    const userId = req.user!.id;

    const board = await prisma.organizerBoard.findUnique({
      where: { id: boardId },
      select: { id: true, name: true, areaId: true },
    });
    if (!board) { res.status(404).json({ success: false, message: 'Quadro não encontrado.' }); return; }
    if (!(await requireBoardWriteAccess(req, res, boardId))) return;

    const { name, color, description, cards } = req.body as {
      name: string;
      color?: string;
      description?: string;
      cards?: { title: string; description?: string; dueDate?: string; startDate?: string; cardColor?: string }[];
    };
    if (!name) { res.status(400).json({ success: false, message: 'name required.' }); return; }

    const result = await prisma.$transaction(async (tx) => {
      const maxPos = await tx.organizerList.aggregate({ where: { boardId }, _max: { position: true } });
      const list = await tx.organizerList.create({
        data: {
          boardId,
          name,
          color: color || '#c7d2fe',
          description: description || null,
          position: (maxPos._max.position ?? -1) + 1,
        },
      });

      const createdCardIds: string[] = [];
      const shareRefDate = new Date();
      if (cards && cards.length > 0) {
        for (let i = 0; i < cards.length; i++) {
          const c = cards[i]!;
          const created = await tx.organizerCard.create({
            data: {
              listId: list.id,
              title: c.title,
              description: c.description || null,
              dueDate: c.dueDate ? new Date(c.dueDate) : null,
              startDate: c.startDate ? new Date(c.startDate) : null,
              cardColor: c.cardColor || null,
              createdById: userId,
              position: i,
            },
          });
          await applyRecurringChecklistTemplatesOnCardCreate(tx, {
            cardId: created.id,
            listId: list.id,
            createdById: userId,
            referenceDate: shareRefDate,
          });
          createdCardIds.push(created.id);
        }
      }

      return { list, createdCardIds };
    });

    res.status(201).json({
      success: true,
      data: {
        listId: result.list.id,
        listName: result.list.name,
        boardId: board.id,
        boardName: board.name,
        cardsCreated: result.createdCardIds.length,
        cardIds: result.createdCardIds,
      },
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── Lists ────────────────────────────────────────────────────────────────────

router.post('/boards/:boardId/lists', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const boardId = req.params['boardId']!;
    const userId = req.user!.id;

    const board = await prisma.organizerBoard.findUnique({ where: { id: boardId }, select: { id: true } });
    if (!board) { res.status(404).json({ success: false, message: 'Quadro não encontrado.' }); return; }

    if (!isAdmin(req)) {
      const existing = await prisma.organizerBoardMember.findUnique({ where: { boardId_userId: { boardId, userId } } });
      if (!existing) {
        await prisma.organizerBoardMember.create({ data: { boardId, userId, role: 'MEMBER' } });
      }
    }

    const { name, color, description } = req.body;
    if (!name) { res.status(400).json({ success: false, message: 'name required.' }); return; }

    const maxPos = await prisma.organizerList.aggregate({ where: { boardId }, _max: { position: true } });
    const list = await prisma.organizerList.create({
      data: { boardId, name, color: color || '#6366f1', description: description || null, position: (maxPos._max.position ?? -1) + 1 },
      include: { cards: true },
    });
    res.status(201).json({ success: true, data: list });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/lists/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const listId = req.params['id']!;
    const list = await prisma.organizerList.findUnique({
      where: { id: listId },
      include: {
        cards: {
          orderBy: { position: 'asc' },
          include: {
            assignedTo: { select: { id: true, name: true, email: true } },
            createdBy: { select: { id: true, name: true } },
            labels: { include: { label: true } },
            checklists: { include: { items: { orderBy: { position: 'asc' } } } },
          },
        },
      },
    });
    if (!list) { res.status(404).json({ success: false, message: 'List not found.' }); return; }
    res.json({ success: true, data: list });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.patch('/lists/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const listId = req.params['id']!;
    const boardId = await getBoardIdFromList(listId);
    if (!boardId) { res.status(404).json({ success: false, message: 'List not found.' }); return; }
    if (!(await requireBoardWriteAccess(req, res, boardId))) return;

    const { name, color, description, coverImage, position } = req.body;
    const list = await prisma.organizerList.update({
      where: { id: listId },
      data: {
        ...(name !== undefined && { name }),
        ...(color !== undefined && { color }),
        ...(description !== undefined && { description }),
        ...(coverImage !== undefined && { coverImage }),
        ...(position !== undefined && { position }),
      },
    });
    res.json({ success: true, data: list });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/lists/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const listId = req.params['id']!;
    const boardId = await getBoardIdFromList(listId);
    if (!boardId) { res.status(404).json({ success: false, message: 'List not found.' }); return; }
    if (!(await requireBoardWriteAccess(req, res, boardId))) return;

    await prisma.organizerList.delete({ where: { id: listId } });
    res.json({ success: true });
  } catch (err: any) {
    if (err?.code === 'P2025') {
      res.json({ success: true });
      return;
    }
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── Cards ────────────────────────────────────────────────────────────────────

router.post('/lists/:listId/cards', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const listId = req.params['listId']!;
    const boardId = await getBoardIdFromList(listId);
    if (!boardId) { res.status(404).json({ success: false, message: 'List not found.' }); return; }

    const userId = req.user!.id;
    if (!isAdmin(req)) {
      const existing = await prisma.organizerBoardMember.findUnique({ where: { boardId_userId: { boardId, userId } } });
      if (!existing) {
        await prisma.organizerBoardMember.create({ data: { boardId, userId, role: 'MEMBER' } });
      }
    }

    const { title, description, cardColor, assignedToId, dueDate, startDate } = req.body;
    if (!title) { res.status(400).json({ success: false, message: 'title required.' }); return; }

    const maxPos = await prisma.organizerCard.aggregate({ where: { listId }, _max: { position: true } });
    const positionNext = (maxPos._max.position ?? -1) + 1;
    const createdById = req.user!.id;
    const refDate = new Date();

    const card = await prisma.$transaction(async (tx) => {
      const created = await tx.organizerCard.create({
        data: {
          listId,
          title,
          description: description || null,
          cardColor: cardColor || null,
          assignedToId: assignedToId || null,
          dueDate: dueDate ? new Date(dueDate) : null,
          startDate: startDate ? new Date(startDate) : null,
          createdById,
          position: positionNext,
        },
      });
      await applyRecurringChecklistTemplatesOnCardCreate(tx, {
        cardId: created.id,
        listId,
        createdById,
        referenceDate: refDate,
      });
      return tx.organizerCard.findUnique({
        where: { id: created.id },
        include: CARD_INCLUDE_LIGHT,
      });
    });

    if (!card) {
      res.status(500).json({ success: false, message: 'Card não encontrado após criação.' });
      return;
    }
    res.status(201).json({ success: true, data: card });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/cards/:id/full', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const cardId = req.params['id']!;
    const cardWithBoard = await prisma.organizerCard.findUnique({
      where: { id: cardId },
      select: { id: true, list: { select: { boardId: true } } },
    });
    if (!cardWithBoard?.list?.boardId) { res.status(404).json({ success: false, message: 'Card not found.' }); return; }
    if (!(await requireBoardWriteAccess(req, res, cardWithBoard.list.boardId))) return;
    let card;
    try {
      card = await prisma.organizerCard.findUnique({ where: { id: cardId }, include: CARD_FULL_INCLUDE });
    } catch (err) {
      if (!isMissingOrganizerOptionalTableError(err)) throw err;
      card = await prisma.organizerCard.findUnique({
        where: { id: cardId },
        include: {
          ...CARD_INCLUDE_LIGHT,
          delegationAsSource: undefined as any,
          delegationAsMirror: undefined as any,
        },
      });
    }
    if (!card) { res.status(404).json({ success: false, message: 'Card not found.' }); return; }
    res.json({ success: true, data: card });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.patch('/cards/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const cardId = req.params['id']!;
    const boardId = await getBoardIdFromCard(cardId);
    if (!boardId) { res.status(404).json({ success: false, message: 'Card not found.' }); return; }
    if (!(await requireBoardWriteAccess(req, res, boardId))) return;

    const mirrorDel = await getMirrorDelegationByMirrorCardId(cardId);
    if (mirrorDel) {
      const body = req.body ?? {};
      const keys = Object.keys(body).filter((k) => body[k] !== undefined);
      const onlyCompletedTrue =
        keys.length === 1 && keys[0] === 'completed' && body.completed === true;
      if (!onlyCompletedTrue) {
        res.status(403).json({
          success: false,
          message:
            'Card espelho de delegação: só é permitido concluir (checkbox ou hub). Não é possível editar título, descrição, prazo ou demais campos.',
        });
        return;
      }
      const r = await completeDelegationForUser(mirrorDel.id, req.user!.id, isAdmin(req));
      if (!r.ok) {
        res.status(r.status).json({ success: false, message: r.message });
        return;
      }
      void notifyDelegationCompletedToAssigner(mirrorDel.id, mirrorDel.assignedByUserId, req.user!.id);
      const card = await prisma.organizerCard.findUnique({
        where: { id: cardId },
        include: CARD_INCLUDE_LIGHT,
      });
      res.json({ success: true, data: card });
      return;
    }

    const { title, description, coverImage, cardColor, position, startDate, dueDate, assignedToId, completed } = req.body;
    const data: any = {};
    if (title !== undefined) data.title = title;
    if (description !== undefined) data.description = description;
    if (coverImage !== undefined) data.coverImage = coverImage;
    if (cardColor !== undefined) data.cardColor = cardColor;
    if (position !== undefined) data.position = position;
    if (startDate !== undefined) data.startDate = startDate ? new Date(startDate) : null;
    if (dueDate !== undefined) data.dueDate = dueDate ? new Date(dueDate) : null;
    if (assignedToId !== undefined) data.assignedToId = assignedToId || null;
    if (completed !== undefined) {
      data.completed = completed;
      data.completedAt = completed ? new Date() : null;
    }

    const card = await prisma.organizerCard.update({
      where: { id: cardId },
      data,
      include: CARD_INCLUDE_LIGHT,
    });
    res.json({ success: true, data: card });
  } catch (err: any) {
    if (err?.code === 'P2025') {
      res.status(404).json({ success: false, message: 'Card não encontrado.' });
      return;
    }
    res.status(500).json({ success: false, message: err.message });
  }
});

router.patch('/cards/:id/move', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const cardId = req.params['id']!;
    const boardId = await getBoardIdFromCard(cardId);
    if (!boardId) { res.status(404).json({ success: false, message: 'Card not found.' }); return; }
    if (!(await requireBoardWriteAccess(req, res, boardId))) return;
    if (await isMirrorCard(cardId)) {
      res.status(403).json({ success: false, message: 'Não é possível mover um card espelho de delegação.' });
      return;
    }

    const { listId, position } = req.body;
    const card = await prisma.organizerCard.update({
      where: { id: cardId },
      data: { listId, position: position ?? 0 },
    });
    res.json({ success: true, data: card });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/cards/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const cardId = req.params['id']!;
    const boardId = await getBoardIdFromCard(cardId);
    if (!boardId) { res.status(404).json({ success: false, message: 'Card not found.' }); return; }
    if (await isMirrorCard(cardId)) {
      res.status(403).json({ success: false, message: 'Cards espelho de delegação não podem ser excluídos.' });
      return;
    }
    const card = await prisma.organizerCard.findUnique({ where: { id: cardId }, select: { createdById: true } });
    if (!isAdmin(req) && card?.createdById !== req.user!.id) {
      if (!(await requireBoardAdminAccess(req, res, boardId))) return;
    } else {
      if (!(await requireBoardWriteAccess(req, res, boardId))) return;
    }

    await prisma.organizerCard.delete({ where: { id: cardId } });
    res.json({ success: true });
  } catch (err: any) {
    if (err?.code === 'P2025') {
      res.json({ success: true });
      return;
    }
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── Checklists ───────────────────────────────────────────────────────────────

router.post('/cards/:cardId/checklists', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const cardId = req.params['cardId']!;
    const boardId = await getBoardIdFromCard(cardId);
    if (!boardId) { res.status(404).json({ success: false, message: 'Card not found.' }); return; }
    if (!(await requireBoardWriteAccess(req, res, boardId))) return;
    if (await isMirrorCard(cardId)) {
      res.status(403).json({ success: false, message: 'Checklists não podem ser alterados em cards espelho de delegação.' });
      return;
    }

    const { title } = req.body;
    const maxPos = await prisma.organizerChecklist.aggregate({ where: { cardId }, _max: { position: true } });
    const checklist = await prisma.organizerChecklist.create({
      data: { cardId, title: title || 'Checklist', position: (maxPos._max.position ?? -1) + 1 },
      include: { items: { orderBy: { position: 'asc' } } },
    });
    res.status(201).json({ success: true, data: checklist });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.patch('/checklists/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const clId = req.params['id']!;
    const { boardId, cardId: cid } = await getBoardAndCardFromChecklist(clId);
    if (!boardId) { res.status(404).json({ success: false, message: 'Checklist not found.' }); return; }
    if (!(await requireBoardWriteAccess(req, res, boardId))) return;
    if (cid && (await isMirrorCard(cid))) {
      res.status(403).json({ success: false, message: 'Checklists não podem ser alterados em cards espelho de delegação.' });
      return;
    }

    const { title } = req.body;
    const checklist = await prisma.organizerChecklist.update({
      where: { id: clId },
      data: { ...(title !== undefined && { title }) },
      include: { items: { orderBy: { position: 'asc' } } },
    });
    res.json({ success: true, data: checklist });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/checklists/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const clId = req.params['id']!;
    const { boardId, cardId: cid } = await getBoardAndCardFromChecklist(clId);
    if (!boardId) { res.status(404).json({ success: false, message: 'Checklist not found.' }); return; }
    if (cid && (await isMirrorCard(cid))) {
      res.status(403).json({ success: false, message: 'Checklists não podem ser alterados em cards espelho de delegação.' });
      return;
    }
    if (!(await requireBoardWriteAccess(req, res, boardId))) return;

    await prisma.organizerChecklist.delete({ where: { id: clId } });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/checklists/:id/items', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const checklistId = req.params['id']!;
    const { boardId, cardId: cid } = await getBoardAndCardFromChecklist(checklistId);
    if (!boardId) { res.status(404).json({ success: false, message: 'Checklist not found.' }); return; }
    if (!(await requireBoardWriteAccess(req, res, boardId))) return;
    if (cid && (await isMirrorCard(cid))) {
      res.status(403).json({ success: false, message: 'Checklists não podem ser alterados em cards espelho de delegação.' });
      return;
    }

    const { text, dueDate, complexity } = req.body;
    if (!text) { res.status(400).json({ success: false, message: 'text required.' }); return; }
    const validComplexities = ['LOW', 'MEDIUM', 'HIGH'];
    const cplx = validComplexities.includes(complexity) ? complexity : 'MEDIUM';
    const maxPos = await prisma.organizerChecklistItem.aggregate({ where: { checklistId }, _max: { position: true } });
    const created = await prisma.organizerChecklistItem.create({
      data: { checklistId, text, complexity: cplx, dueDate: dueDate ? new Date(dueDate) : null, position: (maxPos._max.position ?? -1) + 1 },
    });
    const item = await findChecklistItemForResponse(created.id);
    res.status(201).json({ success: true, data: item });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.patch('/checklist-items/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const itemId = req.params['id']!;
    const item = await prisma.organizerChecklistItem.findUnique({
      where: { id: itemId },
      select: {
        checked: true,
        text: true,
        checklist: {
          select: {
            card: {
              select: {
                id: true,
                title: true,
                list: { select: { boardId: true, board: { select: { name: true } } } },
              },
            },
          },
        },
      },
    });
    const boardId = item?.checklist?.card?.list?.boardId;
    if (!boardId) { res.status(404).json({ success: false, message: 'Item not found.' }); return; }
    if (!(await requireBoardWriteAccess(req, res, boardId))) return;
    const cid = item?.checklist?.card?.id;
    if (cid && (await isMirrorCard(cid))) {
      res.status(403).json({ success: false, message: 'Checklists não podem ser alterados em cards espelho de delegação.' });
      return;
    }

    const { text, checked, dueDate, position, assigneeUserId, complexity } = req.body as {
      text?: string;
      checked?: boolean;
      dueDate?: string | null;
      position?: number;
      assigneeUserId?: string | null;
      complexity?: string;
    };

    const validComplexities = ['LOW', 'MEDIUM', 'HIGH'];
    const prevChecked = item.checked;
    const nextChecked = typeof checked === 'boolean' ? checked : item.checked;

    if (assigneeUserId !== undefined) {
      const raw = assigneeUserId;
      if (raw === null || raw === '') {
        await prisma.organizerChecklistItemAssignment.deleteMany({ where: { checklistItemId: itemId } });
      } else {
        const member = await prisma.organizerBoardMember.findUnique({
          where: { boardId_userId: { boardId, userId: raw } },
        });
        if (!member && !isAdmin(req)) {
          res.status(403).json({ success: false, message: 'O responsável precisa ser membro deste quadro.' });
          return;
        }
        const prevAssign = await prisma.organizerChecklistItemAssignment.findUnique({
          where: { checklistItemId: itemId },
        });
        const upserted = await prisma.organizerChecklistItemAssignment.upsert({
          where: { checklistItemId: itemId },
          create: {
            checklistItemId: itemId,
            assignedByUserId: req.user!.id,
            assigneeUserId: raw,
            status: nextChecked ? 'DONE' : 'PENDING',
            completedAt: nextChecked ? new Date() : null,
          },
          update: {
            assigneeUserId: raw,
            assignedByUserId: req.user!.id,
            status: nextChecked ? 'DONE' : 'PENDING',
            completedAt: nextChecked ? new Date() : null,
          },
        });
        const assigneeChanged = !prevAssign || prevAssign.assigneeUserId !== raw;
        if (assigneeChanged && raw !== req.user!.id) {
          const assignerLabel = (req.user?.name && req.user.name.trim()) || req.user?.email || 'Alguém';
          const cardTitle = item.checklist?.card?.title ?? 'Card';
          const boardName = item.checklist?.card?.list?.board?.name ?? 'Quadro';
          void notifyChecklistItemAssigned({
            assignmentId: upserted.id,
            assigneeUserId: raw,
            assignerLabel,
            cardTitle,
            itemText: typeof text === 'string' ? text.slice(0, 500) : item.text.slice(0, 500),
            boardName,
          });
        }
      }
    }

    const completedAtData: { completedAt?: Date | null } = {};
    if (typeof checked === 'boolean') {
      if (checked && !prevChecked) completedAtData.completedAt = new Date();
      else if (!checked && prevChecked) completedAtData.completedAt = null;
    }

    const updated = await prisma.organizerChecklistItem.update({
      where: { id: itemId },
      data: {
        ...(text !== undefined && { text }),
        ...(checked !== undefined && { checked }),
        ...(dueDate !== undefined && { dueDate: dueDate ? new Date(dueDate) : null }),
        ...(position !== undefined && { position }),
        ...(complexity !== undefined && validComplexities.includes(complexity) && { complexity }),
        ...completedAtData,
      },
    });

    const ass = await prisma.organizerChecklistItemAssignment.findUnique({ where: { checklistItemId: itemId } });
    if (ass) {
      await prisma.organizerChecklistItemAssignment.update({
        where: { id: ass.id },
        data: {
          status: updated.checked ? 'DONE' : 'PENDING',
          completedAt: updated.checked ? new Date() : null,
        },
      });
    }

    const finalItem = await findChecklistItemForResponse(itemId);

    if (
      finalItem &&
      typeof checked === 'boolean' &&
      checked === true &&
      prevChecked === false &&
      finalItem.assignment &&
      finalItem.assignment.assigneeUserId === req.user!.id &&
      finalItem.assignment.assignedByUserId !== req.user!.id
    ) {
      const finisher = await prisma.user.findUnique({
        where: { id: req.user!.id },
        select: { name: true, email: true },
      });
      const finisherLabel = (finisher?.name && finisher.name.trim()) || finisher?.email || 'O responsável';
      void notifyChecklistItemDoneToAssigner({
        assignmentId: finalItem.assignment.id,
        assignedByUserId: finalItem.assignment.assignedByUserId,
        finisherLabel,
        cardTitle: item.checklist?.card?.title ?? 'Card',
        itemText: finalItem.text.slice(0, 500),
      });
    }

    if (
      finalItem &&
      typeof checked === 'boolean' &&
      checked === true &&
      prevChecked === false &&
      finalItem.assignment &&
      finalItem.assignment.assignedByUserId === req.user!.id &&
      finalItem.assignment.assigneeUserId !== req.user!.id
    ) {
      const assigner = await prisma.user.findUnique({
        where: { id: req.user!.id },
        select: { name: true, email: true },
      });
      const assignerLabel = (assigner?.name && assigner.name.trim()) || assigner?.email || 'Quem atribuiu';
      void notifyChecklistItemDoneByAssignerToAssignee({
        assignmentId: finalItem.assignment.id,
        assigneeUserId: finalItem.assignment.assigneeUserId,
        assignerLabel,
        cardTitle: item.checklist?.card?.title ?? 'Card',
        itemText: finalItem.text.slice(0, 500),
      });
    }

    res.json({ success: true, data: finalItem });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/checklist-items/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const itemId = req.params['id']!;
    const item = await prisma.organizerChecklistItem.findUnique({
      where: { id: itemId },
      select: { checklist: { select: { card: { select: { id: true, list: { select: { boardId: true } } } } } } },
    });
    const boardId = item?.checklist?.card?.list?.boardId;
    if (!boardId) { res.status(404).json({ success: false, message: 'Item not found.' }); return; }
    if (!(await requireBoardWriteAccess(req, res, boardId))) return;
    const cid = item?.checklist?.card?.id;
    if (cid && (await isMirrorCard(cid))) {
      res.status(403).json({ success: false, message: 'Checklists não podem ser alterados em cards espelho de delegação.' });
      return;
    }

    await prisma.organizerChecklistItem.delete({ where: { id: itemId } });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── Checklist item comments & attachments ──────────────────────────────────

router.post('/checklist-items/:itemId/comments', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const itemId = req.params['itemId']!;
    const { boardId, cardId: cid } = await getBoardAndCardFromChecklistItem(itemId);
    if (!boardId) { res.status(404).json({ success: false, message: 'Item not found.' }); return; }
    if (!(await requireBoardWriteAccess(req, res, boardId))) return;
    if (cid && (await isMirrorCard(cid))) {
      res.status(403).json({ success: false, message: 'Checklists não podem ser alterados em cards espelho de delegação.' });
      return;
    }
    const { text } = req.body;
    if (!text || typeof text !== 'string') {
      res.status(400).json({ success: false, message: 'text required.' });
      return;
    }
    const comment = await prisma.organizerChecklistItemComment.create({
      data: { checklistItemId: itemId, userId: req.user!.id, text },
      include: { user: { select: { id: true, name: true } } },
    });
    const full = await findChecklistItemForResponse(itemId);
    try {
      const ass = await prisma.organizerChecklistItemAssignment.findUnique({
        where: { checklistItemId: itemId },
        select: { id: true, assigneeUserId: true, assignedByUserId: true },
      });
      if (ass) {
        const author = await prisma.user.findUnique({
          where: { id: req.user!.id },
          select: { name: true, email: true },
        });
        const authorLabel = (author?.name && author.name.trim()) || author?.email || 'Alguém';
        const meta = await prisma.organizerChecklistItem.findUnique({
          where: { id: itemId },
          select: { text: true, checklist: { select: { card: { select: { title: true } } } } },
        });
        void notifyChecklistItemCommentToCounterpart({
          assignmentId: ass.id,
          assigneeUserId: ass.assigneeUserId,
          assignedByUserId: ass.assignedByUserId,
          commenterId: req.user!.id,
          authorLabel,
          cardTitle: meta?.checklist?.card?.title ?? 'Card',
          itemText: (meta?.text ?? '').slice(0, 500),
          snippet: text,
        });
      }
    } catch {
      /* tabela opcional */
    }
    res.status(201).json({ success: true, data: comment, item: full });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/checklist-item-comments/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const commentId = req.params['id']!;
    const row = await prisma.organizerChecklistItemComment.findUnique({
      where: { id: commentId },
      select: {
        userId: true,
        checklistItem: {
          select: {
            id: true,
            checklist: { select: { card: { select: { id: true, list: { select: { boardId: true } } } } } },
          },
        },
      },
    });
    if (!row) { res.status(404).json({ success: false, message: 'Comment not found.' }); return; }
    const boardId = row.checklistItem?.checklist?.card?.list?.boardId;
    if (!boardId) { res.status(404).json({ success: false, message: 'Comment not found.' }); return; }
    if (!isAdmin(req) && row.userId !== req.user!.id) {
      if (!(await requireBoardAdminAccess(req, res, boardId))) return;
    }
    await prisma.organizerChecklistItemComment.delete({ where: { id: commentId } });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/checklist-items/:itemId/attachments', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const itemId = req.params['itemId']!;
    const { boardId, cardId: cid } = await getBoardAndCardFromChecklistItem(itemId);
    if (!boardId) { res.status(404).json({ success: false, message: 'Item not found.' }); return; }
    if (!(await requireBoardWriteAccess(req, res, boardId))) return;
    if (cid && (await isMirrorCard(cid))) {
      res.status(403).json({ success: false, message: 'Checklists não podem ser alterados em cards espelho de delegação.' });
      return;
    }
    const { fileName, fileUrl, fileSize } = req.body;
    if (!fileName || !fileUrl) {
      res.status(400).json({ success: false, message: 'fileName and fileUrl are required.' });
      return;
    }
    const attachment = await prisma.organizerChecklistItemAttachment.create({
      data: {
        checklistItemId: itemId,
        fileName,
        fileUrl,
        fileSize: fileSize ?? null,
        uploadedById: req.user!.id,
      },
      include: { uploadedBy: { select: { id: true, name: true } } },
    });
    const full = await findChecklistItemForResponse(itemId);
    res.json({ success: true, data: attachment, item: full });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/checklist-item-attachments/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = req.params['id']!;
    const att = await prisma.organizerChecklistItemAttachment.findUnique({
      where: { id },
      select: {
        uploadedById: true,
        checklistItem: {
          select: {
            checklist: { select: { card: { select: { list: { select: { boardId: true } } } } } },
          },
        },
      },
    });
    if (!att) { res.status(404).json({ success: false, message: 'Attachment not found.' }); return; }
    const boardId = att.checklistItem?.checklist?.card?.list?.boardId;
    if (!boardId) { res.status(404).json({ success: false, message: 'Attachment not found.' }); return; }
    if (!isAdmin(req) && att.uploadedById !== req.user!.id) {
      if (!(await requireBoardAdminAccess(req, res, boardId))) return;
    }
    await prisma.organizerChecklistItemAttachment.delete({ where: { id } });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── Comments ─────────────────────────────────────────────────────────────────

router.post('/cards/:cardId/comments', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const cardId = req.params['cardId']!;
    const boardId = await getBoardIdFromCard(cardId);
    if (!boardId) { res.status(404).json({ success: false, message: 'Card not found.' }); return; }
    if (!(await requireBoardWriteAccess(req, res, boardId))) return;

    const { text } = req.body;
    if (!text) { res.status(400).json({ success: false, message: 'text required.' }); return; }
    const comment = await prisma.organizerComment.create({
      data: { cardId, userId: req.user!.id, text },
      include: { user: { select: { id: true, name: true } } },
    });
    const cardRow = await prisma.organizerCard.findUnique({
      where: { id: cardId },
      select: { title: true },
    });
    const author = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: { name: true, email: true },
    });
    const authorLabel = (author?.name && author.name.trim()) || author?.email || 'Alguém';
    void notifyCardCommentOnDelegationIfAny({
      cardId,
      commenterId: req.user!.id,
      authorLabel,
      cardTitle: cardRow?.title ?? 'Card',
      snippet: text,
    });
    res.status(201).json({ success: true, data: comment });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/comments/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const commentId = req.params['id']!;
    const comment = await prisma.organizerComment.findUnique({
      where: { id: commentId },
      select: { userId: true, card: { select: { list: { select: { boardId: true } } } } },
    });
    if (!comment) { res.status(404).json({ success: false, message: 'Comment not found.' }); return; }

    const boardId = comment.card?.list?.boardId;
    if (!isAdmin(req) && comment.userId !== req.user!.id) {
      if (!boardId || !(await requireBoardAdminAccess(req, res, boardId))) return;
    }

    await prisma.organizerComment.delete({ where: { id: commentId } });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── Labels ───────────────────────────────────────────────────────────────────

router.post('/boards/:boardId/labels', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const boardId = req.params['boardId']!;
    if (!(await requireBoardWriteAccess(req, res, boardId))) return;

    const { name, color } = req.body;
    if (!name || !color) { res.status(400).json({ success: false, message: 'name and color required.' }); return; }
    const label = await prisma.organizerLabel.create({
      data: { boardId, name, color },
    });
    res.status(201).json({ success: true, data: label });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/labels/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const label = await prisma.organizerLabel.findUnique({ where: { id: req.params['id']! }, select: { boardId: true } });
    if (!label) { res.status(404).json({ success: false, message: 'Label not found.' }); return; }
    if (!(await requireBoardAdminAccess(req, res, label.boardId))) return;

    await prisma.organizerLabel.delete({ where: { id: req.params['id']! } });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/cards/:cardId/labels/:labelId', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const cardId = req.params['cardId']!;
    const boardId = await getBoardIdFromCard(cardId);
    if (!boardId) { res.status(404).json({ success: false, message: 'Card not found.' }); return; }
    if (!(await requireBoardWriteAccess(req, res, boardId))) return;
    if (await isMirrorCard(cardId)) {
      res.status(403).json({ success: false, message: 'Labels não podem ser alteradas em cards espelho de delegação.' });
      return;
    }

    await prisma.organizerCardLabel.create({
      data: { cardId, labelId: req.params['labelId']! },
    });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/cards/:cardId/labels/:labelId', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const cardId = req.params['cardId']!;
    const boardId = await getBoardIdFromCard(cardId);
    if (!boardId) { res.status(404).json({ success: false, message: 'Card not found.' }); return; }
    if (!(await requireBoardWriteAccess(req, res, boardId))) return;
    if (await isMirrorCard(cardId)) {
      res.status(403).json({ success: false, message: 'Labels não podem ser alteradas em cards espelho de delegação.' });
      return;
    }

    await prisma.organizerCardLabel.delete({
      where: { cardId_labelId: { cardId, labelId: req.params['labelId']! } },
    });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── Attachments ──────────────────────────────────────────────────────────────

router.post('/cards/:cardId/attachments', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const cardId = req.params['cardId']!;
    const boardId = await getBoardIdFromCard(cardId);
    if (!boardId) { res.status(404).json({ success: false, message: 'Card not found.' }); return; }
    if (!(await requireBoardWriteAccess(req, res, boardId))) return;

    const { fileName, fileUrl, fileSize } = req.body;
    if (!fileName || !fileUrl) {
      res.status(400).json({ success: false, message: 'fileName and fileUrl are required.' });
      return;
    }

    const attachment = await prisma.organizerAttachment.create({
      data: {
        cardId,
        fileName,
        fileUrl,
        fileSize: fileSize ?? null,
        uploadedById: req.user!.id,
      },
      include: { uploadedBy: { select: { id: true, name: true } } },
    });
    res.json({ success: true, data: attachment });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/attachments/:attachmentId', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const attachment = await prisma.organizerAttachment.findUnique({
      where: { id: req.params['attachmentId']! },
      include: { card: { select: { list: { select: { boardId: true } } } } },
    });
    if (!attachment) { res.status(404).json({ success: false, message: 'Attachment not found.' }); return; }
    const boardId = attachment.card.list.boardId;
    if (!(await requireBoardWriteAccess(req, res, boardId))) return;

    await prisma.organizerAttachment.delete({ where: { id: attachment.id } });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── Delegações cross-board (espelho + acompanhamento) ───────────────────────

/** Cria card espelho no quadro alvo e registro de delegação */
router.post('/cards/:cardId/delegate', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const cardId = req.params['cardId']!;
    const { targetBoardId, targetListId, assigneeUserId, dueDate } = req.body ?? {};
    if (!targetBoardId || !targetListId || !assigneeUserId) {
      res.status(400).json({ success: false, message: 'targetBoardId, targetListId e assigneeUserId são obrigatórios.' });
      return;
    }

    const source = await prisma.organizerCard.findUnique({
      where: { id: cardId },
      include: { list: { include: { board: { select: { id: true, name: true } } } } },
    });
    if (!source) {
      res.status(404).json({ success: false, message: 'Card não encontrado.' });
      return;
    }

    const srcBoardId = source.list.boardId;
    if (!(await requireBoardWriteAccess(req, res, srcBoardId))) return;

    if (await getMirrorDelegationByMirrorCardId(cardId)) {
      res.status(403).json({ success: false, message: 'Não é possível delegar um card espelho.' });
      return;
    }

    let existing: Awaited<ReturnType<typeof prisma.organizerCardDelegation.findUnique>>;
    try {
      existing = await prisma.organizerCardDelegation.findUnique({ where: { sourceCardId: cardId } });
    } catch (err) {
      if (isMissingOrganizerOptionalTableError(err)) {
        res.status(503).json({ success: false, message: MSG_ORGANIZER_DELEGATION_TABLE_MISSING });
        return;
      }
      throw err;
    }
    if (existing) {
      res.status(400).json({ success: false, message: 'Este card já possui uma delegação ativa.' });
      return;
    }

    const list = await prisma.organizerList.findUnique({ where: { id: targetListId } });
    if (!list || list.boardId !== targetBoardId) {
      res.status(400).json({ success: false, message: 'Lista inválida para o quadro informado.' });
      return;
    }

    if (!(await requireBoardWriteAccess(req, res, targetBoardId))) return;

    const assigneeMember = await prisma.organizerBoardMember.findUnique({
      where: { boardId_userId: { boardId: targetBoardId, userId: assigneeUserId } },
    });
    if (!assigneeMember && !isAdmin(req)) {
      res.status(403).json({ success: false, message: 'O responsável precisa ser membro do quadro de destino.' });
      return;
    }

    const maxPos = await prisma.organizerCard.aggregate({ where: { listId: targetListId }, _max: { position: true } });
    const due = dueDate ? new Date(dueDate) : null;
    const descSnippet = [
      '(Delegado de outro quadro)',
      `Quadro de origem: ${source.list.board.name}`,
      `Título original: ${source.title}`,
      source.description ? `\n\n${source.description}` : '',
    ].join('\n');

    let delegation;
    try {
      delegation = await prisma.$transaction(async (tx) => {
        const mirror = await tx.organizerCard.create({
          data: {
            listId: targetListId,
            title: `[↗] ${source.title}`.slice(0, 500),
            description: descSnippet.slice(0, 8000),
            assignedToId: assigneeUserId,
            dueDate: due,
            createdById: req.user!.id,
            position: (maxPos._max.position ?? -1) + 1,
          },
        });
        return tx.organizerCardDelegation.create({
          data: {
            sourceCardId: cardId,
            targetBoardId,
            targetListId,
            mirrorCardId: mirror.id,
            assigneeUserId,
            assignedByUserId: req.user!.id,
            dueDate: due,
          },
          include: DELEGATION_FULL,
        });
      });
    } catch (err) {
      if (isMissingOrganizerOptionalTableError(err)) {
        res.status(503).json({ success: false, message: MSG_ORGANIZER_DELEGATION_TABLE_MISSING });
        return;
      }
      throw err;
    }

    const assignerLabel = (req.user?.name && req.user.name.trim()) || req.user?.email || 'Alguém';
    const targetBoardName = delegation.targetBoard.name;
    void NotificationService.createNotification({
      userId: assigneeUserId,
      title: 'Nova tarefa delegada (JAP Daily)',
      message: `${assignerLabel} delegou "${source.title}" para você no quadro ${targetBoardName}.`,
      type: 'action',
      data: {
        resourceType: 'organizer_delegation',
        resourceId: delegation.id,
        actionUrl: '/japdaily',
      },
    }).catch(() => {});

    res.status(201).json({ success: true, data: delegation });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/delegations/incoming', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const [cards, checklistAssignments] = await Promise.all([
      prisma.organizerCardDelegation.findMany({
        where: { assigneeUserId: userId, status: { in: ['PENDING', 'DONE', 'CANCELLED'] } },
        orderBy: { updatedAt: 'desc' },
        take: DELEGATION_HUB_MAX_ROWS,
        include: DELEGATION_FULL,
      }).catch(e => { if (!isMissingOrganizerOptionalTableError(e)) throw e; return [] as Awaited<ReturnType<typeof prisma.organizerCardDelegation.findMany>>; }),
      prisma.organizerChecklistItemAssignment.findMany({
        where: { assigneeUserId: userId, status: { in: ['PENDING', 'DONE', 'CANCELLED'] } },
        orderBy: { updatedAt: 'desc' },
        take: DELEGATION_HUB_MAX_ROWS,
        include: CI_ASSIGNMENT_HUB_INCLUDE_LIGHT,
      }).catch(e => { if (!isMissingOrganizerOptionalTableError(e)) throw e; return [] as Awaited<ReturnType<typeof prisma.organizerChecklistItemAssignment.findMany>>; }),
    ]);
    const data = [
      ...cards.map(d => ({ kind: 'CARD' as const, ...d })),
      ...checklistAssignments.map(a => ({ kind: 'CHECKLIST_ITEM' as const, ...a })),
    ]
      .sort((a, b) => hubDelegationMergedSortMs(b) - hubDelegationMergedSortMs(a))
      .slice(0, DELEGATION_HUB_MAX_ROWS);
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/delegations/outgoing', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const [cards, checklistAssignments] = await Promise.all([
      prisma.organizerCardDelegation.findMany({
        where: { assignedByUserId: userId, status: { in: ['PENDING', 'DONE', 'CANCELLED'] } },
        orderBy: { updatedAt: 'desc' },
        take: DELEGATION_HUB_MAX_ROWS,
        include: DELEGATION_FULL,
      }).catch(e => { if (!isMissingOrganizerOptionalTableError(e)) throw e; return [] as Awaited<ReturnType<typeof prisma.organizerCardDelegation.findMany>>; }),
      prisma.organizerChecklistItemAssignment.findMany({
        where: { assignedByUserId: userId, status: { in: ['PENDING', 'DONE', 'CANCELLED'] } },
        orderBy: { updatedAt: 'desc' },
        take: DELEGATION_HUB_MAX_ROWS,
        include: CI_ASSIGNMENT_HUB_INCLUDE_LIGHT,
      }).catch(e => { if (!isMissingOrganizerOptionalTableError(e)) throw e; return [] as Awaited<ReturnType<typeof prisma.organizerChecklistItemAssignment.findMany>>; }),
    ]);
    const data = [
      ...cards.map(d => ({ kind: 'CARD' as const, ...d })),
      ...checklistAssignments.map(a => ({ kind: 'CHECKLIST_ITEM' as const, ...a })),
    ]
      .sort((a, b) => hubDelegationMergedSortMs(b) - hubDelegationMergedSortMs(a))
      .slice(0, DELEGATION_HUB_MAX_ROWS);
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

/** Tarefas delegadas a mim neste quadro (faixa no rodapé do kanban) */
router.get('/boards/:boardId/delegations/incoming', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const boardId = req.params['boardId']!;
    const board = await prisma.organizerBoard.findUnique({
      where: { id: boardId },
      select: { id: true, visibility: true, members: { select: { userId: true } } },
    });
    if (!board) {
      res.status(404).json({ success: false, message: 'Quadro não encontrado.' });
      return;
    }
    const isMember = board.members.some(m => m.userId === req.user!.id);
    if (!isAdmin(req) && !isMember && board.visibility !== 'public') {
      res.status(403).json({ success: false, message: 'Access denied.' });
      return;
    }

    const userId = req.user!.id;
    const [cards, checklistAssignments] = await Promise.all([
      prisma.organizerCardDelegation.findMany({
        where: { targetBoardId: boardId, assigneeUserId: userId, status: { in: ['PENDING', 'DONE', 'CANCELLED'] } },
        orderBy: { updatedAt: 'desc' },
        take: DELEGATION_HUB_MAX_ROWS,
        include: DELEGATION_FULL,
      }).catch(e => { if (!isMissingOrganizerOptionalTableError(e)) throw e; return [] as Awaited<ReturnType<typeof prisma.organizerCardDelegation.findMany>>; }),
      prisma.organizerChecklistItemAssignment.findMany({
        where: { assigneeUserId: userId, status: { in: ['PENDING', 'DONE', 'CANCELLED'] }, checklistItem: { checklist: { card: { list: { boardId } } } } },
        orderBy: { updatedAt: 'desc' },
        take: DELEGATION_HUB_MAX_ROWS,
        include: CI_ASSIGNMENT_HUB_INCLUDE_LIGHT,
      }).catch(e => { if (!isMissingOrganizerOptionalTableError(e)) throw e; return [] as Awaited<ReturnType<typeof prisma.organizerChecklistItemAssignment.findMany>>; }),
    ]);
    const data = [
      ...cards.map(d => ({ kind: 'CARD' as const, ...d })),
      ...checklistAssignments.map(a => ({ kind: 'CHECKLIST_ITEM' as const, ...a })),
    ]
      .sort((a, b) => hubDelegationMergedSortMs(b) - hubDelegationMergedSortMs(a))
      .slice(0, DELEGATION_HUB_MAX_ROWS);
    res.json({ success: true, data });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.patch('/delegations/:id/complete', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = req.params['id']!;
    let delBefore: Awaited<ReturnType<typeof prisma.organizerCardDelegation.findUnique>>;
    try {
      delBefore = await prisma.organizerCardDelegation.findUnique({ where: { id } });
    } catch (err) {
      if (isMissingOrganizerOptionalTableError(err)) {
        res.status(503).json({ success: false, message: MSG_ORGANIZER_DELEGATION_TABLE_MISSING });
        return;
      }
      throw err;
    }
    if (!delBefore) {
      res.status(404).json({ success: false, message: 'Delegação não encontrada.' });
      return;
    }
    const r = await completeDelegationForUser(id, req.user!.id, isAdmin(req));
    if (!r.ok) {
      res.status(r.status).json({ success: false, message: r.message });
      return;
    }

    void notifyDelegationCompletedToAssigner(id, delBefore.assignedByUserId, req.user!.id);

    let updated;
    try {
      updated = await prisma.organizerCardDelegation.findUnique({ where: { id }, include: DELEGATION_FULL });
    } catch (err) {
      if (isMissingOrganizerOptionalTableError(err)) {
        res.status(503).json({ success: false, message: MSG_ORGANIZER_DELEGATION_TABLE_MISSING });
        return;
      }
      throw err;
    }
    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.patch('/delegations/:id/request-extension', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = req.params['id']!;
    const { extensionRequestedDue, extensionNote } = req.body ?? {};
    let del: Awaited<ReturnType<typeof prisma.organizerCardDelegation.findUnique>>;
    try {
      del = await prisma.organizerCardDelegation.findUnique({ where: { id } });
    } catch (err) {
      if (isMissingOrganizerOptionalTableError(err)) {
        res.status(503).json({ success: false, message: MSG_ORGANIZER_DELEGATION_TABLE_MISSING });
        return;
      }
      throw err;
    }
    if (!del) {
      res.status(404).json({ success: false, message: 'Delegação não encontrada.' });
      return;
    }
    if (del.assigneeUserId !== req.user!.id && !isAdmin(req)) {
      res.status(403).json({ success: false, message: 'Apenas o responsável pode solicitar prorrogação.' });
      return;
    }
    if (del.status !== 'PENDING') {
      res.status(400).json({ success: false, message: 'Delegação não está pendente.' });
      return;
    }

    const updated = await prisma.organizerCardDelegation.update({
      where: { id },
      data: {
        extensionRequestedAt: new Date(),
        extensionRequestedDue: extensionRequestedDue ? new Date(extensionRequestedDue) : null,
        extensionNote: typeof extensionNote === 'string' ? extensionNote.slice(0, 2000) : null,
        extensionStatus: 'PENDING',
      },
      include: DELEGATION_FULL,
    });

    const requester = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: { name: true, email: true },
    });
    const requesterLabel = (requester?.name && requester.name.trim()) || requester?.email || 'O responsável';
    const dueStr = updated.extensionRequestedDue
      ? new Date(updated.extensionRequestedDue).toLocaleString('pt-BR')
      : '—';
    void NotificationService.createNotification({
      userId: del.assignedByUserId,
      title: 'Prorrogação de prazo solicitada (JAP Daily)',
      message: `${requesterLabel} pediu alteração de prazo na delegação "${updated.sourceCard?.title ?? 'Tarefa'}". Nova data sugerida: ${dueStr}.`,
      type: 'action',
      data: { resourceType: 'organizer_delegation', resourceId: id, actionUrl: '/japdaily' },
    }).catch(() => {});

    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.patch('/delegations/:id/resolve-extension', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = req.params['id']!;
    const { approve } = req.body ?? {};
    if (typeof approve !== 'boolean') {
      res.status(400).json({ success: false, message: 'approve (boolean) é obrigatório.' });
      return;
    }

    let del: Awaited<ReturnType<typeof prisma.organizerCardDelegation.findUnique>>;
    try {
      del = await prisma.organizerCardDelegation.findUnique({ where: { id } });
    } catch (err) {
      if (isMissingOrganizerOptionalTableError(err)) {
        res.status(503).json({ success: false, message: MSG_ORGANIZER_DELEGATION_TABLE_MISSING });
        return;
      }
      throw err;
    }
    if (!del) {
      res.status(404).json({ success: false, message: 'Delegação não encontrada.' });
      return;
    }
    if (del.assignedByUserId !== req.user!.id && !isAdmin(req)) {
      res.status(403).json({ success: false, message: 'Apenas quem delegou pode aprovar ou recusar.' });
      return;
    }
    if (del.extensionStatus !== 'PENDING') {
      res.status(400).json({ success: false, message: 'Não há solicitação de prorrogação pendente.' });
      return;
    }

    const newDue = approve && del.extensionRequestedDue ? del.extensionRequestedDue : undefined;

    await prisma.organizerCardDelegation.update({
      where: { id },
      data: {
        extensionStatus: approve ? 'APPROVED' : 'REJECTED',
        ...(newDue ? { dueDate: newDue } : {}),
      },
    });

    if (newDue && del.mirrorCardId) {
      await prisma.organizerCard.update({
        where: { id: del.mirrorCardId },
        data: { dueDate: newDue },
      });
    }

    let updated;
    try {
      updated = await prisma.organizerCardDelegation.findUnique({ where: { id }, include: DELEGATION_FULL });
    } catch (err) {
      if (isMissingOrganizerOptionalTableError(err)) {
        res.status(503).json({ success: false, message: MSG_ORGANIZER_DELEGATION_TABLE_MISSING });
        return;
      }
      throw err;
    }

    void NotificationService.createNotification({
      userId: del.assigneeUserId,
      title: approve ? 'Prorrogação aprovada (JAP Daily)' : 'Prorrogação recusada (JAP Daily)',
      message: approve
        ? 'O prazo da delegação foi atualizado conforme solicitado.'
        : 'Quem delegou recusou a alteração de prazo.',
      type: approve ? 'success' : 'warning',
      data: { resourceType: 'organizer_delegation', resourceId: id, actionUrl: '/japdaily' },
    }).catch(() => {});

    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── Productivity Config ────────────────────────────────────────────────────────

const VALID_UNITS = ['minutes', 'hours', 'days', 'weeks', 'months'] as const;

router.get('/boards/:boardId/productivity-config', async (req: AuthRequest, res: Response) => {
  try {
    const boardId = req.params['boardId']!;
    const config = await prisma.organizerBoardProductivityConfig.findUnique({ where: { boardId } });

    const defaults = {
      lowUnit: 'hours', lowValue: 1,
      mediumUnit: 'hours', mediumValue: 4,
      highUnit: 'days', highValue: 2,
    };

    res.json({ success: true, data: config ?? { boardId, ...defaults } });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/boards/:boardId/productivity-config', async (req: AuthRequest, res: Response) => {
  try {
    const boardId = req.params['boardId']!;
    const userId = req.user!.id;

    const board = await prisma.organizerBoard.findUnique({
      where: { id: boardId },
      include: { area: { select: { managerId: true } } },
    });
    if (!board) {
      res.status(404).json({ success: false, message: 'Quadro não encontrado.' });
      return;
    }

    const isAreaManager = board.area?.managerId === userId;
    if (!isAdmin(req) && !isAreaManager) {
      res.status(403).json({ success: false, message: 'Apenas admin ou gestor do setor podem configurar tempos de produtividade.' });
      return;
    }

    const { lowUnit, lowValue, mediumUnit, mediumValue, highUnit, highValue } = req.body;

    for (const u of [lowUnit, mediumUnit, highUnit]) {
      if (!VALID_UNITS.includes(u)) {
        res.status(400).json({ success: false, message: `Unidade inválida: ${u}. Use: ${VALID_UNITS.join(', ')}` });
        return;
      }
    }
    for (const v of [lowValue, mediumValue, highValue]) {
      if (typeof v !== 'number' || v < 1) {
        res.status(400).json({ success: false, message: 'Valores devem ser números positivos.' });
        return;
      }
    }

    const config = await prisma.organizerBoardProductivityConfig.upsert({
      where: { boardId },
      update: { lowUnit, lowValue, mediumUnit, mediumValue, highUnit, highValue, updatedById: userId },
      create: { boardId, lowUnit, lowValue, mediumUnit, mediumValue, highUnit, highValue, updatedById: userId },
    });

    res.json({ success: true, data: config });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

const UNIT_TO_MINUTES: Record<string, number> = {
  minutes: 1, hours: 60, days: 60 * 24, weeks: 60 * 24 * 7, months: 60 * 24 * 30,
};

router.get('/boards/:boardId/productivity-metrics', async (req: AuthRequest, res: Response) => {
  try {
    const boardId = req.params['boardId']!;
    const board = await prisma.organizerBoard.findUnique({
      where: { id: boardId },
      select: { areaId: true, area: { select: { managerId: true } } },
    });
    if (!board) { res.status(404).json({ success: false, message: 'Board not found.' }); return; }
    if (!isAdmin(req) && board.area?.managerId !== req.user!.id) {
      res.status(403).json({ success: false, message: 'Apenas admin ou gestor do setor.' });
      return;
    }

    const [config, completedItems] = await Promise.all([
      prisma.organizerBoardProductivityConfig.findUnique({ where: { boardId } }),
      prisma.organizerChecklistItem.findMany({
        where: {
          checked: true,
          completedAt: { not: null },
          checklist: { card: { list: { boardId } } },
        },
        select: {
          id: true, complexity: true, createdAt: true, completedAt: true,
          assignment: { select: { assigneeUserId: true, assignee: { select: { id: true, name: true } } } },
        },
        orderBy: { completedAt: 'desc' },
        take: 2000,
      }),
    ]);
    const expectedMinutes: Record<string, number> = {
      LOW: (config?.lowValue ?? 1) * (UNIT_TO_MINUTES[config?.lowUnit ?? 'hours'] ?? 60),
      MEDIUM: (config?.mediumValue ?? 4) * (UNIT_TO_MINUTES[config?.mediumUnit ?? 'hours'] ?? 60),
      HIGH: (config?.highValue ?? 2) * (UNIT_TO_MINUTES[config?.highUnit ?? 'days'] ?? 1440),
    };

    const byUser = new Map<string, { name: string; items: { complexity: string; actualMin: number; expectedMin: number }[] }>();
    for (const it of completedItems) {
      const userId = it.assignment?.assigneeUserId ?? '__unassigned__';
      const userName = it.assignment?.assignee?.name ?? 'Não atribuído';
      if (!byUser.has(userId)) byUser.set(userId, { name: userName, items: [] });
      const actualMin = (new Date(it.completedAt!).getTime() - new Date(it.createdAt).getTime()) / 60000;
      const cplxKey = it.complexity ?? 'MEDIUM';
      byUser.get(userId)!.items.push({
        complexity: cplxKey,
        actualMin: Math.max(0, actualMin),
        expectedMin: (expectedMinutes[cplxKey] ?? expectedMinutes['MEDIUM']) || 240,
      });
    }

    const metrics = Array.from(byUser.entries()).map(([userId, { name, items }]) => {
      const total = items.length;
      const onTime = items.filter(i => i.actualMin <= i.expectedMin).length;
      const avgRatio = total > 0 ? items.reduce((s, i) => s + (i.expectedMin > 0 ? i.actualMin / i.expectedMin : 1), 0) / total : 0;
      return { userId, name, total, onTime, late: total - onTime, productivityPct: total > 0 ? Math.round((onTime / total) * 100) : 0, avgRatio: Math.round(avgRatio * 100) / 100 };
    });

    res.json({ success: true, data: { expectedMinutes, metrics } });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
