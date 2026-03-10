import React, { createContext, useCallback, useContext, useMemo } from 'react';
import { useVehiclePermissions, type VehiclePermissionData } from '../hooks/useVehiclePermissions';

/** Mapeamento: permission key (novo) -> flag do VehiclePermissionData (legado) */
const PERMISSION_KEY_TO_FLAG: Record<string, keyof VehiclePermissionData | null> = {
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
  'vehicle.tyres.view': 'canViewTyres',
  'vehicle.tyres.manage': 'canManageTyres',
};

type PermissionContextValue = {
  permissions: VehiclePermissionData | null;
  loading: boolean;
  invalidate: () => void;
  can: (permissionKey: string) => boolean;
};

const PermissionContext = createContext<PermissionContextValue | null>(null);

export function PermissionProvider({
  children,
  userId,
  userRole,
}: {
  children: React.ReactNode;
  userId?: string;
  userRole?: string;
}) {
  const { permissions, loading, invalidate } = useVehiclePermissions(userId, userRole);

  const can = useCallback(
    (permissionKey: string): boolean => {
      if (!permissions) return false;
      const flag = PERMISSION_KEY_TO_FLAG[permissionKey];
      if (flag === null || flag === undefined) return false;
      return Boolean(permissions[flag]);
    },
    [permissions]
  );

  const value = useMemo<PermissionContextValue>(
    () => ({ permissions, loading, invalidate, can }),
    [permissions, loading, invalidate, can]
  );

  return (
    <PermissionContext.Provider value={value}>
      {children}
    </PermissionContext.Provider>
  );
}

export function usePermissionContext(): PermissionContextValue {
  const ctx = useContext(PermissionContext);
  if (!ctx) {
    throw new Error('usePermissionContext must be used within PermissionProvider');
  }
  return ctx;
}

/** Retorna se o usuário tem a permissão indicada (e estado de loading). */
export function useCan(permissionKey: string): { can: boolean; loading: boolean } {
  const { can, loading } = usePermissionContext();
  return { can: can(permissionKey), loading };
}

/** Renderiza children apenas se o usuário tiver a permissão; caso contrário renderiza fallback. */
export function Can({
  permission,
  fallback = null,
  children,
}: {
  permission: string;
  fallback?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { can, loading } = useCan(permission);
  if (loading) return <>{fallback}</>;
  return can ? <>{children}</> : <>{fallback}</>;
}
