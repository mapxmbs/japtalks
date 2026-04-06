import { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';
import { GoogleCalendarUserService } from '../integrations/googleCalendarUserService';

function hasGoogleCalendarDelegation(): boolean {
  return Boolean(process.env['GOOGLE_SERVICE_ACCOUNT_KEY']?.trim());
}

/** Converte strings do front (15min, 1h, 1h30, …) em minutos. */
export function parseMeetingDurationToMinutes(duration: string): number {
  const d = (duration ?? '').trim().toLowerCase();
  if (!d) return 30;
  const minMatch = /^(\d+)\s*min$/.exec(d);
  if (minMatch) return Math.max(5, parseInt(minMatch[1]!, 10));
  if (d === '1h' || d === '60min') return 60;
  if (d === '1h30' || d === '90min') return 90;
  if (d === '2h' || d === '120min') return 120;
  if (d === '45min') return 45;
  const hMatch = /^(\d+(?:\.\d+)?)\s*h$/.exec(d);
  if (hMatch) return Math.round(parseFloat(hMatch[1]!) * 60);
  return 30;
}

function parseMeetingStart(date: Date, timeStr: string): Date {
  const t = (timeStr ?? '09:00').trim();
  const [hh, mm] = t.split(':').map(s => parseInt(s, 10));
  const y = date.getUTCFullYear();
  const m = date.getUTCMonth();
  const day = date.getUTCDate();
  return new Date(y, m, day, Number.isFinite(hh) ? hh : 9, Number.isFinite(mm) ? mm : 0, 0, 0);
}

function endFromStart(start: Date, duration: string): Date {
  const mins = parseMeetingDurationToMinutes(duration);
  return new Date(start.getTime() + mins * 60 * 1000);
}

export type CalendarEventsMap = Record<string, string>;

export async function deleteStoredCalendarEvents(map: CalendarEventsMap | null | undefined): Promise<void> {
  if (!map || !hasGoogleCalendarDelegation()) return;
  const entries = Object.entries(map);
  for (const [userId, eventId] of entries) {
    if (!eventId) continue;
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true } });
    if (!user?.email) continue;
    await GoogleCalendarUserService.deleteEvent(user.email, eventId);
  }
}

/**
 * Cria eventos no calendário primary de cada participante (mesmo padrão das tarefas JapDaily).
 */
export async function createAndStoreCalendarEventsForMeeting(meetingId: string): Promise<void> {
  if (!hasGoogleCalendarDelegation()) return;

  const meeting = await prisma.dailyMeeting.findUnique({
    where: { id: meetingId },
    include: {
      area: { select: { label: true } },
      participants: { include: { user: { select: { id: true, email: true } } } },
    },
  });
  if (!meeting) return;

  const prev = meeting.calendarEventsJson as CalendarEventsMap | null;
  await deleteStoredCalendarEvents(prev);

  const start = parseMeetingStart(meeting.date, meeting.time);
  const end = endFromStart(start, meeting.duration);
  const descParts = [`Setor: ${meeting.area.label}`];
  if (meeting.meetingLink) descParts.push(`Link da reunião: ${meeting.meetingLink}`);

  const nextMap: CalendarEventsMap = {};

  for (const p of meeting.participants) {
    const email = p.user?.email;
    if (!email) continue;
    const r = await GoogleCalendarUserService.createEvent({
      userEmail: email,
      summary: `[JapDaily] ${meeting.title}`,
      description: descParts.join('\n'),
      startDateTime: start.toISOString(),
      endDateTime: end.toISOString(),
      location: meeting.meetingLink ?? undefined,
      timeZone: 'America/Sao_Paulo',
    });
    if (r.success && r.eventId) {
      nextMap[p.userId] = r.eventId;
    } else {
      logger.warn('JapDaily Meeting Calendar: falha ao criar evento', {
        meetingId,
        userId: p.userId,
        error: r.error,
      });
    }
  }

  await prisma.dailyMeeting.update({
    where: { id: meetingId },
    data: {
      calendarEventsJson: Object.keys(nextMap).length
        ? (nextMap as Prisma.InputJsonValue)
        : Prisma.JsonNull,
    },
  });
}

/** Remove eventos no Google Calendar antes de apagar a reunião ou recriar slots. */
export async function removeMeetingCalendarEvents(meetingId: string): Promise<void> {
  const meeting = await prisma.dailyMeeting.findUnique({
    where: { id: meetingId },
    select: { calendarEventsJson: true },
  });
  if (!meeting) return;
  await deleteStoredCalendarEvents(meeting.calendarEventsJson as CalendarEventsMap | null);
}
