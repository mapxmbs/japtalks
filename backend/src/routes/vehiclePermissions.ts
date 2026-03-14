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
import jwt from 'jsonwebtoken';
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

/** Mapeamento inverso: flag → lista de permission keys que o controlam */
const FLAG_TO_KEYS: Record<string, string[]> = {
  canViewFleet: ['vehicle.fleet.view'],
  canEditFleet: ['vehicle.fleet.create', 'vehicle.fleet.edit', 'vehicle.fleet.delete'],
  canViewMaintenance: ['vehicle.maintenance.view'],
  canManageMaintenance: ['vehicle.maintenance.create', 'vehicle.maintenance.edit', 'vehicle.maintenance.delete'],
  canViewFuel: ['vehicle.fuel.view'],
  canManageFuel: ['vehicle.fuel.create', 'vehicle.fuel.edit', 'vehicle.fuel.delete'],
  canViewReports: ['vehicle.reports.view'],
  canAccessChecklist: ['vehicle.checklist.view'],
  canPerformChecklist: ['vehicle.checklist.perform'],
  canViewChecklistHistory: ['vehicle.checklist.view_history'],
  canViewAllChecklists: ['vehicle.checklist.view_all'],
  canManageChecklist: ['vehicle.checklist.create', 'vehicle.checklist.edit', 'vehicle.checklist.delete'],
  canAccessMap: ['vehicle.map.view'],
  canManageSettings: ['vehicle.settings.manage'],
  canViewRoutes: ['vehicle.routes.view'],
  canManageRoutes: ['vehicle.routes.create', 'vehicle.routes.edit', 'vehicle.routes.delete'],
  canViewTyres: ['vehicle.tyres.view'],
  canManageTyres: ['vehicle.tyres.manage'],
  canViewDashboard: ['vehicle.dashboard.view'],
  canViewAlerts: ['vehicle.alerts.view'],
  canManageAlerts: ['vehicle.alerts.manage'],
  canViewAudit: ['vehicle.audit.view'],
  canAccessDistribution: ['vehicle.distribution.access'],
  canAccessDock: ['vehicle.dock.access'],
  canAccessLoad: ['vehicle.load.access'],
};

function buildEffectiveByKey(perms: Record<string, unknown>): Record<string, boolean> {
  const result: Record<string, boolean> = {};
  for (const [flag, keys] of Object.entries(FLAG_TO_KEYS)) {
    const value = Boolean(perms[flag]);
    for (const key of keys) {
      result[key] = value;
    }
  }
  return result;
}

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
    const data: Record<string, unknown> = { ...perms };
    // Sempre retornar effectiveByKey para que o frontend saiba o estado atual
    if (perms.vehicleProfile === 'personalizado') {
      data['effectiveByKey'] = buildEffectiveByKey(perms as unknown as Record<string, unknown>);
    }
    return res.json({ success: true, data });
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
  const { profile, overrides, overridesByKey } = req.body as {
    profile: VehicleProfile | 'personalizado';
    overrides?: object;
    overridesByKey?: Record<string, boolean>;
  };

  // Perfil "personalizado": converter permission keys em flags e salvar diretamente
  if (profile === 'personalizado') {
    try {
      const flagData: Record<string, boolean> = {};
      if (overridesByKey) {
        // Importar o mapeamento key→flag
        // Mapeamento de permission key para flag do model
        const keyToFlag: Record<string, string> = {
          'vehicle.fleet.view': 'canViewFleet',
          'vehicle.fleet.create': 'canEditFleet',
          'vehicle.fleet.edit': 'canEditFleet',
          'vehicle.fleet.delete': 'canEditFleet',
          'vehicle.maintenance.view': 'canViewMaintenance',
          'vehicle.maintenance.create': 'canManageMaintenance',
          'vehicle.maintenance.edit': 'canManageMaintenance',
          'vehicle.maintenance.delete': 'canManageMaintenance',
          'vehicle.fuel.view': 'canViewFuel',
          'vehicle.fuel.create': 'canManageFuel',
          'vehicle.fuel.edit': 'canManageFuel',
          'vehicle.fuel.delete': 'canManageFuel',
          'vehicle.reports.view': 'canViewReports',
          'vehicle.checklist.view': 'canAccessChecklist',
          'vehicle.checklist.perform': 'canPerformChecklist',
          'vehicle.checklist.view_history': 'canViewChecklistHistory',
          'vehicle.checklist.view_all': 'canViewAllChecklists',
          'vehicle.checklist.create': 'canManageChecklist',
          'vehicle.checklist.edit': 'canManageChecklist',
          'vehicle.checklist.delete': 'canManageChecklist',
          'vehicle.map.view': 'canAccessMap',
          'vehicle.settings.manage': 'canManageSettings',
          'vehicle.routes.view': 'canViewRoutes',
          'vehicle.routes.create': 'canManageRoutes',
          'vehicle.routes.edit': 'canManageRoutes',
          'vehicle.routes.delete': 'canManageRoutes',
          'vehicle.tyres.view': 'canViewTyres',
          'vehicle.tyres.manage': 'canManageTyres',
          'vehicle.dashboard.view': 'canViewDashboard',
          'vehicle.alerts.view': 'canViewAlerts',
          'vehicle.alerts.manage': 'canManageAlerts',
          'vehicle.audit.view': 'canViewAudit',
          'vehicle.distribution.access': 'canAccessDistribution',
          'vehicle.dock.access': 'canAccessDock',
          'vehicle.load.access': 'canAccessLoad',
        };
        for (const [key, value] of Object.entries(overridesByKey)) {
          const flag = keyToFlag[key];
          if (flag) {
            // Para flags que multiple keys map to (like canEditFleet), OR the values
            if (flagData[flag] === undefined) {
              flagData[flag] = value;
            } else {
              flagData[flag] = flagData[flag] || value;
            }
          }
        }
      }
      const updated = await VehiclePermissionService.setPermissions(targetId, {
        vehicleProfile: 'personalizado',
        ...flagData,
      });
      logger.info('VehiclePermissions: perfil personalizado aplicado', { targetId, by: req.user?.id });
      return res.json({ success: true, data: { ...updated, effectiveByKey: overridesByKey } });
    } catch (err: any) {
      return res.status(500).json({ success: false, message: err.message });
    }
  }

  const validProfiles: VehicleProfile[] = ['motorista', 'mecanico', 'gestor', 'admin'];
  if (!validProfiles.includes(profile as VehicleProfile)) {
    return res.status(400).json({ success: false, message: 'Perfil inválido' });
  }
  try {
    const updated = await VehiclePermissionService.applyProfile(targetId, profile as VehicleProfile, overrides);
    logger.info('VehiclePermissions: perfil aplicado', { targetId, profile, by: req.user?.id });
    return res.json({ success: true, data: updated });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// ── POST /api/vehicle-permissions/impersonate/:userId — admin: gerar token temporário ──
router.post('/impersonate/:userId', requirePermission('vehicle.settings.manage'), async (req: AuthRequest, res: Response) => {
  const requesterRole = req.user?.role ?? 'user';
  const requesterId = req.user?.id;
  if (!VehiclePermissionService.isAdmin(requesterRole)) {
    return res.status(403).json({ success: false, message: 'Acesso restrito a administradores' });
  }

  // Bloquear impersonation aninhada
  const authHeader = req.headers['authorization'];
  const currentToken = typeof authHeader === 'string' ? authHeader.split(' ')[1] : undefined;
  if (currentToken) {
    try {
      const jwtSecret = process.env['JWT_SECRET'] || 'japhub-jwt-secret-key-2024';
      const decoded = jwt.verify(currentToken, jwtSecret) as Record<string, unknown>;
      if (decoded['isImpersonation']) {
        return res.status(403).json({ success: false, message: 'Não é possível impersonar enquanto já está em modo impersonation' });
      }
    } catch { /* token inválido será tratado pelo auth middleware */ }
  }

  const targetId = req.params['userId'] as string;
  try {
    const targetUser = await prisma.user.findUnique({
      where: { id: targetId },
      select: { id: true, name: true, email: true, role: true, isActive: true },
    });
    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'Usuário não encontrado' });
    }
    if (!targetUser.isActive) {
      return res.status(400).json({ success: false, message: 'Usuário inativo' });
    }

    const jwtSecret = process.env['JWT_SECRET'] || 'japhub-jwt-secret-key-2024';
    const expiresInSeconds = 30 * 60; // 30 minutos
    const impersonationToken = jwt.sign(
      {
        id: targetUser.id,
        email: targetUser.email,
        role: targetUser.role,
        isImpersonation: true,
        originalUserId: requesterId,
      },
      jwtSecret,
      { expiresIn: expiresInSeconds },
    );

    const expiresAt = new Date(Date.now() + expiresInSeconds * 1000).toISOString();

    // Audit log
    logger.info('VehiclePermissions: impersonation iniciada', {
      originalUserId: requesterId,
      targetUserId: targetId,
      targetEmail: targetUser.email,
      expiresAt,
    });

    return res.json({
      success: true,
      data: {
        token: impersonationToken,
        user: {
          id: targetUser.id,
          name: targetUser.name,
          email: targetUser.email,
          role: targetUser.role,
        },
        expiresAt,
      },
    });
  } catch (err: any) {
    logger.error('VehiclePermissions: erro ao gerar token de impersonation', { error: err.message });
    return res.status(500).json({ success: false, message: err.message });
  }
});

export { router as vehiclePermissionsRoutes };
