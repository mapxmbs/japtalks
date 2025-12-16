import { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';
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
} satisfies Prisma.VehicleInclude;

const VEHICLE_LIST_INCLUDE = {
  department: {
    select: {
      id: true,
      name: true,
    },
  },
} satisfies Prisma.VehicleInclude;

export class VehicleService {
  /**
   * Criar um novo veículo
   */
  static async createVehicle(data: CreateVehicleInput) {
    try {
      // Normalizar placa para maiúsculas
      const normalizedPlate = data.plate.toUpperCase().replace(/[^A-Z0-9]/g, '');

      const vehicleData: Prisma.VehicleCreateInput = {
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
      };

      const vehicle = await prisma.vehicle.create({
        data: vehicleData,
        include: VEHICLE_INCLUDE,
      });

      logger.info('Veículo criado com sucesso', { vehicleId: vehicle.id, plate: vehicle.plate });
      return vehicle;
    } catch (error: any) {
      logger.error('Erro ao criar veículo:', error);
      if (error.code === 'P2002') {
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
      if (data.color !== undefined) updateData.color = data.color;
      if (data.chassisNumber !== undefined) updateData.chassisNumber = data.chassisNumber;
      if (data.renavam !== undefined) updateData.renavam = data.renavam;
      if (data.fuelType !== undefined) updateData.fuelType = data.fuelType;
      if (data.currentMileage !== undefined) updateData.currentMileage = data.currentMileage;
      if (data.departmentId !== undefined) {
        updateData.department = data.departmentId
          ? { connect: { id: data.departmentId } }
          : { disconnect: true };
      }
      if (data.isActive !== undefined) updateData.isActive = data.isActive;
      if (data.notes !== undefined) updateData.notes = data.notes;

      const vehicle = await prisma.vehicle.update({
        where: { id: vehicleId },
        data: updateData,
        include: VEHICLE_INCLUDE,
      });

      logger.info('Veículo atualizado com sucesso', { vehicleId });
      return vehicle;
    } catch (error: any) {
      logger.error('Erro ao atualizar veículo:', error);
      if (error.code === 'P2025') {
        throw new Error('Veículo não encontrado');
      }
      if (error.code === 'P2002') {
        throw new Error('Placa, chassi ou RENAVAM já cadastrado');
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

      return vehicle;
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

      return vehicle;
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
      const { page, limit, search, departmentId, isActive, sortBy, sortOrder } = params;
      const skip = (page - 1) * limit;

      // Construir filtros
      const where: Prisma.VehicleWhereInput = {};

      if (isActive !== undefined) {
        where.isActive = isActive;
      }

      if (departmentId) {
        where.departmentId = departmentId;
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
          include: VEHICLE_LIST_INCLUDE,
          orderBy,
          skip,
          take: limit,
        }),
        prisma.vehicle.count({ where }),
      ]);

      return {
        data: vehicles,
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

