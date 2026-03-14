import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';

export type VehicleProfile = 'motorista' | 'mecanico' | 'gestor' | 'admin';

export interface VehiclePermissionData {
  userId: string;
  vehicleProfile?: string | null;
  canViewFleet: boolean;
  canEditFleet: boolean;
  canViewMaintenance: boolean;
  canManageMaintenance: boolean;
  canViewFuel: boolean;
  canManageFuel: boolean;
  canViewReports: boolean;
  canAccessChecklist: boolean;
  canPerformChecklist: boolean;
  canViewChecklistHistory: boolean;
  canViewAllChecklists: boolean;
  canManageChecklist: boolean;
  canAccessMap: boolean;
  canManageSettings: boolean;
  canViewDashboard: boolean;
  canViewAlerts: boolean;
  canManageAlerts: boolean;
  canViewAudit: boolean;
  canViewRoutes: boolean;
  canManageRoutes: boolean;
  canAccessDistribution: boolean;
  canAccessDock: boolean;
  canAccessLoad: boolean;
}

/** Flags padrão para cada perfil */
const PROFILE_FLAGS: Record<VehicleProfile, Omit<VehiclePermissionData, 'userId' | 'vehicleProfile'>> = {
  motorista: {
    canViewFleet: false,
    canEditFleet: false,
    canViewMaintenance: false,
    canManageMaintenance: false,
    canViewFuel: false,
    canManageFuel: false,
    canViewReports: false,
    canAccessChecklist: true,
    canPerformChecklist: true,
    canViewChecklistHistory: true,
    canViewAllChecklists: false,
    canManageChecklist: false,
    canAccessMap: true,
    canManageSettings: false,
    canViewDashboard: true,
    canViewAlerts: false,
    canManageAlerts: false,
    canViewAudit: false,
    canViewRoutes: false,
    canManageRoutes: false,
    canAccessDistribution: false,
    canAccessDock: false,
    canAccessLoad: false,
  },
  mecanico: {
    canViewFleet: true,
    canEditFleet: false,
    canViewMaintenance: true,
    canManageMaintenance: true,
    canViewFuel: false,
    canManageFuel: false,
    canViewReports: false,
    canAccessChecklist: true,
    canPerformChecklist: true,
    canViewChecklistHistory: true,
    canViewAllChecklists: false,
    canManageChecklist: false,
    canAccessMap: false,
    canManageSettings: false,
    canViewDashboard: true,
    canViewAlerts: true,
    canManageAlerts: false,
    canViewAudit: false,
    canViewRoutes: false,
    canManageRoutes: false,
    canAccessDistribution: false,
    canAccessDock: false,
    canAccessLoad: false,
  },
  gestor: {
    canViewFleet: true,
    canEditFleet: true,
    canViewMaintenance: true,
    canManageMaintenance: true,
    canViewFuel: true,
    canManageFuel: true,
    canViewReports: true,
    canAccessChecklist: true,
    canPerformChecklist: true,
    canViewChecklistHistory: true,
    canViewAllChecklists: true,
    canManageChecklist: true,
    canAccessMap: true,
    canManageSettings: false,
    canViewDashboard: true,
    canViewAlerts: true,
    canManageAlerts: true,
    canViewAudit: false,
    canViewRoutes: true,
    canManageRoutes: true,
    canAccessDistribution: false,
    canAccessDock: false,
    canAccessLoad: false,
  },
  admin: {
    canViewFleet: true,
    canEditFleet: true,
    canViewMaintenance: true,
    canManageMaintenance: true,
    canViewFuel: true,
    canManageFuel: true,
    canViewReports: true,
    canAccessChecklist: true,
    canPerformChecklist: true,
    canViewChecklistHistory: true,
    canViewAllChecklists: true,
    canManageChecklist: true,
    canAccessMap: true,
    canManageSettings: true,
    canViewDashboard: true,
    canViewAlerts: true,
    canManageAlerts: true,
    canViewAudit: true,
    canViewRoutes: true,
    canManageRoutes: true,
    canAccessDistribution: true,
    canAccessDock: true,
    canAccessLoad: true,
  },
};

/** Cache em memória: userId → { data, expiresAt } */
const cache = new Map<string, { data: VehiclePermissionData; expiresAt: number }>();
const CACHE_TTL_MS = 2 * 60 * 1000; // 2 minutos

export class VehiclePermissionService {
  /** Admin de plataforma tem acesso total sem verificar tabela */
  static isAdmin(role: string): boolean {
    return role === 'admin' || role === 'superadmin';
  }

  /** Retorna permissão totalmente liberada (usada para admins) */
  static fullAccess(userId: string): VehiclePermissionData {
    return { userId, vehicleProfile: 'admin', ...PROFILE_FLAGS.admin };
  }

  /** Retorna flags padrão de perfil sem gravar no banco */
  static fromProfile(userId: string, profile: VehicleProfile): VehiclePermissionData {
    return { userId, vehicleProfile: profile, ...PROFILE_FLAGS[profile] };
  }

  /** Busca permissões do usuário. Cria registro padrão (gestor) se não existir. */
  static async getPermissions(userId: string, userRole: string): Promise<VehiclePermissionData> {
    if (this.isAdmin(userRole)) return this.fullAccess(userId);

    const cached = cache.get(userId);
    if (cached && cached.expiresAt > Date.now()) return cached.data;

    try {
      let record = await prisma.vehicleModulePermission.findUnique({ where: { userId } });
      if (!record) {
        // Criar registro padrão como gestor para novos usuários (retrocompatibilidade)
        record = await prisma.vehicleModulePermission.create({
          data: { userId, vehicleProfile: 'gestor', ...PROFILE_FLAGS.gestor },
        });
        logger.info('VehiclePermission: criado registro padrão (gestor) para usuário', { userId });
      }

      const data: VehiclePermissionData = {
        userId: record.userId,
        vehicleProfile: record.vehicleProfile,
        canViewFleet: record.canViewFleet,
        canEditFleet: record.canEditFleet,
        canViewMaintenance: record.canViewMaintenance,
        canManageMaintenance: record.canManageMaintenance,
        canViewFuel: record.canViewFuel,
        canManageFuel: record.canManageFuel,
        canViewReports: record.canViewReports,
        canAccessChecklist: record.canAccessChecklist,
        canPerformChecklist: record.canPerformChecklist,
        canViewChecklistHistory: record.canViewChecklistHistory,
        canViewAllChecklists: record.canViewAllChecklists,
        canManageChecklist: record.canManageChecklist,
        canAccessMap: record.canAccessMap,
        canManageSettings: record.canManageSettings,
        canViewDashboard: record.canViewDashboard,
        canViewAlerts: record.canViewAlerts,
        canManageAlerts: record.canManageAlerts,
        canViewAudit: record.canViewAudit,
        canViewRoutes: record.canViewRoutes,
        canManageRoutes: record.canManageRoutes,
        canAccessDistribution: record.canAccessDistribution,
        canAccessDock: record.canAccessDock,
        canAccessLoad: record.canAccessLoad,
      };
      cache.set(userId, { data, expiresAt: Date.now() + CACHE_TTL_MS });
      return data;
    } catch (err: any) {
      logger.error('VehiclePermissionService: erro ao buscar permissões', { userId, error: err.message });
      // Fail-open para gestores: retorna acesso padrão de gestor em caso de erro
      return this.fromProfile(userId, 'gestor');
    }
  }

  /** Invalida cache de um usuário */
  static invalidateCache(userId: string) {
    cache.delete(userId);
  }

  /** Upsert de permissões por usuário */
  static async setPermissions(
    userId: string,
    data: Partial<Omit<VehiclePermissionData, 'userId'>>,
  ): Promise<VehiclePermissionData> {
    const record = await prisma.vehicleModulePermission.upsert({
      where: { userId },
      create: { userId, ...PROFILE_FLAGS.gestor, ...data },
      update: data,
    });
    this.invalidateCache(userId);
    return {
      userId: record.userId,
      vehicleProfile: record.vehicleProfile,
      canViewFleet: record.canViewFleet,
      canEditFleet: record.canEditFleet,
      canViewMaintenance: record.canViewMaintenance,
      canManageMaintenance: record.canManageMaintenance,
      canViewFuel: record.canViewFuel,
      canManageFuel: record.canManageFuel,
      canViewReports: record.canViewReports,
      canAccessChecklist: record.canAccessChecklist,
      canViewAllChecklists: record.canViewAllChecklists,
      canManageChecklist: record.canManageChecklist,
      canAccessMap: record.canAccessMap,
      canManageSettings: record.canManageSettings,
      canViewDashboard: record.canViewDashboard,
      canViewAlerts: record.canViewAlerts,
      canManageAlerts: record.canManageAlerts,
      canViewAudit: record.canViewAudit,
      canViewRoutes: record.canViewRoutes,
      canManageRoutes: record.canManageRoutes,
      canPerformChecklist: record.canPerformChecklist,
      canViewChecklistHistory: record.canViewChecklistHistory,
      canAccessDistribution: record.canAccessDistribution,
      canAccessDock: record.canAccessDock,
      canAccessLoad: record.canAccessLoad,
    };
  }

  /** Aplicar perfil pré-definido, preservando overrides manuais se passados */
  static async applyProfile(
    userId: string,
    profile: VehicleProfile,
    overrides: Partial<Omit<VehiclePermissionData, 'userId' | 'vehicleProfile'>> = {},
  ): Promise<VehiclePermissionData> {
    return this.setPermissions(userId, {
      vehicleProfile: profile,
      ...PROFILE_FLAGS[profile],
      ...overrides,
    });
  }
}
