import { prisma } from '../../lib/prisma';
import { NotificationService } from '../notificationService';
import { logger } from '../../utils/logger';

const FRONTEND_URL = process.env['FRONTEND_URL'] ?? '';

function buildAttachment(color: string, title: string, fields: string[], url?: string | null): object {
  const ts = Math.floor(Date.now() / 1000);
  return {
    color,
    text: [title, ...fields].join('\n'),
    mrkdwn_in: ['text'],
    ...(url ? { actions: [{ type: 'button', text: 'Abrir →', url, style: 'primary' }] } : {}),
    footer: 'JapFleet',
    ts,
  };
}

function buildAssignedAttachment(templateName: string, assignmentId: string, createdByName?: string, dueDate?: Date): object[] {
  const url = FRONTEND_URL ? `${FRONTEND_URL}/japfleet/checklist/${assignmentId}` : null;
  const fields: string[] = [`*Checklist:* ${templateName}`];
  if (createdByName) fields.push(`*Atribuído por:* ${createdByName}`);
  if (dueDate) fields.push(`*Vencimento:* ${dueDate.toLocaleDateString('pt-BR')}`);
  return [buildAttachment('#0099FF', '📋 *NOVO CHECKLIST PARA VOCÊ*', fields, url)];
}

function buildPendingReviewAttachment(inspectionId: string, vehiclePlate?: string, performedByName?: string): object[] {
  const url = FRONTEND_URL ? `${FRONTEND_URL}/japfleet/checklist/${inspectionId}` : null;
  const fields: string[] = [];
  if (performedByName) fields.push(`*Realizado por:* ${performedByName}`);
  if (vehiclePlate) fields.push(`*Veículo:* ${vehiclePlate}`);
  return [buildAttachment('#FF8C00', '🔍 *INSPEÇÃO AGUARDANDO REVISÃO*', fields, url)];
}

function buildReviewedAttachment(inspectionId: string, approved: boolean, reviewNotes?: string | null): object[] {
  const url = FRONTEND_URL ? `${FRONTEND_URL}/japfleet/checklist/${inspectionId}` : null;
  if (approved) {
    return [buildAttachment('#2EB67D', '✅ *INSPEÇÃO APROVADA*', ['Sua inspeção foi aprovada. Parabéns pelo bom trabalho! 👏'], url)];
  }
  const fields = ['Sua inspeção foi reprovada e precisa de ajustes.'];
  if (reviewNotes) fields.push(`*Observação:* _"${reviewNotes}"_`);
  return [buildAttachment('#E01E5A', '❌ *INSPEÇÃO REPROVADA*', fields, url)];
}

function buildDueSoonAttachment(assignmentId: string, templateName: string, dueDate: Date, assignedToName?: string): object[] {
  const url = FRONTEND_URL ? `${FRONTEND_URL}/japfleet/checklist/${assignmentId}` : null;
  const fields: string[] = [
    `*Checklist:* ${templateName}`,
    `*Vencimento:* ${dueDate.toLocaleDateString('pt-BR')}`,
  ];
  if (assignedToName) fields.push(`*Motorista:* ${assignedToName}`);
  return [buildAttachment('#FF8C00', '⏰ *CHECKLIST VENCE AMANHÃ*', fields, url)];
}

function buildOverdueAttachment(assignmentId: string, templateName: string, dueDate?: Date | null, assignedToName?: string): object[] {
  const url = FRONTEND_URL ? `${FRONTEND_URL}/japfleet/checklist/${assignmentId}` : null;
  const fields: string[] = [`*Checklist:* ${templateName}`];
  if (dueDate) fields.push(`*Venceu em:* ${dueDate.toLocaleDateString('pt-BR')}`);
  if (assignedToName) fields.push(`*Motorista:* ${assignedToName}`);
  return [buildAttachment('#E01E5A', '🚨 *CHECKLIST EM ATRASO*', fields, url)];
}

export class ChecklistNotificationService {
  static async notifyAssignmentCreated(params: {
    assignmentId: string;
    assignedToUserId: string;
    templateName: string;
    createdByName?: string;
  }) {
    await NotificationService.createNotification({
      userId: params.assignedToUserId,
      title: 'Nova designação de checklist',
      message: params.createdByName
        ? `${params.createdByName} designou o checklist "${params.templateName}" para você.`
        : `Você foi designado ao checklist "${params.templateName}".`,
      type: 'action',
      data: {
        resourceType: 'checklist_assignment',
        resourceId: params.assignmentId,
        actionUrl: `/japfleet/checklist`,
      },
      slackAttachments: buildAssignedAttachment(params.templateName, params.assignmentId, params.createdByName),
    });
  }

  static async notifyInspectionPendingReview(params: {
    inspectionId: string;
    reviewerUserId: string;
    vehiclePlate?: string;
    performedByName?: string;
  }) {
    await NotificationService.createNotification({
      userId: params.reviewerUserId,
      title: 'Checklist aguardando revisão',
      message: params.performedByName && params.vehiclePlate
        ? `${params.performedByName} finalizou inspeção do veículo ${params.vehiclePlate}. Revise e aprove ou reprove.`
        : 'Uma inspeção foi finalizada e está aguardando sua revisão.',
      type: 'action',
      data: {
        resourceType: 'vehicle_inspection',
        resourceId: params.inspectionId,
        actionUrl: `/japfleet/checklist/${params.inspectionId}`,
      },
      slackAttachments: buildPendingReviewAttachment(params.inspectionId, params.vehiclePlate, params.performedByName),
    });
  }

  static async notifyInspectionReviewed(params: {
    inspectionId: string;
    performedByUserId: string;
    approved: boolean;
    reviewNotes?: string | null;
  }) {
    const message = params.approved
      ? 'Sua inspeção foi aprovada.'
      : `Sua inspeção foi reprovada.${params.reviewNotes ? ` Observação: ${params.reviewNotes}` : ''}`;
    await NotificationService.createNotification({
      userId: params.performedByUserId,
      title: params.approved ? 'Inspeção aprovada' : 'Inspeção reprovada',
      message,
      type: params.approved ? 'success' : 'warning',
      data: {
        resourceType: 'vehicle_inspection',
        resourceId: params.inspectionId,
        actionUrl: `/japfleet/checklist/${params.inspectionId}`,
      },
      slackAttachments: buildReviewedAttachment(params.inspectionId, params.approved, params.reviewNotes),
    });
  }

  static async notifyDueDateApproaching(params: {
    assignmentId: string;
    assignedToUserId: string;
    templateName: string;
    dueDate: Date;
    assignedToName?: string;
  }) {
    const dueDateStr = params.dueDate.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
    });
    await NotificationService.createNotification({
      userId: params.assignedToUserId,
      title: 'Checklist vence amanhã',
      message: `O checklist "${params.templateName}" vence amanhã (${dueDateStr}). Não se esqueça de preenchê-lo.`,
      type: 'warning',
      data: {
        resourceType: 'checklist_assignment',
        resourceId: params.assignmentId,
        actionUrl: `/japfleet/checklist`,
      },
      slackAttachments: buildDueSoonAttachment(params.assignmentId, params.templateName, params.dueDate, params.assignedToName),
    });
  }

  static async notifyOverdue(params: {
    assignmentId: string;
    assignedToUserId: string;
    templateName: string;
    dueDate?: Date | null;
    assignedToName?: string;
  }) {
    await NotificationService.createNotification({
      userId: params.assignedToUserId,
      title: 'Checklist em atraso',
      message: `O checklist "${params.templateName}" está atrasado. Preencha o quanto antes.`,
      type: 'error',
      data: {
        resourceType: 'checklist_assignment',
        resourceId: params.assignmentId,
        actionUrl: `/japfleet/checklist`,
      },
      slackAttachments: buildOverdueAttachment(params.assignmentId, params.templateName, params.dueDate, params.assignedToName),
    });
  }

  /**
   * Verifica designações com prazo vencendo amanhã e envia lembretes.
   * Deve ser chamado diariamente pelo cron job.
   */
  static async checkApproachingDueDates() {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    const dayAfter = new Date(tomorrow);
    dayAfter.setDate(dayAfter.getDate() + 1);

    const assignments = await prisma.checklistAssignment.findMany({
      where: {
        status: { in: ['PENDING', 'IN_PROGRESS'] },
        dueDate: { gte: tomorrow, lt: dayAfter },
        assignedToId: { not: null },
      },
      include: {
        template: { select: { name: true } },
        assignedTo: { select: { name: true } },
      },
    });

    let notified = 0;
    for (const assignment of assignments) {
      if (!assignment.assignedToId || !assignment.dueDate) continue;
      try {
        await this.notifyDueDateApproaching({
          assignmentId: assignment.id,
          assignedToUserId: assignment.assignedToId,
          templateName: assignment.template.name,
          dueDate: assignment.dueDate,
          ...(assignment.assignedTo?.name !== undefined ? { assignedToName: assignment.assignedTo.name } : {}),
        });
        notified++;
      } catch (err) {
        logger.warn(`checklistCron: falha ao notificar approaching due date ${assignment.id}:`, err);
      }
    }
    if (notified > 0) logger.info(`checklistCron: ${notified} lembrete(s) D-1 enviado(s)`);
  }

  /**
   * Verifica designações com prazo vencido, envia notificação de atraso
   * e atualiza status para OVERDUE.
   * Deve ser chamado diariamente pelo cron job.
   */
  static async checkAndMarkOverdue() {
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    const assignments = await prisma.checklistAssignment.findMany({
      where: {
        status: { in: ['PENDING', 'IN_PROGRESS'] },
        dueDate: { lt: now },
        assignedToId: { not: null },
      },
      include: {
        template: { select: { name: true } },
        assignedTo: { select: { name: true } },
      },
    });

    let marked = 0;
    for (const assignment of assignments) {
      if (!assignment.assignedToId) continue;
      try {
        await prisma.checklistAssignment.update({
          where: { id: assignment.id },
          data: { status: 'OVERDUE' },
        });
        await this.notifyOverdue({
          assignmentId: assignment.id,
          assignedToUserId: assignment.assignedToId,
          templateName: assignment.template.name,
          ...(assignment.dueDate !== null ? { dueDate: assignment.dueDate } : {}),
          ...(assignment.assignedTo?.name !== undefined ? { assignedToName: assignment.assignedTo.name } : {}),
        });
        marked++;
      } catch (err) {
        logger.warn(`checklistCron: falha ao marcar overdue ${assignment.id}:`, err);
      }
    }
    if (marked > 0) logger.info(`checklistCron: ${marked} designação(ões) marcada(s) como OVERDUE`);
  }
}
