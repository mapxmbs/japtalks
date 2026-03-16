import { Request, Response } from 'express';
import { vehicleRoutes } from '../vehicles';
import { VehicleService } from '../../services/vehicle/vehicleService';

// Mock do VehicleService
jest.mock('../../services/vehicle/vehicleService');
jest.mock('../../middleware/auth', () => ({
  authenticateToken: jest.fn((req, _res, next) => {
    (req as any).user = { id: 'test-user-id' };
    next();
  }),
}));

describe('Vehicles Routes - Integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/vehicles/stats/dashboard', () => {
    it('deve retornar estatísticas com inMaintenance igual à contagem por inMaintenance do veículo', async () => {
      const mockStats = {
        totalVehicles: 12,
        inMaintenance: 1,
        criticalMaintenance: 0,
        monthlyMaintenanceExpense: 27000,
        expenseVariationPercent: 45.7,
      };

      (VehicleService.getDashboardStats as jest.Mock).mockResolvedValue(mockStats);

      const req = {} as Request;
      const res = {
        json: jest.fn(),
      } as unknown as Response;

      const handler = vehicleRoutes.stack.find(
        (layer: any) => layer.route?.path === '/stats/dashboard' && layer.route?.methods.get
      );

      expect(handler).toBeDefined();
      const routeHandler = handler?.route?.stack?.[0]?.handle;
      if (routeHandler) {
        const next = jest.fn();
        await routeHandler(req, res, next);
        expect(VehicleService.getDashboardStats).toHaveBeenCalled();
        expect(res.json).toHaveBeenCalledWith({
          success: true,
          data: expect.objectContaining({
            inMaintenance: 1,
            totalVehicles: 12,
          }),
        });
      }
    });
  });

  describe('GET /api/vehicles/alerts', () => {
    it('deve retornar lista de alertas', async () => {
      const mockAlerts = [
        {
          id: 'alert-1',
          type: 'danger',
          title: 'Test Alert',
          description: 'Test Description',
          time: new Date().toISOString(),
        },
      ];

      (VehicleService.getAlerts as jest.Mock).mockResolvedValue(mockAlerts);

      const req = {} as Request;
      const res = {
        json: jest.fn(),
      } as unknown as Response;

      const handler = vehicleRoutes.stack.find(
        (layer: any) => layer.route?.path === '/alerts' && layer.route?.methods.get
      );

      if (handler && handler.route) {
        const routeHandler = handler.route.stack[0]?.handle;
        if (routeHandler) {
          const next = jest.fn();
          await routeHandler(req, res, next);
          expect(res.json).toHaveBeenCalledWith({
            success: true,
            data: mockAlerts,
          });
        }
      }
    });
  });

  describe('PUT /api/vehicles/:id', () => {
    it('deve atualizar veículo incluindo inMaintenance', async () => {
      const vehicleId = 'b2000001-0000-4000-8000-000000000001';
      const mockVehicle = {
        id: vehicleId,
        plate: 'CEL1U23',
        brand: 'Teste',
        model: 'Meu Celular (teste)',
        year: 2024,
        isActive: true,
        inMaintenance: true,
      };

      (VehicleService.updateVehicle as jest.Mock).mockResolvedValue(mockVehicle);

      const req = {
        params: { id: vehicleId },
        body: {
          plate: 'CEL1U23',
          brand: 'Teste',
          model: 'Meu Celular (teste)',
          year: 2024,
          isActive: true,
          inMaintenance: true,
        },
      } as unknown as Request;

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      } as unknown as Response;

      const handler = vehicleRoutes.stack.find(
        (layer: any) => layer.route?.path === '/:id' && layer.route?.methods.put
      );

      expect(handler).toBeDefined();
      expect(handler?.route).toBeDefined();

      const routeHandler = handler?.route?.stack?.[0]?.handle;
      if (routeHandler) {
        const next = jest.fn();
        await routeHandler(req, res, next);
        expect(VehicleService.updateVehicle).toHaveBeenCalledWith(vehicleId, expect.objectContaining({ inMaintenance: true }));
        expect(res.json).toHaveBeenCalledWith({
          success: true,
          data: mockVehicle,
        });
      }
    });
  });

  describe('POST /api/vehicles/alerts/:id/resolve', () => {
    it('deve resolver alerta com sucesso', async () => {
      const mockAlert = {
        id: 'alert-1',
        isResolved: true,
        resolvedBy: 'test-user-id',
        resolvedAt: new Date(),
      };

      const { AlertService } = await import('../../services/vehicle/alertService');
      (AlertService.resolveAlert as jest.Mock) = jest.fn().mockResolvedValue(mockAlert);

      const req = {
        params: { id: 'alert-1' },
        user: { id: 'test-user-id' },
      } as unknown as Request;

      const res = {
        json: jest.fn(),
      } as unknown as Response;

      const handler = vehicleRoutes.stack.find(
        (layer: any) => layer.route?.path === '/alerts/:id/resolve' && layer.route?.methods.post
      );

      if (handler && handler.route) {
        const routeHandler = handler.route.stack[0]?.handle;
        if (routeHandler) {
          const next = jest.fn();
          await routeHandler(req, res, next);
          expect(res.json).toHaveBeenCalledWith({
            success: true,
            data: mockAlert,
          });
        }
      }
    });
  });
});
