import { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';

export class AlertService {
  /**
   * Gerar alertas automaticamente baseado em planos preventivos, manutenções e garantias
   */
  static async generateAlerts() {
    try {
      const now = new Date();
      const sevenDaysFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      const alertsToCreate: Prisma.VehicleAlertCreateManyInput[] = [];

      // Planos preventivos vencidos por data
      const overduePlans = await prisma.preventivePlan.findMany({
        where: {
          isActive: true,
          nextDueDate: { lt: now },
        },
        include: {
          vehicle: { select: { id: true, plate: true, brand: true, model: true } },
        },
      });

      for (const plan of overduePlans) {
        // Verificar se já existe alerta não resolvido para este plano
        const existingAlert = await prisma.vehicleAlert.findFirst({
          where: {
            alertType: 'preventive_overdue',
            referenceId: plan.id,
            isResolved: false,
          },
        });

        if (!existingAlert) {
          alertsToCreate.push({
            alertType: 'preventive_overdue',
            vehicleId: plan.vehicleId,
            referenceId: plan.id,
            severity: 'danger',
            title: `Revisão preventiva atrasada: ${plan.vehicle.plate}`,
            description: `${plan.description} — ${plan.vehicle.brand} ${plan.vehicle.model}`,
          });
        }
      }

      // Manutenções agendadas atrasadas
      const overdueMaintenances = await prisma.maintenance.findMany({
        where: {
          status: 'SCHEDULED',
          scheduledDate: { lt: now },
        },
        include: {
          vehicle: { select: { id: true, plate: true, brand: true, model: true } },
        },
      });

      for (const m of overdueMaintenances) {
        const existingAlert = await prisma.vehicleAlert.findFirst({
          where: {
            alertType: 'maintenance_overdue',
            referenceId: m.id,
            isResolved: false,
          },
        });

        if (!existingAlert) {
          alertsToCreate.push({
            alertType: 'maintenance_overdue',
            vehicleId: m.vehicleId,
            referenceId: m.id,
            severity: 'danger',
            title: `Manutenção agendada atrasada: ${m.vehicle.plate}`,
            description: `${m.description ?? m.maintenanceType} — ${m.vehicle.brand} ${m.vehicle.model}`,
          });
        }
      }

      // Garantias expirando em 7 dias
      const expiringWarranties = await prisma.maintenanceWarranty.findMany({
        where: {
          isActive: true,
          endDate: { gte: now, lte: sevenDaysFromNow },
        },
        include: {
          maintenance: {
            include: {
              vehicle: { select: { id: true, plate: true, brand: true, model: true } },
            },
          },
        },
      });

      for (const w of expiringWarranties) {
        const existingAlert = await prisma.vehicleAlert.findFirst({
          where: {
            alertType: 'warranty_expiring',
            referenceId: w.id,
            isResolved: false,
            createdAt: {
              gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000), // Últimos 7 dias
            },
          },
        });

        if (!existingAlert) {
          alertsToCreate.push({
            alertType: 'warranty_expiring',
            vehicleId: w.maintenance.vehicleId,
            referenceId: w.id,
            severity: 'warning',
            title: `Garantia expirando: ${w.maintenance.vehicle.plate}`,
            description: `${w.warrantyType === 'service' ? 'Garantia de serviço' : 'Garantia de peça'} expira em ${w.endDate.toLocaleDateString('pt-BR')}`,
          });
        }
      }

      // Criar alertas em lote
      if (alertsToCreate.length > 0) {
        await prisma.vehicleAlert.createMany({
          data: alertsToCreate,
        });
        logger.info(`Gerados ${alertsToCreate.length} novos alertas`);
      }

      return { generated: alertsToCreate.length };
    } catch (error: any) {
      logger.error('Erro ao gerar alertas:', error);
      throw error;
    }
  }

  /**
   * Listar alertas não resolvidos
   */
  static async getUnresolvedAlerts(vehicleId?: string) {
    try {
      const where: Prisma.VehicleAlertWhereInput = {
        isResolved: false,
      };

      if (vehicleId) {
        where.vehicleId = vehicleId;
      }

      const alerts = await prisma.vehicleAlert.findMany({
        where,
        include: {
          vehicle: {
            select: {
              id: true,
              plate: true,
              brand: true,
              model: true,
            },
          },
          resolver: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
        orderBy: [
          { severity: 'asc' }, // danger primeiro
          { createdAt: 'desc' },
        ],
        take: 50,
      });

      return alerts;
    } catch (error: any) {
      logger.error('Erro ao listar alertas não resolvidos:', error);
      throw error;
    }
  }

  /**
   * Marcar alerta como resolvido
   */
  static async resolveAlert(alertId: string, resolvedBy: string) {
    try {
      const alert = await prisma.vehicleAlert.update({
        where: { id: alertId },
        data: {
          isResolved: true,
          resolvedBy,
          resolvedAt: new Date(),
        },
        include: {
          vehicle: {
            select: {
              id: true,
              plate: true,
            },
          },
        },
      });

      logger.info('Alerta resolvido', { alertId, resolvedBy });
      return alert;
    } catch (error: any) {
      logger.error('Erro ao resolver alerta:', error);
      if (error.code === 'P2025') {
        throw new Error('Alerta não encontrado');
      }
      throw error;
    }
  }

  /**
   * Marcar todos os alertas como resolvidos
   */
  static async resolveAllAlerts(resolvedBy: string, vehicleId?: string) {
    try {
      const where: Prisma.VehicleAlertWhereInput = {
        isResolved: false,
      };

      if (vehicleId) {
        where.vehicleId = vehicleId;
      }

      const result = await prisma.vehicleAlert.updateMany({
        where,
        data: {
          isResolved: true,
          resolvedBy,
          resolvedAt: new Date(),
        },
      });

      logger.info('Todos os alertas resolvidos', { count: result.count, resolvedBy });
      return { resolved: result.count };
    } catch (error: any) {
      logger.error('Erro ao resolver todos os alertas:', error);
      throw error;
    }
  }

  /**
   * Deletar alerta
   */
  static async deleteAlert(alertId: string) {
    try {
      await prisma.vehicleAlert.delete({
        where: { id: alertId },
      });

      logger.info('Alerta deletado', { alertId });
    } catch (error: any) {
      logger.error('Erro ao deletar alerta:', error);
      if (error.code === 'P2025') {
        throw new Error('Alerta não encontrado');
      }
      throw error;
    }
  }

  /**
   * Limpar alertas resolvidos antigos (mais de 30 dias)
   */
  static async cleanOldResolvedAlerts() {
    try {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const result = await prisma.vehicleAlert.deleteMany({
        where: {
          isResolved: true,
          resolvedAt: {
            lt: thirtyDaysAgo,
          },
        },
      });

      logger.info(`Limpeza de alertas resolvidos: ${result.count} alertas removidos`);
      return { deleted: result.count };
    } catch (error: any) {
      logger.error('Erro ao limpar alertas resolvidos:', error);
      throw error;
    }
  }
}
