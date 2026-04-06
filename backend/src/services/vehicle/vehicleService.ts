import { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';
import { metricsCache, withCache } from '../../utils/cache';
import {
  CreateVehicleInput,
  UpdateVehicleInput,
  UpdateMileageInput,
  ListVehiclesInput,
} from '../../validation/vehicleSchemas';

const VEHICLE_INCLUDE = {
  department: {
    select: {
      id: true,
      name: true,
      description: true,
    },
  },
  maintenances: {
    select: {
      id: true,
      maintenanceType: true,
      status: true,
      completedDate: true,
      totalCost: true,
    },
    orderBy: {
      completedDate: 'desc',
    },
    take: 5, // Últimas 5 manutenções
  },
} as Prisma.VehicleInclude;

/** Busca in_maintenance do banco (raw) para não depender do cliente Prisma da raiz. */
async function getInMaintenanceMap(
  vehicleIds: string[]
): Promise<Map<string, boolean>> {
  if (vehicleIds.length === 0) return new Map();
  const rows = await prisma.$queryRawUnsafe<{ id: string; in_maintenance: boolean }[]>(
    'SELECT id::text AS id, in_maintenance FROM vehicles WHERE id::text = ANY($1::text[])',
    vehicleIds
  );
  return new Map(rows.map((r) => [r.id, r.in_maintenance]));
}

export class VehicleService {
  /**
   * Criar um novo veículo
   */
  static async createVehicle(data: CreateVehicleInput & { createdBy?: string | null }) {
    try {
      // Normalizar placa para maiúsculas
      const normalizedPlate = data.plate.toUpperCase().replace(/[^A-Z0-9]/g, '');

      const vehicleData = {
        plate: normalizedPlate,
        brand: data.brand,
        model: data.model,
        year: data.year,
        color: data.color ?? null,
        chassisNumber: data.chassisNumber ?? null,
        renavam: data.renavam ?? null,
        fuelType: data.fuelType ?? null,
        currentMileage: data.currentMileage ?? null,
        ...(data.departmentId ? { department: { connect: { id: data.departmentId } } } : {}),
        notes: data.notes ?? null,
        isActive: data.isActive !== false,
        inMaintenance: data.inMaintenance === true,
      } as Prisma.VehicleCreateInput;

      const vehicle = await prisma.vehicle.create({
        data: vehicleData,
        include: VEHICLE_INCLUDE,
      });

      logger.info('Veículo criado com sucesso', { vehicleId: vehicle.id, plate: vehicle.plate });
      return vehicle;
    } catch (error: any) {
      logger.error('Erro ao criar veículo:', error);
      if (error.code === 'P2002') {
        const target = error.meta?.target as string[] | undefined;
        if (target?.includes('plate')) throw new Error('Já existe um veículo com esta placa');
        if (target?.includes('chassis_number')) throw new Error('Já existe um veículo com este chassi');
        if (target?.includes('renavam')) throw new Error('Já existe um veículo com este RENAVAM');
        throw new Error('Placa, chassi ou RENAVAM já cadastrado');
      }
      throw error;
    }
  }

  /**
   * Atualizar um veículo
   */
  static async updateVehicle(vehicleId: string, data: UpdateVehicleInput) {
    try {
      const updateData: Prisma.VehicleUpdateInput = {};

      if (data.plate) {
        updateData.plate = data.plate.toUpperCase().replace(/[^A-Z0-9]/g, '');
      }
      if (data.brand !== undefined) updateData.brand = data.brand;
      if (data.model !== undefined) updateData.model = data.model;
      if (data.year !== undefined) updateData.year = data.year;
      // Campos opcionais: string vazia vira null para evitar conflito de unique e formato inválido
      if (data.color !== undefined) updateData.color = data.color === '' ? null : data.color;
      if (data.chassisNumber !== undefined) updateData.chassisNumber = data.chassisNumber === '' ? null : data.chassisNumber;
      if (data.renavam !== undefined) updateData.renavam = data.renavam === '' ? null : data.renavam;
      if (data.fuelType !== undefined) updateData.fuelType = data.fuelType === '' ? null : data.fuelType;
      if (data.currentMileage !== undefined) updateData.currentMileage = data.currentMileage;
      if (data.departmentId !== undefined) {
        updateData.department = data.departmentId
          ? { connect: { id: data.departmentId } }
          : { disconnect: true };
      }
      if (data.isActive !== undefined) updateData.isActive = data.isActive;
      // in_maintenance: atualizado via raw SQL para não depender do cliente Prisma da raiz (workspaces)
      if (data.notes !== undefined) updateData.notes = data.notes === '' ? null : data.notes;

      const vehicle = await prisma.vehicle.update({
        where: { id: vehicleId },
        data: updateData,
        include: VEHICLE_INCLUDE,
      });

      if (data.inMaintenance !== undefined) {
        await prisma.$executeRawUnsafe(
          'UPDATE vehicles SET in_maintenance = $1 WHERE id::text = $2',
          data.inMaintenance,
          vehicleId
        );
        (vehicle as Record<string, unknown>)['inMaintenance'] = data.inMaintenance;
      }

      logger.info('Veículo atualizado com sucesso', { vehicleId });
      return vehicle;
    } catch (error: any) {
      logger.error('Erro ao atualizar veículo:', error);
      if (error.code === 'P2025') {
        throw new Error('Veículo não encontrado');
      }
      if (error.code === 'P2002') {
        const target = error.meta?.target as string[] | undefined;
        if (target?.includes('plate')) throw new Error('Já existe um veículo com esta placa');
        if (target?.includes('chassis_number')) throw new Error('Já existe um veículo com este chassi');
        if (target?.includes('renavam')) throw new Error('Já existe um veículo com este RENAVAM');
        throw new Error('Placa, chassi ou RENAVAM já cadastrado');
      }
      const msg = error?.message ?? '';
      if (msg.includes('in_maintenance') || msg.includes('inMaintenance') || msg.includes('Unknown arg') || msg.includes('column') && msg.includes('does not exist')) {
        throw new Error(
          'Banco desatualizado. No SQL Editor do Supabase execute: ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS in_maintenance BOOLEAN NOT NULL DEFAULT false;'
        );
      }
      throw error;
    }
  }

  /**
   * Atualizar quilometragem de um veículo
   */
  static async updateMileage(vehicleId: string, data: UpdateMileageInput) {
    try {
      const vehicle = await prisma.vehicle.update({
        where: { id: vehicleId },
        data: {
          currentMileage: data.mileage,
        },
        include: VEHICLE_INCLUDE,
      });

      logger.info('Quilometragem atualizada', { vehicleId, mileage: data.mileage });
      return vehicle;
    } catch (error: any) {
      logger.error('Erro ao atualizar quilometragem:', error);
      if (error.code === 'P2025') {
        throw new Error('Veículo não encontrado');
      }
      throw error;
    }
  }

  /**
   * Definir foto de perfil do veículo (o arquivo deve pertencer ao veículo)
   */
  static async setProfilePhoto(vehicleId: string, fileId: string) {
    try {
      const file = await prisma.file.findFirst({
        where: { id: fileId, vehicleId },
      });
      if (!file) {
        throw new Error('Arquivo não encontrado ou não pertence a este veículo');
      }
      const vehicle = await prisma.vehicle.update({
        where: { id: vehicleId },
        data: { profilePhotoId: fileId } as Prisma.VehicleUpdateInput,
        include: VEHICLE_INCLUDE,
      });
      const maintenanceMap = await getInMaintenanceMap([vehicle.id]);
      return {
        ...vehicle,
        inMaintenance: maintenanceMap.get(vehicle.id) ?? false,
      };
    } catch (error: any) {
      if (error.code === 'P2025') throw new Error('Veículo não encontrado');
      throw error;
    }
  }

  /**
   * Remover foto de perfil do veículo
   */
  static async clearProfilePhoto(vehicleId: string) {
    try {
      const vehicle = await prisma.vehicle.update({
        where: { id: vehicleId },
        data: { profilePhotoId: null } as Prisma.VehicleUpdateInput,
        include: VEHICLE_INCLUDE,
      });
      const maintenanceMap = await getInMaintenanceMap([vehicle.id]);
      return {
        ...vehicle,
        inMaintenance: maintenanceMap.get(vehicle.id) ?? false,
      };
    } catch (error: any) {
      if (error.code === 'P2025') throw new Error('Veículo não encontrado');
      throw error;
    }
  }

  /**
   * Buscar veículo por ID
   */
  static async getVehicleById(vehicleId: string) {
    try {
      const vehicle = await prisma.vehicle.findUnique({
        where: { id: vehicleId },
        include: VEHICLE_INCLUDE,
      });

      if (!vehicle) {
        throw new Error('Veículo não encontrado');
      }

      const maintenanceMap = await getInMaintenanceMap([vehicle.id]);
      return {
        ...vehicle,
        inMaintenance: maintenanceMap.get(vehicle.id) ?? false,
      };
    } catch (error: any) {
      logger.error('Erro ao buscar veículo:', error);
      throw error;
    }
  }

  /**
   * Buscar veículo por placa
   */
  static async getVehicleByPlate(plate: string) {
    try {
      const normalizedPlate = plate.toUpperCase().replace(/[^A-Z0-9]/g, '');
      const vehicle = await prisma.vehicle.findUnique({
        where: { plate: normalizedPlate },
        include: VEHICLE_INCLUDE,
      });

      if (!vehicle) return null;

      const maintenanceMap = await getInMaintenanceMap([vehicle.id]);
      return {
        ...vehicle,
        inMaintenance: maintenanceMap.get(vehicle.id) ?? false,
      };
    } catch (error: any) {
      logger.error('Erro ao buscar veículo por placa:', error);
      throw error;
    }
  }

  /**
   * Listar veículos com paginação e filtros
   */
  static async listVehicles(params: ListVehiclesInput) {
    try {
      const { page, limit, search, departmentId, groupId, isActive, sortBy, sortOrder } = params;
      const skip = (page - 1) * limit;

      // Construir filtros
      const where: Prisma.VehicleWhereInput = {};

      if (isActive !== undefined) {
        where.isActive = isActive;
      }

      if (departmentId) {
        where.departmentId = departmentId;
      }

      if (groupId) {
        where.vehicleGroups = { some: { groupId } };
      }

      if (search) {
        where.OR = [
          { plate: { contains: search, mode: 'insensitive' } },
          { brand: { contains: search, mode: 'insensitive' } },
          { model: { contains: search, mode: 'insensitive' } },
          { chassisNumber: { contains: search, mode: 'insensitive' } },
          { renavam: { contains: search, mode: 'insensitive' } },
        ];
      }

      // Mapear sortBy para campos do Prisma
      const orderBy: Prisma.VehicleOrderByWithRelationInput = {};
      if (sortBy === 'currentMileage') {
        orderBy.currentMileage = sortOrder;
      } else if (sortBy === 'createdAt') {
        orderBy.createdAt = sortOrder;
      } else {
        orderBy[sortBy as keyof Prisma.VehicleOrderByWithRelationInput] = sortOrder;
      }

      const [vehicles, total] = await Promise.all([
        prisma.vehicle.findMany({
          where,
          // Seleção explícita para manter compatibilidade com bancos sem colunas novas.
          // Evita quebrar em ambientes que ainda não aplicaram todas as migrations.
          select: {
            id: true,
            plate: true,
            brand: true,
            model: true,
            year: true,
            color: true,
            chassisNumber: true,
            renavam: true,
            fuelType: true,
            currentMileage: true,
            departmentId: true,
            isActive: true,
            inMaintenance: true,
            notes: true,
            createdAt: true,
            updatedAt: true,
            department: {
              select: {
                id: true,
                name: true,
              },
            },
          },
          orderBy,
          skip,
          take: limit,
        }),
        prisma.vehicle.count({ where }),
      ]);

      const maintenanceMap = await getInMaintenanceMap(vehicles.map((v) => v.id));
      const data = vehicles.map((v) => ({
        ...v,
        inMaintenance: maintenanceMap.get(v.id) ?? false,
      }));

      return {
        data,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      };
    } catch (error: any) {
      logger.error('Erro ao listar veículos:', error);
      throw error;
    }
  }

  /**
   * Deletar veículo (soft delete)
   */
  static async deleteVehicle(vehicleId: string) {
    try {
      const vehicle = await prisma.vehicle.update({
        where: { id: vehicleId },
        data: { isActive: false },
      });

      logger.info('Veículo desativado', { vehicleId });
      return vehicle;
    } catch (error: any) {
      logger.error('Erro ao deletar veículo:', error);
      if (error.code === 'P2025') {
        throw new Error('Veículo não encontrado');
      }
      throw error;
    }
  }

  /**
   * Obter estatísticas do dashboard (resumo geral)
   */
  static async getDashboardStats() {
    return withCache(metricsCache, 'vehicle:dashboard-stats', async () => {
    const start = Date.now();
    try {
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const startOfPrevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const endOfPrevMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);

      const [
        totalVehicles,
        inMaintenanceCount,
        monthExpense,
        prevMonthExpense,
        overdueScheduled,
        monthFuelAgg,
      ] = await Promise.all([
        prisma.vehicle.count({ where: { isActive: true } }),
        prisma.vehicle.count({
          where: {
            isActive: true,
            inMaintenance: true,
          },
        }),
        prisma.maintenance.aggregate({
          where: {
            status: 'COMPLETED',
            completedDate: { gte: startOfMonth },
          },
          _sum: { totalCost: true },
        }),
        prisma.maintenance.aggregate({
          where: {
            status: 'COMPLETED',
            completedDate: { gte: startOfPrevMonth, lte: endOfPrevMonth },
          },
          _sum: { totalCost: true },
        }),
        prisma.maintenance.count({
          where: {
            status: 'SCHEDULED',
            scheduledDate: { lt: now },
          },
        }),
        prisma.fuelEntry.aggregate({
          where: { refuelDate: { gte: startOfMonth } },
          _sum: { amount: true },
        }),
      ]);

      const monthlyExpense = Number(monthExpense._sum.totalCost ?? 0);
      const prevMonthlyExpense = Number(prevMonthExpense._sum.totalCost ?? 0);
      const expenseVariation = prevMonthlyExpense > 0
        ? ((monthlyExpense - prevMonthlyExpense) / prevMonthlyExpense) * 100
        : 0;
      const monthlyFuelExpense = Number(monthFuelAgg._sum.amount ?? 0);

      const result = {
        totalVehicles,
        inMaintenance: inMaintenanceCount,
        criticalMaintenance: overdueScheduled,
        monthlyMaintenanceExpense: monthlyExpense,
        monthlyFuelExpense,
        expenseVariationPercent: Math.round(expenseVariation * 10) / 10,
      };
      const durationMs = Date.now() - start;
      if (durationMs > 1000) {
        logger.warn('⚠ getDashboardStats lento', { durationMs });
      } else {
        logger.info('getDashboardStats concluído', { durationMs });
      }
      return result;
    } catch (error: any) {
      logger.error('Erro ao obter estatísticas do dashboard:', error);
      throw error;
    }
    }, { ttl: 30 });
  }

  /**
   * Obter alertas da frota (usa AlertService para retornar alertas não resolvidos)
   */
  static async getAlerts() {
    return withCache(metricsCache, 'vehicle:alerts', async () => {
      try {
        const { AlertService } = await import('./alertService');

        // Apenas lista alertas existentes.
        // Geração de novos alertas é feita via POST /alerts/generate (explícito).
        const alerts = await AlertService.getUnresolvedAlerts();

        // Converter para formato esperado pelo frontend
        return alerts.map((alert) => ({
          id: alert.id,
          type: alert.severity as 'danger' | 'warning' | 'info',
          title: alert.title,
          description: alert.description,
          time: alert.createdAt.toISOString(),
          alertType: alert.alertType,
          vehicleId: alert.vehicleId,
          referenceId: alert.referenceId,
          isResolved: alert.isResolved,
          resolvedBy: alert.resolvedBy,
          resolvedAt: alert.resolvedAt?.toISOString(),
        }));
      } catch (error: any) {
        logger.error('Erro ao obter alertas:', error);
        throw error;
      }
    }, { ttl: 60 });
  }

  /**
   * Buscar veículo por token do link de localização (uso na rota pública do motorista)
   */
  static async getVehicleByLocationLinkToken(token: string) {
    if (!token || typeof token !== 'string') return null;
    const vehicle = await prisma.vehicle.findFirst({
      where: { locationLinkToken: token.trim(), isActive: true },
      select: { id: true, plate: true },
    });
    return vehicle;
  }

  /**
   * Obter ou criar token do link "Enviar localização" para o veículo
   */
  static async getOrCreateLocationLinkToken(vehicleId: string): Promise<string> {
    const vehicle = await prisma.vehicle.findUnique({
      where: { id: vehicleId },
      select: { locationLinkToken: true },
    });
    if (!vehicle) throw new Error('Veículo não encontrado');
    if (vehicle.locationLinkToken) return vehicle.locationLinkToken;
    const crypto = await import('crypto');
    const token = crypto.randomBytes(32).toString('hex');
    await prisma.vehicle.update({
      where: { id: vehicleId },
      data: { locationLinkToken: token },
    });
    return token;
  }

  /**
   * Contagem de pendências (checklists pendentes + manutenções abertas)
   */
  static async getPendencyCounts() {
    return withCache(metricsCache, 'vehicle:pendency-counts', async () => {
      const [pendingChecklists, openMaintenances] = await Promise.all([
        prisma.vehicleInspection.count({
          where: { reviewStatus: 'PENDING_REVIEW' }
        }),
        prisma.maintenance.count({
          where: {
            OR: [
              { status: 'SCHEDULED' },
              { status: 'IN_PROGRESS' },
            ]
          }
        }),
      ]);
      return { pendingChecklists, openMaintenances };
    }, { ttl: 30 });
  }

  /**
   * Obter estatísticas de veículos
   */
  static async getVehicleStats() {
    try {
      const [total, active, inactive, byDepartment] = await Promise.all([
        prisma.vehicle.count(),
        prisma.vehicle.count({ where: { isActive: true } }),
        prisma.vehicle.count({ where: { isActive: false } }),
        prisma.vehicle.groupBy({
          by: ['departmentId'],
          _count: {
            id: true,
          },
          where: { isActive: true },
        }),
      ]);

      return {
        total,
        active,
        inactive,
        byDepartment,
      };
    } catch (error: any) {
      logger.error('Erro ao obter estatísticas de veículos:', error);
      throw error;
    }
  }
}

