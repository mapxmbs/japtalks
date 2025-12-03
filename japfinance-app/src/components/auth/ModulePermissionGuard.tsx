import { ReactNode, useState, useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useModulePermissions } from '../../contexts/ModulePermissionContext';
import { LoadingView } from '../ui/LoadingView';
import { AccessDenied } from '../ui/AccessDenied';
import axios from 'axios';
import { getToken, APP_CONFIG } from '@japhub/shared';

interface ModulePermissionGuardProps {
  children: ReactNode;
  requiredPermission?: keyof import('../../contexts/ModulePermissionContext').ModulePermissions;
  requireAccess?: boolean;
  moduleName?: 'jappay' | 'japfinance'; // Permite especificar qual módulo verificar
}

export const ModulePermissionGuard: React.FC<ModulePermissionGuardProps> = ({
  children,
  requiredPermission,
  requireAccess = false,
  moduleName,
}) => {
  const location = useLocation();
  const jappayPermissions = useModulePermissions();
  
  // Determinar qual módulo verificar baseado na rota ou prop
  const targetModule = moduleName || (location.pathname.startsWith('/cost-centers') ? 'japfinance' : 'jappay');
  
  const [japfinancePermissions, setJapfinancePermissions] = useState<{
    canAccess: boolean;
    canViewAllCostCenters: boolean;
  } | null>(null);
  const [isLoadingJapfinance, setIsLoadingJapfinance] = useState(targetModule === 'japfinance');

  useEffect(() => {
    if (targetModule === 'japfinance') {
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
            setJapfinancePermissions({
              canAccess: response.data.data.canAccess,
              canViewAllCostCenters: response.data.data.canViewAllCostCenters,
            });
          }
        } catch (err: any) {
          console.error('[ModulePermissionGuard] Erro ao buscar permissões japfinance:', err);
          setJapfinancePermissions({
            canAccess: false,
            canViewAllCostCenters: false,
          });
        } finally {
          setIsLoadingJapfinance(false);
        }
      };

      fetchJapfinancePermissions();
    }
  }, [targetModule]);

  // Usar permissões do módulo correto
  const permissions = targetModule === 'japfinance' ? japfinancePermissions : jappayPermissions.permissions;
  const isLoading = targetModule === 'japfinance' ? isLoadingJapfinance : jappayPermissions.isLoading;

  if (isLoading) {
    return <LoadingView message="Verificando permissões..." />;
  }

  // Se requer acesso geral ao módulo
  if (requireAccess) {
    const hasAccess = targetModule === 'japfinance' 
      ? japfinancePermissions?.canAccess || false
      : jappayPermissions.canAccessModule();
    
    if (!hasAccess) {
      return <AccessDenied message="Você não tem permissão para acessar este módulo." />;
    }
  }

  // Se requer permissão específica
  if (requiredPermission) {
    let hasPermission = false;
    
    if (targetModule === 'japfinance') {
      // Para japfinance, verificar canViewAllCostCenters
      if (requiredPermission === 'canViewAllCostCenters') {
        hasPermission = japfinancePermissions?.canViewAllCostCenters || false;
      } else {
        hasPermission = false; // Outras permissões não se aplicam a japfinance
      }
    } else {
      // Para jappay, usar o contexto
      hasPermission = jappayPermissions.hasPermission(requiredPermission);
    }
    
    if (!hasPermission) {
      return <AccessDenied message="Você não tem permissão para acessar esta funcionalidade." />;
    }
  }

  // Se não tem permissões carregadas e não é admin, negar acesso
  if (!permissions || (!permissions.canAccess && requireAccess)) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

