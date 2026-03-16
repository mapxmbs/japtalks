import React, { createContext, useContext, useMemo, useRef } from 'react';
import { useVehiclePermissions, type VehiclePermissionData } from '../hooks/useVehiclePermissions';
import { PERMISSION_KEY_TO_FLAG } from '../utils/permissionKeysToFlags';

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

  const permissionsRef = useRef(permissions);
  permissionsRef.current = permissions;

  const can = useMemo(
    () => (permissionKey: string): boolean => {
      const perms = permissionsRef.current;
      if (!perms) return false;
      const flag = PERMISSION_KEY_TO_FLAG[permissionKey];
      if (flag === null || flag === undefined) return false;
      return Boolean(perms[flag]);
    },
    [] // referência estável — lê sempre via ref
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
