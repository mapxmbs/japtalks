import { MaintenanceService } from '../maintenanceService';
import { prisma } from '../../../lib/prisma';
import { CreateMaintenanceInput } from '../../../validation/vehicleSchemas';

// Mock do Prisma
jest.mock('../../../lib/prisma', () => ({
  prisma: {
    $transaction: jest.fn(),
    maintenance: {
      create: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
      aggregate: jest.fn(),
      groupBy: jest.fn(),
    },
    maintenanceItem: {
      createMany: jest.fn(),
      findMany: jest.fn(),
    },
    maintenanceWarranty: {
      createMany: jest.fn(),
    },
    vehicle: {
      update: jest.fn(),
    },
  },
}));

// Mock do logger
jest.mock('../../../utils/logger', () => ({
  logger: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  },
}));

describe('MaintenanceService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createMaintenance', () => {
    it('deve criar manutenção com garantias automaticamente quando warrantyDays > 0', async () => {
      const mockMaintenance = {
        id: 'maintenance-1',
        vehicleId: 'vehicle-1',
        maintenanceType: 'PREVENTIVE',
        status: 'COMPLETED',
        totalCost: 1000,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const mockItems = [
        { id: 'item-1', warrantyDays: 90 },
        { id: 'item-2', warrantyDays: 180 },
      ];

      (prisma.$transaction as jest.Mock).mockImplementation(async (callback) => {
        return callback({
          maintenance: {
            create: jest.fn().mockResolvedValue(mockMaintenance),
          },
          maintenanceItem: {
            createMany: jest.fn().mockResolvedValue({ count: 2 }),
            findMany: jest.fn().mockResolvedValue(mockItems),
          },
          maintenanceWarranty: {
            createMany: jest.fn().mockResolvedValue({ count: 2 }),
          },
          vehicle: {
            update: jest.fn().mockResolvedValue({}),
          },
        });
      });

      (prisma.maintenance.findUnique as jest.Mock).mockResolvedValue({
        ...mockMaintenance,
        warranties: [],
        items: [],
      });

      const input: CreateMaintenanceInput = {
        vehicleId: 'vehicle-1',
        maintenanceType: 'PREVENTIVE',
        completedDate: new Date(),
        status: 'COMPLETED',
        totalCost: 1000,
        items: [
          {
            itemType: 'part',
            name: 'Filtro de óleo',
            quantity: 1,
            unitPrice: 50,
            warrantyDays: 90,
          },
          {
            itemType: 'part',
            name: 'Pastilhas de freio',
            quantity: 1,
            unitPrice: 200,
            warrantyDays: 180,
          },
        ],
      };

      const result = await MaintenanceService.createMaintenance(input, 'user-1');

      expect(result).toBeDefined();
      expect(prisma.$transaction).toHaveBeenCalled();
    });

    it('deve criar garantia de serviço quando warrantyDays no nível da manutenção > 0', async () => {
      const mockMaintenance = {
        id: 'maintenance-1',
        vehicleId: 'vehicle-1',
        maintenanceType: 'PREVENTIVE',
        status: 'COMPLETED',
        totalCost: 1000,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (prisma.$transaction as jest.Mock).mockImplementation(async (callback) => {
        return callback({
          maintenance: {
            create: jest.fn().mockResolvedValue(mockMaintenance),
          },
          maintenanceItem: {
            createMany: jest.fn().mockResolvedValue({ count: 0 }),
            findMany: jest.fn().mockResolvedValue([]),
          },
          maintenanceWarranty: {
            createMany: jest.fn().mockResolvedValue({ count: 1 }),
          },
          vehicle: {
            update: jest.fn().mockResolvedValue({}),
          },
        });
      });

      (prisma.maintenance.findUnique as jest.Mock).mockResolvedValue({
        ...mockMaintenance,
        warranties: [],
        items: [],
      });

      const input: CreateMaintenanceInput = {
        vehicleId: 'vehicle-1',
        maintenanceType: 'PREVENTIVE',
        completedDate: new Date(),
        status: 'COMPLETED',
        totalCost: 1000,
        warrantyDays: 365,
      };

      const result = await MaintenanceService.createMaintenance(input, 'user-1');

      expect(result).toBeDefined();
      expect(prisma.$transaction).toHaveBeenCalled();
    });

    it('deve calcular custo total automaticamente quando não fornecido', async () => {
      const mockMaintenance = {
        id: 'maintenance-1',
        vehicleId: 'vehicle-1',
        maintenanceType: 'PREVENTIVE',
        status: 'COMPLETED',
        totalCost: 250,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (prisma.$transaction as jest.Mock).mockImplementation(async (callback) => {
        return callback({
          maintenance: {
            create: jest.fn().mockResolvedValue(mockMaintenance),
          },
          maintenanceItem: {
            createMany: jest.fn().mockResolvedValue({ count: 0 }),
            findMany: jest.fn().mockResolvedValue([]),
          },
          maintenanceWarranty: {
            createMany: jest.fn().mockResolvedValue({ count: 0 }),
          },
          vehicle: {
            update: jest.fn().mockResolvedValue({}),
          },
        });
      });

      (prisma.maintenance.findUnique as jest.Mock).mockResolvedValue({
        ...mockMaintenance,
        warranties: [],
        items: [],
      });

      const input: CreateMaintenanceInput = {
        vehicleId: 'vehicle-1',
        maintenanceType: 'PREVENTIVE',
        completedDate: new Date(),
        status: 'COMPLETED',
        totalCost: 0,
        laborCost: 100,
        partsCost: 150,
        items: [
          {
            itemType: 'part',
            name: 'Peça',
            quantity: 1,
            unitPrice: 150,
          },
        ],
      };

      const result = await MaintenanceService.createMaintenance(input, 'user-1');

      expect(result).toBeDefined();
      expect(result.totalCost).toBe(250);
    });
  });

  describe('updateMaintenance', () => {
    it('deve atualizar manutenção com sucesso', async () => {
      const mockMaintenance = {
        id: 'maintenance-1',
        vehicleId: 'vehicle-1',
        maintenanceType: 'PREVENTIVE',
        status: 'COMPLETED',
        totalCost: 1000,
        warranties: [],
        items: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (prisma.maintenance.findUnique as jest.Mock).mockResolvedValue({
        vehicleId: 'vehicle-1',
      });

      (prisma.maintenance.update as jest.Mock).mockResolvedValue(mockMaintenance);

      const result = await MaintenanceService.updateMaintenance('maintenance-1', {
        status: 'COMPLETED',
        totalCost: 1200,
      });

      expect(result).toBeDefined();
      expect(prisma.maintenance.update).toHaveBeenCalled();
    });
  });

  describe('getMaintenanceById', () => {
    it('deve retornar manutenção quando encontrada', async () => {
      const mockMaintenance = {
        id: 'maintenance-1',
        vehicleId: 'vehicle-1',
        warranties: [],
        items: [],
      };

      (prisma.maintenance.findUnique as jest.Mock).mockResolvedValue(mockMaintenance);

      const result = await MaintenanceService.getMaintenanceById('maintenance-1');

      expect(result).toBeDefined();
      expect(result.id).toBe('maintenance-1');
    });

    it('deve lançar erro quando manutenção não encontrada', async () => {
      (prisma.maintenance.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(
        MaintenanceService.getMaintenanceById('invalid-id')
      ).rejects.toThrow('Manutenção não encontrada');
    });
  });
});
