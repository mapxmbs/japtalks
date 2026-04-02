import { Router, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { authenticateToken, AuthRequest } from '../../middleware/auth';
import { requireModuleAccess } from '../../middleware/modulePermission';
import type { DailyDeliberationStatus, DailyVoteChoice } from '@prisma/client';

const router = Router();
router.use(authenticateToken);
router.use(requireModuleAccess('japdaily'));

router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const { status, search } = req.query as Record<string, string | undefined>;
    const where: any = {};
    if (status && status !== 'all') where.status = status as DailyDeliberationStatus;
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const deliberations = await prisma.dailyDeliberation.findMany({
      where,
      include: {
        area: { select: { id: true, label: true } },
        responsible: { select: { id: true, name: true } },
        createdBy: { select: { id: true, name: true } },
        votes: { include: { voter: { select: { id: true, name: true } } } },
      },
      orderBy: { date: 'desc' },
    });

    res.json({ success: true, data: deliberations });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const { title, description, areaId, date, responsibleId, deadline } = req.body;
    if (!title || !areaId || !date || !responsibleId) {
      res.status(400).json({ success: false, message: 'Campos obrigatórios: title, areaId, date, responsibleId.' });
      return;
    }

    const delib = await prisma.dailyDeliberation.create({
      data: {
        title,
        description: description || null,
        areaId,
        date: new Date(date),
        responsibleId,
        deadline: deadline ? new Date(deadline) : null,
        createdById: req.user!.id,
      },
      include: {
        area: { select: { id: true, label: true } },
        responsible: { select: { id: true, name: true } },
      },
    });

    res.status(201).json({ success: true, data: delib });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.patch('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id']!;
    const { title, description, status, deadline } = req.body;
    const data: any = {};
    if (title !== undefined) data.title = title;
    if (description !== undefined) data.description = description;
    if (status !== undefined) data.status = status;
    if (deadline !== undefined) data.deadline = deadline ? new Date(deadline) : null;

    const delib = await prisma.dailyDeliberation.update({
      where: { id },
      data,
      include: {
        area: { select: { id: true, label: true } },
        responsible: { select: { id: true, name: true } },
        votes: true,
      },
    });

    res.json({ success: true, data: delib });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/:id/vote', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id']!;
    const { vote } = req.body;
    if (!vote || !['FAVOR', 'CONTRA', 'ABSTENCAO'].includes(vote)) {
      res.status(400).json({ success: false, message: 'Voto inválido. Use: FAVOR, CONTRA ou ABSTENCAO.' });
      return;
    }

    const delib = await prisma.dailyDeliberation.findUnique({ where: { id } });
    if (!delib) {
      res.status(404).json({ success: false, message: 'Deliberação não encontrada.' });
      return;
    }
    if (delib.status !== 'EM_VOTACAO') {
      res.status(400).json({ success: false, message: 'Deliberação não está em votação.' });
      return;
    }

    const existing = await prisma.dailyVote.findUnique({
      where: { deliberationId_voterId: { deliberationId: id, voterId: req.user!.id } },
    });
    if (existing) {
      res.status(409).json({ success: false, message: 'Você já votou nesta deliberação.' });
      return;
    }

    await prisma.dailyVote.create({
      data: {
        deliberationId: id,
        voterId: req.user!.id,
        vote: vote as DailyVoteChoice,
      },
    });

    const votes = await prisma.dailyVote.findMany({ where: { deliberationId: id } });
    const summary = {
      favor: votes.filter(v => v.vote === 'FAVOR').length,
      contra: votes.filter(v => v.vote === 'CONTRA').length,
      abstencao: votes.filter(v => v.vote === 'ABSTENCAO').length,
      total: votes.length,
    };

    res.json({ success: true, data: { vote, summary } });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
