import { prisma } from '../../lib/prisma';
import type { ChecklistAssignmentStatus, Prisma } from '@prisma/client';

export type AssignmentStatus = ChecklistAssignmentStatus;

export interface CreateAssignmentInput {
  templateId: string;
  assignedToId?: string | null;
  groupId?: string | null;
  dueDate?: Date | null;
  status?: ChecklistAssignmentStatus;
  createdById?: string | null;
  recurrenceType?: string;
  recurrenceDays?: number | null;
  nextDueDate?: Date | null;
}

export interface UpdateAssignmentInput {
  assignedToId?: string | null;
  groupId?: string | null;
  dueDate?: Date | null;
  status?: ChecklistAssignmentStatus;
}

export interface ListAssignmentsFilters {
  assignedToId?: string;
  templateId?: string;
  groupId?: string;
  status?: ChecklistAssignmentStatus;
  limit?: number;
  offset?: number;
}

export class ChecklistAssignmentService {
  static async listAssignments(filters: ListAssignmentsFilters = {}) {
    const { assignedToId, templateId, groupId, status, limit = 50, offset = 0 } = filters;
    const where: { assignedToId?: string; templateId?: string; groupId?: string | null; status?: ChecklistAssignmentStatus } = {};
    if (assignedToId) where.assignedToId = assignedToId;
    if (templateId) where.templateId = templateId;
    if (groupId !== undefined) where.groupId = groupId;
    if (status) where.status = status;

    const [items, total] = await Promise.all([
      prisma.checklistAssignment.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
        include: {
          template: { select: { id: true, name: true } },
        },
      }),
      prisma.checklistAssignment.count({ where }),
    ]);
    return { items, total };
  }

  static async getAssignment(id: string) {
    return prisma.checklistAssignment.findUnique({
      where: { id },
      include: {
        template: { include: { sections: { include: { items: true } } } },
      },
    });
  }

  static async createAssignment(input: CreateAssignmentInput) {
    const data: Prisma.ChecklistAssignmentUncheckedCreateInput = {
      templateId: input.templateId,
      ...(input.assignedToId != null && { assignedToId: input.assignedToId }),
      ...(input.groupId != null && { groupId: input.groupId }),
      ...(input.dueDate != null && { dueDate: input.dueDate }),
      ...(input.status != null && { status: input.status }),
      ...(input.createdById != null && { createdById: input.createdById }),
      ...(input.recurrenceType != null && { recurrenceType: input.recurrenceType }),
      ...(input.recurrenceDays != null && { recurrenceDays: input.recurrenceDays }),
      ...(input.nextDueDate != null && { nextDueDate: input.nextDueDate }),
    };
    return prisma.checklistAssignment.create({
      data,
      include: {
        template: { select: { id: true, name: true } },
      },
    });
  }

  static async updateAssignment(id: string, input: UpdateAssignmentInput) {
    const data: Record<string, unknown> = {};
    if (input.assignedToId !== undefined) data['assignedToId'] = input.assignedToId;
    if (input.groupId !== undefined) data['groupId'] = input.groupId;
    if (input.dueDate !== undefined) data['dueDate'] = input.dueDate;
    if (input.status != null) data['status'] = input.status;
    return prisma.checklistAssignment.update({
      where: { id },
      data: data as Prisma.ChecklistAssignmentUncheckedUpdateInput,
    });
  }

  static async deleteAssignment(id: string) {
    return prisma.checklistAssignment.delete({ where: { id } });
  }
}
