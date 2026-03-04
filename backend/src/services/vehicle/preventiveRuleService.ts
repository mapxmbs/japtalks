import { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';

export interface CreatePreventiveRuleInput {
  serviceId: string;
  intervalKm?: number | null | undefined;
  intervalMonths?: number | null | undefined;
}

export interface UpdatePreventiveRuleInput {
  serviceId?: string | undefined;
  intervalKm?: number | null | undefined;
  intervalMonths?: number | null | undefined;
  isActive?: boolean | undefined;
}

export class PreventiveRuleService {
  static async listRules(activeOnly = false) {
    const where: Prisma.PreventiveRuleWhereInput = {};
    if (activeOnly) where.isActive = true;
    return prisma.preventiveRule.findMany({
      where,
      include: { service: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  static async createRule(data: CreatePreventiveRuleInput) {
    const rule = await prisma.preventiveRule.create({
      data: {
        serviceId: data.serviceId,
        intervalKm: data.intervalKm ?? null,
        intervalMonths: data.intervalMonths ?? null,
      },
      include: { service: { select: { id: true, name: true } } },
    });
    logger.info('Regra preventiva geral criada', { id: rule.id, serviceId: data.serviceId });
    return rule;
  }

  /** Cria planos para todos os veículos ativos a partir desta regra (chamado após createRule). */
  static async syncPlansForRule(ruleId: string) {
    const { PreventiveService } = await import('./preventiveService');
    return PreventiveService.createPlansFromRule(ruleId);
  }

  /** Atualiza intervalos em todos os planos que vieram desta regra. */
  static async syncRuleToPlans(ruleId: string) {
    const rule = await prisma.preventiveRule.findUnique({
      where: { id: ruleId },
      include: { service: true },
    });
    if (!rule) return;
    await prisma.preventivePlan.updateMany({
      where: { ruleId },
      data: {
        serviceId: rule.serviceId,
        description: rule.service.name,
        intervalKm: rule.intervalKm,
        intervalMonths: rule.intervalMonths,
      },
    });
    logger.info('Planos atualizados a partir da regra geral', { ruleId });
  }

  static async updateRule(id: string, data: UpdatePreventiveRuleInput) {
    const updateData: Prisma.PreventiveRuleUncheckedUpdateInput = {};
    if (data.serviceId !== undefined) updateData.serviceId = data.serviceId;
    if (data.intervalKm !== undefined) updateData.intervalKm = data.intervalKm;
    if (data.intervalMonths !== undefined) updateData.intervalMonths = data.intervalMonths;
    if (data.isActive !== undefined) updateData.isActive = data.isActive;
    const rule = await prisma.preventiveRule.update({
      where: { id },
      data: updateData,
      include: { service: { select: { id: true, name: true } } },
    });
    await this.syncRuleToPlans(id);
    return rule;
  }

  /** Exclui a regra; os planos vinculados (ruleId) são removidos em cascade. */
  static async deleteRule(id: string) {
    await prisma.preventiveRule.delete({ where: { id } });
    logger.info('Regra preventiva geral excluída', { id });
    return { success: true };
  }

  static async getRuleById(id: string) {
    return prisma.preventiveRule.findUnique({
      where: { id },
      include: { service: { select: { id: true, name: true } } },
    });
  }
}
