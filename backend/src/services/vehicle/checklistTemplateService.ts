import { prisma } from '../../lib/prisma';
import { Prisma } from '@prisma/client';

export interface CreateTemplateInput {
  name: string;
  description?: string;
  isActive?: boolean;
  createdBy?: string;
}

export interface UpdateTemplateInput {
  name?: string;
  description?: string;
  isActive?: boolean;
}

export interface CreateSectionInput {
  templateId: string;
  name: string;
  order?: number;
  responsibleGroupId?: string;
}

export interface UpdateSectionInput {
  name?: string;
  order?: number;
  responsibleGroupId?: string | null;
}

export interface CreateTemplateItemInput {
  sectionId: string;
  name: string;
  order?: number;
  isRequired?: boolean;
  requiresPhoto?: boolean;
}

export interface UpdateTemplateItemInput {
  name?: string;
  order?: number;
  isRequired?: boolean;
  requiresPhoto?: boolean;
}

export class ChecklistTemplateService {
  static async listTemplates(includeInactive = false) {
    const where = includeInactive ? {} : { isActive: true };
    return prisma.checklistTemplate.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        sections: {
          orderBy: { order: 'asc' },
          include: {
            items: { orderBy: { order: 'asc' } },
          },
        },
      },
    });
  }

  static async getTemplate(id: string) {
    return prisma.checklistTemplate.findUnique({
      where: { id },
      include: {
        sections: {
          orderBy: { order: 'asc' },
          include: {
            items: { orderBy: { order: 'asc' } },
            responsibleGroup: true,
          },
        },
      },
    });
  }

  static async createTemplate(input: CreateTemplateInput) {
    const data: Prisma.ChecklistTemplateCreateInput = {
      name: input.name,
      ...(input.description != null && { description: input.description }),
      ...(input.isActive !== undefined && { isActive: input.isActive }),
      ...(input.createdBy != null && { createdBy: { connect: { id: input.createdBy } } }),
    };
    return prisma.checklistTemplate.create({ data });
  }

  static async updateTemplate(id: string, input: UpdateTemplateInput) {
    const data: Prisma.ChecklistTemplateUpdateInput = {
      ...(input.name != null && { name: input.name }),
      ...(input.description !== undefined && { description: input.description }),
      ...(input.isActive !== undefined && { isActive: input.isActive }),
    };
    return prisma.checklistTemplate.update({ where: { id }, data });
  }

  static async deleteTemplate(id: string) {
    return prisma.checklistTemplate.delete({ where: { id } });
  }

  static async listSectionsByTemplate(templateId: string) {
    return prisma.checklistSection.findMany({
      where: { templateId },
      orderBy: { order: 'asc' },
      include: {
        items: { orderBy: { order: 'asc' } },
        responsibleGroup: true,
      },
    });
  }

  static async createSection(input: CreateSectionInput) {
    const count = await prisma.checklistSection.count({ where: { templateId: input.templateId } });
    const order = input.order ?? count;
    return prisma.checklistSection.create({
      data: {
        name: input.name,
        order,
        templateId: input.templateId,
        ...(input.responsibleGroupId != null && { responsibleGroupId: input.responsibleGroupId }),
      },
    });
  }

  static async updateSection(sectionId: string, input: UpdateSectionInput) {
    const data: Prisma.ChecklistSectionUpdateInput = {
      ...(input.name != null && { name: input.name }),
      ...(input.order !== undefined && { order: input.order }),
      ...(input.responsibleGroupId !== undefined && { responsibleGroupId: input.responsibleGroupId }),
    };
    return prisma.checklistSection.update({
      where: { id: sectionId },
      data,
    });
  }

  static async deleteSection(sectionId: string) {
    return prisma.checklistSection.delete({ where: { id: sectionId } });
  }

  static async createSectionItem(input: CreateTemplateItemInput) {
    const count = await prisma.checklistTemplateItem.count({ where: { sectionId: input.sectionId } });
    const order = input.order ?? count;
    return prisma.checklistTemplateItem.create({
      data: {
        sectionId: input.sectionId,
        name: input.name,
        order,
        isRequired: input.isRequired ?? false,
        requiresPhoto: input.requiresPhoto ?? false,
      },
    });
  }

  static async updateSectionItem(itemId: string, input: UpdateTemplateItemInput) {
    return prisma.checklistTemplateItem.update({
      where: { id: itemId },
      data: {
        ...(input.name != null && { name: input.name }),
        ...(input.order !== undefined && { order: input.order }),
        ...(input.isRequired !== undefined && { isRequired: input.isRequired }),
        ...(input.requiresPhoto !== undefined && { requiresPhoto: input.requiresPhoto }),
      },
    });
  }

  static async deleteSectionItem(itemId: string) {
    return prisma.checklistTemplateItem.delete({ where: { id: itemId } });
  }
}
