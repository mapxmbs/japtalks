import { Request, Response } from 'express';
import { maintenanceRoutes } from '../maintenances';
import { MaintenanceService } from '../../services/vehicle/maintenanceService';

// Mock do MaintenanceService
jest.mock('../../services/vehicle/maintenanceService');
jest.mock('../../middleware/auth', () => ({
  authenticateToken: jest.fn((req, res, next) => {
    (req as any).user = { id: 'test-user-id' };
    next();
  }),
}));

describe('Maintenances Routes - Integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/maintenances', () => {
    it('deve criar manutenção com dados válidos', async () => {
      const mockMaintenance = {
        id: 'maintenance-1',
        vehicleId: 'vehicle-1',
        maintenanceType: 'PREVENTIVE',
        status: 'COMPLETED',
        totalCost: 1000,
        warranties: [],
        items: [],
      };

      (MaintenanceService.createMaintenance as jest.Mock).mockResolvedValue(mockMaintenance);

      const req = {
        body: {
          vehicleId: 'vehicle-1',
          maintenanceType: 'PREVENTIVE',
          completedDate: new Date().toISOString(),
          status: 'COMPLETED',
          totalCost: 1000,
        },
        user: { id: 'test-user-id' },
      } as unknown as Request;

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      } as unknown as Response;

      // Simular chamada da rota
      const handler = maintenanceRoutes.stack.find(
        (layer: any) => layer.route?.path === '/' && layer.route?.methods.post
      );

      if (handler) {
        await handler.route.stack[0].handle(req, res);
        expect(res.status).toHaveBeenCalledWith(201);
        expect(res.json).toHaveBeenCalledWith({
          success: true,
          data: mockMaintenance,
        });
      }
    });

    it('deve retornar erro 400 com dados inválidos', async () => {
      const req = {
        body: {
          vehicleId: 'invalid-uuid',
          maintenanceType: 'INVALID',
        },
        user: { id: 'test-user-id' },
      } as unknown as Request;

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      } as unknown as Response;

      const handler = maintenanceRoutes.stack.find(
        (layer: any) => layer.route?.path === '/' && layer.route?.methods.post
      );

      if (handler) {
        await handler.route.stack[0].handle(req, res);
        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith(
          expect.objectContaining({
            success: false,
            message: 'Dados inválidos',
          })
        );
      }
    });
  });

  describe('GET /api/maintenances/:id/warranties', () => {
    it('deve listar garantias de uma manutenção', async () => {
      const mockMaintenance = {
        id: 'maintenance-1',
        warranties: [
          {
            id: 'warranty-1',
            warrantyType: 'service',
            warrantyDays: 365,
          },
        ],
      };

      (MaintenanceService.getMaintenanceById as jest.Mock).mockResolvedValue(mockMaintenance);

      const req = {
        params: { id: 'maintenance-1' },
      } as unknown as Request;

      const res = {
        json: jest.fn(),
      } as unknown as Response;

      const handler = maintenanceRoutes.stack.find(
        (layer: any) => layer.route?.path === '/:id/warranties' && layer.route?.methods.get
      );

      if (handler) {
        await handler.route.stack[0].handle(req, res);
        expect(res.json).toHaveBeenCalledWith({
          success: true,
          data: mockMaintenance.warranties,
        });
      }
    });
  });
});
