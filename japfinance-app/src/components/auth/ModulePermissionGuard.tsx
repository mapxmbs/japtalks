import { ReactNode, useState, useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useModulePermissions } from '../../contexts/ModulePermissionContext';
import { LoadingView } from '../ui/LoadingView';
import axios from 'axios';
import { getToken, getUser } from '@japhub/shared';
import { viteApiOriginForAxios } from '../../utils/viteApiOriginForAxios';

interface ModulePermissionGuardProps {
  children: ReactNode;
  requiredPermission?: keyof import('../../contexts/ModulePermissionContext').ModulePermissions | string;
  requireAccess?: boolean;
  moduleName?: 'jappay' | 'japfinance' | 'japreceive' | 'japdaily';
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
  const targetModule =
    moduleName ||
    (location.pathname.startsWith('/cost-centers')
      ? 'japfinance'
      : location.pathname.startsWith('/japdaily')
        ? 'japdaily'
        : 'jappay');
  
  const [japfinancePermissions, setJapfinancePermissions] = useState<{
    canAccess: boolean;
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
  const [japreceivePermissions, setJapreceivePermissions] = useState<Record<string, boolean> | null>(null);
  const [japdailyPermissions, setJapdailyPermissions] = useState<Record<string, boolean> | null>(null);
  const [isLoadingJapfinance, setIsLoadingJapfinance] = useState(targetModule === 'japfinance');
  const [isLoadingJappay, setIsLoadingJappay] = useState(targetModule === 'jappay');
  const [isLoadingJapreceive, setIsLoadingJapreceive] = useState(targetModule === 'japreceive');
  const [isLoadingJapdaily, setIsLoadingJapdaily] = useState(targetModule === 'japdaily');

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

          const baseURL = viteApiOriginForAxios();
          const response = await axios.get(
            `/api/module-permissions/check/japfinance`,
            {
              ...(baseURL && { baseURL }),
              headers: { Authorization: `Bearer ${token}` },
            }
          );

          if (response.data.success) {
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
          console.error('[ModulePermissionGuard] Erro ao buscar permissões japfinance:', err);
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

          const baseURL = viteApiOriginForAxios();
          const response = await axios.get(
            `/api/module-permissions/check/jappay`,
            {
              ...(baseURL && { baseURL }),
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

  useEffect(() => {
    if (targetModule === 'japreceive') {
      const fetchJapreceivePermissions = async () => {
        try {
          setIsLoadingJapreceive(true);
          const token = getToken();
          const user = getUser();
          const isAdmin = user?.role === 'admin';

          if (!token) {
            throw new Error('Token não encontrado');
          }

          const baseURL = viteApiOriginForAxios();
          const response = await axios.get(
            `/api/module-permissions/check/japreceive`,
            {
              ...(baseURL && { baseURL }),
              headers: { Authorization: `Bearer ${token}` },
            }
          );

          if (response.data.success) {
            setJapreceivePermissions(response.data.data);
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
          console.error('[ModulePermissionGuard] Erro ao buscar permissões japreceive:', err);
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
    }
  }, [targetModule]);

  useEffect(() => {
    if (targetModule === 'japdaily') {
      const fetchJapdailyPermissions = async () => {
        try {
          setIsLoadingJapdaily(true);
          const token = getToken();
          const user = getUser();
          const isAdmin = user?.role === 'admin';

          if (!token) {
            throw new Error('Token não encontrado');
          }

          const baseURL = viteApiOriginForAxios();
          const response = await axios.get(`/api/module-permissions/check/japdaily`, {
            ...(baseURL && { baseURL }),
            headers: { Authorization: `Bearer ${token}` },
          });

          if (response.data.success) {
            setJapdailyPermissions(response.data.data);
          } else if (isAdmin) {
            setJapdailyPermissions({
              canAccess: true,
              canAccessJapDailyExecutive: true,
              canAccessJapDailyTeam: true,
              canAccessJapDailyMeetings: true,
              canAccessJapDailyBoard: true,
            });
          }
        } catch (err: any) {
          console.error('[ModulePermissionGuard] Erro ao buscar permissões japdaily:', err);
          const user = getUser();
          const isAdmin = user?.role === 'admin';
          setJapdailyPermissions({
            canAccess: isAdmin,
            canAccessJapDailyExecutive: isAdmin,
            canAccessJapDailyTeam: isAdmin,
            canAccessJapDailyMeetings: isAdmin,
            canAccessJapDailyBoard: isAdmin,
          });
        } finally {
          setIsLoadingJapdaily(false);
        }
      };

      fetchJapdailyPermissions();
    }
  }, [targetModule]);

  // Usar permissões do módulo correto
  const permissions = targetModule === 'japfinance' 
    ? japfinancePermissions 
    : targetModule === 'jappay'
      ? (jappayPermissions || {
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
        })
      : targetModule === 'japdaily'
        ? japdailyPermissions
        : japreceivePermissions;
  const isLoading = targetModule === 'japfinance' 
    ? isLoadingJapfinance 
    : targetModule === 'jappay'
      ? isLoadingJappay
      : targetModule === 'japdaily'
        ? isLoadingJapdaily
        : isLoadingJapreceive;

  if (isLoading) {
    return <LoadingView />;
  }

  // Se requer acesso geral ao módulo
  if (requireAccess) {
    const user = getUser();
    const isAdmin = user?.role === 'admin';
    let hasAccess = false;
    
    if (targetModule === 'japfinance') {
      // Para japfinance, verificar apenas canAccess (ou é admin)
      // A verificação de departmentIds será feita ao listar departamentos/centros de custo
      hasAccess = japfinancePermissions?.canAccess || isAdmin;
    } else if (targetModule === 'jappay') {
      // Para jappay, usar as permissões buscadas ou fallback para contexto
      hasAccess = jappayPermissions?.canAccess || japfinanceContextPermissions.permissions?.canAccess || isAdmin;
    } else if (targetModule === 'japdaily') {
      hasAccess = Boolean(japdailyPermissions?.canAccess) || isAdmin;
    } else {
      hasAccess = Boolean(japreceivePermissions?.canAccess) || isAdmin;
    }
    
    if (!hasAccess) {
      // Redirecionar para /modules quando não tem acesso ao módulo
      // Mas evitar loop se já estiver em /modules
      if (location.pathname !== '/modules') {
        return <Navigate to="/modules" replace />;
      }
      // Se já está em /modules e não tem acesso, não renderizar nada
      // (ModuleSelectorPage já trata esse caso)
      return <></>;
    }
  }

  // Se requer permissão específica
  if (requiredPermission) {
    const user = getUser();
    const isAdmin = user?.role === 'admin';
    let hasPermission = false;
    
    if (targetModule === 'japfinance') {
      // Para japfinance, verificar se tem canAccess (ou é admin)
      // A verificação de departmentIds será feita ao listar departamentos/centros de custo
      if (requiredPermission === 'canViewAllCostCenters') {
        // Verificar se tem acesso ao módulo (ou é admin)
        hasPermission = japfinancePermissions?.canAccess || isAdmin;
      } else {
        hasPermission = isAdmin; // Admin tem todas as permissões
      }
    } else if (targetModule === 'jappay') {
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
        hasPermission =
          japfinanceContextPermissions.hasPermission(
            requiredPermission as keyof import('../../contexts/ModulePermissionContext').ModulePermissions,
          ) || isAdmin;
      }
    } else if (targetModule === 'japdaily') {
      hasPermission = Boolean(japdailyPermissions?.[requiredPermission as string]) || isAdmin;
    } else {
      hasPermission = Boolean(japreceivePermissions?.[requiredPermission]) || isAdmin;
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
        // Verificar se tem acesso ao módulo japfinance
        const hasModuleAccess = japfinancePermissions?.canAccess || isAdmin;
        if (hasModuleAccess) {
          // Se tem acesso mas não tem permissão específica, redirecionar para /modules
          return <Navigate to="/modules" replace />;
        }
      } else if (targetModule === 'japreceive') {
        const hasModuleAccess = japreceivePermissions?.canAccess || isAdmin;
        if (hasModuleAccess) {
          return <Navigate to="/japreceive" replace />;
        }
      } else if (targetModule === 'japdaily') {
        const hasModuleAccess = japdailyPermissions?.canAccess || isAdmin;
        if (hasModuleAccess) {
          return <Navigate to="/japdaily" replace />;
        }
      }
      
      // Se não tem acesso ao módulo, redirecionar para /modules
      return <Navigate to="/modules" replace />;
    }
  }

  return <>{children}</>;
};

