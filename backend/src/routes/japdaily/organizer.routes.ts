import { Router, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { authenticateToken, AuthRequest } from '../../middleware/auth';
import { requireModuleAccess } from '../../middleware/modulePermission';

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
  return member?.role ?? null;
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

async function getBoardIdFromChecklist(checklistId: string): Promise<string | null> {
  const cl = await prisma.organizerChecklist.findUnique({
    where: { id: checklistId },
    select: { card: { select: { list: { select: { boardId: true } } } } },
  });
  return cl?.card?.list?.boardId ?? null;
}

// ── Includes ─────────────────────────────────────────────────────────────────

const BOARD_DETAIL_INCLUDE = {
  area: { select: { id: true, label: true } },
  createdBy: { select: { id: true, name: true, email: true } },
  members: {
    include: { user: { select: { id: true, name: true, email: true } } },
    orderBy: { addedAt: 'asc' as const },
  },
  labels: true,
  lists: {
    orderBy: { position: 'asc' as const },
    include: {
      cards: {
        orderBy: { position: 'asc' as const },
        include: {
          assignedTo: { select: { id: true, name: true, email: true } },
          createdBy: { select: { id: true, name: true } },
          labels: { include: { label: true } },
          checklists: {
            orderBy: { position: 'asc' as const },
            include: { items: { orderBy: { position: 'asc' as const } } },
          },
          _count: { select: { comments: true, attachments: true } },
        },
      },
    },
  },
  joinRequests: {
    where: { status: 'PENDING' as const },
    include: { user: { select: { id: true, name: true, email: true } } },
    orderBy: { createdAt: 'desc' as const },
  },
};

const CARD_INCLUDE = {
  assignedTo: { select: { id: true, name: true, email: true } },
  createdBy: { select: { id: true, name: true } },
  labels: { include: { label: true } },
  checklists: { include: { items: { orderBy: { position: 'asc' as const } } } },
  comments: { include: { user: { select: { id: true, name: true } } }, orderBy: { createdAt: 'desc' as const } },
  attachments: { include: { uploadedBy: { select: { id: true, name: true } } }, orderBy: { createdAt: 'desc' as const } },
};

// ── Boards ────────────────────────────────────────────────────────────────────

router.get('/boards', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const where: any = { isActive: true };
    if (!isAdmin(req)) {
      where.OR = [
        { members: { some: { userId } } },
        { visibility: 'public' },
      ];
    }

    const boards = await prisma.organizerBoard.findMany({
      where,
      include: {
        area: { select: { id: true, label: true } },
        createdBy: { select: { id: true, name: true } },
        members: { include: { user: { select: { id: true, name: true } } } },
        _count: { select: { lists: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });

    const data = boards.map(b => ({
      ...b,
      cardCount: 0,
      listCount: (b as any)._count?.lists ?? 0,
      memberCount: b.members.length,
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

    const board = await prisma.organizerBoard.create({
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
      include: BOARD_DETAIL_INCLUDE,
    });

    res.status(201).json({ success: true, data: board });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/boards/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const board = await prisma.organizerBoard.findUnique({
      where: { id: req.params['id']! },
      include: BOARD_DETAIL_INCLUDE,
    });
    if (!board) { res.status(404).json({ success: false, message: 'Board not found.' }); return; }

    const isMember = board.members.some(m => m.userId === req.user!.id);
    const isPublic = board.visibility === 'public';
    if (!isAdmin(req) && !isMember && !isPublic) {
      res.status(403).json({ success: false, message: 'Access denied.' }); return;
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
    const board = await prisma.organizerBoard.update({
      where: { id: boardId },
      data: {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description }),
        ...(coverImage !== undefined && { coverImage }),
        ...(boardColor !== undefined && { boardColor }),
        ...(isActive !== undefined && { isActive }),
        ...(visibility !== undefined && { visibility }),
      },
      include: BOARD_DETAIL_INCLUDE,
    });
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

    const board = await prisma.organizerBoard.findUnique({
      where: { id: boardId },
      include: BOARD_DETAIL_INCLUDE,
    });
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

// ── Lists ────────────────────────────────────────────────────────────────────

router.post('/boards/:boardId/lists', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const boardId = req.params['boardId']!;
    if (!(await requireBoardWriteAccess(req, res, boardId))) return;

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
    if (!(await requireBoardAdminAccess(req, res, boardId))) return;

    await prisma.organizerList.delete({ where: { id: listId } });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── Cards ────────────────────────────────────────────────────────────────────

router.post('/lists/:listId/cards', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const listId = req.params['listId']!;
    const boardId = await getBoardIdFromList(listId);
    if (!boardId) { res.status(404).json({ success: false, message: 'List not found.' }); return; }
    if (!(await requireBoardWriteAccess(req, res, boardId))) return;

    const { title, description, cardColor, assignedToId, dueDate, startDate } = req.body;
    if (!title) { res.status(400).json({ success: false, message: 'title required.' }); return; }

    const maxPos = await prisma.organizerCard.aggregate({ where: { listId }, _max: { position: true } });
    const card = await prisma.organizerCard.create({
      data: {
        listId,
        title,
        description: description || null,
        cardColor: cardColor || null,
        assignedToId: assignedToId || null,
        dueDate: dueDate ? new Date(dueDate) : null,
        startDate: startDate ? new Date(startDate) : null,
        createdById: req.user!.id,
        position: (maxPos._max.position ?? -1) + 1,
      },
      include: CARD_INCLUDE,
    });
    res.status(201).json({ success: true, data: card });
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
      include: CARD_INCLUDE,
    });
    res.json({ success: true, data: card });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.patch('/cards/:id/move', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const cardId = req.params['id']!;
    const boardId = await getBoardIdFromCard(cardId);
    if (!boardId) { res.status(404).json({ success: false, message: 'Card not found.' }); return; }
    if (!(await requireBoardWriteAccess(req, res, boardId))) return;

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
    if (!(await requireBoardAdminAccess(req, res, boardId))) return;

    await prisma.organizerCard.delete({ where: { id: cardId } });
    res.json({ success: true });
  } catch (err: any) {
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

    const { title } = req.body;
    const maxPos = await prisma.organizerChecklist.aggregate({ where: { cardId }, _max: { position: true } });
    const checklist = await prisma.organizerChecklist.create({
      data: { cardId, title: title || 'Checklist', position: (maxPos._max.position ?? -1) + 1 },
      include: { items: true },
    });
    res.status(201).json({ success: true, data: checklist });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.patch('/checklists/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const clId = req.params['id']!;
    const boardId = await getBoardIdFromChecklist(clId);
    if (!boardId) { res.status(404).json({ success: false, message: 'Checklist not found.' }); return; }
    if (!(await requireBoardWriteAccess(req, res, boardId))) return;

    const { title } = req.body;
    const checklist = await prisma.organizerChecklist.update({
      where: { id: clId },
      data: { ...(title !== undefined && { title }) },
      include: { items: true },
    });
    res.json({ success: true, data: checklist });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/checklists/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const clId = req.params['id']!;
    const boardId = await getBoardIdFromChecklist(clId);
    if (!boardId) { res.status(404).json({ success: false, message: 'Checklist not found.' }); return; }
    if (!(await requireBoardAdminAccess(req, res, boardId))) return;

    await prisma.organizerChecklist.delete({ where: { id: clId } });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/checklists/:id/items', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const checklistId = req.params['id']!;
    const boardId = await getBoardIdFromChecklist(checklistId);
    if (!boardId) { res.status(404).json({ success: false, message: 'Checklist not found.' }); return; }
    if (!(await requireBoardWriteAccess(req, res, boardId))) return;

    const { text, dueDate } = req.body;
    if (!text) { res.status(400).json({ success: false, message: 'text required.' }); return; }
    const maxPos = await prisma.organizerChecklistItem.aggregate({ where: { checklistId }, _max: { position: true } });
    const item = await prisma.organizerChecklistItem.create({
      data: { checklistId, text, dueDate: dueDate ? new Date(dueDate) : null, position: (maxPos._max.position ?? -1) + 1 },
    });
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
      select: { checklist: { select: { card: { select: { list: { select: { boardId: true } } } } } } },
    });
    const boardId = item?.checklist?.card?.list?.boardId;
    if (!boardId) { res.status(404).json({ success: false, message: 'Item not found.' }); return; }
    if (!(await requireBoardWriteAccess(req, res, boardId))) return;

    const { text, checked, dueDate, position } = req.body;
    const updated = await prisma.organizerChecklistItem.update({
      where: { id: itemId },
      data: {
        ...(text !== undefined && { text }),
        ...(checked !== undefined && { checked }),
        ...(dueDate !== undefined && { dueDate: dueDate ? new Date(dueDate) : null }),
        ...(position !== undefined && { position }),
      },
    });
    res.json({ success: true, data: updated });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/checklist-items/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const itemId = req.params['id']!;
    const item = await prisma.organizerChecklistItem.findUnique({
      where: { id: itemId },
      select: { checklist: { select: { card: { select: { list: { select: { boardId: true } } } } } } },
    });
    const boardId = item?.checklist?.card?.list?.boardId;
    if (!boardId) { res.status(404).json({ success: false, message: 'Item not found.' }); return; }
    if (!(await requireBoardWriteAccess(req, res, boardId))) return;

    await prisma.organizerChecklistItem.delete({ where: { id: itemId } });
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

export default router;
