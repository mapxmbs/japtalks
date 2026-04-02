import { Router, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { authenticateToken, AuthRequest } from '../../middleware/auth';
import { requireModuleAccess } from '../../middleware/modulePermission';

const router = Router();
router.use(authenticateToken);
router.use(requireModuleAccess('japdaily'));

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
          comments: {
            orderBy: { createdAt: 'desc' as const },
            include: { user: { select: { id: true, name: true } } },
          },
          attachments: {
            orderBy: { createdAt: 'desc' as const },
            include: { uploadedBy: { select: { id: true, name: true } } },
          },
        },
      },
    },
  },
};

// ── Boards ────────────────────────────────────────────────────────────────────

router.get('/boards', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const isAdmin = req.user!.role === 'admin';

    const where: any = { isActive: true };
    if (!isAdmin) {
      where.members = { some: { userId } };
    }

    const boards = await prisma.organizerBoard.findMany({
      where,
      include: {
        area: { select: { id: true, label: true } },
        createdBy: { select: { id: true, name: true } },
        members: { include: { user: { select: { id: true, name: true } } } },
        lists: { include: { cards: { select: { id: true } } } },
      },
      orderBy: { updatedAt: 'desc' },
    });

    const data = boards.map(b => ({
      ...b,
      cardCount: b.lists.reduce((s, l) => s + l.cards.length, 0),
      listCount: b.lists.length,
      memberCount: b.members.length,
    }));

    res.json({ success: true, data });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/boards', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, description, coverImage, areaId, visibility, memberIds } = req.body;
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

    const isAdmin = req.user!.role === 'admin';
    const isMember = board.members.some(m => m.userId === req.user!.id);
    if (!isAdmin && !isMember) { res.status(403).json({ success: false, message: 'Access denied.' }); return; }

    res.json({ success: true, data: board });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.patch('/boards/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { name, description, coverImage, isActive, visibility } = req.body;
    const board = await prisma.organizerBoard.update({
      where: { id: req.params['id']! },
      data: {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description }),
        ...(coverImage !== undefined && { coverImage }),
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

router.delete('/boards/:id', async (req: AuthRequest, res: Response) => {
  try {
    await prisma.organizerBoard.delete({ where: { id: req.params['id']! } });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── Members ──────────────────────────────────────────────────────────────────

router.post('/boards/:id/members', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const boardId = req.params['id']!;
    const { userIds, role } = req.body;
    if (!userIds?.length) { res.status(400).json({ success: false, message: 'userIds required.' }); return; }

    const creates = (userIds as string[]).map(userId =>
      prisma.organizerBoardMember.upsert({
        where: { boardId_userId: { boardId, userId } },
        create: { boardId, userId, role: role || 'MEMBER' },
        update: {},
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

router.delete('/boards/:id/members/:userId', async (req: AuthRequest, res: Response) => {
  try {
    const boardId = req.params['id']!;
    const userId = req.params['userId']!;
    await prisma.organizerBoardMember.delete({ where: { boardId_userId: { boardId, userId } } });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── Lists ────────────────────────────────────────────────────────────────────

router.post('/boards/:boardId/lists', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const boardId = req.params['boardId']!;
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

router.patch('/lists/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { name, color, description, coverImage, position } = req.body;
    const list = await prisma.organizerList.update({
      where: { id: req.params['id']! },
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

router.delete('/lists/:id', async (req: AuthRequest, res: Response) => {
  try {
    await prisma.organizerList.delete({ where: { id: req.params['id']! } });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── Cards ────────────────────────────────────────────────────────────────────

router.post('/lists/:listId/cards', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const listId = req.params['listId']!;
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
      include: {
        assignedTo: { select: { id: true, name: true, email: true } },
        createdBy: { select: { id: true, name: true } },
        labels: { include: { label: true } },
        checklists: { include: { items: true } },
        comments: { include: { user: { select: { id: true, name: true } } } },
        attachments: true,
      },
    });
    res.status(201).json({ success: true, data: card });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.patch('/cards/:id', async (req: AuthRequest, res: Response) => {
  try {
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
      where: { id: req.params['id']! },
      data,
      include: {
        assignedTo: { select: { id: true, name: true, email: true } },
        createdBy: { select: { id: true, name: true } },
        labels: { include: { label: true } },
        checklists: { include: { items: true } },
        comments: { include: { user: { select: { id: true, name: true } } } },
        attachments: true,
      },
    });
    res.json({ success: true, data: card });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.patch('/cards/:id/move', async (req: AuthRequest, res: Response) => {
  try {
    const { listId, position } = req.body;
    const card = await prisma.organizerCard.update({
      where: { id: req.params['id']! },
      data: { listId, position: position ?? 0 },
    });
    res.json({ success: true, data: card });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/cards/:id', async (req: AuthRequest, res: Response) => {
  try {
    await prisma.organizerCard.delete({ where: { id: req.params['id']! } });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── Checklists ───────────────────────────────────────────────────────────────

router.post('/cards/:cardId/checklists', async (req: AuthRequest, res: Response) => {
  try {
    const cardId = req.params['cardId']!;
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

router.patch('/checklists/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { title } = req.body;
    const checklist = await prisma.organizerChecklist.update({
      where: { id: req.params['id']! },
      data: { ...(title !== undefined && { title }) },
      include: { items: true },
    });
    res.json({ success: true, data: checklist });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/checklists/:id', async (req: AuthRequest, res: Response) => {
  try {
    await prisma.organizerChecklist.delete({ where: { id: req.params['id']! } });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/checklists/:id/items', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const checklistId = req.params['id']!;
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

router.patch('/checklist-items/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { text, checked, dueDate, position } = req.body;
    const item = await prisma.organizerChecklistItem.update({
      where: { id: req.params['id']! },
      data: {
        ...(text !== undefined && { text }),
        ...(checked !== undefined && { checked }),
        ...(dueDate !== undefined && { dueDate: dueDate ? new Date(dueDate) : null }),
        ...(position !== undefined && { position }),
      },
    });
    res.json({ success: true, data: item });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/checklist-items/:id', async (req: AuthRequest, res: Response) => {
  try {
    await prisma.organizerChecklistItem.delete({ where: { id: req.params['id']! } });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── Comments ─────────────────────────────────────────────────────────────────

router.post('/cards/:cardId/comments', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { text } = req.body;
    if (!text) { res.status(400).json({ success: false, message: 'text required.' }); return; }
    const comment = await prisma.organizerComment.create({
      data: { cardId: req.params['cardId']!, userId: req.user!.id, text },
      include: { user: { select: { id: true, name: true } } },
    });
    res.status(201).json({ success: true, data: comment });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── Labels ───────────────────────────────────────────────────────────────────

router.post('/boards/:boardId/labels', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, color } = req.body;
    if (!name || !color) { res.status(400).json({ success: false, message: 'name and color required.' }); return; }
    const label = await prisma.organizerLabel.create({
      data: { boardId: req.params['boardId']!, name, color },
    });
    res.status(201).json({ success: true, data: label });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/cards/:cardId/labels/:labelId', async (req: AuthRequest, res: Response) => {
  try {
    await prisma.organizerCardLabel.create({
      data: { cardId: req.params['cardId']!, labelId: req.params['labelId']! },
    });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/cards/:cardId/labels/:labelId', async (req: AuthRequest, res: Response) => {
  try {
    await prisma.organizerCardLabel.delete({
      where: { cardId_labelId: { cardId: req.params['cardId']!, labelId: req.params['labelId']! } },
    });
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
