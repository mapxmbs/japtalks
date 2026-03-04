import { NotificationService } from '../notificationService';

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
        actionUrl: `/japfleet/checklist?tab=designacoes`,
      },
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
    });
  }
}
