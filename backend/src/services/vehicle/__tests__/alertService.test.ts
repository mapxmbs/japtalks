import { AlertService } from '../alertService';
import { prisma } from '../../../lib/prisma';

// Mock do Prisma
jest.mock('../../../lib/prisma', () => ({
  prisma: {
    preventivePlan: {
      findMany: jest.fn(),
    },
    maintenance: {
      findMany: jest.fn(),
    },
    maintenanceWarranty: {
      findMany: jest.fn(),
    },
    vehicleAlert: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      createMany: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      delete: jest.fn(),
      deleteMany: jest.fn(),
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

describe('AlertService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('generateAlerts', () => {
    it('deve gerar alertas para planos preventivos vencidos', async () => {
      const mockPlans = [
        {
          id: 'plan-1',
          vehicleId: 'vehicle-1',
          description: 'Revisão geral',
          nextDueDate: new Date('2024-01-01'),
          vehicle: {
            id: 'vehicle-1',
            plate: 'ABC1234',
            brand: 'Volvo',
            model: 'FH',
          },
        },
      ];

      (prisma.preventivePlan.findMany as jest.Mock).mockResolvedValue(mockPlans);
      (prisma.vehicleAlert.findFirst as jest.Mock).mockResolvedValue(null);
      (prisma.maintenance.findMany as jest.Mock).mockResolvedValue([]);
      (prisma.maintenanceWarranty.findMany as jest.Mock).mockResolvedValue([]);
      (prisma.vehicleAlert.createMany as jest.Mock).mockResolvedValue({ count: 1 });

      const result = await AlertService.generateAlerts();

      expect(result.generated).toBeGreaterThan(0);
      expect(prisma.vehicleAlert.createMany).toHaveBeenCalled();
    });

    it('não deve criar alertas duplicados', async () => {
      const mockPlans = [
        {
          id: 'plan-1',
          vehicleId: 'vehicle-1',
          description: 'Revisão geral',
          nextDueDate: new Date('2024-01-01'),
          vehicle: {
            id: 'vehicle-1',
            plate: 'ABC1234',
            brand: 'Volvo',
            model: 'FH',
          },
        },
      ];

      (prisma.preventivePlan.findMany as jest.Mock).mockResolvedValue(mockPlans);
      (prisma.vehicleAlert.findFirst as jest.Mock).mockResolvedValue({
        id: 'existing-alert',
      });
      (prisma.maintenance.findMany as jest.Mock).mockResolvedValue([]);
      (prisma.maintenanceWarranty.findMany as jest.Mock).mockResolvedValue([]);

      const result = await AlertService.generateAlerts();

      expect(result.generated).toBe(0);
      expect(prisma.vehicleAlert.createMany).not.toHaveBeenCalled();
    });
  });

  describe('resolveAlert', () => {
    it('deve marcar alerta como resolvido', async () => {
      const mockAlert = {
        id: 'alert-1',
        isResolved: true,
        resolvedBy: 'user-1',
        resolvedAt: new Date(),
        vehicle: {
          id: 'vehicle-1',
          plate: 'ABC1234',
        },
      };

      (prisma.vehicleAlert.update as jest.Mock).mockResolvedValue(mockAlert);

      const result = await AlertService.resolveAlert('alert-1', 'user-1');

      expect(result.isResolved).toBe(true);
      expect(result.resolvedBy).toBe('user-1');
      expect(prisma.vehicleAlert.update).toHaveBeenCalledWith({
        where: { id: 'alert-1' },
        data: {
          isResolved: true,
          resolvedBy: 'user-1',
          resolvedAt: expect.any(Date),
        },
        include: expect.any(Object),
      });
    });

    it('deve lançar erro quando alerta não encontrado', async () => {
      (prisma.vehicleAlert.update as jest.Mock).mockRejectedValue({
        code: 'P2025',
      });

      await expect(
        AlertService.resolveAlert('invalid-id', 'user-1')
      ).rejects.toThrow('Alerta não encontrado');
    });
  });

  describe('resolveAllAlerts', () => {
    it('deve marcar todos os alertas como resolvidos', async () => {
      (prisma.vehicleAlert.updateMany as jest.Mock).mockResolvedValue({ count: 5 });

      const result = await AlertService.resolveAllAlerts('user-1');

      expect(result.resolved).toBe(5);
      expect(prisma.vehicleAlert.updateMany).toHaveBeenCalled();
    });
  });

  describe('getUnresolvedAlerts', () => {
    it('deve retornar apenas alertas não resolvidos', async () => {
      const mockAlerts = [
        {
          id: 'alert-1',
          isResolved: false,
          severity: 'danger',
          title: 'Alerta 1',
          description: 'Descrição 1',
          createdAt: new Date(),
        },
      ];

      (prisma.vehicleAlert.findMany as jest.Mock).mockResolvedValue(mockAlerts);

      const result = await AlertService.getUnresolvedAlerts();

      expect(result).toHaveLength(1);
      expect(result[0]?.isResolved).toBe(false);
      expect(prisma.vehicleAlert.findMany).toHaveBeenCalledWith({
        where: { isResolved: false },
        include: expect.any(Object),
        orderBy: expect.any(Array),
        take: 50,
      });
    });
  });
});
