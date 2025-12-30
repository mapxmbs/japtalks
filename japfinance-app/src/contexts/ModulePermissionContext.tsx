import React, { createContext, useContext, useEffect, useState, ReactNode, useCallback, useMemo } from 'react';
import axios from 'axios';
import { getToken, APP_CONFIG } from '@japhub/shared';

export interface ModulePermissions {
  canAccess: boolean;
  canCreateRequests: boolean;
  canViewAllCostCenters: boolean;
  canViewAllRequests: boolean;
  canApprove: boolean;
  canExecutePayments: boolean;
  canAccessDashboard: boolean;
  canAccessCompliance: boolean;
  canAccessScheduling: boolean;
  canAccessAccountsPayable: boolean;
  canAccessAccountsPaid: boolean;
  canAccessCardExpenses: boolean;
  departmentIds: string[];
}

interface ModulePermissionContextType {
  permissions: ModulePermissions | null;
  isLoading: boolean;
  error: string | null;
  hasPermission: (permission: keyof ModulePermissions) => boolean;
  canAccessModule: () => boolean;
  canCreateRequests: () => boolean;
  canViewAllCostCenters: () => boolean;
  canViewAllRequests: () => boolean;
  canApprove: () => boolean;
  canExecutePayments: () => boolean;
  refreshPermissions: () => Promise<void>;
}

const ModulePermissionContext = createContext<ModulePermissionContextType | undefined>(undefined);

interface ModulePermissionProviderProps {
  children: ReactNode;
  moduleName: 'japfinance' | 'jappay';
  userId: string;
}

export const ModulePermissionProvider: React.FC<ModulePermissionProviderProps> = ({
  children,
  moduleName,
  userId,
}) => {
  const [permissions, setPermissions] = useState<ModulePermissions | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId || !moduleName) {
      return;
    }

    let isMounted = true;
    const abortController = new AbortController();

    const fetchPermissions = async () => {
      try {
        setIsLoading(true);
        setError(null);

        const token = getToken();
        if (!token) {
          throw new Error('Token não encontrado');
        }

        // Em produção, usar baseURL; em desenvolvimento, usar URL relativa (proxy do Vite)
        let baseURL: string | undefined;
        if (process.env.NODE_ENV === 'production' || !import.meta.env.DEV) {
          baseURL = import.meta.env.VITE_API_BASE_URL ?? APP_CONFIG.API_BASE_URL;
          // Normalizar baseURL: remover /api do final se existir, pois as rotas já começam com /api/
          if (baseURL && baseURL.endsWith('/api')) {
            baseURL = baseURL.slice(0, -4);
          }
        }
        const response = await axios.get(
          `/api/module-permissions/check/${moduleName}`,
          {
            ...(baseURL && { baseURL }),
            headers: { Authorization: `Bearer ${token}` },
            signal: abortController.signal, // Suporte a cancelamento
          }
        );

        // Verificar se o componente ainda está montado
        if (!isMounted) return;

        if (response.data.success) {
          console.log(`✅ [ModulePermissionContext] Permissões carregadas para ${moduleName}:`, response.data.data);
          console.log('📊 [DEBUG] Detalhes das permissões:', {
            canAccess: response.data.data.canAccess,
            canCreateRequests: response.data.data.canCreateRequests,
            canViewAllCostCenters: response.data.data.canViewAllCostCenters,
            canViewAllRequests: response.data.data.canViewAllRequests,
            canApprove: response.data.data.canApprove,
            canExecutePayments: response.data.data.canExecutePayments,
            canAccessDashboard: response.data.data.canAccessDashboard,
            canAccessCompliance: response.data.data.canAccessCompliance,
            canAccessScheduling: response.data.data.canAccessScheduling,
            canAccessAccountsPayable: response.data.data.canAccessAccountsPayable,
            canAccessAccountsPaid: response.data.data.canAccessAccountsPaid,
            canAccessCardExpenses: response.data.data.canAccessCardExpenses,
          });
          setPermissions(response.data.data);
        } else {
          throw new Error(response.data.message || 'Erro ao buscar permissões');
        }
      } catch (err: any) {
        // Ignorar erros de cancelamento
        if (err.name === 'AbortError' || err.code === 'ERR_CANCELED') {
          return;
        }

        if (!isMounted) return;

        console.error(`[ModulePermissionContext] Erro ao buscar permissões de módulo ${moduleName}:`, err);
        console.error('[ModulePermissionContext] Detalhes do erro:', {
          message: err?.message,
          response: err?.response?.data,
          status: err?.response?.status,
          url: err?.config?.url,
        });
        setError(err?.response?.data?.message || 'Erro ao carregar permissões');
        // Se não conseguir buscar, assume sem permissões
        setPermissions({
          canAccess: false,
          canCreateRequests: false,
          canViewAllCostCenters: false,
          canViewAllRequests: false,
          canApprove: false,
          canExecutePayments: false,
          canAccessDashboard: false,
          canAccessCompliance: false,
          canAccessScheduling: false,
          canAccessAccountsPayable: false,
          canAccessAccountsPaid: false,
          canAccessCardExpenses: false,
          departmentIds: [],
        });
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchPermissions();

    // Cleanup: cancelar requisição e marcar como desmontado
    return () => {
      isMounted = false;
      abortController.abort();
    };
  }, [userId, moduleName]);

  // Memoizar funções helper para evitar recriação a cada render
  const hasPermission = useCallback((permission: keyof ModulePermissions): boolean => {
    if (!permissions) {
      console.warn(`⚠️ [DEBUG] hasPermission(${permission}): permissions is null`);
      return false;
    }
    const result = permissions[permission] === true;
    console.log(`🔍 [DEBUG] hasPermission(${permission}):`, result, 'permissions:', permissions);
    return result;
  }, [permissions]);

  const canAccessModule = useCallback(() => {
    const result = hasPermission('canAccess');
    console.log('🚪 [DEBUG] canAccessModule():', result);
    return result;
  }, [hasPermission]);
  
  const canCreateRequests = useCallback(() => {
    const result = hasPermission('canCreateRequests');
    console.log('➕ [DEBUG] canCreateRequests():', result);
    return result;
  }, [hasPermission]);
  const canViewAllCostCenters = useCallback(() => hasPermission('canViewAllCostCenters'), [hasPermission]);
  
  // Se tem canViewAllRequests OU canApprove OU canExecutePayments, pode ver todas as solicitações
  const canViewAllRequests = useCallback(() => {
    if (!permissions) return false;
    return permissions.canViewAllRequests || permissions.canApprove || permissions.canExecutePayments;
  }, [permissions]);

  const canApprove = useCallback(() => hasPermission('canApprove'), [hasPermission]);
  const canExecutePayments = useCallback(() => hasPermission('canExecutePayments'), [hasPermission]);

  // Função de refresh memoizada
  const refreshPermissions = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const token = getToken();
      if (!token) {
        throw new Error('Token não encontrado');
      }

      // Em produção, usar baseURL; em desenvolvimento, usar URL relativa (proxy do Vite)
      let baseURL: string | undefined;
      if (process.env.NODE_ENV === 'production' || !import.meta.env.DEV) {
        baseURL = import.meta.env.VITE_API_BASE_URL ?? APP_CONFIG.API_BASE_URL;
        // Normalizar baseURL: remover /api do final se existir, pois as rotas já começam com /api/
        if (baseURL && baseURL.endsWith('/api')) {
          baseURL = baseURL.slice(0, -4);
        }
      }
      const response = await axios.get(
        `/api/module-permissions/check/${moduleName}`,
        {
          ...(baseURL && { baseURL }),
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (response.data.success) {
        console.log(`[ModulePermissionContext] Permissões atualizadas para ${moduleName}:`, response.data.data);
        setPermissions(response.data.data);
      } else {
        throw new Error(response.data.message || 'Erro ao buscar permissões');
      }
    } catch (err: any) {
      console.error(`[ModulePermissionContext] Erro ao atualizar permissões de módulo ${moduleName}:`, err);
      setError(err?.response?.data?.message || 'Erro ao carregar permissões');
      setPermissions({
        canAccess: false,
        canCreateRequests: false,
        canViewAllCostCenters: false,
        canViewAllRequests: false,
        canApprove: false,
        canExecutePayments: false,
        canAccessDashboard: false,
        canAccessCompliance: false,
        canAccessScheduling: false,
        canAccessAccountsPayable: false,
        canAccessAccountsPaid: false,
        canAccessCardExpenses: false,
        departmentIds: [],
      });
    } finally {
      setIsLoading(false);
    }
  }, [moduleName]);

  // Memoizar o valor do contexto para evitar re-renders desnecessários
  const value: ModulePermissionContextType = useMemo(
    () => ({
      permissions,
      isLoading,
      error,
      hasPermission,
      canAccessModule,
      canCreateRequests,
      canViewAllCostCenters,
      canViewAllRequests,
      canApprove,
      canExecutePayments,
      refreshPermissions,
    }),
    [
      permissions,
      isLoading,
      error,
      hasPermission,
      canAccessModule,
      canCreateRequests,
      canViewAllCostCenters,
      canViewAllRequests,
      canApprove,
      canExecutePayments,
      refreshPermissions,
    ]
  );

  return (
    <ModulePermissionContext.Provider value={value}>
      {children}
    </ModulePermissionContext.Provider>
  );
};

export const useModulePermissions = (): ModulePermissionContextType => {
  const context = useContext(ModulePermissionContext);
  if (context === undefined) {
    throw new Error('useModulePermissions deve ser usado dentro de ModulePermissionProvider');
  }
  return context;
};

