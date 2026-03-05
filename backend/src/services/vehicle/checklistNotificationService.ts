import { prisma } from '../../lib/prisma';
import { NotificationService } from '../notificationService';
import { logger } from '../../utils/logger';

const FRONTEND_URL = process.env['FRONTEND_URL'] ?? '';

function btn(text: string, url: string) {
  return {
    type: 'button',
    text: { type: 'plain_text', text, emoji: true },
    url,
    action_id: `open_${text.replace(/\s+/g, '_').toLowerCase()}`,
  };
}

function divider() { return { type: 'divider' }; }

function buildAssignedBlocks(templateName: string, assignmentId: string, createdByName?: string, dueDate?: Date): object[] {
  const url = FRONTEND_URL ? `${FRONTEND_URL}/japfleet/checklist/${assignmentId}` : null;
  const fields: object[] = [{ type: 'mrkdwn', text: `*Checklist:*\n${templateName}` }];
  if (createdByName) fields.push({ type: 'mrkdwn', text: `*Atribuído por:*\n${createdByName}` });
  if (dueDate) fields.push({ type: 'mrkdwn', text: `*Vencimento:*\n${dueDate.toLocaleDateString('pt-BR')}` });

  const blocks: object[] = [
    { type: 'header', text: { type: 'plain_text', text: '📋  Novo Checklist para Você', emoji: true } },
    { type: 'section', text: { type: 'mrkdwn', text: 'Você foi designado para realizar uma inspeção. Acesse o app para preencher.' } },
    { type: 'section', fields },
    divider(),
  ];
  if (url) blocks.push({ type: 'actions', elements: [btn('Ver Checklist →', url)] });
  return blocks;
}

function buildPendingReviewBlocks(inspectionId: string, vehiclePlate?: string, performedByName?: string): object[] {
  const url = FRONTEND_URL ? `${FRONTEND_URL}/japfleet/checklist/${inspectionId}` : null;
  const fields: object[] = [];
  if (performedByName) fields.push({ type: 'mrkdwn', text: `*Realizado por:*\n${performedByName}` });
  if (vehiclePlate) fields.push({ type: 'mrkdwn', text: `*Veículo:*\n${vehiclePlate}` });

  const blocks: object[] = [
    { type: 'header', text: { type: 'plain_text', text: '🔍  Inspeção Aguardando Revisão', emoji: true } },
    { type: 'section', text: { type: 'mrkdwn', text: 'Uma inspeção foi finalizada e aguarda sua aprovação. Revise e aprove ou reprove.' } },
  ];
  if (fields.length > 0) blocks.push({ type: 'section', fields });
  blocks.push(divider());
  if (url) blocks.push({ type: 'actions', elements: [btn('Revisar Agora →', url)] });
  return blocks;
}

function buildReviewedBlocks(inspectionId: string, approved: boolean, reviewNotes?: string | null): object[] {
  const url = FRONTEND_URL ? `${FRONTEND_URL}/japfleet/checklist/${inspectionId}` : null;
  const blocks: object[] = [];

  if (approved) {
    blocks.push(
      { type: 'header', text: { type: 'plain_text', text: '✅  Inspeção Aprovada!', emoji: true } },
      { type: 'section', text: { type: 'mrkdwn', text: 'Sua inspeção foi aprovada. Parabéns pelo bom trabalho! 👏' } },
    );
  } else {
    blocks.push(
      { type: 'header', text: { type: 'plain_text', text: '❌  Inspeção Reprovada', emoji: true } },
      { type: 'section', text: { type: 'mrkdwn', text: 'Sua inspeção foi reprovada e precisa de ajustes.' } },
    );
    if (reviewNotes) {
      blocks.push({ type: 'section', text: { type: 'mrkdwn', text: `*Observação do revisor:*\n_"${reviewNotes}"_` } });
    }
  }
  blocks.push(divider());
  if (url) blocks.push({ type: 'actions', elements: [btn('Ver Detalhes →', url)] });
  return blocks;
}

function buildDueSoonBlocks(assignmentId: string, templateName: string, dueDate: Date): object[] {
  const url = FRONTEND_URL ? `${FRONTEND_URL}/japfleet/checklist/${assignmentId}` : null;
  const dueDateStr = dueDate.toLocaleDateString('pt-BR');
  const blocks: object[] = [
    { type: 'header', text: { type: 'plain_text', text: '⏰  Checklist Vence Amanhã!', emoji: true } },
    { type: 'section', text: { type: 'mrkdwn', text: `O checklist *${templateName}* vence em *${dueDateStr}*. Não deixe para a última hora!` } },
    divider(),
  ];
  if (url) blocks.push({ type: 'actions', elements: [btn('Preencher Agora →', url)] });
  return blocks;
}

function buildOverdueBlocks(assignmentId: string, templateName: string): object[] {
  const url = FRONTEND_URL ? `${FRONTEND_URL}/japfleet/checklist/${assignmentId}` : null;
  const blocks: object[] = [
    { type: 'header', text: { type: 'plain_text', text: '🚨  Checklist em Atraso!', emoji: true } },
    { type: 'section', text: { type: 'mrkdwn', text: `O checklist *${templateName}* está em atraso. Preencha o quanto antes para regularizar.` } },
    divider(),
  ];
  if (url) blocks.push({ type: 'actions', elements: [btn('Preencher Agora →', url)] });
  return blocks;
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
      slackBlocks: buildAssignedBlocks(params.templateName, params.assignmentId, params.createdByName),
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
      slackBlocks: buildPendingReviewBlocks(params.inspectionId, params.vehiclePlate, params.performedByName),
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
      slackBlocks: buildReviewedBlocks(params.inspectionId, params.approved, params.reviewNotes),
    });
  }

  static async notifyDueDateApproaching(params: {
    assignmentId: string;
    assignedToUserId: string;
    templateName: string;
    dueDate: Date;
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
      slackBlocks: buildDueSoonBlocks(params.assignmentId, params.templateName, params.dueDate),
    });
  }

  static async notifyOverdue(params: {
    assignmentId: string;
    assignedToUserId: string;
    templateName: string;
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
      slackBlocks: buildOverdueBlocks(params.assignmentId, params.templateName),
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
        });
        marked++;
      } catch (err) {
        logger.warn(`checklistCron: falha ao marcar overdue ${assignment.id}:`, err);
      }
    }
    if (marked > 0) logger.info(`checklistCron: ${marked} designação(ões) marcada(s) como OVERDUE`);
  }
}
