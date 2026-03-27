import { ReactNode, useState, useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useModulePermissions } from '../../contexts/ModulePermissionContext';
import { LoadingView } from '../ui/LoadingView';
import axios from 'axios';
import { getToken, getUser, APP_CONFIG } from '@japhub/shared';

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
  const japfinanceContextPermissions = useModulePermissions(); // Contexto principal agora é japfinance
  
  // Determinar qual módulo verificar baseado na rota ou prop
  const targetModule = moduleName || (location.pathname.startsWith('/cost-centers') ? 'japfinance' : 'jappay');
  
  const [japfinancePermissions, setJapfinancePermissions] = useState<{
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
  } | null>(null);
  const [jappayPermissions, setJappayPermissions] = useState<{
    canAccess: boolean;
    canCreateRequests: boolean;
    canViewAllRequests: boolean;
    canApprove: boolean;
    canExecutePayments: boolean;
    canAccessDashboard: boolean;
    canAccessCompliance: boolean;
    canAccessScheduling: boolean;
    canAccessAccountsPayable: boolean;
    canAccessAccountsPaid: boolean;
    canAccessCardExpenses: boolean;
    canAccessSubscriptions: boolean;
  } | null>(null);
  const [isLoadingJapfinance, setIsLoadingJapfinance] = useState(targetModule === 'japfinance');
  const [isLoadingJappay, setIsLoadingJappay] = useState(targetModule === 'jappay');

  // Buscar permissões de japfinance quando necessário
  useEffect(() => {
    if (targetModule === 'japfinance') {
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
          console.error('[ModulePermissionGuard] Erro ao buscar permissões japfinance:', err);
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
    }
  }, [targetModule]);

  // Buscar permissões de jappay quando necessário
  useEffect(() => {
    if (targetModule === 'jappay') {
      const fetchJappayPermissions = async () => {
        try {
          setIsLoadingJappay(true);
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
            `/api/module-permissions/check/jappay`,
            {
              baseURL,
              headers: { Authorization: `Bearer ${token}` },
            }
          );

          if (response.data.success) {
            setJappayPermissions({
              canAccess: response.data.data.canAccess,
              canCreateRequests: response.data.data.canCreateRequests,
              canViewAllRequests: response.data.data.canViewAllRequests,
              canApprove: response.data.data.canApprove,
              canExecutePayments: response.data.data.canExecutePayments,
              canAccessDashboard: response.data.data.canAccessDashboard,
              canAccessCompliance: response.data.data.canAccessCompliance,
              canAccessScheduling: response.data.data.canAccessScheduling,
              canAccessAccountsPayable: response.data.data.canAccessAccountsPayable,
              canAccessAccountsPaid: response.data.data.canAccessAccountsPaid,
              canAccessCardExpenses: response.data.data.canAccessCardExpenses,
              canAccessSubscriptions: response.data.data.canAccessSubscriptions || false,
            });
          } else if (isAdmin) {
            // Se for admin e a resposta não foi bem-sucedida, conceder acesso total
            setJappayPermissions({
              canAccess: true,
              canCreateRequests: true,
              canViewAllRequests: true,
              canApprove: true,
              canExecutePayments: true,
              canAccessDashboard: true,
              canAccessCompliance: true,
              canAccessScheduling: true,
              canAccessAccountsPayable: true,
              canAccessAccountsPaid: true,
              canAccessCardExpenses: true,
              canAccessSubscriptions: true,
            });
          }
        } catch (err: any) {
          console.error('[ModulePermissionGuard] Erro ao buscar permissões jappay:', err);
          const user = getUser();
          const isAdmin = user?.role === 'admin';
          
          // Se for admin, conceder acesso mesmo em caso de erro
          setJappayPermissions({
            canAccess: isAdmin,
            canCreateRequests: isAdmin,
            canViewAllRequests: isAdmin,
            canApprove: isAdmin,
            canExecutePayments: isAdmin,
            canAccessDashboard: isAdmin,
            canAccessCompliance: isAdmin,
            canAccessScheduling: isAdmin,
            canAccessAccountsPayable: isAdmin,
            canAccessAccountsPaid: isAdmin,
            canAccessCardExpenses: isAdmin,
            canAccessSubscriptions: isAdmin,
          });
        } finally {
          setIsLoadingJappay(false);
        }
      };

      fetchJappayPermissions();
    }
  }, [targetModule]);

  // Usar permissões do módulo correto
  const permissions = targetModule === 'japfinance' 
    ? japfinancePermissions 
    : (jappayPermissions || {
        canAccess: japfinanceContextPermissions.permissions?.canAccess || false,
        canCreateRequests: japfinanceContextPermissions.permissions?.canCreateRequests || false,
        canViewAllRequests: japfinanceContextPermissions.permissions?.canViewAllRequests || false,
        canApprove: japfinanceContextPermissions.permissions?.canApprove || false,
        canExecutePayments: japfinanceContextPermissions.permissions?.canExecutePayments || false,
        canAccessDashboard: japfinanceContextPermissions.permissions?.canAccessDashboard || false,
        canAccessCompliance: japfinanceContextPermissions.permissions?.canAccessCompliance || false,
        canAccessScheduling: japfinanceContextPermissions.permissions?.canAccessScheduling || false,
        canAccessAccountsPayable: japfinanceContextPermissions.permissions?.canAccessAccountsPayable || false,
        canAccessAccountsPaid: japfinanceContextPermissions.permissions?.canAccessAccountsPaid || false,
        canAccessCardExpenses: japfinanceContextPermissions.permissions?.canAccessCardExpenses || false,
        canAccessSubscriptions: japfinanceContextPermissions.permissions?.canAccessSubscriptions || false,
      });
  const isLoading = targetModule === 'japfinance' 
    ? isLoadingJapfinance 
    : isLoadingJappay;

  if (isLoading) {
    return <LoadingView />;
  }

  // Se requer acesso geral ao módulo
  if (requireAccess) {
    const user = getUser();
    const isAdmin = user?.role === 'admin';
    let hasAccess = false;
    
    if (targetModule === 'japfinance') {
      const hasAnyJapReceiveRouteAccess =
        (japfinancePermissions?.canAccessJapReceiveDashboard ?? false) ||
        (japfinancePermissions?.canAccessJapReceiveTitulos ?? false) ||
        (japfinancePermissions?.canAccessJapReceiveRecebiveis ?? false) ||
        (japfinancePermissions?.canAccessJapReceiveConciliacao ?? false) ||
        (japfinancePermissions?.canAccessJapReceiveBaixas ?? false) ||
        (japfinancePermissions?.canAccessJapReceiveSerasa ?? false) ||
        (japfinancePermissions?.canAccessJapReceiveJuridico ?? false) ||
        (japfinancePermissions?.canAccessJapReceiveAuditoria ?? false);
      const isJapreceiveRoute = location.pathname.startsWith('/japreceive');
      const isModulesRoute = location.pathname === '/modules';
      if (isJapreceiveRoute) {
        // Acesso ao JAPReceive por área principal/admin OU qualquer rota específica liberada.
        hasAccess =
          isAdmin ||
          (japfinancePermissions?.canAccessJapReceive ?? false) ||
          (japfinancePermissions?.canAccessJapReceiveAdmin ?? false) ||
          hasAnyJapReceiveRouteAccess;
      } else if (isModulesRoute) {
        // Na tela de seleção de apps/módulos (/modules), basta ter acesso a qualquer área
        // (ex.: só JAPReceive), para não esconder a UI.
        hasAccess =
          isAdmin ||
          (japfinancePermissions?.canAccess ?? false) ||
          (japfinancePermissions?.canAccessJapReceive ?? false) ||
          (japfinancePermissions?.canAccessJapReceiveAdmin ?? false) ||
          hasAnyJapReceiveRouteAccess;
      } else {
        hasAccess = (japfinancePermissions?.canAccess ?? false) || isAdmin;
      }
    } else {
      // Para jappay, usar as permissões buscadas ou fallback para contexto
      hasAccess = jappayPermissions?.canAccess || japfinanceContextPermissions.permissions?.canAccess || isAdmin;
    }
    
    if (!hasAccess) {
      // Redirecionar para /modules quando não tem acesso ao módulo
      // Mas evitar loop se já estiver em /modules
      if (location.pathname !== '/modules') {
        return <Navigate to="/modules" replace />;
      }
      // Se já está em /modules e não tem acesso, não renderizar nada
      // (a tela de seleção do JAPFinance trata o caso de permissões)
      return <></>;
    }
  }

  // Se requer permissão específica
  if (requiredPermission) {
    const user = getUser();
    const isAdmin = user?.role === 'admin';
    let hasPermission = false;
    
    if (targetModule === 'japfinance') {
      const hasAnyJapReceiveRouteAccess =
        (japfinancePermissions?.canAccessJapReceiveDashboard ?? false) ||
        (japfinancePermissions?.canAccessJapReceiveTitulos ?? false) ||
        (japfinancePermissions?.canAccessJapReceiveRecebiveis ?? false) ||
        (japfinancePermissions?.canAccessJapReceiveConciliacao ?? false) ||
        (japfinancePermissions?.canAccessJapReceiveBaixas ?? false) ||
        (japfinancePermissions?.canAccessJapReceiveSerasa ?? false) ||
        (japfinancePermissions?.canAccessJapReceiveJuridico ?? false) ||
        (japfinancePermissions?.canAccessJapReceiveAuditoria ?? false);
      const isJapreceiveRoute = location.pathname.startsWith('/japreceive');
      if (requiredPermission === 'canViewAllCostCenters') {
        hasPermission = japfinancePermissions?.canAccess || isAdmin;
      } else if (isJapreceiveRoute) {
        hasPermission =
          isAdmin ||
          (japfinancePermissions?.canAccessJapReceive ?? false) ||
          (japfinancePermissions?.canAccessJapReceiveAdmin ?? false) ||
          hasAnyJapReceiveRouteAccess;
      } else {
        hasPermission = isAdmin;
      }
    } else {
      // Para jappay, usar as permissões buscadas
      if (jappayPermissions) {
        switch (requiredPermission) {
          case 'canAccess':
            hasPermission = jappayPermissions.canAccess || isAdmin;
            break;
          case 'canCreateRequests':
            hasPermission = jappayPermissions.canCreateRequests || isAdmin;
            break;
          case 'canViewAllRequests':
            hasPermission = jappayPermissions.canViewAllRequests || isAdmin;
            break;
          case 'canApprove':
            hasPermission = jappayPermissions.canApprove || isAdmin;
            break;
          case 'canExecutePayments':
            hasPermission = jappayPermissions.canExecutePayments || isAdmin;
            break;
          case 'canAccessDashboard':
            hasPermission = jappayPermissions.canAccessDashboard || isAdmin;
            break;
          case 'canAccessCompliance':
            hasPermission = jappayPermissions.canAccessCompliance || isAdmin;
            break;
          case 'canAccessScheduling':
            hasPermission = jappayPermissions.canAccessScheduling || isAdmin;
            break;
          case 'canAccessAccountsPayable':
            hasPermission = jappayPermissions.canAccessAccountsPayable || isAdmin;
            break;
          case 'canAccessAccountsPaid':
            hasPermission = jappayPermissions.canAccessAccountsPaid || isAdmin;
            break;
          case 'canAccessCardExpenses':
            hasPermission = jappayPermissions.canAccessCardExpenses || isAdmin;
            break;
          case 'canAccessSubscriptions':
            hasPermission = jappayPermissions.canAccessSubscriptions || isAdmin;
            break;
          default:
            hasPermission = isAdmin;
        }
      } else {
        // Fallback para contexto se ainda não carregou
        hasPermission = japfinanceContextPermissions.hasPermission(requiredPermission) || isAdmin;
      }
    }
    
    if (!hasPermission) {
      // Se não tem permissão específica mas tem acesso ao módulo, redirecionar para primeira rota disponível
      if (targetModule === 'jappay') {
        // Verificar se tem acesso ao módulo jappay
        const hasModuleAccess = jappayPermissions?.canAccess || japfinanceContextPermissions.permissions?.canAccess || isAdmin;
        if (hasModuleAccess) {
          // Redirecionar para /jappay/requests que é sempre disponível (não requer permissão específica)
          return <Navigate to="/jappay/requests" replace />;
        }
      } else if (targetModule === 'japfinance') {
        const isJapreceiveRoute = location.pathname.startsWith('/japreceive');
        let hasModuleAccess = false;
        if (isJapreceiveRoute) {
          hasModuleAccess =
            isAdmin ||
            (japfinancePermissions?.canAccessJapReceive ?? false) ||
            (japfinancePermissions?.canAccessJapReceiveAdmin ?? false) ||
            (japfinancePermissions?.canAccessJapReceiveDashboard ?? false) ||
            (japfinancePermissions?.canAccessJapReceiveTitulos ?? false) ||
            (japfinancePermissions?.canAccessJapReceiveRecebiveis ?? false) ||
            (japfinancePermissions?.canAccessJapReceiveConciliacao ?? false) ||
            (japfinancePermissions?.canAccessJapReceiveBaixas ?? false) ||
            (japfinancePermissions?.canAccessJapReceiveSerasa ?? false) ||
            (japfinancePermissions?.canAccessJapReceiveJuridico ?? false) ||
            (japfinancePermissions?.canAccessJapReceiveAuditoria ?? false);
        } else {
          hasModuleAccess = (japfinancePermissions?.canAccess ?? false) || isAdmin;
        }
        if (hasModuleAccess) {
          // Se tem acesso mas não tem permissão específica, redirecionar para /modules
          return <Navigate to="/modules" replace />;
        }
      }
      
      // Se não tem acesso ao módulo, redirecionar para /modules
      return <Navigate to="/modules" replace />;
    }
  }

  return <>{children}</>;
};

