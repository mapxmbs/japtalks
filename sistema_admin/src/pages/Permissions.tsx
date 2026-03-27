import React, { useEffect, useMemo, useState } from 'react';
import {
  Save,
  Check,
  X,
  ChevronDown,
  ChevronUp,
  Building2,
  Wallet,
  Package,
  AlertCircle,
  Search,
} from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { User } from '../types/user';
import { LoadingSpinner } from '@japhub/shared';
import { API_BASE_URL, buildApiUrl, getAuthHeaders } from '../utils/apiConfig';
import { icons } from '../config/icons';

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
  allowedSectors?: string[];
  allowedDepartmentIds?: string[]; // Departamentos que pode ver nas assinaturas (além de gestor/membro)
}

interface Department {
  id: string;
  name: string;
  description?: string;
}

interface PermissionDetails {
  apps: AppAccess;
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
  
  // Estados de loading
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);
  const [isLoadingPermissions, setIsLoadingPermissions] = useState(false);
  const [isLoadingDepartments, setIsLoadingDepartments] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  // Estados de UI
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedModule, setSelectedModule] = useState<'japfinance' | 'jappay' | 'japreceive'>('japfinance');
  const [isCobrancaProfileExpanded, setIsCobrancaProfileExpanded] = useState(false);
  
  // Estados de seções colapsáveis
  const [isAppsExpanded, setIsAppsExpanded] = useState(true);
  const [isModulesExpanded, setIsModulesExpanded] = useState(true);

  // Carregar usuários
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

  // Carregar departamentos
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

  // Carregar permissões quando usuário selecionado
  useEffect(() => {
    if (!selectedUserId) {
      setPermissionDetails(null);
      setModulePermissions({ japfinance: null, jappay: null });
      return;
    }

    const loadPermissions = async () => {
      try {
        setIsLoadingPermissions(true);
        
        // Carregar permissões de apps e formulários
        const [appsResponse, japfinanceResponse, jappayResponse] = await Promise.all([
          axios.get(`${API_BASE_URL}/permissions/user/${selectedUserId}/details`, {
            headers: getAuthHeaders(),
          }),
          axios.get(`${API_BASE_URL}/module-permissions/user/${selectedUserId}?moduleName=japfinance`, {
            headers: getAuthHeaders(),
          }).catch(() => ({ data: { success: true, data: null } })),
          axios.get(`${API_BASE_URL}/module-permissions/user/${selectedUserId}?moduleName=jappay`, {
            headers: getAuthHeaders(),
          }).catch(() => ({ data: { success: true, data: null } })),
        ]);

        if (appsResponse.data?.success) {
          setPermissionDetails(appsResponse.data.data);
        }

        // Processar permissões de módulos
        // Se for admin e não tiver permissão explícita, usar permissões padrão (todas ativas)
        const currentUser = users.find((u) => u.id === selectedUserId);
        const isAdmin = currentUser?.role === 'admin';
        const defaultJapfinancePerm = {
          id: '',
          userId: selectedUserId,
          moduleName: 'japfinance' as const,
          canAccess: isAdmin,
          canCreateRequests: false, // Será inferido automaticamente
          canViewAllCostCenters: isAdmin,
          canViewAllRequests: false, // Será inferido automaticamente
          canApprove: false, // Será inferido automaticamente
          canExecutePayments: false, // Será inferido automaticamente
          canAccessDashboard: false,
          canAccessCompliance: false,
          canAccessScheduling: false,
          canAccessAccountsPayable: false,
          canAccessAccountsPaid: false,
          canAccessCardExpenses: false,
          canAccessJapReceive: false,
          canAccessJapReceiveAdmin: false,
          canAccessJapReceiveDashboard: false,
          canAccessJapReceiveTitulos: false,
          canAccessJapReceiveRecebiveis: false,
          canAccessJapReceiveConciliacao: false,
          canAccessJapReceiveBaixas: false,
          canAccessJapReceiveSerasa: false,
          canAccessJapReceiveJuridico: false,
          canAccessJapReceiveAuditoria: false,
          departmentIds: [],
        };
        
        const defaultJappayPerm = {
          id: '',
          userId: selectedUserId,
          moduleName: 'jappay' as const,
          canAccess: isAdmin,
          canCreateRequests: false, // Será inferido automaticamente (se tem acesso ao módulo)
          canViewAllCostCenters: isAdmin,
          canViewAllRequests: false, // Será inferido automaticamente (se tem acesso a Compliance/Scheduling/etc)
          canApprove: false, // Será inferido automaticamente (se tem acesso a Compliance)
          canExecutePayments: false, // Será inferido automaticamente (se tem acesso a Scheduling/Accounts Payable/etc)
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
              canAccessJapReceive: japfinanceResponse.data.data.canAccessJapReceive === true,
              canAccessJapReceiveAdmin: japfinanceResponse.data.data.canAccessJapReceiveAdmin === true,
              canAccessJapReceiveDashboard: japfinanceResponse.data.data.canAccessJapReceiveDashboard === true,
              canAccessJapReceiveTitulos: japfinanceResponse.data.data.canAccessJapReceiveTitulos === true,
              canAccessJapReceiveRecebiveis: japfinanceResponse.data.data.canAccessJapReceiveRecebiveis === true,
              canAccessJapReceiveConciliacao: japfinanceResponse.data.data.canAccessJapReceiveConciliacao === true,
              canAccessJapReceiveBaixas: japfinanceResponse.data.data.canAccessJapReceiveBaixas === true,
              canAccessJapReceiveSerasa: japfinanceResponse.data.data.canAccessJapReceiveSerasa === true,
              canAccessJapReceiveJuridico: japfinanceResponse.data.data.canAccessJapReceiveJuridico === true,
              canAccessJapReceiveAuditoria: japfinanceResponse.data.data.canAccessJapReceiveAuditoria === true,
            }
          : defaultJapfinancePerm;

        // Garantir canAccessSubscriptions, canViewAllSubscriptions, allowedSectors e allowedDepartmentIds vindos da API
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
        toast.error(error.response?.data?.message || 'Erro ao carregar permissões');
      } finally {
        setIsLoadingPermissions(false);
      }
    };

    loadPermissions();
  }, [selectedUserId, users]);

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

  useEffect(() => {
    if (selectedModule !== 'japreceive') {
      setIsCobrancaProfileExpanded(false);
    }
  }, [selectedModule]);

  const selectedPermission =
    selectedModule === 'japreceive'
      ? modulePermissions.japfinance
      : modulePermissions[selectedModule];

  const selectedModuleCanAccess = selectedPermission
    ? (selectedModule === 'japreceive'
      ? (selectedPermission.canAccessJapReceive ?? false)
      : selectedPermission.canAccess)
    : false;

  // Calcular resumo
  const summary = useMemo(() => {
    if (!permissionDetails) return null;
    
    const appsCount = Object.values(permissionDetails.apps).filter(Boolean).length;
    const japfinanceActive = modulePermissions.japfinance?.canAccess || false;
    const jappayActive = modulePermissions.jappay?.canAccess || false;
    const japreceiveActive =
      modulePermissions.japfinance?.canAccessJapReceive ||
      modulePermissions.japfinance?.canAccessJapReceiveAdmin ||
      false;
    const japfinanceDepts = modulePermissions.japfinance?.departmentIds?.length || 0;
    const jappayDepts = modulePermissions.jappay?.departmentIds?.length || 0;

    return {
      appsCount,
      japfinanceActive,
      jappayActive,
      japreceiveActive,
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
    module: 'japfinance' | 'jappay' | 'japreceive',
    field: keyof ModulePermission
  ) => {
    const targetModule = module === 'japreceive' ? 'japfinance' : module;
    const current = modulePermissions[targetModule];
    if (!current) return;

    if (field === 'canViewAllCostCenters') {
      setModulePermissions({
        ...modulePermissions,
        [targetModule]: {
          ...current,
          [field]: !current[field],
          departmentIds: !current[field] ? [] : current.departmentIds,
        },
      });
    } else if (module === 'japreceive' && field === 'canAccessJapReceive') {
      const nextValue = !Boolean(current.canAccessJapReceive);
      setModulePermissions({
        ...modulePermissions,
        [targetModule]: {
          ...current,
          canAccessJapReceive: nextValue,
          // Ao desligar cobrança, remove perfil admin para manter consistência.
          canAccessJapReceiveAdmin: nextValue ? Boolean(current.canAccessJapReceiveAdmin) : false,
        },
      });
    } else {
      setModulePermissions({
        ...modulePermissions,
        [targetModule]: {
          ...current,
          [field]: !current[field],
        },
      });
    }
  };

  const handleSetJapReceiveProfile = (profile: 'admin' | 'cobrador') => {
    const current = modulePermissions.japfinance;
    if (!current) return;

    const isAdminProfile = profile === 'admin';
    setModulePermissions({
      ...modulePermissions,
      japfinance: {
        ...current,
        canAccessJapReceive: true,
        canAccessJapReceiveAdmin: isAdminProfile,
      },
    });
  };

  const handleDisableJapReceive = () => {
    const current = modulePermissions.japfinance;
    if (!current) return;
    setModulePermissions({
      ...modulePermissions,
      japfinance: {
        ...current,
        canAccessJapReceive: false,
        canAccessJapReceiveAdmin: false,
      },
    });
  };

  const handleToggleDepartment = (module: 'japfinance' | 'jappay' | 'japreceive', departmentId: string) => {
    const targetModule = module === 'japreceive' ? 'japfinance' : module;
    const current = modulePermissions[targetModule];
    if (!current) return;

    const currentIds = current.departmentIds || [];
    const newIds = currentIds.includes(departmentId)
      ? currentIds.filter((id) => id !== departmentId)
      : [...currentIds, departmentId];

    setModulePermissions({
      ...modulePermissions,
      [targetModule]: {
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

  // Usado na seção "Gestão de Assinaturas – Visibilidade por departamento" (onChange da lista de departamentos)
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- usado em JSX condicional (linha ~1382)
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

      // Salvar permissões de módulos
      const modulePromises = [];
      
      if (modulePermissions.japfinance) {
        // Módulo CENTROS DE CUSTO: apenas canAccess e departmentIds
        modulePromises.push(
          axios.post(
            `${API_BASE_URL}/module-permissions`,
            {
              userId: modulePermissions.japfinance.userId,
              moduleName: 'japfinance',
              canAccess: modulePermissions.japfinance.canAccess,
              departmentIds: modulePermissions.japfinance.departmentIds,
              canAccessJapReceive: modulePermissions.japfinance.canAccessJapReceive ?? false,
              canAccessJapReceiveAdmin: modulePermissions.japfinance.canAccessJapReceiveAdmin ?? false,
              canAccessJapReceiveDashboard: modulePermissions.japfinance.canAccessJapReceiveDashboard ?? false,
              canAccessJapReceiveTitulos: modulePermissions.japfinance.canAccessJapReceiveTitulos ?? false,
              canAccessJapReceiveRecebiveis: modulePermissions.japfinance.canAccessJapReceiveRecebiveis ?? false,
              canAccessJapReceiveConciliacao: modulePermissions.japfinance.canAccessJapReceiveConciliacao ?? false,
              canAccessJapReceiveBaixas: modulePermissions.japfinance.canAccessJapReceiveBaixas ?? false,
              canAccessJapReceiveSerasa: modulePermissions.japfinance.canAccessJapReceiveSerasa ?? false,
              canAccessJapReceiveJuridico: modulePermissions.japfinance.canAccessJapReceiveJuridico ?? false,
              canAccessJapReceiveAuditoria: modulePermissions.japfinance.canAccessJapReceiveAuditoria ?? false,
              // NÃO enviar:
              // - canViewAllRequests (não há solicitações no módulo Centros de Custo)
              // - canViewAllCostCenters (removido, usando apenas departmentIds)
              // - Permissões de rotas (são apenas do JAPPay)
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
              // Controle de visualização de solicitações
              canViewAllRequests: modulePermissions.jappay.canViewAllRequests,
              canViewAllCostCenters: modulePermissions.jappay.canViewAllCostCenters,
              // Permissões por rota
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
    <div className="min-h-full bg-japhub-gray-light overflow-x-hidden">
      <div className="max-w-7xl mx-auto w-full min-w-0">
        {/* Título e ação — ARO 2, visual clean */}
        <section className="mb-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center overflow-hidden bg-japhub-gray-dark/10">
                <img src={icons.aro2} alt="" className="w-6 h-6 object-contain" aria-hidden />
              </div>
              <div>
                <h1 className="text-xl font-bold text-japhub-black">Permissões</h1>
                <p className="text-sm text-japhub-gray-medium mt-0.5">
                  Gerencie acessos e permissões do usuário em um único lugar
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSave}
              disabled={!selectedUserId || !permissionDetails || isSaving}
              className="inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[#202121] focus-visible:ring-offset-2"
              style={{ backgroundColor: '#202121' }}
            >
              {isSaving ? (
                <LoadingSpinner size="sm" color="gray" />
              ) : (
                <Save className="h-4 w-4" strokeWidth={2} />
              )}
              <span>Salvar alterações</span>
            </button>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Lista de Usuários */}
          <div className="rounded-2xl border border-gray-300 bg-white shadow-sm overflow-hidden">
            <div className="border-b border-gray-200 p-3">
              <div className="flex items-center gap-2 mb-2">
                <img src={icons.aro1} alt="" className="w-5 h-5 object-contain text-japhub-gray-dark" aria-hidden />
                <h2 className="text-xs font-semibold uppercase tracking-widest text-japhub-gray-medium">Usuários</h2>
              </div>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-2.5 text-japhub-gray-medium">
                  <Search className="h-4 w-4" strokeWidth={2} />
                </span>
                <input
                  type="text"
                  placeholder="Buscar por nome, e-mail ou departamento"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="input-with-icon-left w-full rounded-xl border border-gray-300 bg-white py-2.5 pr-3 text-sm text-japhub-black placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark focus:ring-offset-0 focus:border-gray-400"
                />
              </div>
            </div>
            <div className="max-h-[520px] overflow-y-auto min-w-0">
              {isLoadingUsers ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <LoadingSpinner size="md" color="gray" />
                  <p className="text-sm font-medium text-japhub-gray-dark mt-2">Carregando</p>
                </div>
              ) : filteredUsers.length === 0 ? (
                <div className="p-6 text-center">
                  <p className="text-sm text-japhub-gray-medium">Nenhum usuário encontrado para o filtro informado.</p>
                </div>
              ) : (
                <ul className="divide-y divide-gray-200 bg-white">
                  {filteredUsers.map((user) => {
                    const isActive = selectedUserId === user.id;
                    return (
                      <li key={user.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedUserId(user.id)}
                          className={`w-full px-4 py-2.5 text-left text-sm transition-colors rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#202121] focus-visible:ring-inset ${isActive ? 'text-white' : 'hover:bg-gray-100'}`}
                          style={isActive ? { backgroundColor: '#202121' } : undefined}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <p className={`font-medium truncate ${isActive ? 'text-white' : 'text-japhub-black'}`}>
                                {user.name}
                              </p>
                              <p className={`text-xs truncate ${isActive ? 'text-white/80' : 'text-japhub-gray-medium'}`}>
                                {user.email}
                              </p>
                            </div>
                            <span
                              className={`flex-shrink-0 inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                                user.isActive
                                  ? isActive
                                    ? 'bg-white/20 text-white'
                                    : 'bg-success-100 text-success-800'
                                  : isActive
                                    ? 'bg-white/20 text-white'
                                    : 'bg-error-100 text-error-800'
                              }`}
                            >
                              {user.isActive ? 'Ativo' : 'Inativo'}
                            </span>
                          </div>
                          {user.department && (
                            <p className={`mt-1 text-xs truncate ${isActive ? 'text-white/70' : 'text-japhub-gray-medium'}`}>
                              {user.department}
                            </p>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>

          {/* Área de Configuração */}
          <div className="lg:col-span-2 rounded-2xl border border-gray-300 bg-white shadow-sm p-5 min-w-0 overflow-hidden">
            {!selectedUserId ? (
              <div className="flex h-full min-h-[360px] flex-col items-center justify-center text-center">
                <div className="rounded-xl bg-gray-50 p-4 mb-3 border border-gray-200">
                  <img src={icons.aro2} alt="" className="w-12 h-12 mx-auto object-contain" aria-hidden />
                </div>
                <p className="text-sm text-japhub-gray-medium">Selecione um usuário para visualizar e editar suas permissões.</p>
              </div>
            ) : isLoadingPermissions ? (
              <div className="flex flex-col items-center justify-center min-h-[360px]">
                <LoadingSpinner size="md" color="gray" />
                <p className="text-sm font-medium text-japhub-gray-dark mt-2">Carregando permissões</p>
              </div>
            ) : !permissionDetails ? (
              <div className="flex h-full min-h-[360px] flex-col items-center justify-center text-center">
                <div className="rounded-xl bg-error-50 p-4 mb-3">
                  <AlertCircle className="h-8 w-8 text-error-600" strokeWidth={2} />
                </div>
                <p className="text-sm font-medium text-japhub-gray-medium">Erro ao carregar permissões.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Resumo Rápido */}
                {summary && selectedUser && permissionDetails && (
                  <div className="rounded-2xl border border-gray-300 bg-gray-50 p-4">
                    <div>
                    <div className="flex items-center justify-between gap-3 mb-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-japhub-black truncate">{selectedUser.name}</p>
                        <p className="text-xs text-japhub-gray-medium truncate">{selectedUser.email}</p>
                      </div>
                      <span className={`flex-shrink-0 inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${selectedUser.role === 'admin' ? 'text-white' : 'bg-success-100 text-success-800'}`} style={selectedUser.role === 'admin' ? { backgroundColor: '#202121' } : undefined}>
                        {selectedUser.role === 'admin' ? 'Administrador' : 'Usuário'}
                      </span>
                    </div>
                    {selectedUser.role === 'admin' && (
                      <p className="text-xs text-amber-700 bg-amber-50 rounded-xl px-2.5 py-1.5 mt-2">
                        Usuários administradores têm acesso total; alterações aqui não afetam o que eles veem no app. Para testar permissões, use um usuário não-admin.
                      </p>
                    )}
                    <div className="relative z-10 space-y-3 mt-3">
                      <div>
                        <p className="text-xs font-semibold text-japhub-gray-dark uppercase tracking-wide mb-2">
                          Aplicativos com Acesso ({summary.appsCount}/{Object.keys(permissionDetails?.apps || {}).length})
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {Object.entries(permissionDetails.apps).map(([appName, hasAccess]) => (
                            hasAccess && (
                              <span
                                key={appName}
                                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium text-white"
                              style={{ backgroundColor: '#202121' }}
                              >
                                <Check className="h-3 w-3" strokeWidth={2} />
                                {getAppName(appName)}
                              </span>
                            )
                          ))}
                          {summary.appsCount === 0 && (
                            <span className="text-xs text-japhub-gray-medium italic">Nenhum aplicativo configurado</span>
                          )}
                        </div>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-japhub-gray-dark uppercase tracking-wide mb-2">Módulos do JAPFinance</p>
                        <div className="grid grid-cols-3 gap-2">
                          <div className={`rounded-xl border p-3 ${summary.japfinanceActive ? 'border-success-500 bg-success-50' : 'border-gray-200 bg-white'}`}>
                            <div className="flex items-center justify-between mb-1">
                              <p className="text-xs font-medium text-japhub-black">JAPBudget</p>
                              {summary.japfinanceActive ? <Check className="h-3.5 w-3.5 text-success-600" strokeWidth={2} /> : <X className="h-3.5 w-3.5 text-japhub-gray-medium" strokeWidth={2} />}
                            </div>
                            {summary.japfinanceActive && modulePermissions.japfinance && (
                              <p className="text-xs text-japhub-gray-medium">
                                {modulePermissions.japfinance.canViewAllCostCenters ? 'Acesso total' : `${modulePermissions.japfinance.departmentIds?.length || 0} departamento(s)`}
                              </p>
                            )}
                          </div>
                          <div className={`rounded-xl border p-3 ${summary.jappayActive ? 'border-success-500 bg-success-50' : 'border-gray-200 bg-white'}`}>
                            <div className="flex items-center justify-between mb-1">
                              <p className="text-xs font-medium text-japhub-black">JAPPay</p>
                              {summary.jappayActive ? <Check className="h-3.5 w-3.5 text-success-600" strokeWidth={2} /> : <X className="h-3.5 w-3.5 text-japhub-gray-medium" strokeWidth={2} />}
                            </div>
                            {summary.jappayActive && modulePermissions.jappay && (
                              <div className="flex flex-wrap gap-1 mt-1">
                                {modulePermissions.jappay.canCreateRequests && <span className="text-xs text-japhub-gray-medium">Criar</span>}
                                {modulePermissions.jappay.canApprove && <span className="text-xs text-japhub-gray-medium">Aprovar</span>}
                                {modulePermissions.jappay.canExecutePayments && <span className="text-xs text-japhub-gray-medium">Executar</span>}
                              </div>
                            )}
                          </div>
                          <div className={`rounded-xl border p-3 ${summary.japreceiveActive ? 'border-success-500 bg-success-50' : 'border-gray-200 bg-white'}`}>
                            <div className="flex items-center justify-between mb-1">
                              <p className="text-xs font-medium text-japhub-black">JAPReceive</p>
                              {summary.japreceiveActive ? <Check className="h-3.5 w-3.5 text-success-600" strokeWidth={2} /> : <X className="h-3.5 w-3.5 text-japhub-gray-medium" strokeWidth={2} />}
                            </div>
                            {summary.japreceiveActive && modulePermissions.japfinance && (
                              <div className="flex flex-wrap gap-1 mt-1">
                                {modulePermissions.japfinance.canAccessJapReceiveAdmin && <span className="text-xs text-japhub-gray-medium">Admin</span>}
                                {modulePermissions.japfinance.canAccessJapReceiveTitulos && <span className="text-xs text-japhub-gray-medium">Títulos</span>}
                                {modulePermissions.japfinance.canAccessJapReceiveDashboard && <span className="text-xs text-japhub-gray-medium">Dashboard</span>}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-japhub-gray-dark uppercase tracking-wide mb-2">Formulários do JAPForm Interno</p>
                        <div className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm">
                          <p className="text-sm font-bold text-japhub-black">{summary.formsCount} formulário(s) com acesso</p>
                          {summary.formsCount > 0 && (
                            <p className="text-xs text-japhub-gray-medium mt-1">
                              {permissionDetails.apps.dashboard ? 'Acesso ao JAPForm Interno ativo' : 'Acesso ao JAPForm Interno necessário'}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                    </div>
                  </div>
                )}

                {/* 1. Acesso aos Aplicativos */}
                <section className="rounded-2xl border border-gray-300 overflow-hidden bg-white">
                  <button
                    type="button"
                    onClick={() => setIsAppsExpanded(!isAppsExpanded)}
                    className="w-full flex items-center justify-between p-3 bg-gray-100 hover:bg-gray-200 border-b border-gray-200 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-inset"
                  >
                    <div className="flex items-center gap-3">
                      <h3 className="text-xs font-semibold text-japhub-gray-dark uppercase tracking-wide">
                        1. Acesso aos Aplicativos
                      </h3>
                      <span className="inline-flex items-center rounded-full bg-japhub-gray-dark/10 px-2.5 py-0.5 text-xs font-medium text-japhub-gray-dark">
                        {summary?.appsCount || 0}/{Object.keys(permissionDetails?.apps || {}).length}
                      </span>
                    </div>
                    {isAppsExpanded ? <ChevronUp className="h-4 w-4 text-japhub-gray-medium" strokeWidth={2} /> : <ChevronDown className="h-4 w-4 text-japhub-gray-medium" strokeWidth={2} />}
                  </button>
                  
                  {isAppsExpanded && (
                    <div className="p-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {Object.entries(permissionDetails.apps).map(([appName, hasAccess]) => (
                          <label
                            key={appName}
                            className={`flex items-center justify-between rounded-xl border p-4 transition-colors ${hasAccess ? '' : 'border-gray-200 hover:border-gray-300'}`}
                            style={hasAccess ? { borderColor: '#202121', backgroundColor: 'rgba(32,33,33,0.05)' } : undefined}
                          >
                            <div>
                              <p className="text-sm font-medium text-japhub-black">
                                {getAppName(appName)}
                              </p>
                              <p className="text-xs text-japhub-gray-medium">
                                {hasAccess ? 'Acesso concedido' : 'Acesso negado'}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleToggleApp(appName as keyof AppAccess)}
                              className={`flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${hasAccess ? 'border-[#202121] text-white' : 'border-gray-300 text-japhub-gray-medium hover:border-japhub-gray-dark/50'}`}
                              style={hasAccess ? { backgroundColor: '#202121' } : undefined}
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
                <section className="rounded-2xl border border-gray-300 overflow-hidden bg-white">
                  <button
                    type="button"
                    onClick={() => setIsModulesExpanded(!isModulesExpanded)}
                    className="w-full flex items-center justify-between p-3 bg-gray-100 hover:bg-gray-200 border-b border-gray-200 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-inset"
                  >
                    <div className="flex items-center gap-3">
                      <h3 className="text-xs font-semibold text-japhub-gray-dark uppercase tracking-wide">
                        2. Módulos Financeiros
                      </h3>
                      <span className="inline-flex items-center rounded-full bg-japhub-gray-dark/10 px-2.5 py-0.5 text-xs font-medium text-japhub-gray-dark">
                        {summary?.japfinanceActive || summary?.jappayActive || summary?.japreceiveActive ? 'Configurado' : 'Não configurado'}
                      </span>
                    </div>
                    {isModulesExpanded ? (
                      <ChevronUp className="h-4 w-4 text-japhub-gray-medium" strokeWidth={2} />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-japhub-gray-medium" strokeWidth={2} />
                    )}
                  </button>

                  {isModulesExpanded && (
                    <div className="p-4 space-y-6">
                      {/* Seletor de Módulo */}
                      <div className="space-y-3">
                        <p className="text-xs font-medium text-japhub-gray-medium">
                          Selecione o módulo para configurar permissões:
                        </p>
                        <div className="grid grid-cols-3 gap-4">
                          <button
                            type="button"
                            onClick={() => setSelectedModule('japfinance')}
                            className={`flex items-center gap-3 rounded-xl border p-4 transition-colors ${selectedModule === 'japfinance' ? 'border-[#202121] text-white' : 'border-gray-200 hover:border-japhub-gray-dark/30'}`}
                            style={selectedModule === 'japfinance' ? { backgroundColor: '#202121' } : undefined}
                          >
                            <Building2 className="h-5 w-5" />
                            <div className="text-left">
                              <p className="font-medium">JAPBudget</p>
                              <p className="text-xs opacity-75">Gestão de orçamento</p>
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedModule('jappay')}
                            className={`flex items-center gap-3 rounded-xl border p-4 transition-colors ${selectedModule === 'jappay' ? 'border-[#202121] text-white' : 'border-gray-200 hover:border-japhub-gray-dark/30'}`}
                            style={selectedModule === 'jappay' ? { backgroundColor: '#202121' } : undefined}
                          >
                            <Wallet className="h-5 w-5" />
                            <div className="text-left">
                              <p className="font-medium">JAPPay</p>
                              <p className="text-xs opacity-75">Pagamentos</p>
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedModule('japreceive')}
                            className={`flex items-center gap-3 rounded-xl border p-4 transition-colors ${selectedModule === 'japreceive' ? 'border-[#202121] text-white' : 'border-gray-200 hover:border-japhub-gray-dark/30'}`}
                            style={selectedModule === 'japreceive' ? { backgroundColor: '#202121' } : undefined}
                          >
                            <Package className="h-5 w-5" />
                            <div className="text-left">
                              <p className="font-medium">JAPReceive</p>
                              <p className="text-xs opacity-75">Cobrança e recebíveis</p>
                            </div>
                          </button>
                        </div>
                        <p className="text-xs text-japhub-gray-medium italic">
                          💡 JAPBudget, JAPPay e JAPReceive são módulos independentes dentro do JAPFinance.
                        </p>
                      </div>

                      {/* Permissões do Módulo Selecionado */}
                      {selectedPermission && (
                        <div className="space-y-4">
                          {/* Validação: Avisar se módulo ativo sem acesso ao app */}
                          {selectedModuleCanAccess &&
                           !permissionDetails.apps.japfinance && (
                            <div className="rounded-xl border border-yellow-200 bg-yellow-50 p-3 flex items-start gap-2">
                              <AlertCircle className="h-4 w-4 text-yellow-600 mt-0.5" />
                              <div className="flex-1">
                                <p className="text-xs font-medium text-yellow-800">
                                  {selectedModule === 'jappay'
                                    ? 'JAPPay é um módulo do JAPFinance. É necessário ter acesso ao app JAPFinance primeiro.'
                                    : selectedModule === 'japreceive'
                                    ? 'JAPReceive é um módulo do JAPFinance. É necessário ter acesso ao app JAPFinance primeiro.'
                                    : 'Acesso ao módulo ativo, mas acesso ao app JAPFinance está desativado.'
                                  }
                                </p>
                                <button
                                  type="button"
                                  onClick={() => handleToggleApp('japfinance')}
                                  className="text-xs text-yellow-700 underline mt-1"
                                >
                                  Ativar acesso ao app JAPFinance
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Permissões Básicas */}
                          <div className="space-y-3">
                            {/* Acesso ao Módulo - sempre presente para ambos */}
                            <label
                              className={`flex items-center justify-between rounded-xl border p-4 transition-colors ${
                                selectedPermission.canAccess
                                  ? 'border-japhub-gray-dark bg-japhub-gray-dark/5'
                                  : 'border-gray-200 hover:border-japhub-gray-dark/30'
                              }`}
                            >
                              <div>
                                <p className="text-sm font-medium text-japhub-black">Acesso ao Módulo</p>
                                <p className="text-xs text-japhub-gray-medium">Permite acesso ao módulo</p>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  handleToggleModulePermission(
                                    selectedModule === 'japreceive' ? 'japfinance' : selectedModule,
                                    selectedModule === 'japreceive' ? 'canAccessJapReceive' : 'canAccess'
                                  )
                                }
                                className={`flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${
                                  selectedModuleCanAccess
                                    ? 'border-[#202121] text-white'
                                    : 'border-gray-300 text-japhub-gray-medium hover:border-japhub-gray-dark/50'
                                }`}
                              >
                                {selectedModuleCanAccess ? (
                                  <Check className="h-4 w-4" />
                                ) : (
                                  <X className="h-4 w-4" />
                                )}
                              </button>
                            </label>

                            {/* Permissões específicas do JAPPay (Pagamentos) */}
                            {selectedModule === 'jappay' && (
                              <div>
                                <h4 className="text-xs font-semibold text-japhub-gray-dark uppercase tracking-wide mb-3">
                                  Permissões por Rota
                                </h4>
                                <p className="text-xs text-japhub-gray-medium mb-4">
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
                                  const permission = selectedPermission;
                                  const isEnabled = permission[key as keyof ModulePermission] as boolean;

                                  return (
                                    <label
                                      key={key}
                                      className={`flex items-center justify-between rounded-xl border p-4 transition-colors mb-3 ${
                                        isEnabled
                                          ? 'border-japhub-gray-dark bg-japhub-gray-dark/5'
                                          : 'border-gray-200 hover:border-japhub-gray-dark/30'
                                      }`}
                                    >
                                      <div>
                                        <p className="text-sm font-medium text-japhub-black">{label}</p>
                                        <p className="text-xs text-japhub-gray-medium">{description}</p>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleToggleModulePermission(selectedModule, key as keyof ModulePermission)
                                        }
                                        className={`flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${isEnabled ? 'border-[#202121] text-white' : 'border-gray-300 text-japhub-gray-medium hover:border-japhub-gray-dark/50'}`}
                                        style={isEnabled ? { backgroundColor: '#202121' } : undefined}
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
                          {selectedModule === 'japfinance' && (
                            <div>
                              <div className="mb-3">
                                <p className="text-xs font-semibold text-japhub-gray-dark uppercase tracking-wide mb-2">
                                  Departamentos Permitidos
                                </p>
                                <p className="text-xs text-japhub-gray-medium mb-4">
                                  Selecione os departamentos que o usuário pode visualizar. Cada departamento possui um centro de custo associado.
                                </p>
                              </div>
                              {isLoadingDepartments ? (
                                <div className="flex items-center justify-center py-4">
                                  <LoadingSpinner size="sm" color="gray" />
                                </div>
                              ) : departments.length === 0 ? (
                                <p className="text-sm text-japhub-gray-medium">Nenhum departamento cadastrado.</p>
                              ) : (
                                <div className="max-h-48 overflow-y-auto space-y-2">
                                  {departments.map((dept) => {
                                    const isSelected =
                                      selectedPermission.departmentIds?.includes(dept.id) || false;
                                    return (
                                      <label
                                        key={dept.id}
                                        className={`flex items-center gap-3 rounded-xl border p-3 cursor-pointer transition-colors ${
                                          isSelected
                                            ? 'border-japhub-gray-dark bg-japhub-gray-dark/5'
                                            : 'border-gray-200 hover:border-japhub-gray-dark/30'
                                        }`}
                                      >
                                        <input
                                          type="checkbox"
                                          checked={isSelected}
                                          onChange={() => handleToggleDepartment(selectedModule, dept.id)}
                                          className="rounded-lg border-gray-300 text-japhub-black accent-[#202121] focus:ring-2 focus:ring-japhub-gray-dark focus:ring-offset-0"
                                        />
                                        <div className="flex-1">
                                          <p className="text-sm font-medium text-japhub-black">{dept.name}</p>
                                          {dept.description && (
                                            <p className="text-xs text-japhub-gray-medium">{dept.description}</p>
                                          )}
                                        </div>
                                      </label>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          )}

                          {selectedModule === 'jappay' && (
                            <>
                              {/* Visualização de Solicitações */}
                              <div className="mb-4">
                                <label
                                  className={`flex items-center justify-between rounded-xl border p-4 transition-colors ${
                                    selectedPermission.canViewAllRequests
                                      ? 'border-japhub-gray-dark bg-japhub-gray-dark/5'
                                      : 'border-gray-200 hover:border-japhub-gray-dark/30'
                                  }`}
                                >
                                  <div>
                                    <p className="text-sm font-medium text-japhub-black">Ver Todas as Solicitações</p>
                                    <p className="text-xs text-japhub-gray-medium">
                                      {(() => {
                                        const canViewAllRequests = selectedPermission.canViewAllRequests;
                                        const canViewAllCostCenters = selectedPermission.canViewAllCostCenters;
                                        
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
                                    className={`flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${selectedPermission.canViewAllRequests ? 'border-[#202121] text-white' : 'border-gray-300 text-japhub-gray-medium hover:border-japhub-gray-dark/50'}`}
                                    style={selectedPermission.canViewAllRequests ? { backgroundColor: '#202121' } : undefined}
                                  >
                                    {selectedPermission.canViewAllRequests ? (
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
                                  className={`flex items-center justify-between rounded-xl border p-4 transition-colors ${
                                    selectedPermission.canViewAllCostCenters
                                      ? 'border-japhub-gray-dark bg-japhub-gray-dark/5'
                                      : 'border-gray-200 hover:border-japhub-gray-dark/30'
                                  }`}
                                >
                                  <div>
                                    <p className="text-sm font-medium text-japhub-black">Ver Todos os Centros de Custo</p>
                                    <p className="text-xs text-japhub-gray-medium">
                                      {selectedPermission.canViewAllCostCenters
                                        ? 'Pode visualizar todos os departamentos e centros de custo'
                                        : 'Apenas departamentos específicos'}
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleToggleModulePermission(selectedModule, 'canViewAllCostCenters')
                                    }
                                    className={`flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${selectedPermission.canViewAllCostCenters ? 'border-[#202121] text-white' : 'border-gray-300 text-japhub-gray-medium hover:border-japhub-gray-dark/50'}`}
                                    style={selectedPermission.canViewAllCostCenters ? { backgroundColor: '#202121' } : undefined}
                                  >
                                    {selectedPermission.canViewAllCostCenters ? (
                                      <Check className="h-4 w-4" />
                                    ) : (
                                      <X className="h-4 w-4" />
                                    )}
                                  </button>
                                </label>

                                {/* Seleção de Departamentos */}
                                {!selectedPermission.canViewAllCostCenters && (
                                  <div className="mt-4 rounded-xl border border-gray-200 p-4">
                                    <p className="text-sm font-medium text-japhub-black mb-3">
                                      Departamentos Permitidos ({selectedPermission.departmentIds?.length || 0})
                                    </p>
                                    {isLoadingDepartments ? (
                                      <div className="flex items-center justify-center py-4">
                                        <LoadingSpinner size="sm" color="gray" />
                                      </div>
                                    ) : departments.length === 0 ? (
                                      <p className="text-sm text-japhub-gray-medium">Nenhum departamento cadastrado.</p>
                                    ) : (
                                      <div className="max-h-48 overflow-y-auto space-y-2">
                                        {departments.map((dept) => {
                                          const isSelected =
                                            selectedPermission.departmentIds?.includes(dept.id) || false;
                                          return (
                                            <label
                                              key={dept.id}
                                              className={`flex items-center gap-3 rounded-xl border p-3 cursor-pointer transition-colors ${
                                                isSelected
                                                  ? 'border-japhub-gray-dark bg-japhub-gray-dark/5'
                                                  : 'border-gray-200 hover:border-japhub-gray-dark/30'
                                              }`}
                                            >
                                              <input
                                                type="checkbox"
                                                checked={isSelected}
                                                onChange={() => handleToggleDepartment(selectedModule, dept.id)}
                                                className="rounded-lg border-gray-300 text-japhub-black accent-[#202121] focus:ring-2 focus:ring-japhub-gray-dark focus:ring-offset-0"
                                              />
                                              <div className="flex-1">
                                                <p className="text-sm font-medium text-japhub-black">{dept.name}</p>
                                                {dept.description && (
                                                  <p className="text-xs text-japhub-gray-medium">{dept.description}</p>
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

                          {selectedModule === 'japreceive' && (
                            <div>
                              <h4 className="text-xs font-semibold text-japhub-gray-dark uppercase tracking-wide mb-3">
                                Permissões por Rota
                              </h4>
                              <p className="text-xs text-japhub-gray-medium mb-4">
                                Controle de acesso específico para cada página do módulo JAPReceive.
                              </p>
                              {[
                                { key: 'canAccessJapReceiveDashboard', label: 'Dashboard', description: 'Primeira tela após liberar acesso ao módulo' },
                                { key: 'canAccessJapReceiveTitulos', label: 'Títulos', description: 'Acesso à listagem e gestão de títulos' },
                                { key: 'canAccessJapReceiveRecebiveis', label: 'Recebíveis', description: 'Acesso à área de recebíveis' },
                                { key: 'canAccessJapReceiveConciliacao', label: 'Conciliação', description: 'Acesso à conciliação de títulos' },
                                { key: 'canAccessJapReceiveBaixas', label: 'Baixas', description: 'Acesso à gestão de baixas' },
                                { key: 'canAccessJapReceive', label: 'Cobrança (Escolha de perfil)', description: 'Área de cobrança com perfil Administrador ou Usuário/Cobrador' },
                                { key: 'canAccessJapReceiveSerasa', label: 'Serasa', description: 'Acesso às integrações/consultas Serasa' },
                                { key: 'canAccessJapReceiveJuridico', label: 'Jurídico', description: 'Acesso à área jurídica' },
                                { key: 'canAccessJapReceiveAuditoria', label: 'Auditoria', description: 'Acesso à trilha de auditoria' },
                              ].map(({ key, label, description }) => {
                                const isEnabled = selectedPermission[key as keyof ModulePermission] as boolean;
                                if (key === 'canAccessJapReceive') {
                                  const isAdminProfile = selectedPermission.canAccessJapReceive && selectedPermission.canAccessJapReceiveAdmin;
                                  const isCobradorProfile = selectedPermission.canAccessJapReceive && !selectedPermission.canAccessJapReceiveAdmin;
                                  return (
                                    <div
                                      key={key}
                                      className={`rounded-xl border p-4 mb-3 ${
                                        isEnabled
                                          ? 'border-japhub-gray-dark bg-japhub-gray-dark/5'
                                          : 'border-gray-200'
                                      }`}
                                    >
                                      <button
                                        type="button"
                                        onClick={() => setIsCobrancaProfileExpanded((prev) => !prev)}
                                        className="w-full flex items-start justify-between gap-4 text-left"
                                      >
                                        <div>
                                          <p className="text-sm font-medium text-japhub-black">{label}</p>
                                          <p className="text-xs text-japhub-gray-medium">{description}</p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                          {isEnabled ? (
                                            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#202121] bg-[#202121] text-white">
                                              <Check className="h-4 w-4" strokeWidth={2} />
                                            </span>
                                          ) : (
                                            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-gray-300 text-japhub-gray-medium">
                                              <X className="h-4 w-4" strokeWidth={2} />
                                            </span>
                                          )}
                                        </div>
                                      </button>

                                      {isCobrancaProfileExpanded && (
                                        <div className="mt-4 pt-4 border-t border-gray-200">
                                          <p className="text-xs text-japhub-gray-medium mb-3">
                                            Escolha o perfil ao acessar Cobrança:
                                          </p>
                                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                            <button
                                              type="button"
                                              onClick={() => handleSetJapReceiveProfile('admin')}
                                              className={`text-left rounded-xl border p-3 transition-colors ${
                                                isAdminProfile
                                                  ? 'border-[#202121] bg-japhub-gray-dark/5'
                                                  : 'border-gray-200 hover:border-japhub-gray-dark/30'
                                              }`}
                                            >
                                              <p className="text-sm font-medium text-japhub-black">Administrador</p>
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => handleSetJapReceiveProfile('cobrador')}
                                              className={`text-left rounded-xl border p-3 transition-colors ${
                                                isCobradorProfile
                                                  ? 'border-[#202121] bg-japhub-gray-dark/5'
                                                  : 'border-gray-200 hover:border-japhub-gray-dark/30'
                                              }`}
                                            >
                                              <p className="text-sm font-medium text-japhub-black">Usuário / Cobrador</p>
                                            </button>
                                          </div>
                                          <button
                                            type="button"
                                            onClick={handleDisableJapReceive}
                                            className="mt-3 text-xs text-japhub-gray-medium underline"
                                          >
                                            Remover acesso de Cobrança (perfil)
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  );
                                }
                                return (
                                  <label
                                    key={key}
                                    className={`flex items-center justify-between rounded-xl border p-4 transition-colors mb-3 ${
                                      isEnabled
                                        ? 'border-japhub-gray-dark bg-japhub-gray-dark/5'
                                        : 'border-gray-200 hover:border-japhub-gray-dark/30'
                                    }`}
                                  >
                                    <div>
                                      <p className="text-sm font-medium text-japhub-black">{label}</p>
                                      <p className="text-xs text-japhub-gray-medium">{description}</p>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleToggleModulePermission('japfinance', key as keyof ModulePermission)
                                      }
                                      className={`flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${isEnabled ? 'border-[#202121] text-white' : 'border-gray-300 text-japhub-gray-medium hover:border-japhub-gray-dark/50'}`}
                                      style={isEnabled ? { backgroundColor: '#202121' } : undefined}
                                    >
                                      {isEnabled ? <Check className="h-4 w-4" strokeWidth={2} /> : <X className="h-4 w-4" strokeWidth={2} />}
                                    </button>
                                  </label>
                                );
                              })}
                            </div>
                          )}

                          {/* Setores Permitidos para Assinaturas (apenas JAPPay) */}
                          {selectedModule === 'jappay' && modulePermissions.jappay?.canAccessSubscriptions && (
                            <div className="mt-6 space-y-3">
                              <h4 className="text-xs font-semibold text-japhub-gray-dark uppercase tracking-wide">
                                Setores Permitidos para Assinaturas
                              </h4>
                              <p className="text-xs text-japhub-gray-medium">
                                Selecione os setores que o usuário pode visualizar nas assinaturas. 
                                Deixe vazio para permitir ver todos os setores.
                              </p>
                              <div className="max-h-64 overflow-y-auto space-y-2 rounded-xl border border-gray-200 p-4">
                                {ALLOWED_SECTORS.map((sector) => {
                                  const isSelected = modulePermissions.jappay?.allowedSectors?.includes(sector);
                                  return (
                                    <label
                                      key={sector}
                                      className={`flex items-center gap-3 rounded-xl border p-3 cursor-pointer transition-colors ${
                                        isSelected
                                          ? 'border-japhub-gray-dark bg-japhub-gray-dark/5'
                                          : 'border-gray-200 hover:border-japhub-gray-dark/30'
                                      }`}
                                    >
                                      <input
                                        type="checkbox"
                                        checked={isSelected || false}
                                        onChange={() => handleToggleSector('jappay', sector)}
                                        className="rounded-lg border-gray-300 text-japhub-black accent-[#202121] focus:ring-2 focus:ring-japhub-gray-dark focus:ring-offset-0"
                                      />
                                      <div className="flex-1">
                                        <p className="text-sm font-medium text-japhub-black">{sector}</p>
                                      </div>
                                    </label>
                                  );
                                })}
                              </div>
                              {(!modulePermissions.jappay.allowedSectors || modulePermissions.jappay.allowedSectors.length === 0) && (
                                <p className="mt-2 text-xs text-japhub-gray-medium italic">
                                  Nenhum setor selecionado = pode ver todos os setores
                                </p>
                              )}
                            </div>
                          )}

                          {/* Gestão de Assinaturas – Visibilidade por departamento (apenas JAPPay) */}
                          {selectedModule === 'jappay' && (
                            <div className="mt-6 space-y-3">
                              <h4 className="text-xs font-semibold text-japhub-gray-dark uppercase tracking-wide">
                                Gestão de Assinaturas – Visibilidade por departamento
                              </h4>
                              <p className="text-xs text-japhub-gray-medium">
                                O usuário sempre vê assinaturas dos departamentos em que é <strong>gestor</strong> ou <strong>membro</strong>.
                                Para ver todas ou outros departamentos, use as opções abaixo.
                              </p>
                              <label className="flex items-center gap-3 rounded-xl border border-gray-200 p-3 cursor-pointer hover:border-japhub-gray-dark/30">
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
                                  className="rounded-lg border-gray-300 text-japhub-black accent-[#202121] focus:ring-2 focus:ring-japhub-gray-dark focus:ring-offset-0"
                                />
                                <div>
                                  <p className="text-sm font-medium text-japhub-black">Pode ver todas as assinaturas</p>
                                  <p className="text-xs text-japhub-gray-medium">Ignora filtro por departamento (como admin)</p>
                                </div>
                              </label>
                              {!(modulePermissions.jappay?.canViewAllSubscriptions ?? false) && (
                                <div>
                                  <p className="text-xs text-japhub-gray-medium mb-2">
                                    Conceder acesso a departamentos adicionais (além dos que é gestor/membro):
                                  </p>
                                  <div className="max-h-64 overflow-y-auto space-y-2 rounded-xl border border-gray-200 p-4">
                                    {departments.length === 0 ? (
                                      <p className="text-xs text-japhub-gray-medium">Nenhum departamento cadastrado.</p>
                                    ) : (
                                      departments.map((dept) => {
                                        const isSelected = modulePermissions.jappay?.allowedDepartmentIds?.includes(dept.id);
                                        return (
                                          <label
                                            key={dept.id}
                                            className={`flex items-center gap-3 rounded-xl border p-3 cursor-pointer transition-colors ${
                                              isSelected ? 'border-japhub-gray-dark bg-japhub-gray-dark/5' : 'border-gray-200 hover:border-japhub-gray-dark/30'
                                            }`}
                                          >
                                            <input
                                              type="checkbox"
                                              checked={isSelected || false}
                                              onChange={() => handleToggleSubscriptionDepartment(dept.id)}
                                              className="rounded-lg border-gray-300 text-japhub-black accent-[#202121] focus:ring-2 focus:ring-japhub-gray-dark focus:ring-offset-0"
                                            />
                                            <div className="flex-1">
                                              <p className="text-sm font-medium text-japhub-black">{dept.name}</p>
                                              {dept.description && (
                                                <p className="text-xs text-japhub-gray-medium">{dept.description}</p>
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
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </section>

              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Permissions;
