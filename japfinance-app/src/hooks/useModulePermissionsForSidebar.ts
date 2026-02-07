import { useState, useEffect } from 'react';
import axios from 'axios';
import { getToken, getUser, APP_CONFIG } from '@japhub/shared';
import { useModulePermissions } from '../contexts/ModulePermissionContext';

export interface JapfinancePermissions {
  canAccess: boolean;
  canAccessJapReceive?: boolean;
  canAccessJapReceiveAdmin?: boolean;
  canAccessJapReceiveDashboard?: boolean;
  canAccessJapReceiveTitulos?: boolean;
  canAccessJapReceiveRecebiveis?: boolean;
  canAccessJapReceiveConciliacao?: boolean;
  canAccessJapReceiveBaixas?: boolean;
  canAccessJapReceiveSerasa?: boolean;
  canAccessJapReceiveJuridico?: boolean;
  canAccessJapReceiveAuditoria?: boolean;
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
        const user = getUser();
        const isAdmin = user?.role === 'admin';
        
        if (!token) {
          throw new Error('Token não encontrado');
        }

        let baseURL = import.meta.env.VITE_API_BASE_URL ?? APP_CONFIG.API_BASE_URL;
        // Normalizar baseURL: remover /api do final se existir, pois as rotas já começam com /api/
        if (baseURL && baseURL.endsWith('/api')) {
          baseURL = baseURL.slice(0, -4);
        }
        const response = await axios.get(
          `/api/module-permissions/check/japfinance`,
          {
            baseURL,
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        if (response.data.success) {
          const d = response.data.data;
          setJapfinancePermissions({
            canAccess: d.canAccess ?? false,
            canAccessJapReceive: d.canAccessJapReceive ?? false,
            canAccessJapReceiveAdmin: d.canAccessJapReceiveAdmin ?? false,
            canAccessJapReceiveDashboard: d.canAccessJapReceiveDashboard ?? false,
            canAccessJapReceiveTitulos: d.canAccessJapReceiveTitulos ?? false,
            canAccessJapReceiveRecebiveis: d.canAccessJapReceiveRecebiveis ?? false,
            canAccessJapReceiveConciliacao: d.canAccessJapReceiveConciliacao ?? false,
            canAccessJapReceiveBaixas: d.canAccessJapReceiveBaixas ?? false,
            canAccessJapReceiveSerasa: d.canAccessJapReceiveSerasa ?? false,
            canAccessJapReceiveJuridico: d.canAccessJapReceiveJuridico ?? false,
            canAccessJapReceiveAuditoria: d.canAccessJapReceiveAuditoria ?? false,
            departmentIds: d.departmentIds || [],
          });
        } else if (isAdmin) {
          setJapfinancePermissions({
            canAccess: true,
            canAccessJapReceive: true,
            canAccessJapReceiveAdmin: true,
            canAccessJapReceiveDashboard: true,
            canAccessJapReceiveTitulos: true,
            canAccessJapReceiveRecebiveis: true,
            canAccessJapReceiveConciliacao: true,
            canAccessJapReceiveBaixas: true,
            canAccessJapReceiveSerasa: true,
            canAccessJapReceiveJuridico: true,
            canAccessJapReceiveAuditoria: true,
            departmentIds: [],
          });
        }
      } catch (err: any) {
        console.error('[useModulePermissionsForSidebar] Erro ao buscar permissões japfinance:', err);
        const user = getUser();
        const isAdmin = user?.role === 'admin';
        
        setJapfinancePermissions({
          canAccess: isAdmin,
          canAccessJapReceive: isAdmin,
          canAccessJapReceiveAdmin: isAdmin,
          canAccessJapReceiveDashboard: isAdmin,
          canAccessJapReceiveTitulos: isAdmin,
          canAccessJapReceiveRecebiveis: isAdmin,
          canAccessJapReceiveConciliacao: isAdmin,
          canAccessJapReceiveBaixas: isAdmin,
          canAccessJapReceiveSerasa: isAdmin,
          canAccessJapReceiveJuridico: isAdmin,
          canAccessJapReceiveAuditoria: isAdmin,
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




