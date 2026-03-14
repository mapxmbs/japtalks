import { useState, useEffect, useCallback } from 'react';
import { apiUrl, getToken } from '@japhub/shared';

export interface VehiclePermissionData {
  userId: string;
  vehicleProfile: string | null;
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
  canViewTyres: boolean;
  canManageTyres: boolean;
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

const FULL_ACCESS: Omit<VehiclePermissionData, 'userId' | 'vehicleProfile'> = {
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
  canViewTyres: true,
  canManageTyres: true,
  canViewDashboard: true,
  canViewAlerts: true,
  canManageAlerts: true,
  canViewAudit: true,
  canViewRoutes: true,
  canManageRoutes: true,
  canAccessDistribution: true,
  canAccessDock: true,
  canAccessLoad: true,
};

/** Fail-closed: sem permissões quando API falha (exceto superadmin). */
const NO_ACCESS: Omit<VehiclePermissionData, 'userId' | 'vehicleProfile'> = {
  canViewFleet: false,
  canEditFleet: false,
  canViewMaintenance: false,
  canManageMaintenance: false,
  canViewFuel: false,
  canManageFuel: false,
  canViewReports: false,
  canAccessChecklist: false,
  canPerformChecklist: false,
  canViewChecklistHistory: false,
  canViewAllChecklists: false,
  canManageChecklist: false,
  canAccessMap: false,
  canManageSettings: false,
  canViewTyres: false,
  canManageTyres: false,
  canViewDashboard: false,
  canViewAlerts: false,
  canManageAlerts: false,
  canViewAudit: false,
  canViewRoutes: false,
  canManageRoutes: false,
  canAccessDistribution: false,
  canAccessDock: false,
  canAccessLoad: false,
};

let cachedPerms: VehiclePermissionData | null = null;
let cacheExpiry = 0;
const CACHE_TTL_MS = 2 * 60 * 1000; // 2 minutes

/** Limpa cache de permissões — chamar ao iniciar/encerrar impersonação */
export function clearPermissionCache(): void {
  cachedPerms = null;
  cacheExpiry = 0;
}

export const useVehiclePermissions = (userId?: string, userRole?: string) => {
  const [permissions, setPermissions] = useState<VehiclePermissionData | null>(null);
  const [loading, setLoading] = useState(true);

  const isAdmin = userRole === 'admin' || userRole === 'superadmin';

  const fetch = useCallback(async () => {
    if (isAdmin) {
      setPermissions({ userId: userId ?? '', vehicleProfile: 'admin', ...FULL_ACCESS });
      setLoading(false);
      return;
    }

    const now = Date.now();
    if (cachedPerms && now < cacheExpiry && cachedPerms.userId === userId) {
      setPermissions(cachedPerms);
      setLoading(false);
      return;
    }

    try {
      const token = getToken();
      const res = await window.fetch(apiUrl.build('/api/vehicle-permissions/me'), {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('fetch error');
      const json = await res.json() as { success: boolean; data: VehiclePermissionData };
      cachedPerms = json.data;
      cacheExpiry = Date.now() + CACHE_TTL_MS;
      setPermissions(json.data);
    } catch {
      // Fail-closed: em erro de API não conceder acesso (superadmin já foi tratado acima)
      setPermissions({ userId: userId ?? '', vehicleProfile: null, ...NO_ACCESS });
    } finally {
      setLoading(false);
    }
  }, [userId, isAdmin]);

  useEffect(() => {
    fetch();
  }, [fetch]);

  const invalidate = useCallback(() => {
    cachedPerms = null;
    cacheExpiry = 0;
    setLoading(true);
    fetch();
  }, [fetch]);

  return { permissions, loading, invalidate };
};
