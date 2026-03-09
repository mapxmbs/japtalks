/**
 * Rotas de gerenciamento de permissões do módulo JapFleet.
 * GET    /api/vehicle-permissions/me           — permissões do usuário logado
 * GET    /api/vehicle-permissions/definitions  — catálogo de permissões (seções/ações) do módulo
 * GET    /api/vehicle-permissions              — admin: listar todos os usuários com suas permissões
 * GET    /api/vehicle-permissions/:userId      — admin: permissões de um usuário
 * PATCH  /api/vehicle-permissions/:userId      — admin: atualizar permissões
 * POST   /api/vehicle-permissions/:userId/profile — admin: aplicar perfil pré-definido
 */
import { Router, Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { requirePermission } from '../middleware/authorize';
import { prisma } from '../lib/prisma';
import { VEHICLE_PERMISSION_DEFINITIONS } from '../services/authorization/seedDefinitions';
import {
  VehiclePermissionService,
  VehicleProfile,
} from '../services/vehicle/vehiclePermissionService';
import { logger } from '../utils/logger';

const router = Router();
router.use(authenticateToken);

// ── GET /api/vehicle-permissions/definitions ───────────────────────────────────
router.get('/definitions', async (_req: AuthRequest, res: Response) => {
  try {
    const list = VEHICLE_PERMISSION_DEFINITIONS.map(({ key, module: m, section, action, description }) => ({
      key,
      module: m,
      section,
      action,
      description: description ?? undefined,
    }));
    return res.json({ success: true, data: list });
  } catch (err: unknown) {
    return res.status(500).json({ success: false, message: (err as Error).message });
  }
});

// ── GET /api/vehicle-permissions/me ──────────────────────────────────────────
router.get('/me', async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;
  const role = req.user?.role ?? 'user';
  if (!userId) return res.status(401).json({ success: false, message: 'Não autenticado' });
  try {
    const perms = await VehiclePermissionService.getPermissions(userId, role);
    return res.json({ success: true, data: perms });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// ── GET /api/vehicle-permissions — listar todos (admin) ───────────────────────
router.get('/', requirePermission('vehicle.settings.manage'), async (req: AuthRequest, res: Response) => {
  const role = req.user?.role ?? 'user';
  if (!VehiclePermissionService.isAdmin(role)) {
    return res.status(403).json({ success: false, message: 'Acesso restrito a administradores' });
  }
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        vehiclePermission: true,
      },
      orderBy: { name: 'asc' },
    });
    return res.json({ success: true, data: users });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// ── GET /api/vehicle-permissions/:userId ─────────────────────────────────────
router.get('/:userId', requirePermission('vehicle.settings.manage'), async (req: AuthRequest, res: Response) => {
  const requesterId = req.user?.id;
  const requesterRole = req.user?.role ?? 'user';
  const targetId = req.params['userId'] as string;
  if (!VehiclePermissionService.isAdmin(requesterRole) && requesterId !== targetId) {
    return res.status(403).json({ success: false, message: 'Sem permissão' });
  }
  try {
    const perms = await VehiclePermissionService.getPermissions(targetId, requesterRole === 'admin' ? 'user' : requesterRole);
    return res.json({ success: true, data: perms });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// ── PATCH /api/vehicle-permissions/:userId ────────────────────────────────────
router.patch('/:userId', requirePermission('vehicle.settings.manage'), async (req: AuthRequest, res: Response) => {
  const requesterRole = req.user?.role ?? 'user';
  if (!VehiclePermissionService.isAdmin(requesterRole)) {
    return res.status(403).json({ success: false, message: 'Acesso restrito a administradores' });
  }
  const targetId = req.params['userId'] as string;
  try {
    const updated = await VehiclePermissionService.setPermissions(targetId, req.body);
    logger.info('VehiclePermissions: atualizado por admin', { targetId, by: req.user?.id });
    return res.json({ success: true, data: updated });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// ── POST /api/vehicle-permissions/:userId/profile ─────────────────────────────
router.post('/:userId/profile', requirePermission('vehicle.settings.manage'), async (req: AuthRequest, res: Response) => {
  const requesterRole = req.user?.role ?? 'user';
  if (!VehiclePermissionService.isAdmin(requesterRole)) {
    return res.status(403).json({ success: false, message: 'Acesso restrito a administradores' });
  }
  const targetId = req.params['userId'] as string;
  const { profile, overrides } = req.body as { profile: VehicleProfile; overrides?: object };
  const validProfiles: VehicleProfile[] = ['motorista', 'mecanico', 'gestor', 'admin'];
  if (!validProfiles.includes(profile)) {
    return res.status(400).json({ success: false, message: 'Perfil inválido' });
  }
  try {
    const updated = await VehiclePermissionService.applyProfile(targetId, profile, overrides);
    logger.info('VehiclePermissions: perfil aplicado', { targetId, profile, by: req.user?.id });
    return res.json({ success: true, data: updated });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

export { router as vehiclePermissionsRoutes };
