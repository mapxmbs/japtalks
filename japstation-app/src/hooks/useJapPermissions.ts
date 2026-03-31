import { useState, useEffect, useCallback } from 'react';
import { permissionsService, PermissionKey, MyPermissions } from '../services/permissions.service';
import { useAuthGuard } from './useAuthGuard';

interface UseJapPermissionsReturn {
  role: string | null;
  permissions: Record<PermissionKey, boolean> | null;
  loading: boolean;
  can: (key: PermissionKey) => boolean;
  isHead: boolean;
  canManagePlatform: boolean;
  canAccessSettings: boolean;
  canCreateProjects: boolean;
  canViewAll: boolean;
  canEditDesignated: boolean;
  canDeleteItems: boolean;
  isReadOnly: boolean;
}

const EMPTY_PERMISSIONS: Record<PermissionKey, boolean> = {
  gerencia_plataforma: false,
  configuracoes: false,
  criar_projetos: false,
  visualizar_tudo: false,
  editar_projeto_designado: false,
  excluir_itens: false,
  somente_leitura: true,
};

let cachedPermissions: MyPermissions | null = null;

export function useJapPermissions(): UseJapPermissionsReturn {
  const { user } = useAuthGuard();
  const [data, setData] = useState<MyPermissions | null>(cachedPermissions);
  const [loading, setLoading] = useState(!cachedPermissions);

  useEffect(() => {
    if (!user) return;
    if (cachedPermissions) {
      setData(cachedPermissions);
      setLoading(false);
      return;
    }
    setLoading(true);
    permissionsService
      .getMyPermissions()
      .then((res) => {
        cachedPermissions = res.data.data;
        setData(res.data.data);
      })
      .catch(() => {
        setData({ role: 'MEMBRO', permissions: EMPTY_PERMISSIONS });
      })
      .finally(() => setLoading(false));
  }, [user]);

  const perms = data?.permissions ?? null;
  const role = data?.role ?? null;
  const isElevated = role === 'HEAD' || role === 'DIRETORA' || role === 'ADMIN' || role === 'ADMINISTRADOR';

  const can = useCallback(
    (key: PermissionKey) => {
      if (isElevated) return true;
      if (!perms) return false;
      return Boolean(perms[key]);
    },
    [perms, isElevated]
  );

  return {
    role,
    permissions: perms,
    loading,
    can,
    isHead: role === 'HEAD',
    canManagePlatform: isElevated || can('gerencia_plataforma'),
    canAccessSettings: isElevated || can('configuracoes'),
    canCreateProjects: isElevated || can('criar_projetos'),
    canViewAll: isElevated || can('visualizar_tudo'),
    canEditDesignated: isElevated || can('editar_projeto_designado'),
    canDeleteItems: isElevated || can('excluir_itens'),
    isReadOnly: !isElevated && !can('editar_projeto_designado') && !can('criar_projetos') && !can('gerencia_plataforma'),
  };
}

/** Invalida o cache de permissões (chamar após logout ou mudança de papel) */
export function invalidatePermissionsCache() {
  cachedPermissions = null;
}
