/**
 * Testes do resolver de autorização (precedência mista, roles privilegiados, deny, allow, legacy).
 */
/// <reference types="jest" />
import { authorize } from '../resolver';
import type { AuthorizationContext } from '../types';

jest.mock('../../../lib/prisma', () => ({
  prisma: {
    permissionGroupMembership: { findMany: jest.fn() },
    permissionGrant: { findMany: jest.fn() },
  },
}));

jest.mock('../audit', () => ({
  logPermissionDecision: jest.fn(),
}));

jest.mock('../legacyVehicleAdapter', () => ({
  hasLegacyFallback: jest.fn((key: string) => key.startsWith('vehicle.')),
  resolveLegacyVehiclePermission: jest.fn(),
}));

const { prisma } = require('../../../lib/prisma');
const { hasLegacyFallback, resolveLegacyVehiclePermission } = require('../legacyVehicleAdapter');

const baseContext: AuthorizationContext = {
  userId: 'user-1',
  role: 'user',
  groupIds: ['group-1'],
};

describe('authorization resolver', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (prisma.permissionGroupMembership.findMany as jest.Mock).mockResolvedValue([{ groupId: 'group-1' }]);
    (prisma.permissionGrant.findMany as jest.Mock).mockResolvedValue([]);
    (hasLegacyFallback as jest.Mock).mockImplementation((key: string) => key.startsWith('vehicle.'));
    (resolveLegacyVehiclePermission as jest.Mock).mockResolvedValue(false);
  });

  it('permite admin independente de grants', async () => {
    const result = await authorize('vehicle.fleet.delete', {
      ...baseContext,
      role: 'admin',
    });
    expect(result.allowed).toBe(true);
    expect(result.reason).toBe('role_override');
    expect(prisma.permissionGrant.findMany).not.toHaveBeenCalled();
  });

  it('permite superadmin independente de grants', async () => {
    const result = await authorize('vehicle.fleet.delete', {
      ...baseContext,
      role: 'superadmin',
    });
    expect(result.allowed).toBe(true);
    expect(result.reason).toBe('role_override');
    expect(prisma.permissionGrant.findMany).not.toHaveBeenCalled();
  });

  it('nega quando existe DENY explícito', async () => {
    (prisma.permissionGrant.findMany as jest.Mock)
      .mockResolvedValueOnce([{ effect: 'DENY', principalType: 'USER', scope: 'GLOBAL', scopeId: null }])
      .mockResolvedValueOnce([]);
    const result = await authorize('vehicle.fleet.view', baseContext);
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe('deny_explicit');
  });

  it('permite quando existe ALLOW por usuário e não há DENY', async () => {
    (prisma.permissionGrant.findMany as jest.Mock)
      .mockResolvedValueOnce([{ effect: 'ALLOW', principalType: 'USER', scope: 'GLOBAL', scopeId: null }])
      .mockResolvedValueOnce([]);
    const result = await authorize('vehicle.fleet.view', baseContext);
    expect(result.allowed).toBe(true);
    expect(result.reason).toBe('allow_user');
  });

  it('permite quando existe ALLOW por grupo', async () => {
    (prisma.permissionGrant.findMany as jest.Mock)
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ effect: 'ALLOW', principalType: 'GROUP', scope: 'GLOBAL', scopeId: null }]);
    const result = await authorize('vehicle.maintenance.view', baseContext);
    expect(result.allowed).toBe(true);
    expect(result.reason).toBe('allow_group');
  });

  it('nega por padrão quando não há grants', async () => {
    (hasLegacyFallback as jest.Mock).mockReturnValue(false);
    const result = await authorize('other.module.view', baseContext);
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe('default_deny');
  });

  it('usa fallback legado para key vehicle.* quando não há grants', async () => {
    (hasLegacyFallback as jest.Mock).mockReturnValue(true);
    (resolveLegacyVehiclePermission as jest.Mock).mockResolvedValue(true);
    const result = await authorize('vehicle.fleet.view', baseContext);
    expect(result.allowed).toBe(true);
    expect(result.reason).toBe('legacy_fallback');
  });

  it('fallback legado retorna false quando legado nega', async () => {
    (hasLegacyFallback as jest.Mock).mockReturnValue(true);
    (resolveLegacyVehiclePermission as jest.Mock).mockResolvedValue(false);
    const result = await authorize('vehicle.fleet.delete', baseContext);
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe('legacy_fallback');
  });
});
