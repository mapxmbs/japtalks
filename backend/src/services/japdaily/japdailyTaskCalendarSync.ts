import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';
import { GoogleCalendarUserService } from '../integrations/googleCalendarUserService';

const TZ = 'America/Sao_Paulo';

/** Janela padrão no dia do prazo (lembrete de deadline JapDaily). */
function dueDateToCalendarWindow(dueDate: Date): { startDateTime: string; endDateTime: string } {
  const dateStr = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(dueDate));
  return {
    startDateTime: `${dateStr}T09:00:00-03:00`,
    endDateTime: `${dateStr}T09:30:00-03:00`,
  };
}

export type TaskWithUsers = {
  id: string;
  title: string;
  dueDate: Date | null;
  calendarEventIdCreator?: string | null;
  calendarEventIdAssignee?: string | null;
  area: { label: string };
  createdBy: { email: string; name: string };
  assignedTo: { email: string; name: string } | null;
};

export class JapDailyTaskCalendarSync {
  static enabled(): boolean {
    return Boolean(process.env['GOOGLE_SERVICE_ACCOUNT_KEY']?.trim());
  }

  private static buildDescription(task: TaskWithUsers, role: 'creator' | 'assignee'): string {
    const base = `JapDaily · ${task.area.label}\nPrazo da tarefa.`;
    if (role === 'creator' && task.assignedTo) {
      return `${base}\nAtribuído a: ${task.assignedTo.name} (${task.assignedTo.email})`;
    }
    if (role === 'assignee') {
      return `${base}\nCriada por: ${task.createdBy.name}`;
    }
    return base;
  }

  /**
   * Cria eventos no Google Calendar (primary) do criador e do responsável, se houver prazo e credencial.
   * Falhas só são logadas — não alteram a tarefa no banco além dos IDs salvos.
   */
  static async syncAfterCreate(task: TaskWithUsers): Promise<void> {
    if (!this.enabled() || !task.dueDate) return;

    const { startDateTime, endDateTime } = dueDateToCalendarWindow(task.dueDate);
    const summary = `[JapDaily] ${task.title}`;

    let creatorEventId: string | undefined;
    let assigneeEventId: string | undefined;

    const creatorEmail = task.createdBy.email?.trim();
    const assigneeEmail = task.assignedTo?.email?.trim();
    const samePerson = creatorEmail && assigneeEmail && creatorEmail.toLowerCase() === assigneeEmail.toLowerCase();

    if (creatorEmail) {
      const r = await GoogleCalendarUserService.createEvent({
        userEmail: creatorEmail,
        summary,
        description: this.buildDescription(task, 'creator'),
        startDateTime,
        endDateTime,
        timeZone: TZ,
      });
      if (r.success && r.eventId) creatorEventId = r.eventId;
      else if (!r.success) {
        logger.warn('JapDaily Calendar: falha ao criar evento do criador', { taskId: task.id, error: r.error });
      }
    }

    if (assigneeEmail && !samePerson) {
      const r = await GoogleCalendarUserService.createEvent({
        userEmail: assigneeEmail,
        summary,
        description: this.buildDescription(task, 'assignee'),
        startDateTime,
        endDateTime,
        timeZone: TZ,
      });
      if (r.success && r.eventId) assigneeEventId = r.eventId;
      else if (!r.success) {
        logger.warn('JapDaily Calendar: falha ao criar evento do responsável', { taskId: task.id, error: r.error });
      }
    }

    if (creatorEventId || assigneeEventId) {
      await prisma.dailyTask.update({
        where: { id: task.id },
        data: {
          calendarEventIdCreator: creatorEventId ?? null,
          calendarEventIdAssignee: assigneeEventId ?? null,
        },
      });
    }
  }

  private static async deleteStoredEvents(task: {
    calendarEventIdCreator: string | null;
    calendarEventIdAssignee: string | null;
    creatorEmail: string;
    assigneeEmail: string | null;
  }): Promise<void> {
    const same =
      task.creatorEmail &&
      task.assigneeEmail &&
      task.creatorEmail.toLowerCase() === task.assigneeEmail.toLowerCase();

    if (task.calendarEventIdCreator && task.creatorEmail) {
      await GoogleCalendarUserService.deleteEvent(task.creatorEmail, task.calendarEventIdCreator);
    }
    if (task.calendarEventIdAssignee && task.assigneeEmail && !same) {
      await GoogleCalendarUserService.deleteEvent(task.assigneeEmail, task.calendarEventIdAssignee);
    }
  }

  /**
   * Após PATCH: remove eventos antigos e recria se ainda houver prazo.
   */
  static async resyncAfterUpdate(
    before: {
      id: string;
      title: string;
      dueDate: Date | null;
      calendarEventIdCreator: string | null;
      calendarEventIdAssignee: string | null;
      createdBy: { email: string; name: string };
      assignedTo: { email: string; name: string } | null;
      area: { label: string };
    },
    after: TaskWithUsers,
  ): Promise<void> {
    if (!this.enabled()) return;

    const creatorEmail = before.createdBy.email?.trim();
    const assigneeEmailBefore = before.assignedTo?.email?.trim() ?? null;

    await this.deleteStoredEvents({
      calendarEventIdCreator: before.calendarEventIdCreator,
      calendarEventIdAssignee: before.calendarEventIdAssignee,
      creatorEmail: creatorEmail ?? '',
      assigneeEmail: assigneeEmailBefore,
    });

    await prisma.dailyTask.update({
      where: { id: before.id },
      data: { calendarEventIdCreator: null, calendarEventIdAssignee: null },
    });

    if (!after.dueDate) return;

    await this.syncAfterCreate(after);
  }

  /** Antes de excluir a tarefa do banco. */
  static async removeCalendarEvents(task: {
    calendarEventIdCreator: string | null;
    calendarEventIdAssignee: string | null;
    createdBy: { email: string };
    assignedTo: { email: string } | null;
  }): Promise<void> {
    if (!this.enabled()) return;
    const creatorEmail = task.createdBy.email?.trim() ?? '';
    const assigneeEmail = task.assignedTo?.email?.trim() ?? null;
    await this.deleteStoredEvents({
      calendarEventIdCreator: task.calendarEventIdCreator,
      calendarEventIdAssignee: task.calendarEventIdAssignee,
      creatorEmail,
      assigneeEmail,
    });
  }
}
