import { useState, useEffect } from 'react';
import axios from 'axios';
import { getToken, APP_CONFIG } from '@japhub/shared';
import { useModulePermissions } from '../contexts/ModulePermissionContext';

interface JapfinancePermissions {
  canAccess: boolean;
  canViewAllCostCenters: boolean;
  departmentIds: string[];
}

/**
 * Hook para obter permissões de ambos os módulos (jappay e japfinance)
 * Necessário porque o sidebar precisa verificar permissões de ambos
 */
export const useModulePermissionsForSidebar = () => {
  const jappayPermissions = useModulePermissions();
  const [japfinancePermissions, setJapfinancePermissions] = useState<JapfinancePermissions | null>(null);
  const [isLoadingJapfinance, setIsLoadingJapfinance] = useState(true);

  useEffect(() => {
    const fetchJapfinancePermissions = async () => {
      try {
        setIsLoadingJapfinance(true);
        const token = getToken();
        if (!token) {
          throw new Error('Token não encontrado');
        }

        const baseURL = import.meta.env.VITE_API_BASE_URL ?? APP_CONFIG.API_BASE_URL;
        const response = await axios.get(
          `/module-permissions/check/japfinance`,
          {
            baseURL,
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        if (response.data.success) {
          console.log('[useModulePermissionsForSidebar] Permissões japfinance carregadas:', response.data.data);
          setJapfinancePermissions({
            canAccess: response.data.data.canAccess,
            canViewAllCostCenters: response.data.data.canViewAllCostCenters,
            departmentIds: response.data.data.departmentIds || [],
          });
        }
      } catch (err: any) {
        console.error('[useModulePermissionsForSidebar] Erro ao buscar permissões japfinance:', err);
        setJapfinancePermissions({
          canAccess: false,
          canViewAllCostCenters: false,
          departmentIds: [],
        });
      } finally {
        setIsLoadingJapfinance(false);
      }
    };

    fetchJapfinancePermissions();
  }, []);

  return {
    jappay: jappayPermissions,
    japfinance: japfinancePermissions,
    isLoading: jappayPermissions.isLoading || isLoadingJapfinance,
  };
};




