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
  Search,
  RotateCcw,
  Users,
} from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import clsx from 'clsx';
import { User } from '../types/user';
import { LoadingSpinner } from '@japhub/shared';
import { API_BASE_URL, buildApiUrl, getAuthHeaders } from '../utils/apiConfig';

interface AppAccess {
  frontend: boolean;
  dashboard: boolean;
  submission: boolean;
  japfinance: boolean;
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
  moduleName: 'japfinance' | 'jappay';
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
  }>({ japfinance: null, jappay: null });
  const [departments, setDepartments] = useState<Department[]>([]);
  
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);
  const [isLoadingPermissions, setIsLoadingPermissions] = useState(false);
  const [isLoadingDepartments, setIsLoadingDepartments] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [loadPermissionsError, setLoadPermissionsError] = useState<string | null>(null);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedModule, setSelectedModule] = useState<'japfinance' | 'jappay'>('japfinance');
  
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
      
      const [appsResponse, japfinanceResponse, jappayResponse] = await Promise.all([
        axios.get(`${API_BASE_URL}/permissions/user/${selectedUserId}/details`, {
          headers: getAuthHeaders(),
        }).catch(() => ({ data: { success: false, data: null } })),
        axios.get(`${API_BASE_URL}/module-permissions/user/${selectedUserId}?moduleName=japfinance`, {
          headers: getAuthHeaders(),
        }).catch(() => ({ data: { success: true, data: null } })),
        axios.get(`${API_BASE_URL}/module-permissions/user/${selectedUserId}?moduleName=jappay`, {
          headers: getAuthHeaders(),
        }).catch(() => ({ data: { success: true, data: null } })),
      ]);

      if (appsResponse.data?.success) {
        setPermissionDetails(appsResponse.data.data);
      } else {
        setPermissionDetails({
          apps: { frontend: false, dashboard: false, submission: false, japfinance: false },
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

      setModulePermissions({
        japfinance: japfinancePerm,
        jappay: jappayPerm,
      });
    } catch (error: any) {
      console.error('Erro ao carregar permissões:', error);
      const errorMsg = error.response?.data?.message || 'Erro ao carregar permissões';
      setLoadPermissionsError(errorMsg);
      toast.error(errorMsg);
      setPermissionDetails({
        apps: { frontend: false, dashboard: false, submission: false, japfinance: false },
      });
    } finally {
      setIsLoadingPermissions(false);
    }
  }, [selectedUserId, users]);

  useEffect(() => {
    if (!selectedUserId) {
      setPermissionDetails(null);
      setModulePermissions({ japfinance: null, jappay: null });
      setLoadPermissionsError(null);
      return;
    }

    loadPermissions();
  }, [selectedUserId, loadPermissions]);

  const filteredUsers = useMemo(() => {
    const normalized = searchTerm.toLowerCase();
    return users.filter((user) =>
      [user.name, user.email, user.department]
        .filter(Boolean)
        .some((value) => value!.toLowerCase().includes(normalized))
    );
  }, [users, searchTerm]);

  const selectedUser = useMemo(() => {
    return users.find((u) => u.id === selectedUserId);
  }, [users, selectedUserId]);

  const summary = useMemo(() => {
    if (!permissionDetails) return null;
    
    const appsCount = Object.values(permissionDetails.apps).filter(Boolean).length;
    const japfinanceActive = modulePermissions.japfinance?.canAccess || false;
    const jappayActive = modulePermissions.jappay?.canAccess || false;
    const japfinanceDepts = modulePermissions.japfinance?.departmentIds?.length || 0;
    const jappayDepts = modulePermissions.jappay?.departmentIds?.length || 0;

    return {
      appsCount,
      japfinanceActive,
      jappayActive,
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
    module: 'japfinance' | 'jappay',
    field: keyof ModulePermission
  ) => {
    const current = modulePermissions[module];
    if (!current) return;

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

  const handleToggleDepartment = (module: 'japfinance' | 'jappay', departmentId: string) => {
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

  const handleToggleSector = (module: 'japfinance' | 'jappay', sector: string) => {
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
    };
    return names[appName] || appName;
  };

  return (
    <div className="space-y-6 w-full min-w-0">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Lista de Usuários */}
          <div className="rounded-xl bg-zinc-50 ring-1 ring-zinc-200/70 overflow-hidden">
            <div className="border-b border-zinc-200/60 p-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                USUÁRIOS
              </h2>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-2.5 text-zinc-400">
                  <Search className="h-4 w-4" strokeWidth={2} />
                </span>
                <input
                  type="text"
                  placeholder="Buscar por nome, e-mail ou departamento"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full rounded-xl border-0 bg-zinc-100 py-2.5 pl-9 pr-3 text-sm text-zinc-900 placeholder:text-zinc-400 transition-colors focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-300/70 focus:ring-offset-0"
                />
              </div>
            </div>
            <div className="max-h-[520px] overflow-y-auto min-w-0">
              {isLoadingUsers ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <LoadingSpinner size="md" color="gray" />
                  <p className="text-sm font-medium text-zinc-700 mt-2">Carregando</p>
                </div>
              ) : filteredUsers.length === 0 ? (
                <div className="p-6 text-center">
                  <p className="text-sm text-zinc-600">Nenhum usuário encontrado para o filtro informado.</p>
                </div>
              ) : (
                <ul className="divide-y divide-zinc-200/60">
                  {filteredUsers.map((user) => {
                    const isActive = selectedUserId === user.id;
                    return (
                      <li key={user.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedUserId(user.id)}
                          className={clsx(
                            'w-full px-4 py-2.5 text-left text-sm focus:outline-none transition-all duration-200',
                            isActive
                              ? 'bg-zinc-800 text-white'
                              : 'hover:bg-zinc-100/60 text-zinc-900'
                          )}
                        >
                          <div className="flex items-center gap-3">
                            <span
                              className={clsx(
                                'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                                isActive
                                  ? 'bg-white/20 text-white'
                                  : 'bg-zinc-200 text-zinc-600'
                              )}
                            >
                              {getInitials(user.name)}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <p className={clsx('text-sm font-medium truncate', isActive ? 'text-white' : 'text-zinc-900')}>
                                  {user.name}
                                </p>
                                <span
                                  className={clsx(
                                    'flex-shrink-0 inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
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
                              <p className={clsx('text-xs truncate', isActive ? 'text-white/80' : 'text-zinc-400')}>
                                {user.email}
                              </p>
                              {user.department && (
                                <p className={clsx('text-xs truncate mt-0.5', isActive ? 'text-white/70' : 'text-zinc-400')}>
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
          <div className="lg:col-span-2 rounded-xl bg-zinc-50 ring-1 ring-zinc-200/70 p-4 min-w-0 overflow-hidden">
            {!selectedUserId ? (
              <div className="flex h-full min-h-[360px] flex-col items-center justify-center text-center">
                <Users className="h-12 w-12 text-zinc-300 mb-3" strokeWidth={1.5} />
                <p className="text-sm text-zinc-400">Selecione um usuário para visualizar e editar suas permissões.</p>
              </div>
            ) : isLoadingPermissions ? (
              <div className="flex flex-col items-center justify-center min-h-[360px]">
                <LoadingSpinner size="md" color="gray" />
                <p className="text-sm font-medium text-zinc-700 mt-2">Carregando permissões</p>
              </div>
            ) : !permissionDetails ? (
              <div className="flex h-full min-h-[360px] flex-col items-center justify-center text-center gap-3">
                <AlertCircle className="h-10 w-10 text-red-400" strokeWidth={1.5} />
                <div>
                  <p className="text-sm font-medium text-zinc-700">Erro ao carregar permissões</p>
                  {loadPermissionsError && (
                    <p className="text-xs text-zinc-400 mt-1">{loadPermissionsError}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => loadPermissions()}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium text-zinc-600 bg-zinc-100 hover:bg-zinc-200 transition-colors"
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={2} />
                  Tentar novamente
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Resumo Rápido */}
                {summary && selectedUser && permissionDetails && (
                  <div className="rounded-xl bg-white ring-1 ring-zinc-200/70 p-4">
                    <div className="flex items-center justify-between gap-3 mb-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-zinc-900 truncate">{selectedUser.name}</p>
                        <p className="text-xs text-zinc-400 truncate">{selectedUser.email}</p>
                      </div>
                      <span className={clsx(
                        'flex-shrink-0 inline-flex items-center px-2.5 py-0.5 text-xs font-medium rounded-lg',
                        selectedUser.role === 'admin' ? 'bg-zinc-800 text-white' : 'bg-emerald-100 text-emerald-800'
                      )}>
                        {selectedUser.role === 'admin' ? 'Administrador' : 'Usuário'}
                      </span>
                    </div>

                    {loadPermissionsError && (
                      <div className="flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-200 px-2.5 py-1.5 mb-3">
                        <AlertCircle className="h-3.5 w-3.5 text-amber-600 mt-0.5 shrink-0" strokeWidth={2} />
                        <p className="text-xs text-amber-700">{loadPermissionsError}</p>
                      </div>
                    )}

                    {selectedUser.role === 'admin' && (
                      <p className="text-xs text-amber-700 bg-amber-50 rounded-xl px-2.5 py-1.5 mb-3">
                        Usuários administradores têm acesso total; alterações aqui não afetam o que eles veem no app. Para testar permissões, use um usuário não-admin.
                      </p>
                    )}

                    <div className="space-y-3">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                          Aplicativos com Acesso ({summary.appsCount}/{Object.keys(permissionDetails.apps).length})
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {Object.entries(permissionDetails.apps).map(([appName, hasAccess]) => (
                            hasAccess && (
                              <span
                                key={appName}
                                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium text-white bg-zinc-800"
                              >
                                <Check className="h-3 w-3" strokeWidth={2} />
                                {getAppName(appName)}
                              </span>
                            )
                          ))}
                          {summary.appsCount === 0 && (
                            <span className="text-xs text-zinc-400 italic">Nenhum aplicativo configurado</span>
                          )}
                        </div>
                      </div>
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">Módulos do JAPFinance</p>
                        <div className="grid grid-cols-2 gap-2">
                          <div className={clsx('rounded-xl p-3 ring-1', summary.japfinanceActive ? 'ring-emerald-500 bg-emerald-50' : 'ring-zinc-200/70 bg-white')}>
                            <div className="flex items-center justify-between mb-1">
                              <p className="text-xs font-medium text-zinc-900">JAPBudget</p>
                              {summary.japfinanceActive ? <Check className="h-3.5 w-3.5 text-emerald-600" strokeWidth={2} /> : <X className="h-3.5 w-3.5 text-zinc-400" strokeWidth={2} />}
                            </div>
                            {summary.japfinanceActive && modulePermissions.japfinance && (
                              <p className="text-xs text-zinc-400">
                                {modulePermissions.japfinance.canViewAllCostCenters ? 'Acesso total' : `${modulePermissions.japfinance.departmentIds?.length || 0} departamento(s)`}
                              </p>
                            )}
                          </div>
                          <div className={clsx('rounded-xl p-3 ring-1', summary.jappayActive ? 'ring-emerald-500 bg-emerald-50' : 'ring-zinc-200/70 bg-white')}>
                            <div className="flex items-center justify-between mb-1">
                              <p className="text-xs font-medium text-zinc-900">JAPPay</p>
                              {summary.jappayActive ? <Check className="h-3.5 w-3.5 text-emerald-600" strokeWidth={2} /> : <X className="h-3.5 w-3.5 text-zinc-400" strokeWidth={2} />}
                            </div>
                            {summary.jappayActive && modulePermissions.jappay && (
                              <div className="flex flex-wrap gap-1 mt-1">
                                {modulePermissions.jappay.canCreateRequests && <span className="text-xs text-zinc-400">Criar</span>}
                                {modulePermissions.jappay.canApprove && <span className="text-xs text-zinc-400">Aprovar</span>}
                                {modulePermissions.jappay.canExecutePayments && <span className="text-xs text-zinc-400">Executar</span>}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">Formulários do JAPForm Interno</p>
                        <div className="rounded-xl bg-zinc-50 ring-1 ring-zinc-200/70 p-3">
                          <p className="text-sm font-bold text-zinc-900">{summary.formsCount} formulário(s) com acesso</p>
                          {summary.formsCount > 0 && (
                            <p className="text-xs text-zinc-400 mt-1">
                              {permissionDetails.apps.dashboard ? 'Acesso ao JAPForm Interno ativo' : 'Acesso ao JAPForm Interno necessário'}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 1. Acesso aos Aplicativos */}
                <section className="rounded-xl bg-white ring-1 ring-zinc-200/70 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setIsAppsExpanded(!isAppsExpanded)}
                    className="w-full flex items-center justify-between px-4 py-3 hover:bg-zinc-50 transition-all duration-200 focus:outline-none"
                  >
                    <div className="flex items-center gap-3">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                        1. Acesso aos Aplicativos
                      </h3>
                      <span className="inline-flex items-center rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-600">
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
                              'flex items-center justify-between rounded-xl p-4 ring-1 transition-all duration-200 cursor-pointer',
                              hasAccess ? 'ring-zinc-800 bg-zinc-800/5' : 'ring-zinc-200/70 hover:ring-zinc-300'
                            )}
                          >
                            <div>
                              <p className="text-sm font-medium text-zinc-700">
                                {getAppName(appName)}
                              </p>
                              <p className="text-xs text-zinc-400">
                                {hasAccess ? 'Acesso concedido' : 'Acesso negado'}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleToggleApp(appName as keyof AppAccess)}
                              className={clsx(
                                'flex h-10 w-10 items-center justify-center rounded-full transition-all duration-200',
                                hasAccess ? 'bg-zinc-800 text-white' : 'ring-1 ring-zinc-300 text-zinc-400 hover:ring-zinc-400'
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
                <section className="rounded-xl bg-white ring-1 ring-zinc-200/70 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setIsModulesExpanded(!isModulesExpanded)}
                    className="w-full flex items-center justify-between px-4 py-3 hover:bg-zinc-50 transition-all duration-200 focus:outline-none"
                  >
                    <div className="flex items-center gap-3">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                        2. Módulos Financeiros
                      </h3>
                      <span className="inline-flex items-center rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-600">
                        {summary?.japfinanceActive || summary?.jappayActive ? 'Configurado' : 'Não configurado'}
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
                        <p className="text-xs font-medium text-zinc-400">
                          Selecione o módulo para configurar permissões:
                        </p>
                        <div className="grid grid-cols-2 gap-4">
                          <button
                            type="button"
                            onClick={() => setSelectedModule('japfinance')}
                            className={clsx(
                              'flex items-center gap-3 rounded-xl p-4 ring-1 transition-all duration-200',
                              selectedModule === 'japfinance' ? 'ring-zinc-800 bg-zinc-800 text-white' : 'ring-zinc-200/70 hover:ring-zinc-300'
                            )}
                          >
                            <Building2 className="h-5 w-5" />
                            <div className="text-left">
                              <p className="text-sm font-medium">JAPBudget</p>
                              <p className="text-xs opacity-75">Gestão de orçamento</p>
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedModule('jappay')}
                            className={clsx(
                              'flex items-center gap-3 rounded-xl p-4 ring-1 transition-all duration-200',
                              selectedModule === 'jappay' ? 'ring-zinc-800 bg-zinc-800 text-white' : 'ring-zinc-200/70 hover:ring-zinc-300'
                            )}
                          >
                            <Wallet className="h-5 w-5" />
                            <div className="text-left">
                              <p className="text-sm font-medium">JAPPay</p>
                              <p className="text-xs opacity-75">Pagamentos</p>
                            </div>
                          </button>
                        </div>
                        <p className="text-xs text-zinc-400 italic">
                          JAPBudget e JAPPay são módulos independentes dentro do JAPFinance.
                        </p>
                      </div>

                      {/* Permissões do Módulo Selecionado */}
                      {modulePermissions[selectedModule] && (
                        <div className="space-y-4">
                          {/* Validação: Avisar se módulo ativo sem acesso ao app */}
                          {modulePermissions[selectedModule]?.canAccess && 
                           !permissionDetails.apps.japfinance && (
                            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 flex items-start gap-2">
                              <AlertCircle className="h-4 w-4 text-amber-600 mt-0.5" />
                              <div className="flex-1">
                                <p className="text-xs font-medium text-amber-800">
                                  {selectedModule === 'jappay' 
                                    ? 'JAPPay é um módulo do JAPFinance. É necessário ter acesso ao app JAPFinance primeiro.'
                                    : 'Acesso ao módulo ativo, mas acesso ao app JAPFinance está desativado.'
                                  }
                                </p>
                                <button
                                  type="button"
                                  onClick={() => handleToggleApp('japfinance')}
                                  className="text-xs text-amber-700 underline mt-1"
                                >
                                  Ativar acesso ao app JAPFinance
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Permissões Básicas */}
                          <div className="space-y-3">
                            {/* Acesso ao Módulo */}
                            <label
                              className={clsx(
                                'flex items-center justify-between rounded-xl p-4 ring-1 transition-all duration-200 cursor-pointer',
                                modulePermissions[selectedModule]!.canAccess
                                  ? 'ring-zinc-800 bg-zinc-800/5'
                                  : 'ring-zinc-200/70 hover:ring-zinc-300'
                              )}
                            >
                              <div>
                                <p className="text-sm font-medium text-zinc-700">Acesso ao Módulo</p>
                                <p className="text-xs text-zinc-400">Permite acesso ao módulo</p>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  handleToggleModulePermission(selectedModule, 'canAccess')
                                }
                                className={clsx(
                                  'flex h-10 w-10 items-center justify-center rounded-full transition-all duration-200',
                                  modulePermissions[selectedModule]!.canAccess
                                    ? 'bg-zinc-800 text-white'
                                    : 'ring-1 ring-zinc-300 text-zinc-400 hover:ring-zinc-400'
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
                                <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-3">
                                  Permissões por Rota
                                </h4>
                                <p className="text-xs text-zinc-400 mb-4">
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
                                        'flex items-center justify-between rounded-xl p-4 ring-1 transition-all duration-200 mb-3 cursor-pointer',
                                        isEnabled
                                          ? 'ring-zinc-800 bg-zinc-800/5'
                                          : 'ring-zinc-200/70 hover:ring-zinc-300'
                                      )}
                                    >
                                      <div>
                                        <p className="text-sm font-medium text-zinc-700">{label}</p>
                                        <p className="text-xs text-zinc-400">{description}</p>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleToggleModulePermission(selectedModule, key as keyof ModulePermission)
                                        }
                                        className={clsx(
                                          'flex h-10 w-10 items-center justify-center rounded-full transition-all duration-200',
                                          isEnabled
                                            ? 'bg-zinc-800 text-white'
                                            : 'ring-1 ring-zinc-300 text-zinc-400 hover:ring-zinc-400'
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
                                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                                  Departamentos Permitidos
                                </p>
                                <p className="text-xs text-zinc-400 mb-4">
                                  Selecione os departamentos que o usuário pode visualizar. Cada departamento possui um centro de custo associado.
                                </p>
                              </div>
                              {isLoadingDepartments ? (
                                <div className="flex items-center justify-center py-4">
                                  <LoadingSpinner size="sm" color="gray" />
                                </div>
                              ) : departments.length === 0 ? (
                                <p className="text-sm text-zinc-400">Nenhum departamento cadastrado.</p>
                              ) : (
                                <div className="max-h-48 overflow-y-auto space-y-2">
                                  {departments.map((dept) => {
                                    const isSelected =
                                      modulePermissions[selectedModule]!.departmentIds?.includes(dept.id) || false;
                                    return (
                                      <label
                                        key={dept.id}
                                        className={clsx(
                                          'flex items-center gap-3 rounded-xl p-3 ring-1 cursor-pointer transition-all duration-200',
                                          isSelected
                                            ? 'ring-zinc-800 bg-zinc-800/5'
                                            : 'ring-zinc-200/70 hover:ring-zinc-300'
                                        )}
                                      >
                                        <input
                                          type="checkbox"
                                          checked={isSelected}
                                          onChange={() => handleToggleDepartment(selectedModule, dept.id)}
                                          className="rounded border-zinc-300 text-zinc-900 accent-zinc-800 focus:ring-2 focus:ring-zinc-800 focus:ring-offset-0"
                                        />
                                        <div className="flex-1">
                                          <p className="text-sm font-medium text-zinc-700">{dept.name}</p>
                                          {dept.description && (
                                            <p className="text-xs text-zinc-400">{dept.description}</p>
                                          )}
                                        </div>
                                      </label>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          ) : (
                            <>
                              {/* Visualização de Solicitações */}
                              <div className="mb-4">
                                <label
                                  className={clsx(
                                    'flex items-center justify-between rounded-xl p-4 ring-1 transition-all duration-200 cursor-pointer',
                                    modulePermissions[selectedModule]!.canViewAllRequests
                                      ? 'ring-zinc-800 bg-zinc-800/5'
                                      : 'ring-zinc-200/70 hover:ring-zinc-300'
                                  )}
                                >
                                  <div>
                                    <p className="text-sm font-medium text-zinc-700">Ver Todas as Solicitações</p>
                                    <p className="text-xs text-zinc-400">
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
                                      'flex h-10 w-10 items-center justify-center rounded-full transition-all duration-200',
                                      modulePermissions[selectedModule]!.canViewAllRequests
                                        ? 'bg-zinc-800 text-white'
                                        : 'ring-1 ring-zinc-300 text-zinc-400 hover:ring-zinc-400'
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
                                    'flex items-center justify-between rounded-xl p-4 ring-1 transition-all duration-200 cursor-pointer',
                                    modulePermissions[selectedModule]!.canViewAllCostCenters
                                      ? 'ring-zinc-800 bg-zinc-800/5'
                                      : 'ring-zinc-200/70 hover:ring-zinc-300'
                                  )}
                                >
                                  <div>
                                    <p className="text-sm font-medium text-zinc-700">Ver Todos os Centros de Custo</p>
                                    <p className="text-xs text-zinc-400">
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
                                      'flex h-10 w-10 items-center justify-center rounded-full transition-all duration-200',
                                      modulePermissions[selectedModule]!.canViewAllCostCenters
                                        ? 'bg-zinc-800 text-white'
                                        : 'ring-1 ring-zinc-300 text-zinc-400 hover:ring-zinc-400'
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
                                  <div className="mt-4 rounded-xl ring-1 ring-zinc-200/70 p-4">
                                    <p className="text-sm font-medium text-zinc-700 mb-3">
                                      Departamentos Permitidos ({modulePermissions[selectedModule]!.departmentIds?.length || 0})
                                    </p>
                                    {isLoadingDepartments ? (
                                      <div className="flex items-center justify-center py-4">
                                        <LoadingSpinner size="sm" color="gray" />
                                      </div>
                                    ) : departments.length === 0 ? (
                                      <p className="text-sm text-zinc-400">Nenhum departamento cadastrado.</p>
                                    ) : (
                                      <div className="max-h-48 overflow-y-auto space-y-2">
                                        {departments.map((dept) => {
                                          const isSelected =
                                            modulePermissions[selectedModule]!.departmentIds?.includes(dept.id) || false;
                                          return (
                                            <label
                                              key={dept.id}
                                              className={clsx(
                                                'flex items-center gap-3 rounded-xl p-3 ring-1 cursor-pointer transition-all duration-200',
                                                isSelected
                                                  ? 'ring-zinc-800 bg-zinc-800/5'
                                                  : 'ring-zinc-200/70 hover:ring-zinc-300'
                                              )}
                                            >
                                              <input
                                                type="checkbox"
                                                checked={isSelected}
                                                onChange={() => handleToggleDepartment(selectedModule, dept.id)}
                                                className="rounded border-zinc-300 text-zinc-900 accent-zinc-800 focus:ring-2 focus:ring-zinc-800 focus:ring-offset-0"
                                              />
                                              <div className="flex-1">
                                                <p className="text-sm font-medium text-zinc-700">{dept.name}</p>
                                                {dept.description && (
                                                  <p className="text-xs text-zinc-400">{dept.description}</p>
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
                          )}

                          {/* Setores Permitidos para Assinaturas (apenas JAPPay) */}
                          {selectedModule === 'jappay' && modulePermissions.jappay?.canAccessSubscriptions && (
                            <div className="mt-6 space-y-3">
                              <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                                Setores Permitidos para Assinaturas
                              </h4>
                              <p className="text-xs text-zinc-400">
                                Selecione os setores que o usuário pode visualizar nas assinaturas. 
                                Deixe vazio para permitir ver todos os setores.
                              </p>
                              <div className="max-h-64 overflow-y-auto space-y-2 rounded-xl ring-1 ring-zinc-200/70 p-4">
                                {ALLOWED_SECTORS.map((sector) => {
                                  const isSelected = modulePermissions.jappay?.allowedSectors?.includes(sector);
                                  return (
                                    <label
                                      key={sector}
                                      className={clsx(
                                        'flex items-center gap-3 rounded-xl p-3 ring-1 cursor-pointer transition-all duration-200',
                                        isSelected
                                          ? 'ring-zinc-800 bg-zinc-800/5'
                                          : 'ring-zinc-200/70 hover:ring-zinc-300'
                                      )}
                                    >
                                      <input
                                        type="checkbox"
                                        checked={isSelected || false}
                                        onChange={() => handleToggleSector('jappay', sector)}
                                        className="rounded border-zinc-300 text-zinc-900 accent-zinc-800 focus:ring-2 focus:ring-zinc-800 focus:ring-offset-0"
                                      />
                                      <div className="flex-1">
                                        <p className="text-sm font-medium text-zinc-700">{sector}</p>
                                      </div>
                                    </label>
                                  );
                                })}
                              </div>
                              {(!modulePermissions.jappay.allowedSectors || modulePermissions.jappay.allowedSectors.length === 0) && (
                                <p className="mt-2 text-xs text-zinc-400 italic">
                                  Nenhum setor selecionado = pode ver todos os setores
                                </p>
                              )}
                            </div>
                          )}

                          {/* Gestão de Assinaturas – Visibilidade por departamento */}
                          <div className="mt-6 space-y-3">
                            <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                              Gestão de Assinaturas – Visibilidade por departamento
                            </h4>
                            <p className="text-xs text-zinc-400">
                              O usuário sempre vê assinaturas dos departamentos em que é <strong>gestor</strong> ou <strong>membro</strong>.
                              Para ver todas ou outros departamentos, use as opções abaixo.
                            </p>
                            <label className="flex items-center gap-3 rounded-xl ring-1 ring-zinc-200/70 p-3 cursor-pointer hover:ring-zinc-300 transition-all duration-200">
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
                                className="rounded border-zinc-300 text-zinc-900 accent-zinc-800 focus:ring-2 focus:ring-zinc-800 focus:ring-offset-0"
                              />
                              <div>
                                <p className="text-sm font-medium text-zinc-700">Pode ver todas as assinaturas</p>
                                <p className="text-xs text-zinc-400">Ignora filtro por departamento (como admin)</p>
                              </div>
                            </label>
                            {!(modulePermissions.jappay?.canViewAllSubscriptions ?? false) && (
                              <div>
                                <p className="text-xs text-zinc-400 mb-2">
                                  Conceder acesso a departamentos adicionais (além dos que é gestor/membro):
                                </p>
                                <div className="max-h-64 overflow-y-auto space-y-2 rounded-xl ring-1 ring-zinc-200/70 p-4">
                                  {departments.length === 0 ? (
                                    <p className="text-xs text-zinc-400">Nenhum departamento cadastrado.</p>
                                  ) : (
                                    departments.map((dept) => {
                                      const isSelected = modulePermissions.jappay?.allowedDepartmentIds?.includes(dept.id);
                                      return (
                                        <label
                                          key={dept.id}
                                          className={clsx(
                                            'flex items-center gap-3 rounded-xl p-3 ring-1 cursor-pointer transition-all duration-200',
                                            isSelected ? 'ring-zinc-800 bg-zinc-800/5' : 'ring-zinc-200/70 hover:ring-zinc-300'
                                          )}
                                        >
                                          <input
                                            type="checkbox"
                                            checked={isSelected || false}
                                            onChange={() => handleToggleSubscriptionDepartment(dept.id)}
                                            className="rounded border-zinc-300 text-zinc-900 accent-zinc-800 focus:ring-2 focus:ring-zinc-800 focus:ring-offset-0"
                                          />
                                          <div className="flex-1">
                                            <p className="text-sm font-medium text-zinc-700">{dept.name}</p>
                                            {dept.description && (
                                              <p className="text-xs text-zinc-400">{dept.description}</p>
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
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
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
