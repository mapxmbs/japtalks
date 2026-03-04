import { VehicleService } from '../vehicleService';
import { prisma } from '../../../lib/prisma';

// Mock do Prisma
jest.mock('../../../lib/prisma', () => ({
  prisma: {
    vehicle: {
      create: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
    },
    maintenance: {
      findMany: jest.fn(),
      count: jest.fn(),
      aggregate: jest.fn(),
    },
    preventivePlan: {
      findMany: jest.fn(),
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

// Mock do AlertService
jest.mock('../alertService', () => ({
  AlertService: {
    generateAlerts: jest.fn().mockResolvedValue({ generated: 0 }),
    getUnresolvedAlerts: jest.fn().mockResolvedValue([]),
  },
}));

describe('VehicleService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createVehicle', () => {
    it('deve criar veículo com sucesso', async () => {
      const mockVehicle = {
        id: 'vehicle-1',
        plate: 'ABC1234',
        brand: 'Volvo',
        model: 'FH',
        year: 2023,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (prisma.vehicle.findUnique as jest.Mock).mockResolvedValue(null);
      (prisma.vehicle.create as jest.Mock).mockResolvedValue(mockVehicle);

      const result = await VehicleService.createVehicle({
        plate: 'ABC1234',
        brand: 'Volvo',
        model: 'FH',
        year: 2023,
      });

      expect(result).toBeDefined();
      expect(result.plate).toBe('ABC1234');
      expect(prisma.vehicle.create).toHaveBeenCalled();
    });

    it('deve lançar erro quando placa já existe', async () => {
      const prismaError = {
        code: 'P2002',
        meta: {
          target: ['plate'],
        },
      };
      
      (prisma.vehicle.create as jest.Mock).mockRejectedValue(prismaError);

      await expect(
        VehicleService.createVehicle({
          plate: 'ABC1234',
          brand: 'Volvo',
          model: 'FH',
          year: 2023,
        })
      ).rejects.toThrow('já cadastrado');
    });
  });

  describe('updateVehicle', () => {
    it('deve atualizar veículo com sucesso', async () => {
      const mockVehicle = {
        id: 'vehicle-1',
        plate: 'ABC1234',
        brand: 'Volvo',
        model: 'FH',
        year: 2023,
        updatedAt: new Date(),
      };

      (prisma.vehicle.findUnique as jest.Mock).mockResolvedValue(mockVehicle);
      (prisma.vehicle.update as jest.Mock).mockResolvedValue({
        ...mockVehicle,
        brand: 'Scania',
      });

      const result = await VehicleService.updateVehicle('vehicle-1', {
        brand: 'Scania',
      });

      expect(result.brand).toBe('Scania');
      expect(prisma.vehicle.update).toHaveBeenCalled();
    });
  });

  describe('getAlerts', () => {
    it('deve retornar alertas usando AlertService', async () => {
      const { AlertService } = await import('../alertService');
      const mockAlerts = [
        {
          id: 'alert-1',
          severity: 'danger',
          title: 'Test Alert',
          description: 'Test Description',
          createdAt: new Date(),
        },
      ];

      (AlertService.generateAlerts as jest.Mock).mockResolvedValue({ generated: 1 });
      (AlertService.getUnresolvedAlerts as jest.Mock).mockResolvedValue(mockAlerts);

      const result = await VehicleService.getAlerts();

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe('getDashboardStats', () => {
    it('deve retornar inMaintenance como contagem de veículos com inMaintenance: true', async () => {
      (prisma.vehicle.count as jest.Mock)
        .mockResolvedValueOnce(12)  // totalVehicles
        .mockResolvedValueOnce(1);  // inMaintenanceCount
      (prisma.maintenance.aggregate as jest.Mock)
        .mockResolvedValueOnce({ _sum: { totalCost: 27000 } })
        .mockResolvedValueOnce({ _sum: { totalCost: 18500 } });
      (prisma.maintenance.count as jest.Mock).mockResolvedValue(0);

      const result = await VehicleService.getDashboardStats();

      expect(result.inMaintenance).toBe(1);
      expect(prisma.vehicle.count).toHaveBeenCalledWith({
        where: {
          isActive: true,
          inMaintenance: true,
        },
      });
    });
  });
});
