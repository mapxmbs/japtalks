import { Router, Response } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { authenticateToken, AuthRequest } from '../../middleware/auth';
import { requireModuleAccess } from '../../middleware/modulePermission';
import { logger } from '../../utils/logger';
import {
  createAndStoreCalendarEventsForMeeting,
  removeMeetingCalendarEvents,
} from '../../services/japdaily/japdailyMeetingCalendarSync';

type DailyMeetingStatus = string;

const router = Router();
router.use(authenticateToken);
router.use(requireModuleAccess('japdaily'));

const MEETING_INCLUDE = {
  area: { select: { id: true, label: true } },
  createdBy: { select: { id: true, name: true } },
  participants: { include: { user: { select: { id: true, name: true, email: true } } } },
  tasks: { include: { task: { select: { id: true, title: true, status: true } } } },
};

function stripInternalMeetingFields<T extends { calendarEventsJson?: unknown }>(m: T): Omit<T, 'calendarEventsJson'> {
  const { calendarEventsJson: _c, ...rest } = m;
  return rest;
}

function normalizeAttachmentsJson(raw: unknown): object[] | undefined {
  if (raw == null) return undefined;
  if (!Array.isArray(raw)) return undefined;
  const out: { label: string; url: string; kind?: string }[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const o = item as Record<string, unknown>;
    const url = o['url'];
    if (typeof url !== 'string' || !/^https?:\/\//i.test(url.trim())) continue;
    const label = typeof o['label'] === 'string' && o['label'].trim() ? o['label'].trim() : 'Link';
    const kind = typeof o['kind'] === 'string' ? o['kind'].trim() : undefined;
    out.push(kind ? { label, url: url.trim(), kind } : { label, url: url.trim() });
  }
  return out.length ? out : undefined;
}

router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const { status, areaId, search } = req.query as Record<string, string | undefined>;
    const userId = req.user!.id;
    const isAdmin = req.user!.role === 'admin';

    const andParts: object[] = [];

    if (status && status !== 'all') {
      andParts.push({ status: status as DailyMeetingStatus });
    }
    if (areaId) {
      andParts.push({ areaId });
    }
    if (search) {
      andParts.push({
        OR: [{ title: { contains: search, mode: 'insensitive' as const } }],
      });
    }

    /** Admin: todas. Gerente: todas do(s) setor(es) que gerencia. Demais: só onde participou. */
    if (!isAdmin) {
      const managedAreas = await prisma.dailyArea.findMany({
        where: { managerId: userId },
        select: { id: true },
      });
      const managedAreaIds = managedAreas.map(a => a.id);
      const visibilityOr: object[] = [{ participants: { some: { userId } } }];
      if (managedAreaIds.length > 0) {
        visibilityOr.push({ areaId: { in: managedAreaIds } });
      }
      andParts.push({ OR: visibilityOr });
    }

    const where = andParts.length ? { AND: andParts } : {};

    const meetings = await prisma.dailyMeeting.findMany({
      where,
      include: MEETING_INCLUDE,
      orderBy: [{ date: 'desc' }, { time: 'desc' }],
      take: 100,
    });

    res.json({ success: true, data: meetings.map(stripInternalMeetingFields) });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const { title, areaId, date, time, duration, participantIds, meetingLink, attachmentsJson } = req.body;
    if (!title || !areaId || !date || !time || !duration) {
      res.status(400).json({ success: false, message: 'Campos obrigatórios: title, areaId, date, time, duration.' });
      return;
    }

    const allParticipantIds = new Set<string>(participantIds ?? []);
    allParticipantIds.add(req.user!.id);

    const attachments = normalizeAttachmentsJson(attachmentsJson);
    const link =
      typeof meetingLink === 'string' && meetingLink.trim() ? meetingLink.trim() : null;

    const meeting = await prisma.dailyMeeting.create({
      data: {
        title,
        areaId,
        date: new Date(date),
        time,
        duration,
        meetingLink: link,
        ...(attachments?.length ? { attachmentsJson: attachments as Prisma.InputJsonValue } : {}),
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

    void createAndStoreCalendarEventsForMeeting(meeting.id).catch((e: unknown) => {
      logger.warn('JapDaily meetings: falha ao sincronizar calendário após criar', {
        meetingId: meeting.id,
        error: e instanceof Error ? e.message : String(e),
      });
    });

    res.status(201).json({ success: true, data: stripInternalMeetingFields(meeting) });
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
        select: { createdById: true, areaId: true },
      });
      if (!meeting) {
        res.status(404).json({ success: false, message: 'Reunião não encontrada.' });
        return;
      }
      const isCreator = meeting.createdById === req.user!.id;
      const managedAreas = await prisma.dailyArea.findMany({ where: { managerId: req.user!.id }, select: { id: true } });
      const isManager = managedAreas.some(a => a.id === meeting.areaId);
      if (!isCreator && !isManager) {
        res.status(403).json({ success: false, message: 'Sem permissão para editar esta reunião.' });
        return;
      }
    }

    const {
      title,
      date,
      time,
      duration,
      status,
      recordingUrl,
      transcriptionText,
      ataContent,
      meetingLink,
      attachmentsJson,
    } = req.body;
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
    if (meetingLink !== undefined) {
      data.meetingLink =
        typeof meetingLink === 'string' && meetingLink.trim() ? meetingLink.trim() : null;
    }
    if (attachmentsJson !== undefined) {
      const att = normalizeAttachmentsJson(attachmentsJson);
      data.attachmentsJson = att?.length ? (att as Prisma.InputJsonValue) : Prisma.JsonNull;
    }

    const shouldResyncCalendar =
      date !== undefined ||
      time !== undefined ||
      duration !== undefined ||
      title !== undefined ||
      meetingLink !== undefined;

    const meeting = await prisma.dailyMeeting.update({
      where: { id },
      data,
      include: MEETING_INCLUDE,
    });

    if (shouldResyncCalendar) {
      void createAndStoreCalendarEventsForMeeting(id).catch((e: unknown) => {
        logger.warn('JapDaily meetings: falha ao resincronizar calendário', {
          meetingId: id,
          error: e instanceof Error ? e.message : String(e),
        });
      });
    }

    res.json({ success: true, data: stripInternalMeetingFields(meeting) });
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
      if (!meeting) {
        res.status(404).json({ success: false, message: 'Reunião não encontrada.' });
        return;
      }
      const isCreator = meeting.createdById === req.user!.id;
      const managedAreas = await prisma.dailyArea.findMany({ where: { managerId: req.user!.id }, select: { id: true } });
      const isManager = managedAreas.some(a => a.id === meeting.areaId);
      if (!isCreator && !isManager) {
        res.status(403).json({ success: false, message: 'Sem permissão para adicionar participantes.' });
        return;
      }
    }

    const { userIds } = req.body;
    if (!userIds?.length) {
      res.status(400).json({ success: false, message: 'userIds é obrigatório.' });
      return;
    }

    await prisma.dailyMeetingParticipant.createMany({
      data: userIds.map((uid: string) => ({ meetingId: id, userId: uid })),
      skipDuplicates: true,
    });

    void createAndStoreCalendarEventsForMeeting(id).catch((e: unknown) => {
      logger.warn('JapDaily meetings: falha ao sincronizar calendário após participantes', {
        meetingId: id,
        error: e instanceof Error ? e.message : String(e),
      });
    });

    const meeting = await prisma.dailyMeeting.findUnique({ where: { id }, include: MEETING_INCLUDE });
    res.json({ success: true, data: meeting ? stripInternalMeetingFields(meeting) : null });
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
      if (!meeting) {
        res.status(404).json({ success: false, message: 'Reunião não encontrada.' });
        return;
      }
      const isCreator = meeting.createdById === req.user!.id;
      const managedAreas = await prisma.dailyArea.findMany({ where: { managerId: req.user!.id }, select: { id: true } });
      const isManager = managedAreas.some(a => a.id === meeting.areaId);
      if (!isCreator && !isManager) {
        res.status(403).json({ success: false, message: 'Sem permissão para excluir esta reunião.' });
        return;
      }
    }

    await removeMeetingCalendarEvents(id);
    await prisma.dailyMeeting.delete({ where: { id } });
    res.json({ success: true, message: 'Reunião removida.' });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
