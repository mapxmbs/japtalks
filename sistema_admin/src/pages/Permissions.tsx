import React, { useEffect, useMemo, useState } from 'react';
import { 
  Shield, 
  Lock, 
  Save, 
  Users as UsersIcon, 
  Check, 
  X, 
  ChevronDown, 
  ChevronUp,
  Building2,
  Wallet,
  Package,
  FileText,
  Search,
  AlertCircle
} from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { User } from '../types/user';
import { LoadingSpinner } from '@japhub/shared';
import { API_BASE_URL, buildApiUrl, getAuthHeaders } from '../utils/apiConfig';

interface AppAccess {
  frontend: boolean;
  dashboard: boolean;
  submission: boolean;
  japfinance: boolean;
}

interface FormPermission {
  formId: string;
  canView: boolean;
}

interface Form {
  id: string;
  title: string;
  description?: string;
  isPublished: boolean;
  isActive: boolean;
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
  allowedDepartmentIds?: string[]; // Departamentos que pode ver nas assinaturas (além de gestor/membro)
}

interface Department {
  id: string;
  name: string;
  description?: string;
}

interface PermissionDetails {
  apps: AppAccess;
  formPermissions: FormPermission[];
}

export const Permissions: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [permissionDetails, setPermissionDetails] = useState<PermissionDetails | null>(null);
  const [modulePermissions, setModulePermissions] = useState<{
    japfinance: ModulePermission | null;
    jappay: ModulePermission | null;
  }>({ japfinance: null, jappay: null });
  const [forms, setForms] = useState<Form[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  
  // Estados de loading
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);
  const [isLoadingPermissions, setIsLoadingPermissions] = useState(false);
  const [isLoadingForms, setIsLoadingForms] = useState(false);
  const [isLoadingDepartments, setIsLoadingDepartments] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  // Estados de UI
  const [searchTerm, setSearchTerm] = useState('');
  const [formSearchTerm, setFormSearchTerm] = useState('');
  const [selectedModule, setSelectedModule] = useState<'japfinance' | 'jappay' | 'japreceive'>('japfinance');
  
  // Estados de seções colapsáveis
  const [isAppsExpanded, setIsAppsExpanded] = useState(true);
  const [isModulesExpanded, setIsModulesExpanded] = useState(true);
  const [isFormsExpanded, setIsFormsExpanded] = useState(true);
  const [japreceiveCobrancaExpanded, setJapreceiveCobrancaExpanded] = useState(false);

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

  // Carregar formulários
  useEffect(() => {
    const loadForms = async () => {
      try {
        setIsLoadingForms(true);
        const response = await axios.get(buildApiUrl('/forms?limit=1000&isActive=true'), {
          headers: getAuthHeaders(),
        });

        if (response.data?.success) {
          setForms(response.data.data || []);
        }
      } catch (error: any) {
        console.error('Erro ao carregar formulários:', error);
      } finally {
        setIsLoadingForms(false);
      }
    };

    loadForms();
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

  const filteredForms = useMemo(() => {
    if (!formSearchTerm) return forms;
    const normalized = formSearchTerm.toLowerCase();
    return forms.filter((form) =>
      form.title.toLowerCase().includes(normalized) ||
      form.description?.toLowerCase().includes(normalized)
    );
  }, [forms, formSearchTerm]);

  // Criar mapa de permissões de formulários
  const formPermissionsMap = useMemo(() => {
    if (!permissionDetails) return new Map<string, boolean>();
    const map = new Map<string, boolean>();
    permissionDetails.formPermissions.forEach((fp) => {
      map.set(fp.formId, fp.canView);
    });
    return map;
  }, [permissionDetails]);

  // Calcular resumo
  const summary = useMemo(() => {
    if (!permissionDetails) return null;
    
    const appsCount = Object.values(permissionDetails.apps).filter(Boolean).length;
    const formsCount = permissionDetails.formPermissions.filter((fp) => fp.canView).length;
    const japfinanceActive = modulePermissions.japfinance?.canAccess || false;
    const jappayActive = modulePermissions.jappay?.canAccess || false;
    const japreceiveActive = (modulePermissions.japfinance?.canAccessJapReceive ?? false) || (modulePermissions.japfinance?.canAccessJapReceiveAdmin ?? false); // Cobrança ativo se Admin ou Cobrador
    const japfinanceDepts = modulePermissions.japfinance?.departmentIds?.length || 0;
    const jappayDepts = modulePermissions.jappay?.departmentIds?.length || 0;

    return {
      appsCount,
      formsCount,
      japfinanceActive,
      jappayActive,
      japreceiveActive,
      japfinanceDepts,
      jappayDepts,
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

  const handleToggleForm = (formId: string) => {
    if (!permissionDetails) return;

    const currentMap = new Map(formPermissionsMap);
    const currentValue = currentMap.get(formId) || false;
    currentMap.set(formId, !currentValue);

    const newFormPermissions: FormPermission[] = Array.from(currentMap.entries()).map(([id, canView]) => ({
      formId: id,
      canView,
    }));

    setPermissionDetails((prev) =>
      prev
        ? {
            ...prev,
            formPermissions: newFormPermissions,
          }
        : prev
    );
  };

  const handleToggleJapreceiveModuleAccess = () => {
    const current = modulePermissions.japfinance;
    if (!current) return;
    const hasAccess = (current.canAccessJapReceive ?? false) || (current.canAccessJapReceiveAdmin ?? false);
    if (hasAccess) {
      setModulePermissions({
        ...modulePermissions,
        japfinance: {
          ...current,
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
        },
      });
      setJapreceiveCobrancaExpanded(false);
    } else {
      setModulePermissions({
        ...modulePermissions,
        japfinance: {
          ...current,
          canAccessJapReceive: true,
        },
      });
    }
  };

  const handleToggleModulePermission = (
    module: 'japfinance' | 'jappay' | 'japreceive',
    field: keyof ModulePermission
  ) => {
    const targetModule = module === 'japreceive' ? 'japfinance' : module;
    const current = modulePermissions[targetModule];
    if (!current) return;

    // JAPReceive: toggles de Cobrança (Admin/Cobrador) e demais rotas
    const effectiveField = module === 'japreceive' && field === 'canAccess' ? 'canAccessJapReceive' : (module === 'japreceive' && field === 'canAccessJapReceiveAdmin' ? 'canAccessJapReceiveAdmin' : field);

    if (effectiveField === 'canViewAllCostCenters') {
      setModulePermissions({
        ...modulePermissions,
        [targetModule]: {
          ...current,
          [effectiveField]: !(current[effectiveField as keyof ModulePermission]),
          departmentIds: !(current[effectiveField as keyof ModulePermission]) ? [] : current.departmentIds,
        },
      });
    } else {
      setModulePermissions({
        ...modulePermissions,
        [targetModule]: {
          ...current,
          [effectiveField]: !(current[effectiveField as keyof ModulePermission]),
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

      // Salvar apps e formulários
      await axios.post(
        `${API_BASE_URL}/permissions/batch`,
        {
          userId: selectedUserId,
          apps: permissionDetails.apps,
          formPermissions: permissionDetails.formPermissions,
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
        // Módulo CENTROS DE CUSTO: canAccess + departmentIds; JAPReceive: canAccessJapReceive (independente)
        modulePromises.push(
          axios.post(
            `${API_BASE_URL}/module-permissions`,
            {
              userId: modulePermissions.japfinance.userId,
              moduleName: 'japfinance',
              canAccess: modulePermissions.japfinance.canAccess,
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

      const moduleResults = await Promise.all(modulePromises);
      const warningMsg = moduleResults.map((r: any) => r?.data?.warning).find(Boolean);
      if (warningMsg) {
        toast(warningMsg, { icon: '⚠️', duration: 8000 });
      }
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
    };
    return names[appName] || appName;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 bg-slate-900 rounded-2xl flex items-center justify-center shadow-lg">
                <Shield className="h-8 w-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-slate-900">Permissões</h1>
                <p className="text-sm text-slate-500 mt-1">
                  Gerencie todos os acessos e permissões do usuário em um único lugar
                </p>
              </div>
            </div>
            <button
              onClick={handleSave}
              disabled={!selectedUserId || !permissionDetails || isSaving}
              className="inline-flex items-center gap-2 px-6 py-3 bg-slate-900 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSaving ? (
                <LoadingSpinner size="sm" />
              ) : (
                <Save className="h-5 w-5" />
              )}
              <span>Salvar alterações</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Lista de Usuários */}
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
            <div className="border-b border-gray-200 p-4">
              <div className="flex items-center gap-2">
                <UsersIcon className="h-4 w-4 text-slate-500" />
                <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">Usuários</h2>
              </div>
              <input
                type="text"
                placeholder="Buscar por nome, email ou departamento"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                className="mt-3 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-300"
              />
            </div>
            <div className="max-h-[600px] overflow-y-auto">
              {isLoadingUsers ? (
                <div className="flex items-center justify-center py-12">
                  <LoadingSpinner />
                </div>
              ) : filteredUsers.length === 0 ? (
                <div className="p-6 text-center text-sm text-slate-500">
                  Nenhum usuário encontrado para o filtro informado.
                </div>
              ) : (
                <ul className="divide-y divide-gray-200">
                  {filteredUsers.map((user) => {
                    const isActive = selectedUserId === user.id;
                    return (
                      <li key={user.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedUserId(user.id)}
                          className={`w-full px-4 py-3 text-left text-sm transition-colors ${
                            isActive ? 'bg-slate-900 text-white' : 'hover:bg-gray-50'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <p className={`font-medium ${isActive ? 'text-white' : 'text-slate-900'}`}>
                                {user.name}
                              </p>
                              <p className={`text-xs ${isActive ? 'text-slate-100' : 'text-slate-500'}`}>
                                {user.email}
                              </p>
                            </div>
                            <span
                              className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                                user.isActive
                                  ? isActive
                                    ? 'bg-white/20 text-white'
                                    : 'bg-green-100 text-green-800'
                                  : isActive
                                  ? 'bg-white/20 text-white'
                                  : 'bg-red-100 text-red-800'
                              }`}
                            >
                              {user.isActive ? 'Ativo' : 'Inativo'}
                            </span>
                          </div>
                          {user.department && (
                            <p className={`mt-1 text-xs ${isActive ? 'text-slate-200' : 'text-slate-500'}`}>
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
          <div className="lg:col-span-2 bg-white border border-gray-200 rounded-xl p-6">
            {!selectedUserId ? (
              <div className="flex h-full min-h-[400px] flex-col items-center justify-center text-center text-slate-500">
                <Lock className="h-10 w-10 mb-3" />
                <p className="text-sm font-medium">Selecione um usuário para visualizar e editar suas permissões.</p>
              </div>
            ) : isLoadingPermissions ? (
              <div className="flex h-full min-h-[400px] items-center justify-center">
                <LoadingSpinner />
              </div>
            ) : !permissionDetails ? (
              <div className="flex h-full min-h-[400px] flex-col items-center justify-center text-center text-slate-500">
                <AlertCircle className="h-10 w-10 mb-3" />
                <p className="text-sm font-medium">Erro ao carregar permissões.</p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Resumo Rápido */}
                {summary && selectedUser && permissionDetails && (
                  <div className="rounded-lg border border-slate-200 bg-gradient-to-r from-slate-50 to-slate-100 p-5">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{selectedUser.name}</p>
                        <p className="text-xs text-slate-500">{selectedUser.email}</p>
                      </div>
                      <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${
                        selectedUser.role === 'admin' 
                          ? 'bg-red-100 text-red-800' 
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {selectedUser.role === 'admin' ? 'Administrador' : 'Usuário'}
                      </span>
                    </div>
                    {selectedUser.role === 'admin' && (
                      <p className="text-xs text-amber-700 bg-amber-50 rounded px-2 py-1 mt-2">
                        Usuários administradores têm acesso total; alterações aqui não afetam o que eles veem no app. Para testar permissões, use um usuário não-admin.
                      </p>
                    )}
                    
                    <div className="space-y-4">
                      {/* Apps com Acesso */}
                      <div>
                        <p className="text-xs font-semibold text-slate-700 uppercase tracking-wide mb-2">
                          Aplicativos com Acesso ({summary.appsCount}/4)
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {Object.entries(permissionDetails.apps).map(([appName, hasAccess]) => (
                            hasAccess && (
                              <span
                                key={appName}
                                className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3 py-1 text-xs font-medium text-white"
                              >
                                <Check className="h-3 w-3" />
                                {getAppName(appName)}
                              </span>
                            )
                          ))}
                          {summary.appsCount === 0 && (
                            <span className="text-xs text-slate-500 italic">
                              Nenhum aplicativo configurado
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Módulos do JAPFinance */}
                      <div>
                        <p className="text-xs font-semibold text-slate-700 uppercase tracking-wide mb-2">
                          Módulos do JAPFinance
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          {/* Centros de Custo */}
                          <div className={`rounded-lg border p-3 ${
                            summary.japfinanceActive 
                              ? 'border-green-500 bg-green-50' 
                              : 'border-gray-200 bg-white'
                          }`}>
                            <div className="flex items-center justify-between mb-2">
                              <p className="text-xs font-medium text-slate-700">Centros de Custo</p>
                              {summary.japfinanceActive ? (
                                <Check className="h-3.5 w-3.5 text-green-600" />
                              ) : (
                                <X className="h-3.5 w-3.5 text-gray-400" />
                              )}
                            </div>
                            {summary.japfinanceActive && modulePermissions.japfinance && (
                              <p className="text-xs text-slate-500">
                                {modulePermissions.japfinance.canViewAllCostCenters 
                                  ? 'Acesso total' 
                                  : `${modulePermissions.japfinance.departmentIds?.length || 0} departamento(s)`
                                }
                              </p>
                            )}
                          </div>
                          
                          {/* JAPPay */}
                          <div className={`rounded-lg border p-3 ${
                            summary.jappayActive 
                              ? 'border-green-500 bg-green-50' 
                              : 'border-gray-200 bg-white'
                          }`}>
                            <div className="flex items-center justify-between mb-2">
                              <p className="text-xs font-medium text-slate-700">JAPPay</p>
                              {summary.jappayActive ? (
                                <Check className="h-3.5 w-3.5 text-green-600" />
                              ) : (
                                <X className="h-3.5 w-3.5 text-gray-400" />
                              )}
                            </div>
                            {summary.jappayActive && modulePermissions.jappay && (
                              <div className="flex flex-wrap gap-1 mt-1">
                                {modulePermissions.jappay.canCreateRequests && (
                                  <span className="text-xs text-slate-500">Criar</span>
                                )}
                                {modulePermissions.jappay.canApprove && (
                                  <span className="text-xs text-slate-500">Aprovar</span>
                                )}
                                {modulePermissions.jappay.canExecutePayments && (
                                  <span className="text-xs text-slate-500">Executar</span>
                                )}
                              </div>
                            )}
                          </div>

                          {/* JAPReceive */}
                          <div className={`rounded-lg border p-3 ${
                            summary.japreceiveActive 
                              ? 'border-green-500 bg-green-50' 
                              : 'border-gray-200 bg-white'
                          }`}>
                            <div className="flex items-center justify-between mb-2">
                              <p className="text-xs font-medium text-slate-700">JAPReceive</p>
                              {summary.japreceiveActive ? (
                                <Check className="h-3.5 w-3.5 text-green-600" />
                              ) : (
                                <X className="h-3.5 w-3.5 text-gray-400" />
                              )}
                            </div>
                            <p className="text-xs text-slate-500">
                              Cobrança e colaboradores
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Formulários */}
                      <div>
                        <p className="text-xs font-semibold text-slate-700 uppercase tracking-wide mb-2">
                          Formulários do JAPForm Interno
                        </p>
                        <div className="bg-white rounded-lg border border-gray-200 p-3">
                          <p className="text-sm font-bold text-slate-900">
                            {summary.formsCount} formulário(s) com acesso
                          </p>
                          {summary.formsCount > 0 && (
                            <p className="text-xs text-slate-500 mt-1">
                              {permissionDetails.apps.dashboard 
                                ? 'Acesso ao JAPForm Interno ativo' 
                                : 'Acesso ao JAPForm Interno necessário'
                              }
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 1. Acesso aos Aplicativos */}
                <section className="border border-gray-200 rounded-lg overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setIsAppsExpanded(!isAppsExpanded)}
                    className="w-full flex items-center justify-between p-4 bg-gray-50 hover:bg-gray-100 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">
                        1. Acesso aos Aplicativos
                      </h3>
                      <span className="inline-flex items-center rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                        {summary?.appsCount || 0}/4
                      </span>
                    </div>
                    {isAppsExpanded ? (
                      <ChevronUp className="h-5 w-5 text-slate-500" />
                    ) : (
                      <ChevronDown className="h-5 w-5 text-slate-500" />
                    )}
                  </button>
                  
                  {isAppsExpanded && (
                    <div className="p-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {Object.entries(permissionDetails.apps).map(([appName, hasAccess]) => (
                          <label
                            key={appName}
                            className={`flex items-center justify-between rounded-lg border p-4 transition-colors ${
                              hasAccess ? 'border-slate-900 bg-slate-900/5' : 'border-gray-200 hover:border-slate-300'
                            }`}
                          >
                            <div>
                              <p className="text-sm font-medium text-slate-900">
                                {getAppName(appName)}
                              </p>
                              <p className="text-xs text-slate-500">
                                {hasAccess ? 'Acesso concedido' : 'Acesso negado'}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleToggleApp(appName as keyof AppAccess)}
                              className={`flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${
                                hasAccess
                                  ? 'border-slate-900 bg-slate-900 text-white'
                                  : 'border-gray-300 text-slate-500 hover:border-slate-400'
                              }`}
                            >
                              {hasAccess ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
                            </button>
                          </label>
                        ))}
                      </div>
                    </div>
                  )}
                </section>

                {/* 2. Módulos Financeiros */}
                <section className="border border-gray-200 rounded-lg overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setIsModulesExpanded(!isModulesExpanded)}
                    className="w-full flex items-center justify-between p-4 bg-gray-50 hover:bg-gray-100 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">
                        2. Módulos Financeiros
                      </h3>
                      <span className="inline-flex items-center rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                        {summary?.japfinanceActive || summary?.jappayActive ? 'Configurado' : 'Não configurado'}
                      </span>
                    </div>
                    {isModulesExpanded ? (
                      <ChevronUp className="h-5 w-5 text-slate-500" />
                    ) : (
                      <ChevronDown className="h-5 w-5 text-slate-500" />
                    )}
                  </button>

                  {isModulesExpanded && (
                    <div className="p-4 space-y-6">
                      {/* Seletor de Módulo */}
                      <div className="space-y-3">
                        <p className="text-xs font-medium text-slate-600">
                          Selecione o módulo para configurar permissões:
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <button
                            type="button"
                            onClick={() => setSelectedModule('japfinance')}
                            className={`flex items-center gap-3 rounded-lg border p-4 transition-colors ${
                              selectedModule === 'japfinance'
                                ? 'border-slate-900 bg-slate-900 text-white'
                                : 'border-gray-200 hover:border-slate-300'
                            }`}
                          >
                            <Building2 className="h-5 w-5" />
                            <div className="text-left">
                              <p className="font-medium">Centros de Custo</p>
                              <p className="text-xs opacity-75">Gestão de orçamento</p>
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedModule('jappay')}
                            className={`flex items-center gap-3 rounded-lg border p-4 transition-colors ${
                              selectedModule === 'jappay'
                                ? 'border-slate-900 bg-slate-900 text-white'
                                : 'border-gray-200 hover:border-slate-300'
                            }`}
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
                            className={`flex items-center gap-3 rounded-lg border p-4 transition-colors ${
                              selectedModule === 'japreceive'
                                ? 'border-slate-900 bg-slate-900 text-white'
                                : 'border-gray-200 hover:border-slate-300'
                            }`}
                          >
                            <Package className="h-5 w-5" />
                            <div className="text-left">
                              <p className="font-medium">JAPReceive</p>
                              <p className="text-xs opacity-75">Cobrança</p>
                            </div>
                          </button>
                        </div>
                        <p className="text-xs text-slate-500 italic">
                          💡 Centros de Custo, JAPPay e JAPReceive são módulos independentes dentro do JAPFinance.
                        </p>
                      </div>

                          {/* Permissões do Módulo Selecionado (JAPReceive usa japfinance.canAccessJapReceive) */}
                      {(selectedModule === 'japreceive' ? modulePermissions.japfinance : modulePermissions[selectedModule]) && (
                        <div className="space-y-4">
                          {/* Validação: Avisar se módulo ativo sem acesso ao app */}
                          {((selectedModule === 'japreceive' ? ((modulePermissions.japfinance?.canAccessJapReceive ?? false) || (modulePermissions.japfinance?.canAccessJapReceiveAdmin ?? false)) : (modulePermissions[selectedModule]?.canAccess ?? false)) && 
                           !permissionDetails.apps.japfinance) && (
                            <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-3 flex items-start gap-2">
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

                          {/* Permissões Básicas - Acesso ao Módulo (JAPPay/JAPFinance: canAccess; JAPReceive: canAccessJapReceive || canAccessJapReceiveAdmin) */}
                          <div className="space-y-3">
                            <label
                              className={`flex items-center justify-between rounded-lg border p-4 transition-colors ${
                                selectedModule === 'japreceive'
                                  ? ((modulePermissions.japfinance?.canAccessJapReceive ?? false) || (modulePermissions.japfinance?.canAccessJapReceiveAdmin ?? false))
                                    ? 'border-slate-900 bg-slate-900/5'
                                    : 'border-gray-200 hover:border-slate-300'
                                  : (modulePermissions[selectedModule]!.canAccess)
                                    ? 'border-slate-900 bg-slate-900/5'
                                    : 'border-gray-200 hover:border-slate-300'
                              }`}
                            >
                              <div>
                                <p className="text-sm font-medium text-slate-900">Acesso ao Módulo</p>
                                <p className="text-xs text-slate-500">
                                  {selectedModule === 'japreceive' ? 'Permite acesso ao módulo JAPReceive (Cobrança). Abaixo defina as permissões por rota.' : 'Permite acesso ao módulo'}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  selectedModule === 'japreceive'
                                    ? handleToggleJapreceiveModuleAccess()
                                    : handleToggleModulePermission(selectedModule, 'canAccess')
                                }
                                className={`flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${
                                  selectedModule === 'japreceive'
                                    ? ((modulePermissions.japfinance?.canAccessJapReceive ?? false) || (modulePermissions.japfinance?.canAccessJapReceiveAdmin ?? false))
                                      ? 'border-slate-900 bg-slate-900 text-white'
                                      : 'border-gray-300 text-slate-500 hover:border-slate-400'
                                    : (modulePermissions[selectedModule]!.canAccess)
                                      ? 'border-slate-900 bg-slate-900 text-white'
                                      : 'border-gray-300 text-slate-500 hover:border-slate-400'
                                }`}
                              >
                                {selectedModule === 'japreceive'
                                  ? ((modulePermissions.japfinance?.canAccessJapReceive ?? false) || (modulePermissions.japfinance?.canAccessJapReceiveAdmin ?? false))
                                    ? <Check className="h-4 w-4" />
                                    : <X className="h-4 w-4" />
                                  : (modulePermissions[selectedModule]!.canAccess)
                                    ? <Check className="h-4 w-4" />
                                    : <X className="h-4 w-4" />
                                }
                              </button>
                            </label>
                          </div>

                            {/* JAPReceive: Permissões por Rota (visíveis só com Acesso ao módulo ON); Cobrança expansível */}
                            {selectedModule === 'japreceive' && ((modulePermissions.japfinance?.canAccessJapReceive ?? false) || (modulePermissions.japfinance?.canAccessJapReceiveAdmin ?? false)) && (
                              <div>
                                <h4 className="text-xs font-semibold text-slate-700 uppercase tracking-wide mb-3">
                                  Permissões por Rota
                                </h4>
                                <p className="text-xs text-slate-500 mb-4">
                                  Controle de acesso por tela do JAPReceive. Clique em Cobrança para definir Administrador e/ou Usuário (Cobrador).
                                </p>
                                {[
                                  { key: 'canAccessJapReceiveDashboard', label: 'Dashboard', description: 'Acesso à tela Dashboard' },
                                  { key: 'canAccessJapReceiveTitulos', label: 'Títulos', description: 'Acesso à tela Títulos' },
                                  {
                                    key: 'cobranca',
                                    label: 'Cobrança',
                                    description: 'Clique para definir permissões de Administrador e Usuário (Cobrador)',
                                    isCobranca: true,
                                  },
                                  { key: 'canAccessJapReceiveRecebiveis', label: 'Recebíveis', description: 'Acesso à tela Recebíveis' },
                                  { key: 'canAccessJapReceiveConciliacao', label: 'Conciliação', description: 'Acesso à tela Conciliação' },
                                  { key: 'canAccessJapReceiveBaixas', label: 'Baixas', description: 'Acesso à tela Baixas' },
                                  { key: 'canAccessJapReceiveSerasa', label: 'Serasa', description: 'Acesso à tela Serasa' },
                                  { key: 'canAccessJapReceiveJuridico', label: 'Jurídico', description: 'Acesso à tela Jurídico' },
                                  { key: 'canAccessJapReceiveAuditoria', label: 'Auditoria', description: 'Acesso à tela Auditoria' },
                                ].map((item) => {
                                  if (item.isCobranca) {
                                    const cobradorOn = modulePermissions.japfinance?.canAccessJapReceive ?? false;
                                    const adminOn = modulePermissions.japfinance?.canAccessJapReceiveAdmin ?? false;
                                    const cobrancaHasAny = cobradorOn || adminOn;
                                    return (
                                      <div key="cobranca" className="mb-3">
                                        <button
                                          type="button"
                                          onClick={() => setJapreceiveCobrancaExpanded((v) => !v)}
                                          className={`flex w-full items-center justify-between rounded-lg border p-4 text-left transition-colors ${japreceiveCobrancaExpanded ? 'border-slate-900 bg-slate-900/5' : 'border-gray-200 hover:border-slate-300'} ${cobrancaHasAny ? 'border-slate-900/50' : ''}`}
                                        >
                                          <div>
                                            <p className="text-sm font-medium text-slate-900">Cobrança</p>
                                            <p className="text-xs text-slate-500">{item.description}</p>
                                          </div>
                                          <span className="text-slate-500 text-sm">
                                            {japreceiveCobrancaExpanded ? '▼ Ocultar' : '▶ Definir Admin e Cobrador'}
                                          </span>
                                        </button>
                                        {japreceiveCobrancaExpanded && (
                                          <div className="ml-4 mt-2 space-y-2 border-l-2 border-slate-200 pl-4">
                                            <label className={`flex items-center justify-between rounded-lg border p-3 ${adminOn ? 'border-slate-900 bg-slate-900/5' : 'border-gray-200 hover:border-slate-300'}`}>
                                              <span className="text-sm font-medium text-slate-900">Administrador</span>
                                              <button type="button" onClick={() => handleToggleModulePermission('japreceive', 'canAccessJapReceiveAdmin')} className={`flex h-8 w-8 items-center justify-center rounded-full border ${adminOn ? 'border-slate-900 bg-slate-900 text-white' : 'border-gray-300 text-slate-500 hover:border-slate-400'}`}>
                                                {adminOn ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
                                              </button>
                                            </label>
                                            <label className={`flex items-center justify-between rounded-lg border p-3 ${cobradorOn ? 'border-slate-900 bg-slate-900/5' : 'border-gray-200 hover:border-slate-300'}`}>
                                              <div>
                                                <span className="text-sm font-medium text-slate-900">Usuário (Cobrador)</span>
                                                <p className="text-xs text-slate-500">Área do cobrador: metas, fila e regras</p>
                                              </div>
                                              <button type="button" onClick={() => handleToggleModulePermission('japreceive', 'canAccessJapReceive')} className={`flex h-8 w-8 items-center justify-center rounded-full border ${cobradorOn ? 'border-slate-900 bg-slate-900 text-white' : 'border-gray-300 text-slate-500 hover:border-slate-400'}`}>
                                                {cobradorOn ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
                                              </button>
                                            </label>
                                          </div>
                                        )}
                                      </div>
                                    );
                                  }
                                  const perm = modulePermissions.japfinance!;
                                  const key = item.key as keyof ModulePermission;
                                  const isEnabled = (perm[key] as boolean) ?? false;
                                  return (
                                    <label key={item.key} className={`flex items-center justify-between rounded-lg border p-4 transition-colors mb-3 ${isEnabled ? 'border-slate-900 bg-slate-900/5' : 'border-gray-200 hover:border-slate-300'}`}>
                                      <div>
                                        <p className="text-sm font-medium text-slate-900">{item.label}</p>
                                        <p className="text-xs text-slate-500">{item.description}</p>
                                      </div>
                                      <button type="button" onClick={() => handleToggleModulePermission('japreceive', key)} className={`flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${isEnabled ? 'border-slate-900 bg-slate-900 text-white' : 'border-gray-300 text-slate-500 hover:border-slate-400'}`}>
                                        {isEnabled ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
                                      </button>
                                    </label>
                                  );
                                })}
                              </div>
                            )}

                            {/* Permissões específicas do JAPPay (Pagamentos) - não mostrar para JAPReceive */}
                            {selectedModule === 'jappay' && (
                              <div>
                                <h4 className="text-xs font-semibold text-slate-700 uppercase tracking-wide mb-3">
                                  Permissões por Rota
                                </h4>
                                <p className="text-xs text-slate-500 mb-4">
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
                                      className={`flex items-center justify-between rounded-lg border p-4 transition-colors mb-3 ${
                                        isEnabled
                                          ? 'border-slate-900 bg-slate-900/5'
                                          : 'border-gray-200 hover:border-slate-300'
                                      }`}
                                    >
                                      <div>
                                        <p className="text-sm font-medium text-slate-900">{label}</p>
                                        <p className="text-xs text-slate-500">{description}</p>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleToggleModulePermission(selectedModule, key as keyof ModulePermission)
                                        }
                                        className={`flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${
                                          isEnabled
                                            ? 'border-slate-900 bg-slate-900 text-white'
                                            : 'border-gray-300 text-slate-500 hover:border-slate-400'
                                        }`}
                                      >
                                        {isEnabled ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
                                      </button>
                                    </label>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                          )}

                          {selectedModule === 'japreceive' ? null : selectedModule === 'japfinance' ? (
                            <div>
                              <div className="mb-3">
                                <p className="text-xs font-semibold text-slate-700 uppercase tracking-wide mb-2">
                                  Departamentos Permitidos
                                </p>
                                <p className="text-xs text-slate-500 mb-4">
                                  Selecione os departamentos que o usuário pode visualizar. Cada departamento possui um centro de custo associado.
                                </p>
                              </div>
                              {isLoadingDepartments ? (
                                <div className="flex items-center justify-center py-4">
                                  <LoadingSpinner size="sm" />
                                </div>
                              ) : departments.length === 0 ? (
                                <p className="text-sm text-slate-500">Nenhum departamento cadastrado.</p>
                              ) : (
                                <div className="max-h-48 overflow-y-auto space-y-2">
                                  {departments.map((dept) => {
                                    const isSelected =
                                      modulePermissions[selectedModule]!.departmentIds?.includes(dept.id) || false;
                                    return (
                                      <label
                                        key={dept.id}
                                        className={`flex items-center gap-3 rounded-lg border p-3 cursor-pointer transition-colors ${
                                          isSelected
                                            ? 'border-slate-900 bg-slate-900/5'
                                            : 'border-gray-200 hover:border-slate-300'
                                        }`}
                                      >
                                        <input
                                          type="checkbox"
                                          checked={isSelected}
                                          onChange={() => handleToggleDepartment(selectedModule, dept.id)}
                                          className="rounded border-gray-300 text-slate-900 focus:ring-slate-500"
                                        />
                                        <div className="flex-1">
                                          <p className="text-sm font-medium text-slate-900">{dept.name}</p>
                                          {dept.description && (
                                            <p className="text-xs text-slate-500">{dept.description}</p>
                                          )}
                                        </div>
                                      </label>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          ) : (
                            /* Módulo JAPPay: manter todas as permissões */
                            <>
                              {/* Visualização de Solicitações */}
                              <div className="mb-4">
                                <label
                                  className={`flex items-center justify-between rounded-lg border p-4 transition-colors ${
                                    modulePermissions[selectedModule]!.canViewAllRequests
                                      ? 'border-slate-900 bg-slate-900/5'
                                      : 'border-gray-200 hover:border-slate-300'
                                  }`}
                                >
                                  <div>
                                    <p className="text-sm font-medium text-slate-900">Ver Todas as Solicitações</p>
                                    <p className="text-xs text-slate-500">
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
                                    className={`flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${
                                      modulePermissions[selectedModule]!.canViewAllRequests
                                        ? 'border-slate-900 bg-slate-900 text-white'
                                        : 'border-gray-300 text-slate-500 hover:border-slate-400'
                                    }`}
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
                                  className={`flex items-center justify-between rounded-lg border p-4 transition-colors ${
                                    modulePermissions[selectedModule]!.canViewAllCostCenters
                                      ? 'border-slate-900 bg-slate-900/5'
                                      : 'border-gray-200 hover:border-slate-300'
                                  }`}
                                >
                                  <div>
                                    <p className="text-sm font-medium text-slate-900">Ver Todos os Centros de Custo</p>
                                    <p className="text-xs text-slate-500">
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
                                    className={`flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${
                                      modulePermissions[selectedModule]!.canViewAllCostCenters
                                        ? 'border-slate-900 bg-slate-900 text-white'
                                        : 'border-gray-300 text-slate-500 hover:border-slate-400'
                                    }`}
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
                                  <div className="mt-4 rounded-lg border border-gray-200 p-4">
                                    <p className="text-sm font-medium text-slate-900 mb-3">
                                      Departamentos Permitidos ({modulePermissions[selectedModule]!.departmentIds?.length || 0})
                                    </p>
                                    {isLoadingDepartments ? (
                                      <div className="flex items-center justify-center py-4">
                                        <LoadingSpinner size="sm" />
                                      </div>
                                    ) : departments.length === 0 ? (
                                      <p className="text-sm text-slate-500">Nenhum departamento cadastrado.</p>
                                    ) : (
                                      <div className="max-h-48 overflow-y-auto space-y-2">
                                        {departments.map((dept) => {
                                          const isSelected =
                                            modulePermissions[selectedModule]!.departmentIds?.includes(dept.id) || false;
                                          return (
                                            <label
                                              key={dept.id}
                                              className={`flex items-center gap-3 rounded-lg border p-3 cursor-pointer transition-colors ${
                                                isSelected
                                                  ? 'border-slate-900 bg-slate-900/5'
                                                  : 'border-gray-200 hover:border-slate-300'
                                              }`}
                                            >
                                              <input
                                                type="checkbox"
                                                checked={isSelected}
                                                onChange={() => handleToggleDepartment(selectedModule, dept.id)}
                                                className="rounded border-gray-300 text-slate-900 focus:ring-slate-500"
                                              />
                                              <div className="flex-1">
                                                <p className="text-sm font-medium text-slate-900">{dept.name}</p>
                                                {dept.description && (
                                                  <p className="text-xs text-slate-500">{dept.description}</p>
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
                              <h4 className="text-xs font-semibold text-slate-700 uppercase tracking-wide">
                                Setores Permitidos para Assinaturas
                              </h4>
                              <p className="text-xs text-slate-500">
                                Selecione os setores que o usuário pode visualizar nas assinaturas. 
                                Deixe vazio para permitir ver todos os setores.
                              </p>
                              <div className="max-h-64 overflow-y-auto space-y-2 rounded-lg border border-gray-200 p-4">
                                {ALLOWED_SECTORS.map((sector) => {
                                  const isSelected = modulePermissions.jappay?.allowedSectors?.includes(sector);
                                  return (
                                    <label
                                      key={sector}
                                      className={`flex items-center gap-3 rounded-lg border p-3 cursor-pointer transition-colors ${
                                        isSelected
                                          ? 'border-slate-900 bg-slate-900/5'
                                          : 'border-gray-200 hover:border-slate-300'
                                      }`}
                                    >
                                      <input
                                        type="checkbox"
                                        checked={isSelected || false}
                                        onChange={() => handleToggleSector('jappay', sector)}
                                        className="rounded border-gray-300 text-slate-900 focus:ring-slate-500"
                                      />
                                      <div className="flex-1">
                                        <p className="text-sm font-medium text-slate-900">{sector}</p>
                                      </div>
                                    </label>
                                  );
                                })}
                              </div>
                              {(!modulePermissions.jappay.allowedSectors || modulePermissions.jappay.allowedSectors.length === 0) && (
                                <p className="mt-2 text-xs text-slate-500 italic">
                                  Nenhum setor selecionado = pode ver todos os setores
                                </p>
                              )}
                            </div>
                          )}

                          {/* Gestão de Assinaturas – Visibilidade por departamento (sempre visível para JAPPay) */}
                          <div className="mt-6 space-y-3">
                            <h4 className="text-xs font-semibold text-slate-700 uppercase tracking-wide">
                              Gestão de Assinaturas – Visibilidade por departamento
                            </h4>
                            <p className="text-xs text-slate-500">
                              O usuário sempre vê assinaturas dos departamentos em que é <strong>gestor</strong> ou <strong>membro</strong>.
                              Para ver todas ou outros departamentos, use as opções abaixo.
                            </p>
                            <label className="flex items-center gap-3 rounded-lg border border-gray-200 p-3 cursor-pointer hover:border-slate-300">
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
                                className="rounded border-gray-300 text-slate-900 focus:ring-slate-500"
                              />
                              <div>
                                <p className="text-sm font-medium text-slate-900">Pode ver todas as assinaturas</p>
                                <p className="text-xs text-slate-500">Ignora filtro por departamento (como admin)</p>
                              </div>
                            </label>
                            {!(modulePermissions.jappay?.canViewAllSubscriptions ?? false) && (
                              <div>
                                <p className="text-xs text-slate-500 mb-2">
                                  Conceder acesso a departamentos adicionais (além dos que é gestor/membro):
                                </p>
                                <div className="max-h-64 overflow-y-auto space-y-2 rounded-lg border border-gray-200 p-4">
                                  {departments.length === 0 ? (
                                    <p className="text-xs text-slate-500">Nenhum departamento cadastrado.</p>
                                  ) : (
                                    departments.map((dept) => {
                                      const isSelected = modulePermissions.jappay?.allowedDepartmentIds?.includes(dept.id);
                                      return (
                                        <label
                                          key={dept.id}
                                          className={`flex items-center gap-3 rounded-lg border p-3 cursor-pointer transition-colors ${
                                            isSelected ? 'border-slate-900 bg-slate-900/5' : 'border-gray-200 hover:border-slate-300'
                                          }`}
                                        >
                                          <input
                                            type="checkbox"
                                            checked={isSelected || false}
                                            onChange={() => handleToggleSubscriptionDepartment(dept.id)}
                                            className="rounded border-gray-300 text-slate-900 focus:ring-slate-500"
                                          />
                                          <div className="flex-1">
                                            <p className="text-sm font-medium text-slate-900">{dept.name}</p>
                                            {dept.description && (
                                              <p className="text-xs text-slate-500">{dept.description}</p>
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
                </section>

                {/* 3. Formulários do JAPForm Interno */}
                <section className="border border-gray-200 rounded-lg overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setIsFormsExpanded(!isFormsExpanded)}
                    className="w-full flex items-center justify-between p-4 bg-gray-50 hover:bg-gray-100 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">
                        3. Formulários do JAPForm Interno
                      </h3>
                      <span className="inline-flex items-center rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                        {summary?.formsCount || 0} selecionados
                      </span>
                    </div>
                    {isFormsExpanded ? (
                      <ChevronUp className="h-5 w-5 text-slate-500" />
                    ) : (
                      <ChevronDown className="h-5 w-5 text-slate-500" />
                    )}
                  </button>

                  {isFormsExpanded && (
                    <div className="p-4 space-y-4">
                      {/* Validação: Avisar se formulários selecionados sem acesso ao app */}
                      {summary && summary.formsCount > 0 && !permissionDetails?.apps?.dashboard && (
                        <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-3 flex items-start gap-2">
                          <AlertCircle className="h-4 w-4 text-yellow-600 mt-0.5" />
                          <div className="flex-1">
                            <p className="text-xs font-medium text-yellow-800">
                              Formulários selecionados, mas acesso ao JAPForm Interno está desativado.
                            </p>
                            <button
                              type="button"
                              onClick={() => handleToggleApp('dashboard')}
                              className="text-xs text-yellow-700 underline mt-1"
                            >
                              Ativar acesso ao app
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Busca de Formulários */}
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <input
                          type="text"
                          placeholder="Buscar formulários..."
                          value={formSearchTerm}
                          onChange={(e) => setFormSearchTerm(e.target.value)}
                          className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-slate-300"
                        />
                      </div>

                      {/* Lista de Formulários */}
                      {isLoadingForms ? (
                        <div className="flex items-center justify-center py-8">
                          <LoadingSpinner />
                        </div>
                      ) : filteredForms.length === 0 ? (
                        <div className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                          {formSearchTerm
                            ? 'Nenhum formulário encontrado para a busca.'
                            : 'Nenhum formulário cadastrado.'}
                        </div>
                      ) : (
                        <div className="max-h-96 overflow-y-auto space-y-2">
                          {filteredForms.map((form) => {
                            const hasAccess = formPermissionsMap.get(form.id) || false;
                            return (
                              <label
                                key={form.id}
                                className={`flex items-center gap-3 rounded-lg border p-3 cursor-pointer transition-colors ${
                                  hasAccess
                                    ? 'border-slate-900 bg-slate-900/5'
                                    : 'border-gray-200 hover:border-slate-300'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={hasAccess}
                                  onChange={() => handleToggleForm(form.id)}
                                  className="rounded border-gray-300 text-slate-900 focus:ring-slate-500"
                                />
                                <div className="flex-1">
                                  <div className="flex items-center gap-2">
                                    <FileText className="h-4 w-4 text-slate-400" />
                                    <p className="text-sm font-medium text-slate-900">{form.title}</p>
                                  </div>
                                  {form.description && (
                                    <p className="text-xs text-slate-500 mt-1">{form.description}</p>
                                  )}
                                  <div className="flex items-center gap-2 mt-1">
                                    {form.isPublished && (
                                      <span className="inline-flex items-center rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800">
                                        Publicado
                                      </span>
                                    )}
                                    {!form.isActive && (
                                      <span className="inline-flex items-center rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-800">
                                        Inativo
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </label>
                            );
                          })}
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
