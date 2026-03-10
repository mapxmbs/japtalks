import { prisma } from '../../lib/prisma';

/**
 * Mapeamento: permission key (novo sistema) -> flag do VehicleModulePermission (legado).
 * Se a key não estiver aqui, não há fallback legado.
 */
const KEY_TO_LEGACY_FLAG: Record<string, keyof LegacyVehicleFlags> = {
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
  'vehicle.checklist.view_all': 'canViewAllChecklists',
  'vehicle.checklist.create': 'canManageChecklist',
  'vehicle.checklist.edit': 'canManageChecklist',
  'vehicle.checklist.delete': 'canManageChecklist',
  'vehicle.map.view': 'canAccessMap',
  'vehicle.settings.manage': 'canManageSettings',
  'vehicle.routes.view': 'canViewFleet', // rotas associadas à frota por enquanto
  'vehicle.routes.create': 'canEditFleet',
  'vehicle.routes.edit': 'canEditFleet',
  'vehicle.routes.delete': 'canEditFleet',
  'vehicle.tyres.view': 'canViewFleet',   // pneus: usa permissão de frota como base
  'vehicle.tyres.manage': 'canEditFleet',
};

interface LegacyVehicleFlags {
  canViewFleet: boolean;
  canEditFleet: boolean;
  canViewMaintenance: boolean;
  canManageMaintenance: boolean;
  canViewFuel: boolean;
  canManageFuel: boolean;
  canViewReports: boolean;
  canAccessChecklist: boolean;
  canViewAllChecklists: boolean;
  canManageChecklist: boolean;
  canAccessMap: boolean;
  canManageSettings: boolean;
}

/**
 * Retorna se a permissão key tem fallback legado (VehicleModulePermission).
 */
export function hasLegacyFallback(permissionKey: string): boolean {
  return permissionKey.startsWith('vehicle.') && KEY_TO_LEGACY_FLAG[permissionKey] !== undefined;
}

/**
 * Resolve permissão apenas pelo legado (VehicleModulePermission).
 * Usado quando não há grants no novo sistema para essa key.
 */
export async function resolveLegacyVehiclePermission(
  userId: string,
  permissionKey: string
): Promise<boolean> {
  const flagName = KEY_TO_LEGACY_FLAG[permissionKey];
  if (!flagName) return false;

  const record = await prisma.vehicleModulePermission.findUnique({
    where: { userId },
  });

  if (!record) return false;
  const flags = record as unknown as LegacyVehicleFlags;
  return Boolean(flags[flagName]);
}
