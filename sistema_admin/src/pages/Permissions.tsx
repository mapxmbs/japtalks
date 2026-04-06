import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Save,
  Check,
  X,
  ChevronDown,
  ChevronUp,
  Building2,
  Wallet,
  AlertCircle,
  RotateCcw,
  Users,
  ListTodo,
} from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import clsx from 'clsx';
import { User } from '../types/user';
import { DesignTokens, LoadingSpinner, PageToolbar } from '@japhub/shared';
import { API_BASE_URL, buildApiUrl, getAuthHeaders } from '../utils/apiConfig';

interface AppAccess {
  frontend: boolean;
  dashboard: boolean;
  submission: boolean;
  japfinance: boolean;
  vehicle: boolean;
  japstation: boolean;
  japdaily: boolean;
  japtalks: boolean;
}


const ALLOWED_SECTORS = [
  'Inovação',
  'Financeiro',
  'Fiscal',
  'Comercial',
  'CallCenter',
  'RH',
  'DP',
  'Logística',
  'Licitação',
  'TI',
  'Infraestrutura',
  'Marketing',
  'Importação',
] as const;

interface ModulePermission {
  id: string;
  userId: string;
  moduleName: 'japfinance' | 'jappay' | 'japreceive' | 'japdaily';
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
  canAccessJapDailyExecutive?: boolean;
  canAccessJapDailyTeam?: boolean;
  canAccessJapDailyMeetings?: boolean;
  canAccessJapDailyOrganizer?: boolean;
  canAccessSubscriptions?: boolean;
  canViewAllSubscriptions?: boolean;
  departmentIds: string[];
  allowedSectors?: string[];
  allowedDepartmentIds?: string[];
}

interface Department {
  id: string;
  name: string;
  description?: string;
}

interface PermissionDetails {
  apps: AppAccess;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export const Permissions: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [permissionDetails, setPermissionDetails] = useState<PermissionDetails | null>(null);
  const [modulePermissions, setModulePermissions] = useState<{
    japfinance: ModulePermission | null;
    jappay: ModulePermission | null;
    japreceive: ModulePermission | null;
    japdaily: ModulePermission | null;
  }>({ japfinance: null, jappay: null, japreceive: null, japdaily: null });
  const [departments, setDepartments] = useState<Department[]>([]);
  
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);
  const [isLoadingPermissions, setIsLoadingPermissions] = useState(false);
  const [isLoadingDepartments, setIsLoadingDepartments] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [loadPermissionsError, setLoadPermissionsError] = useState<string | null>(null);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [userFilter, setUserFilter] = useState<'all' | 'admin' | 'user'>('all');
  const [selectedModule, setSelectedModule] = useState<'japfinance' | 'jappay' | 'japreceive' | 'japdaily'>('japfinance');
  
  const [isAppsExpanded, setIsAppsExpanded] = useState(true);
  const [isModulesExpanded, setIsModulesExpanded] = useState(true);

  useEffect(() => {
    const loadUsers = async () => {
      try {
        setIsLoadingUsers(true);
        const response = await axios.get(buildApiUrl('/users'), {
          headers: getAuthHeaders(),
        });

        if (response.data?.success) {
          setUsers(response.data.data);
        } else {
          toast.error('Não foi possível carregar os usuários');
        }
      } catch (error: any) {
        console.error('Erro ao carregar usuários:', error);
        toast.error(error.response?.data?.message || 'Erro ao carregar usuários');
      } finally {
        setIsLoadingUsers(false);
      }
    };

    loadUsers();
  }, []);

  useEffect(() => {
    const loadDepartments = async () => {
      try {
        setIsLoadingDepartments(true);
        const response = await axios.get(buildApiUrl('/cost-centers/departments'), {
          headers: getAuthHeaders(),
        });

        if (response.data?.success) {
          setDepartments(response.data.data || []);
        }
      } catch (error: any) {
        console.error('Erro ao carregar departamentos:', error);
      } finally {
        setIsLoadingDepartments(false);
      }
    };

    loadDepartments();
  }, []);

  const loadPermissions = useCallback(async () => {
    if (!selectedUserId) return;

    try {
      setIsLoadingPermissions(true);
      setLoadPermissionsError(null);
      
      const [appsResponse, japfinanceResponse, jappayResponse, japreceiveResponse, japdailyResponse] = await Promise.all([
        axios.get(`${API_BASE_URL}/permissions/user/${selectedUserId}/details`, {
          headers: getAuthHeaders(),
        }).catch(() => ({ data: { success: false, data: null } })),
        axios.get(`${API_BASE_URL}/module-permissions/user/${selectedUserId}?moduleName=japfinance`, {
          headers: getAuthHeaders(),
        }).catch(() => ({ data: { success: true, data: null } })),
        axios.get(`${API_BASE_URL}/module-permissions/user/${selectedUserId}?moduleName=jappay`, {
          headers: getAuthHeaders(),
        }).catch(() => ({ data: { success: true, data: null } })),
        axios.get(`${API_BASE_URL}/module-permissions/user/${selectedUserId}?moduleName=japreceive`, {
          headers: getAuthHeaders(),
        }).catch(() => ({ data: { success: true, data: null } })),
        axios.get(`${API_BASE_URL}/module-permissions/user/${selectedUserId}?moduleName=japdaily`, {
          headers: getAuthHeaders(),
        }).catch(() => ({ data: { success: true, data: null } })),
      ]);

      if (appsResponse.data?.success) {
        setPermissionDetails(appsResponse.data.data);
      } else {
        setPermissionDetails({
          apps: {
            frontend: false,
            dashboard: false,
            submission: false,
            japfinance: false,
            vehicle: false,
            japstation: false,
            japdaily: false,
            japtalks: false,
          },
        });
        setLoadPermissionsError('Não foi possível carregar permissões de apps. Usando valores padrão.');
      }

      const currentUser = users.find((u) => u.id === selectedUserId);
      const isAdmin = currentUser?.role === 'admin';
      const defaultJapfinancePerm = {
        id: '',
        userId: selectedUserId,
        moduleName: 'japfinance' as const,
        canAccess: isAdmin,
        canCreateRequests: false,
        canViewAllCostCenters: isAdmin,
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
      };
      
      const defaultJappayPerm = {
        id: '',
        userId: selectedUserId,
        moduleName: 'jappay' as const,
        canAccess: isAdmin,
        canCreateRequests: false,
        canViewAllCostCenters: isAdmin,
        canViewAllRequests: false,
        canApprove: false,
        canExecutePayments: false,
        canAccessDashboard: isAdmin,
        canAccessCompliance: isAdmin,
        canAccessScheduling: isAdmin,
        canAccessAccountsPayable: isAdmin,
        canAccessAccountsPaid: isAdmin,
        canAccessCardExpenses: isAdmin,
        canAccessSubscriptions: isAdmin,
        canViewAllSubscriptions: false,
        departmentIds: [],
        allowedSectors: [],
        allowedDepartmentIds: [],
      };

      const defaultJapreceivePerm = {
        id: '',
        userId: selectedUserId,
        moduleName: 'japreceive' as const,
        canAccess: isAdmin,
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
        allowedSectors: [],
        allowedDepartmentIds: [],
      };

      const defaultJapdailyPerm = {
        id: '',
        userId: selectedUserId,
        moduleName: 'japdaily' as const,
        canAccess: isAdmin,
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
        canAccessJapDailyExecutive: isAdmin,
        canAccessJapDailyTeam: isAdmin,
        canAccessJapDailyMeetings: isAdmin,
        canAccessJapDailyOrganizer: isAdmin,
        departmentIds: [],
        allowedSectors: [],
        allowedDepartmentIds: [],
      };

      const japfinancePerm = japfinanceResponse.data?.success && japfinanceResponse.data.data
        ? {
            ...japfinanceResponse.data.data,
            departmentIds: Array.isArray(japfinanceResponse.data.data.departmentIds) 
              ? japfinanceResponse.data.data.departmentIds 
              : [],
          }
        : defaultJapfinancePerm;

      const jappayPerm = jappayResponse.data?.success && jappayResponse.data.data
        ? {
            ...jappayResponse.data.data,
            departmentIds: Array.isArray(jappayResponse.data.data.departmentIds) 
              ? jappayResponse.data.data.departmentIds 
              : [],
            canAccessSubscriptions: jappayResponse.data.data.canAccessSubscriptions === true,
            canViewAllSubscriptions: jappayResponse.data.data.canViewAllSubscriptions === true,
            allowedSectors: Array.isArray(jappayResponse.data.data.allowedSectors) 
              ? jappayResponse.data.data.allowedSectors 
              : [],
            allowedDepartmentIds: Array.isArray(jappayResponse.data.data.allowedDepartmentIds) 
              ? jappayResponse.data.data.allowedDepartmentIds 
              : [],
          }
        : defaultJappayPerm;

      const japreceivePerm = japreceiveResponse.data?.success && japreceiveResponse.data.data
        ? {
            ...japreceiveResponse.data.data,
            departmentIds: Array.isArray(japreceiveResponse.data.data.departmentIds)
              ? japreceiveResponse.data.data.departmentIds
              : [],
            allowedSectors: Array.isArray(japreceiveResponse.data.data.allowedSectors)
              ? japreceiveResponse.data.data.allowedSectors
              : [],
            allowedDepartmentIds: Array.isArray(japreceiveResponse.data.data.allowedDepartmentIds)
              ? japreceiveResponse.data.data.allowedDepartmentIds
              : [],
          }
        : defaultJapreceivePerm;

      const japdailyPerm = japdailyResponse.data?.success && japdailyResponse.data.data
        ? {
            ...japdailyResponse.data.data,
            departmentIds: Array.isArray(japdailyResponse.data.data.departmentIds)
              ? japdailyResponse.data.data.departmentIds
              : [],
            allowedSectors: Array.isArray(japdailyResponse.data.data.allowedSectors)
              ? japdailyResponse.data.data.allowedSectors
              : [],
            allowedDepartmentIds: Array.isArray(japdailyResponse.data.data.allowedDepartmentIds)
              ? japdailyResponse.data.data.allowedDepartmentIds
              : [],
          }
        : defaultJapdailyPerm;

      setModulePermissions({
        japfinance: japfinancePerm,
        jappay: jappayPerm,
        japreceive: japreceivePerm,
        japdaily: japdailyPerm,
      });
    } catch (error: any) {
      console.error('Erro ao carregar permissões:', error);
      const errorMsg = error.response?.data?.message || 'Erro ao carregar permissões';
      setLoadPermissionsError(errorMsg);
      toast.error(errorMsg);
      setPermissionDetails({
        apps: {
          frontend: false,
          dashboard: false,
          submission: false,
          japfinance: false,
          vehicle: false,
          japstation: false,
          japdaily: false,
        },
      });
    } finally {
      setIsLoadingPermissions(false);
    }
  }, [selectedUserId, users]);

  useEffect(() => {
    if (!selectedUserId) {
      setPermissionDetails(null);
      setModulePermissions({ japfinance: null, jappay: null, japreceive: null, japdaily: null });
      setLoadPermissionsError(null);
      return;
    }

    loadPermissions();
  }, [selectedUserId, loadPermissions]);

  const filteredUsers = useMemo(() => {
    const normalized = searchTerm.toLowerCase();
    return users.filter((user) => {
      const matchesFilter = userFilter === 'all' || user.role === userFilter;
      const matchesSearch = [user.name, user.email, user.department]
        .filter(Boolean)
        .some((value) => value!.toLowerCase().includes(normalized));
      return matchesFilter && matchesSearch;
    });
  }, [users, searchTerm, userFilter]);

  const usersSectionTitle =
    userFilter === 'admin' ? 'ADMINS' : userFilter === 'user' ? 'USUÁRIOS' : 'TODOS OS USUÁRIOS';

  const selectedUser = useMemo(() => {
    return users.find((u) => u.id === selectedUserId);
  }, [users, selectedUserId]);

  const summary = useMemo(() => {
    if (!permissionDetails) return null;
    
    const appsCount = Object.values(permissionDetails.apps).filter(Boolean).length;
    const japfinanceActive = modulePermissions.japfinance?.canAccess || false;
    const jappayActive = modulePermissions.jappay?.canAccess || false;
    const japreceiveActive = modulePermissions.japreceive?.canAccess || false;
    const japdailyActive = modulePermissions.japdaily?.canAccess || false;
    const japfinanceDepts = modulePermissions.japfinance?.departmentIds?.length || 0;
    const jappayDepts = modulePermissions.jappay?.departmentIds?.length || 0;

    return {
      appsCount,
      japfinanceActive,
      jappayActive,
      japreceiveActive,
      japdailyActive,
      japfinanceDepts,
      jappayDepts,
      formsCount: 0,
    };
  }, [permissionDetails, modulePermissions]);

  const handleToggleApp = (appName: keyof AppAccess) => {
    if (!permissionDetails) return;

    setPermissionDetails((prev) =>
      prev
        ? {
            ...prev,
            apps: {
              ...prev.apps,
              [appName]: !prev.apps[appName],
            },
          }
        : prev
    );
  };

  const handleToggleModulePermission = (
    module: 'japfinance' | 'jappay' | 'japreceive' | 'japdaily',
    field: keyof ModulePermission
  ) => {
    const current = modulePermissions[module];
    if (!current) return;

    if (module === 'japreceive' && field === 'canAccessJapReceive') {
      const nextValue = !(current.canAccessJapReceive ?? false);
      setModulePermissions({
        ...modulePermissions,
        [module]: {
          ...current,
          canAccessJapReceive: nextValue,
          canAccessJapReceiveAdmin: nextValue ? (current.canAccessJapReceiveAdmin ?? false) : false,
        },
      });
      return;
    }

    if (field === 'canViewAllCostCenters') {
      setModulePermissions({
        ...modulePermissions,
        [module]: {
          ...current,
          [field]: !current[field],
          departmentIds: !current[field] ? [] : current.departmentIds,
        },
      });
    } else {
      setModulePermissions({
        ...modulePermissions,
        [module]: {
          ...current,
          [field]: !current[field],
        },
      });
    }
  };

  const handleSetJapReceiveCollectionProfile = (profile: 'user' | 'admin') => {
    const current = modulePermissions.japreceive;
    if (!current) return;

    setModulePermissions({
      ...modulePermissions,
      japreceive: {
        ...current,
        canAccessJapReceive: true,
        canAccessJapReceiveAdmin: profile === 'admin',
      },
    });
  };

  const handleToggleDepartment = (module: 'japfinance' | 'jappay' | 'japreceive' | 'japdaily', departmentId: string) => {
    const current = modulePermissions[module];
    if (!current) return;

    const currentIds = current.departmentIds || [];
    const newIds = currentIds.includes(departmentId)
      ? currentIds.filter((id) => id !== departmentId)
      : [...currentIds, departmentId];

    setModulePermissions({
      ...modulePermissions,
      [module]: {
        ...current,
        departmentIds: newIds,
      },
    });
  };

  const handleToggleSector = (module: 'japfinance' | 'jappay' | 'japreceive' | 'japdaily', sector: string) => {
    const current = modulePermissions[module];
    if (!current) return;

    const currentSectors = current.allowedSectors || [];
    const newSectors = currentSectors.includes(sector)
      ? currentSectors.filter((s) => s !== sector)
      : [...currentSectors, sector];

    setModulePermissions({
      ...modulePermissions,
      [module]: {
        ...current,
        allowedSectors: newSectors,
      },
    });
  };

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const handleToggleSubscriptionDepartment = (departmentId: string) => {
    const current = modulePermissions.jappay;
    if (!current) return;
    const currentIds = current.allowedDepartmentIds || [];
    const newIds = currentIds.includes(departmentId)
      ? currentIds.filter((id) => id !== departmentId)
      : [...currentIds, departmentId];
    setModulePermissions({
      ...modulePermissions,
      jappay: { ...current, allowedDepartmentIds: newIds },
    });
  };

  const handleSave = async () => {
    if (!selectedUserId || !permissionDetails) return;

    try {
      setIsSaving(true);

      await axios.post(
        `${API_BASE_URL}/permissions/batch`,
        {
          userId: selectedUserId,
          apps: permissionDetails.apps,
        },
        {
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders(),
          },
        }
      );

      const modulePromises = [];
      
      if (modulePermissions.japfinance) {
        modulePromises.push(
          axios.post(
            `${API_BASE_URL}/module-permissions`,
            {
              userId: modulePermissions.japfinance.userId,
              moduleName: 'japfinance',
              canAccess: modulePermissions.japfinance.canAccess,
              departmentIds: modulePermissions.japfinance.departmentIds,
            },
            {
              headers: {
                'Content-Type': 'application/json',
                ...getAuthHeaders(),
              },
            }
          )
        );
      }

      if (modulePermissions.jappay) {
        modulePromises.push(
          axios.post(
            `${API_BASE_URL}/module-permissions`,
            {
              userId: modulePermissions.jappay.userId,
              moduleName: 'jappay',
              canAccess: modulePermissions.jappay.canAccess,
              canViewAllRequests: modulePermissions.jappay.canViewAllRequests,
              canViewAllCostCenters: modulePermissions.jappay.canViewAllCostCenters,
              canAccessDashboard: modulePermissions.jappay.canAccessDashboard,
              canAccessCompliance: modulePermissions.jappay.canAccessCompliance,
              canAccessScheduling: modulePermissions.jappay.canAccessScheduling,
              canAccessAccountsPayable: modulePermissions.jappay.canAccessAccountsPayable,
              canAccessAccountsPaid: modulePermissions.jappay.canAccessAccountsPaid,
              canAccessCardExpenses: modulePermissions.jappay.canAccessCardExpenses,
              canAccessSubscriptions: modulePermissions.jappay.canAccessSubscriptions,
              canViewAllSubscriptions: modulePermissions.jappay.canViewAllSubscriptions ?? false,
              departmentIds: modulePermissions.jappay.departmentIds,
              allowedSectors: modulePermissions.jappay.allowedSectors || [],
              allowedDepartmentIds: modulePermissions.jappay.allowedDepartmentIds || [],
            },
            {
              headers: {
                'Content-Type': 'application/json',
                ...getAuthHeaders(),
              },
            }
          )
        );
      }

      if (modulePermissions.japreceive) {
        modulePromises.push(
          axios.post(
            `${API_BASE_URL}/module-permissions`,
            {
              userId: modulePermissions.japreceive.userId,
              moduleName: 'japreceive',
              canAccess: modulePermissions.japreceive.canAccess,
              canAccessJapReceive: modulePermissions.japreceive.canAccessJapReceive ?? false,
              canAccessJapReceiveAdmin: modulePermissions.japreceive.canAccessJapReceiveAdmin ?? false,
              canAccessJapReceiveDashboard: modulePermissions.japreceive.canAccessJapReceiveDashboard ?? false,
              canAccessJapReceiveTitulos: modulePermissions.japreceive.canAccessJapReceiveTitulos ?? false,
              canAccessJapReceiveRecebiveis: modulePermissions.japreceive.canAccessJapReceiveRecebiveis ?? false,
              canAccessJapReceiveConciliacao: modulePermissions.japreceive.canAccessJapReceiveConciliacao ?? false,
              canAccessJapReceiveBaixas: modulePermissions.japreceive.canAccessJapReceiveBaixas ?? false,
              canAccessJapReceiveSerasa: modulePermissions.japreceive.canAccessJapReceiveSerasa ?? false,
              canAccessJapReceiveJuridico: modulePermissions.japreceive.canAccessJapReceiveJuridico ?? false,
              canAccessJapReceiveAuditoria: modulePermissions.japreceive.canAccessJapReceiveAuditoria ?? false,
              departmentIds: modulePermissions.japreceive.departmentIds,
            },
            {
              headers: {
                'Content-Type': 'application/json',
                ...getAuthHeaders(),
              },
            }
          )
        );
      }

      if (modulePermissions.japdaily) {
        modulePromises.push(
          axios.post(
            `${API_BASE_URL}/module-permissions`,
            {
              userId: modulePermissions.japdaily.userId,
              moduleName: 'japdaily',
              canAccess: modulePermissions.japdaily.canAccess,
              canAccessJapDailyExecutive: modulePermissions.japdaily.canAccessJapDailyExecutive ?? false,
              canAccessJapDailyTeam: modulePermissions.japdaily.canAccessJapDailyTeam ?? false,
              canAccessJapDailyMeetings: modulePermissions.japdaily.canAccessJapDailyMeetings ?? false,
              canAccessJapDailyOrganizer: modulePermissions.japdaily.canAccessJapDailyOrganizer ?? false,
              departmentIds: modulePermissions.japdaily.departmentIds,
            },
            {
              headers: {
                'Content-Type': 'application/json',
                ...getAuthHeaders(),
              },
            }
          )
        );
      }

      await Promise.all(modulePromises);

      toast.success('Permissões atualizadas com sucesso!');
      toast('Peça ao usuário para atualizar a página (F5) ou fazer login novamente para as alterações terem efeito.', { duration: 6000 });
    } catch (error: any) {
      console.error('Erro ao salvar permissões:', error);
      toast.error(error.response?.data?.message || 'Erro ao salvar permissões');
    } finally {
      setIsSaving(false);
    }
  };

  const getAppName = (appName: string) => {
    const names: Record<string, string> = {
      frontend: 'Sistema Admin',
      dashboard: 'JAPForm Interno',
      submission: 'JAPForm',
      japfinance: 'JAPFinance',
      vehicle: 'JAPLog',
      japstation: 'JapStation',
      japdaily: 'JapDaily',
      japtalks: 'JapTalks',
    };
    return names[appName] || appName;
  };

  return (
    <div className={clsx(DesignTokens.spacing.section, 'w-full min-w-0')}>
      <PageToolbar
        filters={[
          { id: 'all', label: 'Todos os usuários', icon: Users as any },
          { id: 'admin', label: 'Admins', icon: Building2 as any },
          { id: 'user', label: 'Usuários', icon: Wallet as any },
        ]}
        activeFilter={userFilter}
        onFilterChange={(id) => setUserFilter(id as typeof userFilter)}
        searchPlaceholder="Buscar por nome, e-mail ou departamento..."
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        customActions={
          <button
            type="button"
            onClick={() => {
              setUserFilter('all');
              setSearchTerm('');
            }}
            className={clsx(DesignTokens.japhub.button.secondary, 'h-10 !px-3')}
            title="Limpar filtros"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={2} />
          </button>
        }
      />
      <div className={clsx('grid grid-cols-1 lg:grid-cols-3', DesignTokens.spacing.gap)}>
          {/* Lista de Usuários */}
          <div className={clsx(DesignTokens.japhub.card.baseBordered, 'overflow-hidden')}>
            <div className="border-b border-zinc-200/60 p-3">
              <h2 className={clsx(DesignTokens.typography.pageSubtitle, DesignTokens.japhub.text.primary)}>
                {usersSectionTitle}
              </h2>
            </div>
            <div className="max-h-[520px] overflow-y-auto min-w-0">
              {isLoadingUsers ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <LoadingSpinner size="md" color="gray" />
                  <p className={clsx(DesignTokens.typography.label, 'mt-2')}>Carregando</p>
                </div>
              ) : filteredUsers.length === 0 ? (
                <div className="p-6 text-center">
                  <p className={DesignTokens.typography.bodySmall}>Nenhum usuário encontrado para o filtro informado.</p>
                </div>
              ) : (
                <ul className="space-y-1 p-2">
                  {filteredUsers.map((user) => {
                    const isActive = selectedUserId === user.id;
                    return (
                      <li key={user.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedUserId(user.id)}
                          className={clsx(
                            'w-full px-4 py-2.5 text-left focus:outline-none',
                            DesignTokens.border.radius,
                            DesignTokens.animation.transition,
                            isActive
                              ? 'bg-zinc-800 text-white'
                              : 'hover:bg-zinc-100/60 text-zinc-900'
                          )}
                        >
                          <div className="flex items-center gap-3">
                            <span
                              className={clsx(
                                'flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
                                DesignTokens.typography.label,
                                isActive
                                  ? 'bg-white/20 !text-white'
                                  : 'bg-zinc-200'
                              )}
                            >
                              {getInitials(user.name)}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <p className={clsx(DesignTokens.typography.label, 'truncate', isActive && '!text-white')}>
                                  {user.name}
                                </p>
                                <span
                                  className={clsx(
                                    'flex-shrink-0 inline-flex items-center rounded-full px-2 py-0.5 text-sm font-medium',
                                    user.isActive
                                      ? isActive
                                        ? 'bg-white/20 text-white'
                                        : 'bg-emerald-100 text-emerald-800'
                                      : isActive
                                        ? 'bg-white/20 text-white'
                                        : 'bg-red-100 text-red-800'
                                  )}
                                >
                                  {user.isActive ? 'Ativo' : 'Inativo'}
                                </span>
                              </div>
                              <p className={clsx(DesignTokens.typography.bodySmall, 'truncate', isActive && '!text-white/80')}>
                                {user.email}
                              </p>
                              {user.department && (
                                <p className={clsx(DesignTokens.typography.bodySmall, 'truncate mt-0.5', isActive && '!text-white/70')}>
                                  {user.department}
                                </p>
                              )}
                            </div>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>

          {/* Área de Configuração */}
          <div className={clsx(DesignTokens.japhub.card.baseBordered, 'lg:col-span-2 p-4 min-w-0 overflow-hidden shadow-card')}>
            {!selectedUserId ? (
              <div className="flex h-full min-h-[360px] flex-col items-center justify-center text-center">
                <Users className="h-12 w-12 text-zinc-300 mb-3" strokeWidth={2} />
                <p className={DesignTokens.typography.bodySmall}>Selecione um usuário para visualizar e editar suas permissões.</p>
              </div>
            ) : isLoadingPermissions ? (
              <div className="flex flex-col items-center justify-center min-h-[360px]">
                <LoadingSpinner size="md" color="gray" />
                <p className={clsx(DesignTokens.typography.label, 'mt-2')}>Carregando permissões</p>
              </div>
            ) : !permissionDetails ? (
              <div className="flex h-full min-h-[360px] flex-col items-center justify-center text-center gap-3">
                <AlertCircle className="h-10 w-10 text-red-400" strokeWidth={2} />
                <div>
                  <p className={DesignTokens.typography.label}>Erro ao carregar permissões</p>
                  {loadPermissionsError && (
                    <p className={clsx(DesignTokens.typography.bodySmall, 'mt-1')}>{loadPermissionsError}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => loadPermissions()}
                  className={clsx(DesignTokens.japhub.button.secondary, 'h-10 !px-3 !py-0')}
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={2} />
                  Tentar novamente
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Resumo Rápido */}
                {summary && selectedUser && permissionDetails && (
                  <div className="px-1 py-1">
                    <div className="flex items-center justify-between gap-3 mb-3">
                      <div className="min-w-0">
                        <p className={clsx(DesignTokens.typography.cardTitle, 'truncate')}>{selectedUser.name}</p>
                        <p className={clsx(DesignTokens.typography.bodySmall, 'truncate')}>{selectedUser.email}</p>
                      </div>
                      <span className={clsx(
                        'flex-shrink-0 inline-flex items-center px-2.5 py-0.5 text-sm font-medium',
                        DesignTokens.border.radiusSmall,
                        selectedUser.role === 'admin' ? 'bg-zinc-800 text-white' : 'bg-emerald-100 text-emerald-800'
                      )}>
                        {selectedUser.role === 'admin' ? 'Administrador' : 'Usuário'}
                      </span>
                    </div>

                    {loadPermissionsError && (
                      <div className={clsx('flex items-start gap-2 bg-amber-50 border border-amber-200 px-2.5 py-1.5 mb-3', DesignTokens.border.radius)}>
                        <AlertCircle className="h-3.5 w-3.5 text-amber-600 mt-0.5 shrink-0" strokeWidth={2} />
                        <p className={clsx(DesignTokens.typography.bodySmall, '!text-amber-700')}>{loadPermissionsError}</p>
                      </div>
                    )}

                    {selectedUser.role === 'admin' && (
                      <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.border.radius, '!text-amber-700 bg-amber-50 px-2.5 py-1.5 mb-3')}>
                        Usuários administradores têm acesso total; alterações aqui não afetam o que eles veem no app. Para testar permissões, use um usuário não-admin.
                      </p>
                    )}

                    <div className="space-y-3">
                      <div>
                        <p className={clsx(DesignTokens.japhub.card.sectionLabel, 'mb-2')}>
                          Aplicativos com Acesso ({summary.appsCount}/{Object.keys(permissionDetails.apps).length})
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {Object.entries(permissionDetails.apps).map(([appName, hasAccess]) => (
                            hasAccess && (
                              <span
                                key={appName}
                                className={clsx(DesignTokens.typography.bodySmall, 'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 !text-white bg-zinc-800')}
                              >
                                <Check className="h-3 w-3" strokeWidth={2} />
                                {getAppName(appName)}
                              </span>
                            )
                          ))}
                          {summary.appsCount === 0 && (
                            <span className={clsx(DesignTokens.typography.bodySmall, 'italic')}>Nenhum aplicativo configurado</span>
                          )}
                        </div>
                      </div>
                      <div>
                        <p className={clsx(DesignTokens.japhub.card.sectionLabel, 'mb-2')}>Módulos do JAPFinance</p>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          <div className={clsx(DesignTokens.border.radius, 'p-3 ring-1 shadow-sm', summary.japfinanceActive ? 'ring-emerald-500 bg-emerald-50 shadow-md' : 'ring-zinc-300 bg-zinc-100')}>
                            <div className="flex items-center justify-between mb-1">
                              <p className={DesignTokens.typography.label}>JAPBudget</p>
                              {summary.japfinanceActive ? <Check className="h-3.5 w-3.5 text-emerald-600" strokeWidth={2} /> : <X className="h-3.5 w-3.5 text-zinc-400" strokeWidth={2} />}
                            </div>
                            {summary.japfinanceActive && modulePermissions.japfinance && (
                              <p className={DesignTokens.typography.bodySmall}>
                                {modulePermissions.japfinance.canViewAllCostCenters ? 'Acesso total' : `${modulePermissions.japfinance.departmentIds?.length || 0} departamento(s)`}
                              </p>
                            )}
                          </div>
                          <div className={clsx(DesignTokens.border.radius, 'p-3 ring-1 shadow-sm', summary.jappayActive ? 'ring-emerald-500 bg-emerald-50 shadow-md' : 'ring-zinc-300 bg-zinc-100')}>
                            <div className="flex items-center justify-between mb-1">
                              <p className={DesignTokens.typography.label}>JAPPay</p>
                              {summary.jappayActive ? <Check className="h-3.5 w-3.5 text-emerald-600" strokeWidth={2} /> : <X className="h-3.5 w-3.5 text-zinc-400" strokeWidth={2} />}
                            </div>
                            {summary.jappayActive && modulePermissions.jappay && (
                              <div className="flex flex-wrap gap-1 mt-1">
                                {modulePermissions.jappay.canCreateRequests && <span className={DesignTokens.typography.bodySmall}>Criar</span>}
                                {modulePermissions.jappay.canApprove && <span className={DesignTokens.typography.bodySmall}>Aprovar</span>}
                                {modulePermissions.jappay.canExecutePayments && <span className={DesignTokens.typography.bodySmall}>Executar</span>}
                              </div>
                            )}
                          </div>
                          <div className={clsx(DesignTokens.border.radius, 'p-3 ring-1 shadow-sm', summary.japreceiveActive ? 'ring-emerald-500 bg-emerald-50 shadow-md' : 'ring-zinc-300 bg-zinc-100')}>
                            <div className="flex items-center justify-between mb-1">
                              <p className={DesignTokens.typography.label}>JAPReceive</p>
                              {summary.japreceiveActive ? <Check className="h-3.5 w-3.5 text-emerald-600" strokeWidth={2} /> : <X className="h-3.5 w-3.5 text-zinc-400" strokeWidth={2} />}
                            </div>
                            {summary.japreceiveActive && modulePermissions.japreceive && (
                              <div className="flex flex-wrap gap-1 mt-1">
                                {modulePermissions.japreceive.canAccessJapReceiveDashboard && <span className={DesignTokens.typography.bodySmall}>Dashboard</span>}
                                {modulePermissions.japreceive.canAccessJapReceive && (
                                  <span className={DesignTokens.typography.bodySmall}>
                                    {modulePermissions.japreceive.canAccessJapReceiveAdmin ? 'Cobrança (Admin)' : 'Cobrança (Usuário)'}
                                  </span>
                                )}
                                {modulePermissions.japreceive.canAccessJapReceiveConciliacao && <span className={DesignTokens.typography.bodySmall}>Conciliação</span>}
                              </div>
                            )}
                          </div>
                          <div className={clsx(DesignTokens.border.radius, 'p-3 ring-1 shadow-sm', summary.japdailyActive ? 'ring-emerald-500 bg-emerald-50 shadow-md' : 'ring-zinc-300 bg-zinc-100')}>
                            <div className="flex items-center justify-between mb-1">
                              <p className={DesignTokens.typography.label}>JapDaily</p>
                              {summary.japdailyActive ? <Check className="h-3.5 w-3.5 text-emerald-600" strokeWidth={2} /> : <X className="h-3.5 w-3.5 text-zinc-400" strokeWidth={2} />}
                            </div>
                            {summary.japdailyActive && modulePermissions.japdaily && (
                              <div className="flex flex-wrap gap-1 mt-1">
                                {modulePermissions.japdaily.canAccessJapDailyExecutive && <span className={DesignTokens.typography.bodySmall}>COO</span>}
                                {modulePermissions.japdaily.canAccessJapDailyTeam && <span className={DesignTokens.typography.bodySmall}>Time</span>}
                                {modulePermissions.japdaily.canAccessJapDailyMeetings && <span className={DesignTokens.typography.bodySmall}>Reuniões</span>}
                                {modulePermissions.japdaily.canAccessJapDailyOrganizer && <span className={DesignTokens.typography.bodySmall}>Quadros</span>}

                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                      <div>
                        <p className={clsx(DesignTokens.japhub.card.sectionLabel, 'mb-2')}>Formulários do JAPForm Interno</p>
                        <div className={clsx(DesignTokens.border.radius, 'bg-white ring-1 ring-zinc-300 shadow-sm p-3')}>
                          <p className={DesignTokens.typography.label}>{summary.formsCount} formulário(s) com acesso</p>
                          {summary.formsCount > 0 && (
                            <p className={clsx(DesignTokens.typography.bodySmall, 'mt-1')}>
                              {permissionDetails.apps.dashboard ? 'Acesso ao JAPForm Interno ativo' : 'Acesso ao JAPForm Interno necessário'}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 1. Acesso aos Aplicativos */}
                <section className={clsx(DesignTokens.japhub.card.baseBordered, 'overflow-hidden shadow-card-strong')}>
                  <button
                    type="button"
                    onClick={() => setIsAppsExpanded(!isAppsExpanded)}
                    className={clsx('w-full flex items-center justify-between px-4 py-3 bg-white hover:bg-zinc-50 focus:outline-none', DesignTokens.animation.transition)}
                  >
                    <div className="flex items-center gap-3">
                      <h3 className={DesignTokens.typography.label}>
                        1. Acesso aos Aplicativos
                      </h3>
                      <span className={clsx(DesignTokens.typography.bodySmall, 'inline-flex items-center rounded-full bg-zinc-200 px-2.5 py-0.5')}>
                        {summary?.appsCount || 0}/{Object.keys(permissionDetails?.apps || {}).length}
                      </span>
                    </div>
                    {isAppsExpanded ? <ChevronUp className="h-4 w-4 text-zinc-400" strokeWidth={2} /> : <ChevronDown className="h-4 w-4 text-zinc-400" strokeWidth={2} />}
                  </button>
                  
                  {isAppsExpanded && (
                    <div className="border-t border-zinc-200/60 p-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {Object.entries(permissionDetails.apps).map(([appName, hasAccess]) => (
                          <label
                            key={appName}
                            className={clsx(
                              'flex items-center justify-between p-4 ring-1 shadow-sm cursor-pointer',
                              DesignTokens.border.radius,
                              DesignTokens.animation.transition,
                              hasAccess ? 'ring-zinc-800 bg-zinc-800/5 shadow-md' : 'ring-zinc-300 bg-white hover:ring-zinc-400 hover:shadow-md'
                            )}
                          >
                            <div>
                              <p className={DesignTokens.typography.label}>
                                {getAppName(appName)}
                              </p>
                              <p className={DesignTokens.typography.bodySmall}>
                                {hasAccess ? 'Acesso concedido' : 'Acesso negado'}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleToggleApp(appName as keyof AppAccess)}
                              className={clsx(
                                'flex h-10 w-10 items-center justify-center',
                                DesignTokens.border.radius,
                                DesignTokens.animation.transition,
                                hasAccess
                                  ? 'bg-japhub-gray-dark text-white shadow-md'
                                  : 'bg-white ring-1 ring-zinc-300 text-zinc-600 shadow-sm hover:bg-zinc-50 hover:ring-zinc-400'
                              )}
                            >
                              {hasAccess ? <Check className="h-4 w-4" strokeWidth={2} /> : <X className="h-4 w-4" strokeWidth={2} />}
                            </button>
                          </label>
                        ))}
                      </div>
                    </div>
                  )}
                </section>

                {/* 2. Módulos Financeiros */}
                <section className={clsx(DesignTokens.japhub.card.baseBordered, 'overflow-hidden shadow-card-strong')}>
                  <button
                    type="button"
                    onClick={() => setIsModulesExpanded(!isModulesExpanded)}
                    className={clsx('w-full flex items-center justify-between px-4 py-3 bg-white hover:bg-zinc-50 focus:outline-none', DesignTokens.animation.transition)}
                  >
                    <div className="flex items-center gap-3">
                      <h3 className={DesignTokens.typography.label}>
                        2. Módulos Financeiros
                      </h3>
                      <span className={clsx(DesignTokens.typography.bodySmall, 'inline-flex items-center rounded-full bg-zinc-200 px-2.5 py-0.5')}>
                        {summary?.japfinanceActive || summary?.jappayActive || summary?.japreceiveActive || summary?.japdailyActive ? 'Configurado' : 'Não configurado'}
                      </span>
                    </div>
                    {isModulesExpanded ? (
                      <ChevronUp className="h-4 w-4 text-zinc-400" strokeWidth={2} />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-zinc-400" strokeWidth={2} />
                    )}
                  </button>

                  {isModulesExpanded && (
                    <div className="border-t border-zinc-200/60 p-4 space-y-6">
                      {/* Seletor de Módulo */}
                      <div className="space-y-3">
                        <p className={DesignTokens.typography.bodySmall}>
                          Selecione o módulo para configurar permissões:
                        </p>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                          <button
                            type="button"
                            onClick={() => setSelectedModule('japfinance')}
                            className={clsx(
                              'flex items-center gap-3 p-4 ring-1 shadow-sm',
                              DesignTokens.border.radius,
                              DesignTokens.animation.transition,
                              selectedModule === 'japfinance'
                                ? 'ring-zinc-800 bg-zinc-800 text-white shadow-md'
                                : 'ring-zinc-200/70 bg-white hover:ring-zinc-300 hover:shadow-md'
                            )}
                          >
                            <Building2 className="h-5 w-5" />
                            <div className="text-left">
                              <p className={clsx(DesignTokens.typography.label, selectedModule === 'japfinance' && '!text-white')}>JAPBudget</p>
                              <p className={clsx(DesignTokens.typography.bodySmall, selectedModule === 'japfinance' && '!text-white/80')}>Gestão de orçamento</p>
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedModule('jappay')}
                            className={clsx(
                              'flex items-center gap-3 p-4 ring-1 shadow-sm',
                              DesignTokens.border.radius,
                              DesignTokens.animation.transition,
                              selectedModule === 'jappay'
                                ? 'ring-zinc-800 bg-zinc-800 text-white shadow-md'
                                : 'ring-zinc-200/70 bg-white hover:ring-zinc-300 hover:shadow-md'
                            )}
                          >
                            <Wallet className="h-5 w-5" />
                            <div className="text-left">
                              <p className={clsx(DesignTokens.typography.label, selectedModule === 'jappay' && '!text-white')}>JAPPay</p>
                              <p className={clsx(DesignTokens.typography.bodySmall, selectedModule === 'jappay' && '!text-white/80')}>Pagamentos</p>
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedModule('japreceive')}
                            className={clsx(
                              'flex items-center gap-3 p-4 ring-1 shadow-sm',
                              DesignTokens.border.radius,
                              DesignTokens.animation.transition,
                              selectedModule === 'japreceive'
                                ? 'ring-zinc-800 bg-zinc-800 text-white shadow-md'
                                : 'ring-zinc-200/70 bg-white hover:ring-zinc-300 hover:shadow-md'
                            )}
                          >
                            <AlertCircle className="h-5 w-5" />
                            <div className="text-left">
                              <p className={clsx(DesignTokens.typography.label, selectedModule === 'japreceive' && '!text-white')}>JAPReceive</p>
                              <p className={clsx(DesignTokens.typography.bodySmall, selectedModule === 'japreceive' && '!text-white/80')}>Cobrança e recebíveis</p>
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedModule('japdaily')}
                            className={clsx(
                              'flex items-center gap-3 p-4 ring-1 shadow-sm',
                              DesignTokens.border.radius,
                              DesignTokens.animation.transition,
                              selectedModule === 'japdaily'
                                ? 'ring-zinc-800 bg-zinc-800 text-white shadow-md'
                                : 'ring-zinc-200/70 bg-white hover:ring-zinc-300 hover:shadow-md'
                            )}
                          >
                            <ListTodo className="h-5 w-5" />
                            <div className="text-left">
                              <p className={clsx(DesignTokens.typography.label, selectedModule === 'japdaily' && '!text-white')}>JapDaily</p>
                              <p className={clsx(DesignTokens.typography.bodySmall, selectedModule === 'japdaily' && '!text-white/80')}>Tarefas e produtividade</p>
                            </div>
                          </button>
                        </div>
                        <p className={clsx(DesignTokens.typography.bodySmall, 'italic')}>
                          JAPBudget, JAPPay e JAPReceive ficam no app JAPFinance. JapDaily é um aplicativo separado; conceda também o app &quot;JapDaily&quot; em Acesso aos Aplicativos.
                        </p>
                      </div>

                      {/* Permissões do Módulo Selecionado */}
                      {modulePermissions[selectedModule] && (
                        <div className="space-y-4">
                          {/* Validação: Avisar se módulo ativo sem acesso ao app */}
                          {modulePermissions[selectedModule]?.canAccess &&
                            ((selectedModule === 'japdaily' && !permissionDetails.apps.japdaily) ||
                              (selectedModule !== 'japdaily' && !permissionDetails.apps.japfinance)) && (
                            <div className={clsx(DesignTokens.border.radius, 'border border-amber-200 bg-amber-50 p-3 flex items-start gap-2')}>
                              <AlertCircle className="h-4 w-4 text-amber-600 mt-0.5" />
                              <div className="flex-1">
                                <p className={clsx(DesignTokens.typography.bodySmall, 'font-medium !text-amber-800')}>
                                  {selectedModule === 'japdaily'
                                    ? 'Permissões do módulo JapDaily ativas, mas o usuário não tem o app JapDaily em Acesso aos Aplicativos.'
                                    : selectedModule === 'jappay'
                                      ? 'JAPPay é um módulo do JAPFinance. É necessário ter acesso ao app JAPFinance primeiro.'
                                      : 'Acesso ao módulo ativo, mas acesso ao app JAPFinance está desativado.'}
                                </p>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleToggleApp(selectedModule === 'japdaily' ? 'japdaily' : 'japfinance')
                                  }
                                  className={clsx(DesignTokens.typography.bodySmall, '!text-amber-700 underline mt-1')}
                                >
                                  {selectedModule === 'japdaily'
                                    ? 'Ativar acesso ao app JapDaily'
                                    : 'Ativar acesso ao app JAPFinance'}
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Permissões Básicas */}
                          <div className="space-y-3">
                            {/* Acesso ao Módulo */}
                            <label
                              className={clsx(
                                'flex items-center justify-between p-4 ring-1 shadow-sm cursor-pointer',
                                DesignTokens.border.radius,
                                DesignTokens.animation.transition,
                                modulePermissions[selectedModule]!.canAccess
                                  ? 'ring-zinc-800 bg-zinc-800/5 shadow-md'
                                  : 'ring-zinc-200/70 hover:ring-zinc-300 hover:shadow-md'
                              )}
                            >
                              <div>
                                <p className={DesignTokens.typography.label}>Acesso ao Módulo</p>
                                <p className={DesignTokens.typography.bodySmall}>Permite acesso ao módulo</p>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  handleToggleModulePermission(selectedModule, 'canAccess')
                                }
                                className={clsx(
                                  'flex h-10 w-10 items-center justify-center',
                                  DesignTokens.border.radius,
                                  DesignTokens.animation.transition,
                                  modulePermissions[selectedModule]!.canAccess
                                    ? 'bg-japhub-gray-dark text-white shadow-md'
                                    : 'bg-zinc-100 text-zinc-500 shadow-sm hover:bg-zinc-200'
                                )}
                              >
                                {modulePermissions[selectedModule]!.canAccess ? (
                                  <Check className="h-4 w-4" />
                                ) : (
                                  <X className="h-4 w-4" />
                                )}
                              </button>
                            </label>

                            {/* Permissões específicas do JAPPay (Pagamentos) */}
                            {selectedModule === 'jappay' && (
                              <div>
                                <h4 className={clsx(DesignTokens.japhub.card.sectionLabel, 'mb-3')}>
                                  Permissões por Rota
                                </h4>
                                <p className={clsx(DesignTokens.typography.bodySmall, 'mb-4')}>
                                  Controle de acesso específico para cada página do módulo JAPPay. As permissões funcionais (criar, aprovar, executar) são inferidas automaticamente a partir do acesso às rotas.
                                </p>
                                  {[
                                    {
                                      key: 'canAccessDashboard',
                                      label: 'Dashboard',
                                      description: 'Acesso à página de dashboard e métricas',
                                    },
                                    {
                                      key: 'canAccessCompliance',
                                      label: 'Compliance',
                                      description: 'Acesso à página de compliance e aprovações',
                                    },
                                    {
                                      key: 'canAccessScheduling',
                                      label: 'Programação de Pagamentos',
                                      description: 'Acesso à página de programação de pagamentos',
                                    },
                                    {
                                      key: 'canAccessAccountsPayable',
                                      label: 'Pendentes de Pagamento',
                                      description: 'Acesso à página de contas a pagar',
                                    },
                                    {
                                      key: 'canAccessAccountsPaid',
                                      label: 'Pagamentos Realizados',
                                      description: 'Acesso à página de pagamentos realizados',
                                    },
                                    {
                                      key: 'canAccessCardExpenses',
                                      label: 'Despesas de Cartão',
                                      description: 'Acesso à página de despesas de cartão',
                                    },
                                    {
                                      key: 'canAccessSubscriptions',
                                      label: 'Gestão de Assinaturas',
                                      description: 'Acesso à página de gestão de assinaturas',
                                    },
                                  ].map(({ key, label, description }) => {
                                  const permission = modulePermissions[selectedModule]!;
                                  const isEnabled = permission[key as keyof ModulePermission] as boolean;

                                  return (
                                    <label
                                      key={key}
                                      className={clsx(
                                        'flex items-center justify-between p-4 ring-1 shadow-sm mb-3 cursor-pointer',
                                        DesignTokens.border.radius,
                                        DesignTokens.animation.transition,
                                        isEnabled ? 'ring-zinc-800 bg-zinc-800/5 shadow-md' : 'ring-zinc-200/70 hover:ring-zinc-300 hover:shadow-md'
                                      )}
                                    >
                                      <div>
                                        <p className={DesignTokens.typography.label}>{label}</p>
                                        <p className={DesignTokens.typography.bodySmall}>{description}</p>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleToggleModulePermission(selectedModule, key as keyof ModulePermission)
                                        }
                                        className={clsx(
                                          'flex h-10 w-10 items-center justify-center',
                                          DesignTokens.border.radius,
                                          DesignTokens.animation.transition,
                                          isEnabled ? 'bg-japhub-gray-dark text-white shadow-md' : 'bg-zinc-100 text-zinc-500 shadow-sm hover:bg-zinc-200'
                                        )}
                                      >
                                        {isEnabled ? <Check className="h-4 w-4" strokeWidth={2} /> : <X className="h-4 w-4" strokeWidth={2} />}
                                      </button>
                                    </label>
                                  );
                                })}
                              </div>
                            )}

                            {selectedModule === 'japreceive' && (
                              <div>
                                <h4 className={clsx(DesignTokens.japhub.card.sectionLabel, 'mb-3')}>
                                  Permissões do JAPReceive
                                </h4>
                                <p className={clsx(DesignTokens.typography.bodySmall, 'mb-4')}>
                                  Configure as permissões do módulo JAPReceive de forma independente dos demais módulos financeiros.
                                </p>
                                {[
                                  ['canAccessJapReceiveDashboard', 'Dashboard', 'Acesso ao dashboard do JAPReceive'],
                                ].map(([key, label, description]) => {
                                  const permission = modulePermissions[selectedModule]!;
                                  const isEnabled = permission[key as keyof ModulePermission] as boolean;

                                  return (
                                    <label
                                      key={key}
                                      className={clsx(
                                        'flex items-center justify-between p-4 ring-1 shadow-sm mb-3 cursor-pointer',
                                        DesignTokens.border.radius,
                                        DesignTokens.animation.transition,
                                        isEnabled ? 'ring-zinc-800 bg-zinc-800/5 shadow-md' : 'ring-zinc-200/70 hover:ring-zinc-300 hover:shadow-md'
                                      )}
                                    >
                                      <div>
                                        <p className={DesignTokens.typography.label}>{label}</p>
                                        <p className={DesignTokens.typography.bodySmall}>{description}</p>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleToggleModulePermission(selectedModule, key as keyof ModulePermission)
                                        }
                                        className={clsx(
                                          'flex h-10 w-10 items-center justify-center',
                                          DesignTokens.border.radius,
                                          DesignTokens.animation.transition,
                                          isEnabled ? 'bg-japhub-gray-dark text-white shadow-md' : 'bg-zinc-100 text-zinc-500 shadow-sm hover:bg-zinc-200'
                                        )}
                                      >
                                        {isEnabled ? <Check className="h-4 w-4" strokeWidth={2} /> : <X className="h-4 w-4" strokeWidth={2} />}
                                      </button>
                                    </label>
                                  );
                                })}
                                <div
                                  className={clsx(
                                    'p-4 ring-1 shadow-sm mb-3',
                                    DesignTokens.border.radius,
                                    DesignTokens.animation.transition,
                                    modulePermissions.japreceive?.canAccessJapReceive
                                      ? 'ring-zinc-800 bg-zinc-800/5 shadow-md'
                                      : 'ring-zinc-200/70 bg-white'
                                  )}
                                >
                                  <div className="flex items-center justify-between gap-4">
                                    <div>
                                      <p className={DesignTokens.typography.label}>Cobrança</p>
                                      <p className={DesignTokens.typography.bodySmall}>
                                        Acesso ao painel operacional de cobrança.
                                      </p>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleToggleModulePermission('japreceive', 'canAccessJapReceive')
                                      }
                                      className={clsx(
                                        'flex h-10 w-10 items-center justify-center',
                                        DesignTokens.border.radius,
                                        DesignTokens.animation.transition,
                                        modulePermissions.japreceive?.canAccessJapReceive
                                          ? 'bg-japhub-gray-dark text-white shadow-md'
                                          : 'bg-zinc-100 text-zinc-500 shadow-sm hover:bg-zinc-200'
                                      )}
                                    >
                                      {modulePermissions.japreceive?.canAccessJapReceive ? (
                                        <Check className="h-4 w-4" strokeWidth={2} />
                                      ) : (
                                        <X className="h-4 w-4" strokeWidth={2} />
                                      )}
                                    </button>
                                  </div>

                                  {modulePermissions.japreceive?.canAccessJapReceive && (
                                    <div className="mt-4 border-t border-zinc-200/70 pt-4">
                                      <p className={clsx(DesignTokens.typography.bodySmall, 'mb-3')}>
                                        Perfil da cobrança
                                      </p>
                                      <div className="grid grid-cols-2 gap-3">
                                        {[
                                          {
                                            id: 'user',
                                            label: 'Usuário',
                                            description: 'Abre a tela operacional padrão de cobrança.',
                                            selected: !(modulePermissions.japreceive?.canAccessJapReceiveAdmin ?? false),
                                          },
                                          {
                                            id: 'admin',
                                            label: 'Admin',
                                            description: 'Abre a visão administrativa da cobrança.',
                                            selected: modulePermissions.japreceive?.canAccessJapReceiveAdmin ?? false,
                                          },
                                        ].map((option) => (
                                          <button
                                            key={option.id}
                                            type="button"
                                            onClick={() =>
                                              handleSetJapReceiveCollectionProfile(option.id as 'user' | 'admin')
                                            }
                                            className={clsx(
                                              'text-left p-3 ring-1 shadow-sm',
                                              DesignTokens.border.radius,
                                              DesignTokens.animation.transition,
                                              option.selected
                                                ? 'ring-zinc-800 bg-zinc-800 text-white shadow-md'
                                                : 'ring-zinc-200/70 bg-white hover:ring-zinc-300 hover:shadow-md'
                                            )}
                                          >
                                            <p className={clsx(DesignTokens.typography.label, option.selected && '!text-white')}>
                                              {option.label}
                                            </p>
                                            <p className={clsx(DesignTokens.typography.bodySmall, option.selected && '!text-white/80')}>
                                              {option.description}
                                            </p>
                                          </button>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>
                                {[
                                  ['canAccessJapReceiveTitulos', 'Títulos', 'Acesso à seção de títulos'],
                                  ['canAccessJapReceiveRecebiveis', 'Recebíveis', 'Acesso à seção de recebíveis'],
                                  ['canAccessJapReceiveConciliacao', 'Conciliação', 'Acesso à seção de conciliação bancária'],
                                  ['canAccessJapReceiveBaixas', 'Baixas', 'Acesso à seção de baixas'],
                                  ['canAccessJapReceiveSerasa', 'Serasa', 'Acesso à seção Serasa'],
                                  ['canAccessJapReceiveJuridico', 'Jurídico', 'Acesso à seção jurídica'],
                                  ['canAccessJapReceiveAuditoria', 'Auditoria', 'Acesso à seção de auditoria'],
                                ].map(([key, label, description]) => {
                                  const permission = modulePermissions[selectedModule]!;
                                  const isEnabled = permission[key as keyof ModulePermission] as boolean;

                                  return (
                                    <label
                                      key={key}
                                      className={clsx(
                                        'flex items-center justify-between p-4 ring-1 shadow-sm cursor-pointer',
                                        DesignTokens.border.radius,
                                        DesignTokens.animation.transition,
                                        'mb-3',
                                        isEnabled ? 'ring-zinc-800 bg-zinc-800/5 shadow-md' : 'ring-zinc-200/70 hover:ring-zinc-300 hover:shadow-md'
                                      )}
                                    >
                                      <div>
                                        <p className={DesignTokens.typography.label}>{label}</p>
                                        <p className={DesignTokens.typography.bodySmall}>{description}</p>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleToggleModulePermission(selectedModule, key as keyof ModulePermission)
                                        }
                                        className={clsx(
                                          'flex h-10 w-10 items-center justify-center',
                                          DesignTokens.border.radius,
                                          DesignTokens.animation.transition,
                                          isEnabled ? 'bg-japhub-gray-dark text-white shadow-md' : 'bg-zinc-100 text-zinc-500 shadow-sm hover:bg-zinc-200'
                                        )}
                                      >
                                        {isEnabled ? <Check className="h-4 w-4" strokeWidth={2} /> : <X className="h-4 w-4" strokeWidth={2} />}
                                      </button>
                                    </label>
                                  );
                                })}
                              </div>
                            )}

                            {selectedModule === 'japdaily' && (
                              <div>
                                <h4 className={clsx(DesignTokens.japhub.card.sectionLabel, 'mb-3')}>
                                  Permissões do JapDaily
                                </h4>
                                <p className={clsx(DesignTokens.typography.bodySmall, 'mb-4')}>
                                  Visão executiva (COO), gestão de time e JapMeeting. Meu dia, tarefas e alertas ficam disponíveis para quem tem acesso ao módulo.
                                </p>
                                {[
                                  ['canAccessJapDailyExecutive', 'Visão executiva (COO)', 'Painel das 11 áreas'],
                                  ['canAccessJapDailyTeam', 'Meu time', 'Gestor: equipe e aprovações'],
                                  ['canAccessJapDailyMeetings', 'JapMeeting', 'Reuniões, transcrição e atas'],
                                  ['canAccessJapDailyOrganizer', 'Quadros (Organizer)', 'Quadros de tarefas por setor'],
                                ].map(([key, label, description]) => {
                                  const permission = modulePermissions.japdaily!;
                                  const isEnabled = permission[key as keyof ModulePermission] as boolean;
                                  return (
                                    <label
                                      key={key}
                                      className={clsx(
                                        'flex items-center justify-between p-4 ring-1 shadow-sm mb-3 cursor-pointer',
                                        DesignTokens.border.radius,
                                        DesignTokens.animation.transition,
                                        isEnabled ? 'ring-zinc-800 bg-zinc-800/5 shadow-md' : 'ring-zinc-200/70 hover:ring-zinc-300 hover:shadow-md'
                                      )}
                                    >
                                      <div>
                                        <p className={DesignTokens.typography.label}>{label}</p>
                                        <p className={DesignTokens.typography.bodySmall}>{description}</p>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => handleToggleModulePermission('japdaily', key as keyof ModulePermission)}
                                        className={clsx(
                                          'flex h-10 w-10 items-center justify-center',
                                          DesignTokens.border.radius,
                                          DesignTokens.animation.transition,
                                          isEnabled ? 'bg-japhub-gray-dark text-white shadow-md' : 'bg-zinc-100 text-zinc-500 shadow-sm hover:bg-zinc-200'
                                        )}
                                      >
                                        {isEnabled ? <Check className="h-4 w-4" strokeWidth={2} /> : <X className="h-4 w-4" strokeWidth={2} />}
                                      </button>
                                    </label>
                                  );
                                })}
                              </div>
                            )}
                          </div>

                          {/* Permissões específicas do módulo */}
                          {selectedModule === 'japfinance' ? (
                            <div>
                              <div className="mb-3">
                                <p className={clsx(DesignTokens.typography.pageSubtitle, 'mb-2')}>
                                  Departamentos Permitidos
                                </p>
                                <p className={clsx(DesignTokens.typography.bodySmall, 'mb-4')}>
                                  Selecione os departamentos que o usuário pode visualizar. Cada departamento possui um centro de custo associado.
                                </p>
                              </div>
                              {isLoadingDepartments ? (
                                <div className="flex items-center justify-center py-4">
                                  <LoadingSpinner size="sm" color="gray" />
                                </div>
                              ) : departments.length === 0 ? (
                                <p className={DesignTokens.typography.bodySmall}>Nenhum departamento cadastrado.</p>
                              ) : (
                                <div className={clsx('max-h-56 overflow-y-auto space-y-2 bg-white p-2 ring-1 ring-zinc-200/70', DesignTokens.border.radius)}>
                                  {departments.map((dept) => {
                                    const isSelected =
                                      modulePermissions[selectedModule]!.departmentIds?.includes(dept.id) || false;
                                    return (
                                      <label
                                        key={dept.id}
                                        className={clsx(
                                          'flex items-center gap-3 bg-white p-3.5 ring-1 shadow-sm cursor-pointer',
                                          DesignTokens.border.radius,
                                          DesignTokens.animation.transition,
                                          isSelected
                                            ? 'ring-japhub-gray-dark/70 bg-japhub-gray-dark/5 shadow-md'
                                            : 'ring-zinc-200/70 hover:ring-zinc-300 hover:shadow-md'
                                        )}
                                      >
                                        <input
                                          type="checkbox"
                                          checked={isSelected}
                                          onChange={() => handleToggleDepartment(selectedModule, dept.id)}
                                          className="h-4 w-4 rounded-lg border-zinc-300 text-zinc-900 accent-zinc-800 focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                                        />
                                        <div className="flex-1">
                                          <p className={DesignTokens.typography.label}>{dept.name}</p>
                                          {dept.description && (
                                            <p className={DesignTokens.typography.bodySmall}>{dept.description}</p>
                                          )}
                                        </div>
                                      </label>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          ) : selectedModule === 'jappay' ? (
                            <>
                              {/* Visualização de Solicitações */}
                              <div className="mb-4">
                                <label
                                  className={clsx(
                                    'flex items-center justify-between p-4 ring-1 shadow-sm cursor-pointer',
                                    DesignTokens.border.radius,
                                    DesignTokens.animation.transition,
                                    modulePermissions[selectedModule]!.canViewAllRequests
                                      ? 'ring-zinc-800 bg-zinc-800/5 shadow-md'
                                      : 'ring-zinc-200/70 hover:ring-zinc-300 hover:shadow-md'
                                  )}
                                >
                                  <div>
                                    <p className={DesignTokens.typography.label}>Ver Todas as Solicitações</p>
                                    <p className={DesignTokens.typography.bodySmall}>
                                      {(() => {
                                        const canViewAllRequests = modulePermissions[selectedModule]!.canViewAllRequests;
                                        const canViewAllCostCenters = modulePermissions[selectedModule]!.canViewAllCostCenters;
                                        
                                        if (!canViewAllRequests) {
                                          return 'Ver apenas suas próprias solicitações';
                                        } else if (canViewAllRequests && !canViewAllCostCenters) {
                                          return 'Ver solicitações dos seus departamentos';
                                        } else {
                                          return 'Ver todas as solicitações do sistema';
                                        }
                                      })()}
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleToggleModulePermission(selectedModule, 'canViewAllRequests')
                                    }
                                    className={clsx(
                                      'flex h-10 w-10 items-center justify-center',
                                      DesignTokens.border.radius,
                                      DesignTokens.animation.transition,
                                      modulePermissions[selectedModule]!.canViewAllRequests
                                        ? 'bg-japhub-gray-dark text-white shadow-md'
                                        : 'bg-zinc-100 text-zinc-500 shadow-sm hover:bg-zinc-200'
                                    )}
                                  >
                                    {modulePermissions[selectedModule]!.canViewAllRequests ? (
                                      <Check className="h-4 w-4" />
                                    ) : (
                                      <X className="h-4 w-4" />
                                    )}
                                  </button>
                                </label>
                              </div>

                              {/* Visualização de Centros de Custo */}
                              <div>
                                <label
                                  className={clsx(
                                    'flex items-center justify-between p-4 ring-1 shadow-sm cursor-pointer',
                                    DesignTokens.border.radius,
                                    DesignTokens.animation.transition,
                                    modulePermissions[selectedModule]!.canViewAllCostCenters
                                      ? 'ring-zinc-800 bg-zinc-800/5 shadow-md'
                                      : 'ring-zinc-200/70 hover:ring-zinc-300 hover:shadow-md'
                                  )}
                                >
                                  <div>
                                    <p className={DesignTokens.typography.label}>Ver Todos os Centros de Custo</p>
                                    <p className={DesignTokens.typography.bodySmall}>
                                      {modulePermissions[selectedModule]!.canViewAllCostCenters
                                        ? 'Pode visualizar todos os departamentos e centros de custo'
                                        : 'Apenas departamentos específicos'}
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleToggleModulePermission(selectedModule, 'canViewAllCostCenters')
                                    }
                                    className={clsx(
                                      'flex h-10 w-10 items-center justify-center',
                                      DesignTokens.border.radius,
                                      DesignTokens.animation.transition,
                                      modulePermissions[selectedModule]!.canViewAllCostCenters
                                        ? 'bg-japhub-gray-dark text-white shadow-md'
                                        : 'bg-zinc-100 text-zinc-500 shadow-sm hover:bg-zinc-200'
                                    )}
                                  >
                                    {modulePermissions[selectedModule]!.canViewAllCostCenters ? (
                                      <Check className="h-4 w-4" />
                                    ) : (
                                      <X className="h-4 w-4" />
                                    )}
                                  </button>
                                </label>

                                {/* Seleção de Departamentos */}
                                {!modulePermissions[selectedModule]!.canViewAllCostCenters && (
                                  <div className={clsx(DesignTokens.japhub.card.baseBordered, 'mt-4 p-4')}>
                                    <p className={clsx(DesignTokens.typography.pageSubtitle, 'mb-3')}>
                                      Departamentos Permitidos ({modulePermissions[selectedModule]!.departmentIds?.length || 0})
                                    </p>
                                    {isLoadingDepartments ? (
                                      <div className="flex items-center justify-center py-4">
                                        <LoadingSpinner size="sm" color="gray" />
                                      </div>
                                    ) : departments.length === 0 ? (
                                      <p className={DesignTokens.typography.bodySmall}>Nenhum departamento cadastrado.</p>
                                    ) : (
                                      <div className={clsx('max-h-56 overflow-y-auto space-y-2 bg-white p-2 ring-1 ring-zinc-200/70', DesignTokens.border.radius)}>
                                        {departments.map((dept) => {
                                          const isSelected =
                                            modulePermissions[selectedModule]!.departmentIds?.includes(dept.id) || false;
                                          return (
                                            <label
                                              key={dept.id}
                                              className={clsx(
                                                'flex items-center gap-3 bg-white p-3.5 ring-1 shadow-sm cursor-pointer',
                                                DesignTokens.border.radius,
                                                DesignTokens.animation.transition,
                                                isSelected
                                                  ? 'ring-japhub-gray-dark/70 bg-japhub-gray-dark/5 shadow-md'
                                                  : 'ring-zinc-200/70 hover:ring-zinc-300 hover:shadow-md'
                                              )}
                                            >
                                              <input
                                                type="checkbox"
                                                checked={isSelected}
                                                onChange={() => handleToggleDepartment(selectedModule, dept.id)}
                                                className="h-4 w-4 rounded-lg border-zinc-300 text-zinc-900 accent-zinc-800 focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                                              />
                                              <div className="flex-1">
                                                <p className={DesignTokens.typography.label}>{dept.name}</p>
                                                {dept.description && (
                                                  <p className={DesignTokens.typography.bodySmall}>{dept.description}</p>
                                                )}
                                              </div>
                                            </label>
                                          );
                                        })}
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            </>
                          ) : null}

                          {/* Setores Permitidos para Assinaturas (apenas JAPPay) */}
                          {selectedModule === 'jappay' && modulePermissions.jappay?.canAccessSubscriptions && (
                            <div className="mt-6 space-y-3">
                              <h4 className={DesignTokens.japhub.card.sectionLabel}>
                                Setores Permitidos para Assinaturas
                              </h4>
                              <p className={DesignTokens.typography.bodySmall}>
                                Selecione os setores que o usuário pode visualizar nas assinaturas. 
                                Deixe vazio para permitir ver todos os setores.
                              </p>
                              <div className={clsx('max-h-64 overflow-y-auto space-y-2 ring-1 ring-zinc-200/70 p-4', DesignTokens.border.radius)}>
                                {ALLOWED_SECTORS.map((sector) => {
                                  const isSelected = modulePermissions.jappay?.allowedSectors?.includes(sector);
                                  return (
                                    <label
                                      key={sector}
                                      className={clsx(
                                        'flex items-center gap-3 p-3 ring-1 cursor-pointer',
                                        DesignTokens.border.radius,
                                        DesignTokens.animation.transition,
                                        isSelected
                                          ? 'ring-zinc-800 bg-zinc-800/5'
                                          : 'ring-zinc-200/70 hover:ring-zinc-300'
                                      )}
                                    >
                                      <input
                                        type="checkbox"
                                        checked={isSelected || false}
                                        onChange={() => handleToggleSector('jappay', sector)}
                                        className="rounded-lg border-zinc-300 text-zinc-900 accent-zinc-800 focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                                      />
                                      <div className="flex-1">
                                        <p className={DesignTokens.typography.label}>{sector}</p>
                                      </div>
                                    </label>
                                  );
                                })}
                              </div>
                              {(!modulePermissions.jappay.allowedSectors || modulePermissions.jappay.allowedSectors.length === 0) && (
                                <p className={clsx(DesignTokens.typography.bodySmall, 'mt-2 italic')}>
                                  Nenhum setor selecionado = pode ver todos os setores
                                </p>
                              )}
                            </div>
                          )}

                          {/* Gestão de Assinaturas – Visibilidade por departamento */}
                          <div className="mt-6 space-y-3">
                            <h4 className={DesignTokens.typography.pageSubtitle}>
                              Gestão de Assinaturas – Visibilidade por departamento
                            </h4>
                            <p className={DesignTokens.typography.bodySmall}>
                              O usuário sempre vê assinaturas dos departamentos em que é <strong>gestor</strong> ou <strong>membro</strong>.
                              Para ver todas ou outros departamentos, use as opções abaixo.
                            </p>
                            <label className={clsx(
                              'flex items-center gap-3 bg-white p-3.5 ring-1 ring-zinc-200/70 shadow-sm cursor-pointer hover:ring-zinc-300 hover:shadow-md',
                              DesignTokens.border.radius,
                              DesignTokens.animation.transition
                            )}>
                              <input
                                type="checkbox"
                                checked={modulePermissions.jappay?.canViewAllSubscriptions ?? false}
                                onChange={() =>
                                  setModulePermissions({
                                    ...modulePermissions,
                                    jappay: modulePermissions.jappay
                                      ? {
                                          ...modulePermissions.jappay,
                                          canViewAllSubscriptions: !(modulePermissions.jappay.canViewAllSubscriptions ?? false),
                                        }
                                      : null,
                                  })
                                }
                                className="rounded-lg border-zinc-300 text-zinc-900 accent-zinc-800 focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                              />
                              <div>
                                <p className={DesignTokens.typography.label}>Pode ver todas as assinaturas</p>
                                <p className={DesignTokens.typography.bodySmall}>Ignora filtro por departamento (como admin)</p>
                              </div>
                            </label>
                            {!(modulePermissions.jappay?.canViewAllSubscriptions ?? false) && (
                              <div>
                                <p className={clsx(DesignTokens.typography.bodySmall, 'mb-2')}>
                                  Conceder acesso a departamentos adicionais (além dos que é gestor/membro):
                                </p>
                                <div className={clsx('max-h-56 overflow-y-auto space-y-2 bg-white p-2 ring-1 ring-zinc-200/70', DesignTokens.border.radius)}>
                                  {departments.length === 0 ? (
                                    <p className={DesignTokens.typography.bodySmall}>Nenhum departamento cadastrado.</p>
                                  ) : (
                                    departments.map((dept) => {
                                      const isSelected = modulePermissions.jappay?.allowedDepartmentIds?.includes(dept.id);
                                      return (
                                        <label
                                          key={dept.id}
                                          className={clsx(
                                            'flex items-center gap-3 bg-white p-3.5 ring-1 shadow-sm cursor-pointer',
                                            DesignTokens.border.radius,
                                            DesignTokens.animation.transition,
                                            isSelected
                                              ? 'ring-japhub-gray-dark/70 bg-japhub-gray-dark/5 shadow-md'
                                              : 'ring-zinc-200/70 hover:ring-zinc-300 hover:shadow-md'
                                          )}
                                        >
                                          <input
                                            type="checkbox"
                                            checked={isSelected || false}
                                            onChange={() => handleToggleSubscriptionDepartment(dept.id)}
                                            className="h-4 w-4 rounded-lg border-zinc-300 text-zinc-900 accent-zinc-800 focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                                          />
                                          <div className="flex-1">
                                            <p className={DesignTokens.typography.label}>{dept.name}</p>
                                            {dept.description && (
                                              <p className={DesignTokens.typography.bodySmall}>{dept.description}</p>
                                            )}
                                          </div>
                                        </label>
                                      );
                                    })
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </section>

              {/* Botão Salvar */}
              <div className="pt-4 border-t border-zinc-200/60">
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={!selectedUserId || !permissionDetails || isSaving}
                  className={clsx(DesignTokens.japhub.button.primary, 'w-full disabled:opacity-50 disabled:cursor-not-allowed')}
                >
                  {isSaving ? (
                    <LoadingSpinner size="sm" color="gray" />
                  ) : (
                    <Save className="h-4 w-4" strokeWidth={2} />
                  )}
                  <span>Salvar alterações</span>
                </button>
              </div>
              </div>
            )}
          </div>
        </div>
    </div>
  );
};

export default Permissions;
