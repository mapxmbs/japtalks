import { useState, useEffect } from 'react';
import axios from 'axios';
import { getToken, getUser, APP_CONFIG } from '@japhub/shared';
import { useModulePermissions } from '../contexts/ModulePermissionContext';

interface JapfinancePermissions {
  canAccess: boolean;
  departmentIds: string[];
}

interface JapreceivePermissions {
  canAccess: boolean;
  canAccessJapReceive: boolean;
  canAccessJapReceiveAdmin: boolean;
  canAccessJapReceiveDashboard: boolean;
  canAccessJapReceiveTitulos: boolean;
  canAccessJapReceiveRecebiveis: boolean;
  canAccessJapReceiveConciliacao: boolean;
  canAccessJapReceiveBaixas: boolean;
  canAccessJapReceiveSerasa: boolean;
  canAccessJapReceiveJuridico: boolean;
  canAccessJapReceiveAuditoria: boolean;
}

/**
 * Hook para obter permissões de ambos os módulos (jappay e japfinance)
 * Necessário porque o sidebar precisa verificar permissões de ambos
 */
export const useModulePermissionsForSidebar = () => {
  const jappayPermissions = useModulePermissions();
  const [japfinancePermissions, setJapfinancePermissions] = useState<JapfinancePermissions | null>(null);
  const [japreceivePermissions, setJapreceivePermissions] = useState<JapreceivePermissions | null>(null);
  const [isLoadingJapfinance, setIsLoadingJapfinance] = useState(true);
  const [isLoadingJapreceive, setIsLoadingJapreceive] = useState(true);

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
          console.log('[useModulePermissionsForSidebar] Permissões japfinance carregadas:', response.data.data);
          setJapfinancePermissions({
            canAccess: response.data.data.canAccess,
            departmentIds: response.data.data.departmentIds || [],
          });
        } else if (isAdmin) {
          // Se for admin e a resposta não foi bem-sucedida, conceder acesso total
          setJapfinancePermissions({
            canAccess: true,
            departmentIds: [], // Admin vê todos (array vazio significa sem filtro)
          });
        }
      } catch (err: any) {
        console.error('[useModulePermissionsForSidebar] Erro ao buscar permissões japfinance:', err);
        const user = getUser();
        const isAdmin = user?.role === 'admin';
        
        // Se for admin, conceder acesso mesmo em caso de erro
        setJapfinancePermissions({
          canAccess: isAdmin,
          departmentIds: [], // Admin vê todos
        });
      } finally {
        setIsLoadingJapfinance(false);
      }
    };

    fetchJapfinancePermissions();
  }, []);

  useEffect(() => {
    const fetchJapreceivePermissions = async () => {
      try {
        setIsLoadingJapreceive(true);
        const token = getToken();
        const user = getUser();
        const isAdmin = user?.role === 'admin';

        if (!token) {
          throw new Error('Token não encontrado');
        }

        let baseURL = import.meta.env.VITE_API_BASE_URL ?? APP_CONFIG.API_BASE_URL;
        if (baseURL && baseURL.endsWith('/api')) {
          baseURL = baseURL.slice(0, -4);
        }
        const response = await axios.get(
          `/api/module-permissions/check/japreceive`,
          {
            baseURL,
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        if (response.data.success) {
          setJapreceivePermissions({
            canAccess: response.data.data.canAccess === true,
            canAccessJapReceive: response.data.data.canAccessJapReceive === true,
            canAccessJapReceiveAdmin: response.data.data.canAccessJapReceiveAdmin === true,
            canAccessJapReceiveDashboard: response.data.data.canAccessJapReceiveDashboard === true,
            canAccessJapReceiveTitulos: response.data.data.canAccessJapReceiveTitulos === true,
            canAccessJapReceiveRecebiveis: response.data.data.canAccessJapReceiveRecebiveis === true,
            canAccessJapReceiveConciliacao: response.data.data.canAccessJapReceiveConciliacao === true,
            canAccessJapReceiveBaixas: response.data.data.canAccessJapReceiveBaixas === true,
            canAccessJapReceiveSerasa: response.data.data.canAccessJapReceiveSerasa === true,
            canAccessJapReceiveJuridico: response.data.data.canAccessJapReceiveJuridico === true,
            canAccessJapReceiveAuditoria: response.data.data.canAccessJapReceiveAuditoria === true,
          });
        } else if (isAdmin) {
          setJapreceivePermissions({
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
          });
        }
      } catch (err: any) {
        console.error('[useModulePermissionsForSidebar] Erro ao buscar permissões japreceive:', err);
        const user = getUser();
        const isAdmin = user?.role === 'admin';
        setJapreceivePermissions({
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
        });
      } finally {
        setIsLoadingJapreceive(false);
      }
    };

    fetchJapreceivePermissions();
  }, []);

  return {
    jappay: jappayPermissions,
    japfinance: japfinancePermissions,
    japreceive: japreceivePermissions,
    isLoading: jappayPermissions.isLoading || isLoadingJapfinance || isLoadingJapreceive,
  };
};




