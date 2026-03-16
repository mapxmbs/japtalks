import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';

export class PreventiveCatalogService {
  static async listServices() {
    return prisma.preventiveServiceCatalog.findMany({
      orderBy: { name: 'asc' },
    });
  }

  static async createService(data: { name: string }) {
    const name = data.name.trim();
    if (!name) throw new Error('Nome do serviço é obrigatório');
    const existing = await prisma.preventiveServiceCatalog.findFirst({
      where: { name: { equals: name, mode: 'insensitive' } },
    });
    if (existing) return existing;
    const service = await prisma.preventiveServiceCatalog.create({
      data: { name },
    });
    logger.info('Serviço preventivo criado', { id: service.id, name: service.name });
    return service;
  }

  static async deleteService(id: string) {
    const [plansCount, rulesCount] = await Promise.all([
      prisma.preventivePlan.count({ where: { serviceId: id } }),
      prisma.preventiveRule.count({ where: { serviceId: id } }),
    ]);
    if (plansCount > 0 || rulesCount > 0) {
      throw new Error('Serviço em uso. Remova ou altere os planos e regras que o utilizam antes de excluir.');
    }
    await prisma.preventiveServiceCatalog.delete({ where: { id } });
    logger.info('Serviço preventivo excluído', { id });
    return { success: true };
  }
}
