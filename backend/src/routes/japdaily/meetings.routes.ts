import { Router, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { authenticateToken, AuthRequest } from '../../middleware/auth';
import { requireModuleAccess } from '../../middleware/modulePermission';
import type { DailyMeetingStatus } from '@prisma/client';

const router = Router();
router.use(authenticateToken);
router.use(requireModuleAccess('japdaily'));

router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const { status, areaId, search } = req.query as Record<string, string | undefined>;
    const where: any = {};
    if (status && status !== 'all') where.status = status as DailyMeetingStatus;
    if (areaId) where.areaId = areaId;
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
      ];
    }

    const meetings = await prisma.dailyMeeting.findMany({
      where,
      include: {
        area: { select: { id: true, label: true } },
        createdBy: { select: { id: true, name: true } },
        participants: { include: { user: { select: { id: true, name: true } } } },
        tasks: { include: { task: { select: { id: true, title: true } } } },
      },
      orderBy: [{ date: 'desc' }, { time: 'desc' }],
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

    const meeting = await prisma.dailyMeeting.create({
      data: {
        title,
        areaId,
        date: new Date(date),
        time,
        duration,
        createdById: req.user!.id,
        ...(participantIds?.length
          ? { participants: { createMany: { data: participantIds.map((uid: string) => ({ userId: uid })) } } }
          : {}),
      },
      include: {
        area: { select: { id: true, label: true } },
        participants: { include: { user: { select: { id: true, name: true } } } },
      },
    });

    res.status(201).json({ success: true, data: meeting });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.patch('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id']!;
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
      include: {
        area: { select: { id: true, label: true } },
        participants: { include: { user: { select: { id: true, name: true } } } },
      },
    });

    res.json({ success: true, data: meeting });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/:id/participants', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id']!;
    const { userIds } = req.body;
    if (!userIds?.length) {
      res.status(400).json({ success: false, message: 'userIds é obrigatório.' });
      return;
    }

    await prisma.dailyMeetingParticipant.createMany({
      data: userIds.map((uid: string) => ({ meetingId: id, userId: uid })),
      skipDuplicates: true,
    });

    const meeting = await prisma.dailyMeeting.findUnique({
      where: { id },
      include: { participants: { include: { user: { select: { id: true, name: true } } } } },
    });

    res.json({ success: true, data: meeting });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id']!;
    await prisma.dailyMeeting.delete({ where: { id } });
    res.json({ success: true, message: 'Reunião removida.' });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
