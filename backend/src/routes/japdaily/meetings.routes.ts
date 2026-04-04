import { Router, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { authenticateToken, AuthRequest } from '../../middleware/auth';
import { requireModuleAccess } from '../../middleware/modulePermission';
import type { DailyMeetingStatus } from '@prisma/client';

const router = Router();
router.use(authenticateToken);
router.use(requireModuleAccess('japdaily'));

const MEETING_INCLUDE = {
  area: { select: { id: true, label: true } },
  createdBy: { select: { id: true, name: true } },
  participants: { include: { user: { select: { id: true, name: true, email: true } } } },
  tasks: { include: { task: { select: { id: true, title: true, status: true } } } },
};

router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const { status, areaId, search } = req.query as Record<string, string | undefined>;
    const userId = req.user!.id;
    const isAdmin = req.user!.role === 'admin';
    const where: any = {};

    if (status && status !== 'all') where.status = status as DailyMeetingStatus;
    if (areaId) where.areaId = areaId;
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (!isAdmin) {
      const [managedAreas, perm] = await Promise.all([
        prisma.dailyArea.findMany({ where: { managerId: userId }, select: { id: true } }),
        prisma.modulePermission.findFirst({ where: { userId, moduleName: 'japdaily' } }),
      ]);
      const managedAreaIds = managedAreas.map(a => a.id);
      const isDirector = perm?.canAccessJapDailyExecutive ?? false;

      if (!isDirector) {
        if (managedAreaIds.length > 0) {
          where.OR = [
            ...(where.OR ?? []),
            { areaId: { in: managedAreaIds } },
            { createdById: userId },
            { participants: { some: { userId } } },
          ];
        } else {
          where.OR = [
            ...(where.OR ?? []),
            { createdById: userId },
            { participants: { some: { userId } } },
          ];
        }
      }
    }

    const meetings = await prisma.dailyMeeting.findMany({
      where,
      include: MEETING_INCLUDE,
      orderBy: [{ date: 'desc' }, { time: 'desc' }],
      take: 100,
    });

    res.json({ success: true, data: meetings });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const { title, areaId, date, time, duration, participantIds } = req.body;
    if (!title || !areaId || !date || !time || !duration) {
      res.status(400).json({ success: false, message: 'Campos obrigatórios: title, areaId, date, time, duration.' });
      return;
    }

    const allParticipantIds = new Set<string>(participantIds ?? []);
    allParticipantIds.add(req.user!.id);

    const meeting = await prisma.dailyMeeting.create({
      data: {
        title,
        areaId,
        date: new Date(date),
        time,
        duration,
        createdById: req.user!.id,
        participants: {
          createMany: {
            data: Array.from(allParticipantIds).map(uid => ({ userId: uid })),
            skipDuplicates: true,
          },
        },
      },
      include: MEETING_INCLUDE,
    });

    res.status(201).json({ success: true, data: meeting });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.patch('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = req.params['id']!;
    const isAdm = req.user!.role === 'admin';

    if (!isAdm) {
      const meeting = await prisma.dailyMeeting.findUnique({
        where: { id },
        select: { createdById: true, areaId: true, participants: { select: { userId: true } } },
      });
      if (!meeting) { res.status(404).json({ success: false, message: 'Reunião não encontrada.' }); return; }
      const isCreator = meeting.createdById === req.user!.id;
      const managedAreas = await prisma.dailyArea.findMany({ where: { managerId: req.user!.id }, select: { id: true } });
      const isManager = managedAreas.some(a => a.id === meeting.areaId);
      if (!isCreator && !isManager) {
        res.status(403).json({ success: false, message: 'Sem permissão para editar esta reunião.' }); return;
      }
    }

    const { title, date, time, duration, status, recordingUrl, transcriptionText, ataContent } = req.body;
    const data: any = {};
    if (title !== undefined) data.title = title;
    if (date !== undefined) data.date = new Date(date);
    if (time !== undefined) data.time = time;
    if (duration !== undefined) data.duration = duration;
    if (status !== undefined) data.status = status;
    if (recordingUrl !== undefined) data.recordingUrl = recordingUrl;
    if (transcriptionText !== undefined) data.transcriptionText = transcriptionText;
    if (ataContent !== undefined) {
      data.ataContent = ataContent;
      data.ataGeneratedAt = new Date();
    }

    const meeting = await prisma.dailyMeeting.update({
      where: { id },
      data,
      include: MEETING_INCLUDE,
    });

    res.json({ success: true, data: meeting });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/:id/participants', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = req.params['id']!;
    const isAdm = req.user!.role === 'admin';

    if (!isAdm) {
      const meeting = await prisma.dailyMeeting.findUnique({
        where: { id },
        select: { createdById: true, areaId: true },
      });
      if (!meeting) { res.status(404).json({ success: false, message: 'Reunião não encontrada.' }); return; }
      const isCreator = meeting.createdById === req.user!.id;
      const managedAreas = await prisma.dailyArea.findMany({ where: { managerId: req.user!.id }, select: { id: true } });
      const isManager = managedAreas.some(a => a.id === meeting.areaId);
      if (!isCreator && !isManager) {
        res.status(403).json({ success: false, message: 'Sem permissão para adicionar participantes.' }); return;
      }
    }

    const { userIds } = req.body;
    if (!userIds?.length) { res.status(400).json({ success: false, message: 'userIds é obrigatório.' }); return; }

    await prisma.dailyMeetingParticipant.createMany({
      data: userIds.map((uid: string) => ({ meetingId: id, userId: uid })),
      skipDuplicates: true,
    });

    const meeting = await prisma.dailyMeeting.findUnique({ where: { id }, include: MEETING_INCLUDE });
    res.json({ success: true, data: meeting });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = req.params['id']!;
    const isAdm = req.user!.role === 'admin';

    if (!isAdm) {
      const meeting = await prisma.dailyMeeting.findUnique({
        where: { id },
        select: { createdById: true, areaId: true },
      });
      if (!meeting) { res.status(404).json({ success: false, message: 'Reunião não encontrada.' }); return; }
      const isCreator = meeting.createdById === req.user!.id;
      const managedAreas = await prisma.dailyArea.findMany({ where: { managerId: req.user!.id }, select: { id: true } });
      const isManager = managedAreas.some(a => a.id === meeting.areaId);
      if (!isCreator && !isManager) {
        res.status(403).json({ success: false, message: 'Sem permissão para excluir esta reunião.' }); return;
      }
    }

    await prisma.dailyMeeting.delete({ where: { id } });
    res.json({ success: true, message: 'Reunião removida.' });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
