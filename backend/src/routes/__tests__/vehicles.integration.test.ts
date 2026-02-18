import { Request, Response } from 'express';
import { vehicleRoutes } from '../vehicles';
import { VehicleService } from '../../services/vehicle/vehicleService';

// Mock do VehicleService
jest.mock('../../services/vehicle/vehicleService');
jest.mock('../../middleware/auth', () => ({
  authenticateToken: jest.fn((req, res, next) => {
    (req as any).user = { id: 'test-user-id' };
    next();
  }),
}));

describe('Vehicles Routes - Integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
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

      if (handler) {
        await handler.route.stack[0].handle(req, res);
        expect(res.json).toHaveBeenCalledWith({
          success: true,
          data: mockAlerts,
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

      if (handler) {
        await handler.route.stack[0].handle(req, res);
        expect(res.json).toHaveBeenCalledWith({
          success: true,
          data: mockAlert,
        });
      }
    });
  });
});
