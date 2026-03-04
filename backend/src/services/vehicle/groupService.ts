import { prisma } from '../../lib/prisma';
import { Prisma } from '@prisma/client';

export type GroupType = 'DRIVER' | 'REGION' | 'VEHICLE_TYPE' | 'CUSTOM';

export interface CreateGroupInput {
  name: string;
  type?: GroupType;
  metadata?: Record<string, unknown> | null;
}

export interface UpdateGroupInput {
  name?: string;
  type?: GroupType;
  metadata?: Record<string, unknown> | null;
}

export class GroupService {
  static async listGroups() {
    return prisma.checklistGroup.findMany({
      orderBy: { name: 'asc' },
      include: {
        _count: {
          select: { vehicleGroups: true, driverGroups: true },
        },
      },
    });
  }

  static async getGroup(id: string) {
    return prisma.checklistGroup.findUnique({
      where: { id },
      include: {
        vehicleGroups: { include: { vehicle: { select: { id: true, plate: true, brand: true, model: true } } } },
        driverGroups: { include: { driver: true } },
      },
    });
  }

  static async createGroup(input: CreateGroupInput) {
    const data: Prisma.ChecklistGroupCreateInput = {
      name: input.name,
      ...(input.type != null && { type: input.type }),
      ...(input.metadata != null ? { metadata: input.metadata as Prisma.InputJsonValue } : {}),
    };
    return prisma.checklistGroup.create({ data });
  }

  static async updateGroup(id: string, input: UpdateGroupInput) {
    const data: Prisma.ChecklistGroupUpdateInput = {
      ...(input.name != null && { name: input.name }),
      ...(input.type != null && { type: input.type }),
      ...(input.metadata !== undefined && (input.metadata != null
        ? { metadata: input.metadata as Prisma.InputJsonValue }
        : { metadata: Prisma.JsonNull })),
    };
    return prisma.checklistGroup.update({ where: { id }, data });
  }

  static async deleteGroup(id: string) {
    return prisma.checklistGroup.delete({ where: { id } });
  }

  static async addVehicleToGroup(groupId: string, vehicleId: string) {
    const existing = await prisma.vehicleGroup.findFirst({
      where: { groupId, vehicleId },
    });
    if (!existing) {
      await prisma.vehicleGroup.create({
        data: { groupId, vehicleId },
      });
    }
    return this.getGroup(groupId);
  }

  static async removeVehicleFromGroup(groupId: string, vehicleId: string) {
    await prisma.vehicleGroup.deleteMany({
      where: { groupId, vehicleId },
    });
    return this.getGroup(groupId);
  }

  static async addDriverToGroup(groupId: string, driverId: string) {
    const existing = await prisma.driverGroup.findFirst({
      where: { groupId, driverId },
    });
    if (!existing) {
      await prisma.driverGroup.create({
        data: { groupId, driverId },
      });
    }
    return this.getGroup(groupId);
  }

  static async removeDriverFromGroup(groupId: string, driverId: string) {
    await prisma.driverGroup.deleteMany({
      where: { groupId, driverId },
    });
    return this.getGroup(groupId);
  }
}
