import { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';
import { metricsCache, withCache } from '../../utils/cache';
import {
  CreateMaintenanceInput,
  UpdateMaintenanceInput,
  CreateWarrantyInput,
  UpdateWarrantyInput,
  ListMaintenancesInput,
  VehicleMaintenanceHistoryInput,
} from '../../validation/vehicleSchemas';

const MAINTENANCE_INCLUDE = {
  vehicle: {
    select: {
      id: true,
      plate: true,
      brand: true,
      model: true,
      year: true,
    },
  },
  items: true,
  warranties: {
    where: {
      isActive: true,
    },
  },
  performedByUser: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },
  attachments: {
    select: {
      id: true,
      filename: true,
      originalName: true,
      mimeType: true,
      size: true,
      createdAt: true,
    },
  },
} satisfies Prisma.MaintenanceInclude;

const MAINTENANCE_LIST_INCLUDE = {
  vehicle: {
    select: {
      id: true,
      plate: true,
      brand: true,
      model: true,
    },
  },
  performedByUser: {
    select: {
      id: true,
      name: true,
    },
  },
  warranties: {
    where: { isActive: true },
    select: { warrantyType: true, endDate: true, warrantyDays: true },
  },
} satisfies Prisma.MaintenanceInclude;

export class MaintenanceService {
  /**
   * Criar uma nova manutenção
   */
  static async createMaintenance(data: CreateMaintenanceInput, performedBy: string) {
    try {
      // Calcular custo total se não fornecido
      let totalCost = data.totalCost;
      if (data.items && data.items.length > 0) {
        const itemsTotal = data.items.reduce(
          (sum, item) => sum + Number(item.quantity) * Number(item.unitPrice),
          0
        );
        const laborCost = data.laborCost || 0;
        const partsCost = data.partsCost || itemsTotal;
        totalCost = Number(laborCost) + Number(partsCost);
      }

      // Criar manutenção com items em uma transação
      const maintenance = await prisma.$transaction(async (tx) => {
        const maintenanceData: Prisma.MaintenanceCreateInput = {
          vehicle: { connect: { id: data.vehicleId } },
          maintenanceType: data.maintenanceType,
          status: data.status ?? 'SCHEDULED',
          scheduledDate: data.scheduledDate ?? null,
          startDate: data.startDate ?? null,
          completedDate: data.completedDate ?? null,
          mileageAtService: data.mileageAtService ?? null,
          serviceProvider: data.serviceProvider ?? null,
          serviceProviderCnpj: data.serviceProviderCnpj
            ? data.serviceProviderCnpj.replace(/[^\d]/g, '')
            : null,
          totalCost,
          laborCost: data.laborCost ?? null,
          partsCost: data.partsCost ?? null,
          description: data.description ?? null,
          notes: data.notes ?? null,
          source: data.source ?? 'MANUAL',
          ...(performedBy ? { performedByUser: { connect: { id: performedBy } } } : {}),
        };

        const newMaintenance = await tx.maintenance.create({
          data: maintenanceData,
        });

        // Criar items se fornecidos
        let createdItems: Array<{ id: string; warrantyDays: number | null }> = [];
        if (data.items && data.items.length > 0) {
          const itemsData: Prisma.MaintenanceItemCreateManyInput[] = data.items.map((item) => ({
            maintenanceId: newMaintenance.id,
            itemType: item.itemType,
            name: item.name,
            description: item.description ?? null,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            totalPrice: Number(item.quantity) * Number(item.unitPrice),
            partNumber: item.partNumber ?? null,
            brand: item.brand ?? null,
            warrantyDays: item.warrantyDays ?? null,
          }));

          await tx.maintenanceItem.createMany({
            data: itemsData,
          });

          // Buscar os itens criados para obter seus IDs
          createdItems = await tx.maintenanceItem.findMany({
            where: { maintenanceId: newMaintenance.id },
            select: { id: true, warrantyDays: true },
          });
        }

        // Criar garantias automaticamente
        const warrantyStartDate = data.completedDate || data.startDate || data.scheduledDate || new Date();
        const warrantiesToCreate: Prisma.MaintenanceWarrantyCreateManyInput[] = [];
        
        // Criar garantia de serviço se warrantyDays > 0 no nível da manutenção
        if (data.warrantyDays && data.warrantyDays > 0) {
          const endDate = new Date(warrantyStartDate);
          endDate.setDate(endDate.getDate() + data.warrantyDays);
          
          warrantiesToCreate.push({
            maintenanceId: newMaintenance.id,
            warrantyType: 'service',
            startDate: warrantyStartDate,
            endDate,
            warrantyDays: data.warrantyDays,
            description: data.description ? `Garantia de serviço: ${data.description.substring(0, 100)}` : 'Garantia de serviço',
          });
        }
        
        // Criar garantias para itens com warrantyDays > 0
        if (createdItems.length > 0) {
          for (const item of createdItems) {
            if (item.warrantyDays && item.warrantyDays > 0) {
              const endDate = new Date(warrantyStartDate);
              endDate.setDate(endDate.getDate() + item.warrantyDays);
              
              warrantiesToCreate.push({
                maintenanceId: newMaintenance.id,
                itemId: item.id,
                warrantyType: 'part',
                startDate: warrantyStartDate,
                endDate,
                warrantyDays: item.warrantyDays,
                description: `Garantia de peça`,
              });
            }
          }
        }
        
        // Criar todas as garantias de uma vez
        if (warrantiesToCreate.length > 0) {
          await tx.maintenanceWarranty.createMany({
            data: warrantiesToCreate,
          });
        }

        // Atualizar quilometragem do veículo se fornecida
        if (data.mileageAtService) {
          await tx.vehicle.update({
            where: { id: data.vehicleId },
            data: { currentMileage: data.mileageAtService },
          });
        }

        return newMaintenance;
      });

      // Buscar manutenção completa
      const fullMaintenance = await prisma.maintenance.findUnique({
        where: { id: maintenance.id },
        include: MAINTENANCE_INCLUDE,
      });

      logger.info('Manutenção criada com sucesso', {
        maintenanceId: maintenance.id,
        vehicleId: data.vehicleId,
      });

      return fullMaintenance!;
    } catch (error: any) {
      logger.error('Erro ao criar manutenção:', error);
      if (error.code === 'P2025') {
        throw new Error('Veículo não encontrado');
      }
      throw error;
    }
  }

  /**
   * Excluir uma manutenção (e itens, garantias e anexos em cascade).
   */
  static async deleteMaintenance(id: string): Promise<boolean> {
    const maintenance = await prisma.maintenance.findUnique({ where: { id } });
    if (!maintenance) return false;
    await prisma.maintenance.delete({ where: { id } });
    logger.info('Manutenção excluída', { id });
    return true;
  }

  /**
   * Atualizar uma manutenção
   */
  static async updateMaintenance(maintenanceId: string, data: UpdateMaintenanceInput) {
    try {
      const updateData: Prisma.MaintenanceUpdateInput = {};

      if (data.maintenanceType !== undefined) updateData.maintenanceType = data.maintenanceType;
      if (data.status !== undefined) updateData.status = data.status;
      if (data.scheduledDate !== undefined) updateData.scheduledDate = data.scheduledDate;
      if (data.startDate !== undefined) updateData.startDate = data.startDate;
      if (data.completedDate !== undefined) {
        updateData.completedDate = data.completedDate;
        // Se está sendo concluída, atualizar status
        if (data.status === undefined) {
          updateData.status = 'COMPLETED';
        }
      }
      if (data.mileageAtService !== undefined) {
        updateData.mileageAtService = data.mileageAtService;
        // Atualizar quilometragem do veículo
        const maintenance = await prisma.maintenance.findUnique({
          where: { id: maintenanceId },
          select: { vehicleId: true },
        });
        if (maintenance) {
          await prisma.vehicle.update({
            where: { id: maintenance.vehicleId },
            data: { currentMileage: data.mileageAtService },
          });
        }
      }
      if (data.serviceProvider !== undefined) updateData.serviceProvider = data.serviceProvider;
      if (data.serviceProviderCnpj !== undefined) {
        updateData.serviceProviderCnpj = data.serviceProviderCnpj
          ? data.serviceProviderCnpj.replace(/[^\d]/g, '')
          : null;
      }
      if (data.totalCost !== undefined) updateData.totalCost = data.totalCost;
      if (data.laborCost !== undefined) updateData.laborCost = data.laborCost;
      if (data.partsCost !== undefined) updateData.partsCost = data.partsCost;
      if (data.description !== undefined) updateData.description = data.description;
      if (data.notes !== undefined) updateData.notes = data.notes;

      const maintenance = await prisma.maintenance.update({
        where: { id: maintenanceId },
        data: updateData,
        include: MAINTENANCE_INCLUDE,
      });

      logger.info('Manutenção atualizada com sucesso', { maintenanceId });
      return maintenance;
    } catch (error: any) {
      logger.error('Erro ao atualizar manutenção:', error);
      if (error.code === 'P2025') {
        throw new Error('Manutenção não encontrada');
      }
      throw error;
    }
  }

  /**
   * Buscar manutenção por ID
   */
  static async getMaintenanceById(maintenanceId: string) {
    try {
      const maintenance = await prisma.maintenance.findUnique({
        where: { id: maintenanceId },
        include: MAINTENANCE_INCLUDE,
      });

      if (!maintenance) {
        throw new Error('Manutenção não encontrada');
      }

      return maintenance;
    } catch (error: any) {
      logger.error('Erro ao buscar manutenção:', error);
      throw error;
    }
  }

  /**
   * Listar manutenções com paginação e filtros
   */
  static async listMaintenances(params: ListMaintenancesInput) {
    try {
      const {
        page,
        limit,
        vehicleId,
        maintenanceType,
        status,
        startDate,
        endDate,
        search,
        sortBy,
        sortOrder,
        sourceType,
      } = params;
      const skip = (page - 1) * limit;

      // Construir filtros com AND explícito para evitar conflito entre OR e outros campos
      const conditions: Prisma.MaintenanceWhereInput[] = [];

      // Filtrar por origem: registered = MANUAL, requested = CHECKLIST
      if (sourceType === 'registered') {
        conditions.push({ source: 'MANUAL' });
      } else if (sourceType === 'requested') {
        conditions.push({ source: 'CHECKLIST' });
      }

      if (vehicleId) {
        conditions.push({ vehicleId });
      }
      if (maintenanceType) {
        conditions.push({ maintenanceType });
      }

      if (status) {
        conditions.push({ status });
      }

      if (startDate || endDate) {
        const dateFilter: { gte?: Date; lte?: Date } = {};
        if (startDate) dateFilter.gte = startDate;
        if (endDate) {
          const endOfDay = new Date(endDate);
          endOfDay.setUTCHours(23, 59, 59, 999);
          dateFilter.lte = endOfDay;
        }
        // Usa a mesma hierarquia de data exibida no frontend (completedDate > scheduledDate > createdAt)
        // para evitar incluir manutenção antiga importada recentemente no período atual.
        conditions.push({
          OR: [
            { completedDate: dateFilter },
            { completedDate: null, scheduledDate: dateFilter },
            { completedDate: null, scheduledDate: null, createdAt: dateFilter },
          ],
        });
      }

      if (search) {
        const term = search.trim();
        conditions.push({
          OR: [
            { vehicle: { plate: { contains: term, mode: 'insensitive' } } },
            { vehicle: { brand: { contains: term, mode: 'insensitive' } } },
            { vehicle: { model: { contains: term, mode: 'insensitive' } } },
            { description: { contains: term, mode: 'insensitive' } },
            { serviceProvider: { contains: term, mode: 'insensitive' } },
          ],
        });
      }

      const where: Prisma.MaintenanceWhereInput = conditions.length > 0 ? { AND: conditions } : {};

      // Mapear sortBy para campos do Prisma
      const orderBy: Prisma.MaintenanceOrderByWithRelationInput = {};
      if (sortBy === 'scheduledDate') {
        orderBy.scheduledDate = sortOrder;
      } else if (sortBy === 'completedDate') {
        orderBy.completedDate = sortOrder;
      } else if (sortBy === 'totalCost') {
        orderBy.totalCost = sortOrder;
      } else {
        orderBy.createdAt = sortOrder;
      }

      const [maintenances, total] = await Promise.all([
        prisma.maintenance.findMany({
          where,
          include: MAINTENANCE_LIST_INCLUDE,
          orderBy,
          skip,
          take: limit,
        }),
        prisma.maintenance.count({ where }),
      ]);

      return {
        data: maintenances,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      };
    } catch (error: any) {
      logger.error('Erro ao listar manutenções:', error);
      throw error;
    }
  }

  /**
   * Obter histórico de manutenção de um veículo
   */
  static async getVehicleMaintenanceHistory(params: VehicleMaintenanceHistoryInput) {
    try {
      const { vehicleId, page, limit } = params;
      const skip = (page - 1) * limit;

      const [maintenances, total] = await Promise.all([
        prisma.maintenance.findMany({
          where: { vehicleId },
          include: MAINTENANCE_LIST_INCLUDE,
          orderBy: { completedDate: 'desc' },
          skip,
          take: limit,
        }),
        prisma.maintenance.count({ where: { vehicleId } }),
      ]);

      return {
        data: maintenances,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      };
    } catch (error: any) {
      logger.error('Erro ao buscar histórico de manutenção:', error);
      throw error;
    }
  }

  /**
   * Aprovar manutenção (muda status para IN_PROGRESS).
   */
  static async approveMaintenance(id: string) {
    const maintenance = await prisma.maintenance.findUnique({ where: { id } });
    if (!maintenance) throw new Error('Manutenção não encontrada');
    return prisma.maintenance.update({
      where: { id },
      data: { status: 'IN_PROGRESS' },
      include: MAINTENANCE_LIST_INCLUDE,
    });
  }

  /**
   * Rejeitar manutenção (muda status para CANCELLED).
   */
  static async rejectMaintenance(id: string) {
    const maintenance = await prisma.maintenance.findUnique({ where: { id } });
    if (!maintenance) throw new Error('Manutenção não encontrada');
    return prisma.maintenance.update({
      where: { id },
      data: { status: 'CANCELLED' },
      include: MAINTENANCE_LIST_INCLUDE,
    });
  }

  /**
   * Criar garantia
   */
  static async createWarranty(data: CreateWarrantyInput) {
    try {
      const endDate = new Date(data.startDate);
      endDate.setDate(endDate.getDate() + data.warrantyDays);

      const warrantyData: Prisma.MaintenanceWarrantyCreateInput = {
        maintenance: { connect: { id: data.maintenanceId } },
        ...(data.itemId ? { item: { connect: { id: data.itemId } } } : {}),
        warrantyType: data.warrantyType,
        description: data.description ?? null,
        startDate: data.startDate,
        endDate,
        warrantyDays: data.warrantyDays,
        notes: data.notes ?? null,
      };

      const warranty = await prisma.maintenanceWarranty.create({
        data: warrantyData,
      });

      logger.info('Garantia criada com sucesso', { warrantyId: warranty.id });
      return warranty;
    } catch (error: any) {
      logger.error('Erro ao criar garantia:', error);
      throw error;
    }
  }

  /**
   * Atualizar garantia
   */
  static async updateWarranty(warrantyId: string, data: UpdateWarrantyInput) {
    try {
      const updateData: Prisma.MaintenanceWarrantyUpdateInput = {};

      if (data.warrantyType !== undefined) updateData.warrantyType = data.warrantyType;
      if (data.description !== undefined) updateData.description = data.description;
      if (data.startDate !== undefined) {
        updateData.startDate = data.startDate;
        // Recalcular endDate se warrantyDays também foi atualizado
        if (data.warrantyDays !== undefined) {
          const endDate = new Date(data.startDate);
          endDate.setDate(endDate.getDate() + data.warrantyDays);
          updateData.endDate = endDate;
        }
      }
      if (data.warrantyDays !== undefined) {
        const warranty = await prisma.maintenanceWarranty.findUnique({
          where: { id: warrantyId },
          select: { startDate: true },
        });
        if (warranty) {
          const endDate = new Date(warranty.startDate);
          endDate.setDate(endDate.getDate() + data.warrantyDays);
          updateData.endDate = endDate;
        }
      }
      if (data.endDate !== undefined) updateData.endDate = data.endDate;
      if (data.isActive !== undefined) updateData.isActive = data.isActive;
      if (data.notes !== undefined) updateData.notes = data.notes;

      const warranty = await prisma.maintenanceWarranty.update({
        where: { id: warrantyId },
        data: updateData,
      });

      logger.info('Garantia atualizada com sucesso', { warrantyId });
      return warranty;
    } catch (error: any) {
      logger.error('Erro ao atualizar garantia:', error);
      if (error.code === 'P2025') {
        throw new Error('Garantia não encontrada');
      }
      throw error;
    }
  }

  /**
   * Obter garantias ativas
   */
  static async getActiveWarranties(vehicleId?: string) {
    try {
      const where: Prisma.MaintenanceWarrantyWhereInput = {
        isActive: true,
        endDate: {
          gte: new Date(),
        },
      };

      if (vehicleId) {
        where.maintenance = {
          vehicleId,
        };
      }

      const warranties = await prisma.maintenanceWarranty.findMany({
        where,
        include: {
          maintenance: {
            include: {
              vehicle: {
                select: {
                  id: true,
                  plate: true,
                  brand: true,
                  model: true,
                },
              },
            },
          },
          item: true,
        },
        orderBy: {
          endDate: 'asc',
        },
      });

      return warranties;
    } catch (error: any) {
      logger.error('Erro ao buscar garantias ativas:', error);
      throw error;
    }
  }

  /**
   * Obter última manutenção concluída por veículo
   */
  static async getLastMaintenanceByVehicle() {
    return withCache(metricsCache, 'maint:last-by-vehicle', async () => {
      const result = await prisma.$queryRaw<Array<{
        vehicle_id: string;
        completed_date: Date;
        maintenance_type: string;
      }>>`
        SELECT DISTINCT ON (vehicle_id)
          vehicle_id, completed_date, maintenance_type
        FROM maintenances
        WHERE status = 'COMPLETED' AND completed_date IS NOT NULL
        ORDER BY vehicle_id, completed_date DESC
      `;
      return result;
    }, { ttl: 60 });
  }

  /**
   * Obter tendência mensal de custos de manutenção
   */
  static async getMonthlyTrend(months = 6) {
    return withCache(metricsCache, 'maint:monthly-trend:' + months, async () => {
      const now = new Date();
      const startDate = new Date(now.getFullYear(), now.getMonth() - months + 1, 1);

      const maintenances = await prisma.maintenance.findMany({
        where: {
          status: 'COMPLETED',
          completedDate: { gte: startDate },
        },
        select: { completedDate: true, totalCost: true },
        orderBy: { completedDate: 'asc' },
      });

      const trend: Array<{ month: string; total: number }> = [];
      for (let i = months - 1; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const monthLabel = d.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' });
        const monthTotal = maintenances
          .filter((m) => {
            if (!m.completedDate) return false;
            const md = new Date(m.completedDate);
            return md.getFullYear() === d.getFullYear() && md.getMonth() === d.getMonth();
          })
          .reduce((sum, m) => sum + Number(m.totalCost ?? 0), 0);
        trend.push({ month: monthLabel, total: Math.round(monthTotal * 100) / 100 });
      }

      return trend;
    }, { ttl: 60 });
  }

  /**
   * Obter estatísticas de manutenção
   */
  static async getMaintenanceStats(vehicleId?: string) {
    try {
      const where: Prisma.MaintenanceWhereInput = vehicleId ? { vehicleId } : {};

      const [total, completed, inProgress, scheduled, totalCost, byType] = await Promise.all([
        prisma.maintenance.count({ where }),
        prisma.maintenance.count({ where: { ...where, status: 'COMPLETED' } }),
        prisma.maintenance.count({ where: { ...where, status: 'IN_PROGRESS' } }),
        prisma.maintenance.count({ where: { ...where, status: 'SCHEDULED' } }),
        prisma.maintenance.aggregate({
          where: { ...where, status: 'COMPLETED' },
          _sum: {
            totalCost: true,
          },
        }),
        prisma.maintenance.groupBy({
          by: ['maintenanceType'],
          _count: {
            id: true,
          },
          where,
        }),
      ]);

      return {
        total,
        completed,
        inProgress,
        scheduled,
        totalCost: totalCost._sum.totalCost || 0,
        byType,
      };
    } catch (error: any) {
      logger.error('Erro ao obter estatísticas de manutenção:', error);
      throw error;
    }
  }
}

