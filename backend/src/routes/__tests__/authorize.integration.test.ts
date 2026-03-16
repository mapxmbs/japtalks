/**
 * Testes de integração do middleware requirePermission nas rotas.
 * Verifica que rotas protegidas retornam 403 quando authorize nega.
 */
/// <reference types="jest" />
import { Request, Response } from 'express';
import { vehicleRoutes } from '../vehicles';

jest.mock('../../services/vehicle/vehicleService');
jest.mock('../../middleware/auth', () => ({
  authenticateToken: jest.fn((req: any, _res: any, next: () => void) => {
    req.user = { id: 'user-1', email: 'u@t.com', role: 'user' };
    next();
  }),
}));

const mockAuthorize = jest.fn();
jest.mock('../../services/authorization', () => ({
  authorize: (...args: unknown[]) => mockAuthorize(...args),
  loadAuthorizationContext: jest.fn().mockResolvedValue({
    userId: 'user-1',
    role: 'user',
    groupIds: [],
  }),
}));

describe('requirePermission em rotas - integração', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockAuthorize.mockResolvedValue({ allowed: true });
  });

  it('GET /api/vehicles retorna 403 quando authorize nega', async () => {
    mockAuthorize.mockResolvedValueOnce({
      allowed: false,
      permissionKey: 'vehicle.fleet.view',
      reason: 'default_deny',
    });

    const req = { user: { id: 'user-1', role: 'user' }, query: {} } as unknown as Request;
    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    } as unknown as Response;

    const layer = vehicleRoutes.stack.find(
      (l: any) => l.route?.path === '/' && l.route?.methods?.get
    );
    const requirePermissionHandler = layer?.route?.stack?.[0]?.handle;
    expect(requirePermissionHandler).toBeDefined();

    const next = jest.fn();
    await requirePermissionHandler!(req, res, next);

    expect(mockAuthorize).toHaveBeenCalledWith(
      'vehicle.fleet.view',
      expect.objectContaining({ userId: 'user-1', role: 'user' })
    );
    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Acesso negado. Permissão insuficiente.',
      code: 'FORBIDDEN',
      permissionKey: 'vehicle.fleet.view',
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('GET /api/vehicles chama next quando authorize permite', async () => {
    mockAuthorize.mockResolvedValueOnce({ allowed: true });

    const req = { user: { id: 'user-1', role: 'user' }, query: {} } as unknown as Request;
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() } as unknown as Response;
    const layer = vehicleRoutes.stack.find(
      (l: any) => l.route?.path === '/' && l.route?.methods?.get
    );
    const requirePermissionHandler = layer?.route?.stack?.[0]?.handle;
    const next = jest.fn();
    await requirePermissionHandler!(req, res, next);

    expect(mockAuthorize).toHaveBeenCalledWith('vehicle.fleet.view', expect.any(Object));
    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalledWith(403);
  });
});
