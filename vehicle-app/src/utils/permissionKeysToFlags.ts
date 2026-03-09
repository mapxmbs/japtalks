import type { VehiclePermissionData } from '../hooks/useVehiclePermissions';

/** Mapeamento: permission key -> flag do VehiclePermissionData (para enviar overrides ao backend legado) */
export const PERMISSION_KEY_TO_FLAG: Record<string, keyof VehiclePermissionData> = {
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
  'vehicle.routes.view': 'canViewFleet',
  'vehicle.routes.create': 'canEditFleet',
  'vehicle.routes.edit': 'canEditFleet',
  'vehicle.routes.delete': 'canEditFleet',
};

/** Converte overrides por permission key em overrides por flag (OR: se qualquer key do flag estiver true, flag true). */
export function overrideByKeyToFlags(overrideByKey: Record<string, boolean>): Partial<Record<keyof VehiclePermissionData, boolean>> {
  const byFlag: Partial<Record<keyof VehiclePermissionData, boolean>> = {};
  for (const [key, value] of Object.entries(overrideByKey)) {
    const flag = PERMISSION_KEY_TO_FLAG[key];
    if (!flag) continue;
    if (value) byFlag[flag] = true;
    else if (byFlag[flag] !== true) byFlag[flag] = false;
  }
  return byFlag;
}
