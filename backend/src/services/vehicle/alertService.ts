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

      // Pré-carregar TODOS os alertas existentes por tipo+referenceId para evitar N+1
      const existingAlerts = await prisma.vehicleAlert.findMany({
        where: {
          alertType: { in: ['preventive_overdue', 'maintenance_overdue', 'warranty_expiring'] },
        },
        select: { alertType: true, referenceId: true },
      });
      const existingAlertSet = new Set(
        existingAlerts.map((a) => `${a.alertType}:${a.referenceId}`)
      );
      const hasAlert = (type: string, refId: string) => existingAlertSet.has(`${type}:${refId}`);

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
        if (!hasAlert('preventive_overdue', plan.id)) {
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

      // Planos preventivos vencidos por km (currentMileage >= nextDueKm, ainda não realizado em lastKm)
      const plansWithKm = await prisma.preventivePlan.findMany({
        where: {
          isActive: true,
          nextDueKm: { not: null },
        },
        include: {
          vehicle: { select: { id: true, plate: true, brand: true, model: true, currentMileage: true } },
        },
      });

      for (const plan of plansWithKm) {
        if (plan.nextDueKm == null || plan.vehicle?.currentMileage == null) continue;
        const currentKm = Number(plan.vehicle.currentMileage);
        const dueKm = Number(plan.nextDueKm);
        if (currentKm < dueKm) continue;
        // Não incluir se o serviço já foi realizado na ou após a km de vencimento
        if (plan.lastKm != null && Number(plan.lastKm) >= dueKm) continue;
        // Não criar se já existir alerta para este plano (na BD ou já na lista desta execução)
        if (hasAlert('preventive_overdue', plan.id)) continue;
        if (alertsToCreate.some((a) => a.referenceId === plan.id)) continue;
        alertsToCreate.push({
          alertType: 'preventive_overdue',
          vehicleId: plan.vehicleId,
          referenceId: plan.id,
          severity: 'danger',
          title: `Revisão preventiva atrasada (km): ${plan.vehicle.plate}`,
          description: `${plan.description} — ${plan.vehicle.brand} ${plan.vehicle.model}`,
        });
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
        if (!hasAlert('maintenance_overdue', m.id)) {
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
        if (!hasAlert('warranty_expiring', w.id)) {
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
   * Gera alertas de combustível:
   *   - fuel_consumption_deviation: consumo real desviou > threshold do esperado
   *   - fuel_transaction_denied:    abastecimento negado detectado via Veloe
   *
   * Deve ser chamado após cada sincronização Veloe.
   */
  static async generateFuelAlerts(deviationThresholdPercent = 20) {
    try {
      const alertsToCreate: Prisma.VehicleAlertCreateManyInput[] = [];

      // Pré-carregar alertas de combustível existentes para evitar N+1
      const existingFuelAlerts = await prisma.vehicleAlert.findMany({
        where: {
          alertType: { in: ['fuel_transaction_denied', 'fuel_consumption_deviation'] },
        },
        select: { alertType: true, referenceId: true },
      });
      const fuelAlertSet = new Set(
        existingFuelAlerts.map((a) => `${a.alertType}:${a.referenceId}`)
      );
      const hasFuelAlert = (type: string, refId: string) => fuelAlertSet.has(`${type}:${refId}`);

      // Abastecimentos negados recentes (últimas 24h) ainda sem alerta
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const deniedEntries = await prisma.fuelEntry.findMany({
        where: {
          veloeStatus: 'NEGADA',
          createdAt:   { gte: oneDayAgo },
        },
        include: {
          vehicle: { select: { id: true, plate: true, brand: true, model: true } },
        },
      });

      for (const entry of deniedEntries) {
        if (!hasFuelAlert('fuel_transaction_denied', entry.id)) {
          alertsToCreate.push({
            alertType:   'fuel_transaction_denied',
            vehicleId:   entry.vehicleId,
            referenceId: entry.id,
            severity:    'warning',
            title:       `Abastecimento negado: ${entry.vehicle.plate}`,
            description: `Transação Veloe recusada em ${entry.refuelDate.toLocaleDateString('pt-BR')} — ${entry.vehicle.brand} ${entry.vehicle.model}${entry.gasStationName ? ` no ${entry.gasStationName}` : ''}`,
          });
        }
      }

      // Abastecimentos com desvio de consumo acima do threshold
      const highDeviationEntries = await prisma.fuelEntry.findMany({
        where: {
          consumptionDeviation: {
            // desvio negativo significa consumo pior que o esperado
            lte: -deviationThresholdPercent,
          },
          createdAt: { gte: oneDayAgo },
        },
        include: {
          vehicle: { select: { id: true, plate: true, brand: true, model: true } },
        },
      });

      for (const entry of highDeviationEntries) {
        if (!hasFuelAlert('fuel_consumption_deviation', entry.id)) {
          const dev = entry.consumptionDeviation ? Math.abs(Number(entry.consumptionDeviation)).toFixed(1) : '?';
          alertsToCreate.push({
            alertType:   'fuel_consumption_deviation',
            vehicleId:   entry.vehicleId,
            referenceId: entry.id,
            severity:    'warning',
            title:       `Consumo acima do esperado: ${entry.vehicle.plate}`,
            description: `Desvio de ${dev}% abaixo da média — ${entry.vehicle.brand} ${entry.vehicle.model}${entry.effectiveAverage && entry.standardAverage ? ` (${Number(entry.effectiveAverage).toFixed(1)} km/L real vs ${Number(entry.standardAverage).toFixed(1)} km/L esperado)` : ''}`,
          });
        }
      }

      if (alertsToCreate.length > 0) {
        await prisma.vehicleAlert.createMany({ data: alertsToCreate });
        logger.info(`Gerados ${alertsToCreate.length} alertas de combustível`);
      }

      return { generated: alertsToCreate.length };
    } catch (error: any) {
      logger.error('Erro ao gerar alertas de combustível:', error);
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
