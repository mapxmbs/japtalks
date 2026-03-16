import React, { useEffect, useMemo, useState } from 'react';
import { Shield, Save, Users as UsersIcon, Check, X, Search, Building2, Wallet } from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { User } from '../types/user';
import { LoadingSpinner } from '@japhub/shared';
import { API_BASE_URL, getAuthHeaders } from '../utils/apiConfig';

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
  canApprove: boolean;
  canExecutePayments: boolean;
  canAccessSubscriptions?: boolean;
  canViewAllSubscriptions?: boolean;
  departmentIds: string[];
  allowedSectors?: string[];
  allowedDepartmentIds?: string[]; // Departamentos que pode ver nas assinaturas (além de gestor/membro)
  user?: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
}

interface Department {
  id: string;
  name: string;
  description?: string;
}

export const ModulePermissions: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [selectedModule, setSelectedModule] = useState<'japfinance' | 'jappay'>('japfinance');
  const [permission, setPermission] = useState<ModulePermission | null>(null);
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);
  const [isLoadingDepartments, setIsLoadingDepartments] = useState(true);
  const [isLoadingPermission, setIsLoadingPermission] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Carregar usuários
  useEffect(() => {
    const loadUsers = async () => {
      try {
        setIsLoadingUsers(true);
        const response = await axios.get(`${API_BASE_URL}/users`, {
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
        const response = await axios.get(`${API_BASE_URL}/cost-centers/departments`, {
          headers: getAuthHeaders(),
        });

        if (response.data?.success) {
          setDepartments(response.data.data);
        }
      } catch (error: any) {
        console.error('Erro ao carregar departamentos:', error);
      } finally {
        setIsLoadingDepartments(false);
      }
    };

    loadDepartments();
  }, []);

  // Obter usuário selecionado
  const selectedUser = useMemo(() => {
    return users.find((u) => u.id === selectedUserId);
  }, [users, selectedUserId]);

  // Carregar permissão quando usuário ou módulo mudar
  useEffect(() => {
    if (!selectedUserId) {
      setPermission(null);
      return;
    }

    const loadPermission = async () => {
      try {
        setIsLoadingPermission(true);
        const response = await axios.get(
          `${API_BASE_URL}/module-permissions/user/${selectedUserId}?moduleName=${selectedModule}`,
          { headers: getAuthHeaders() }
        );

        if (response.data?.success) {
          // Se a permissão não existe (null), criar objeto vazio
          if (response.data.data === null || response.data.data === undefined) {
            console.log('Permissão não encontrada, criando objeto vazio');
            setPermission({
              id: '',
              userId: selectedUserId,
              moduleName: selectedModule,
              canAccess: false,
              canCreateRequests: false,
              canViewAllCostCenters: false,
              canApprove: false,
              canExecutePayments: false,
              canAccessSubscriptions: false,
              canViewAllSubscriptions: false,
              departmentIds: [],
              allowedSectors: [],
              allowedDepartmentIds: [],
            });
          } else {
            console.log('Permissão encontrada:', response.data.data);
            setPermission({
              ...response.data.data,
              departmentIds: Array.isArray(response.data.data.departmentIds) ? response.data.data.departmentIds : [],
              allowedDepartmentIds: Array.isArray(response.data.data.allowedDepartmentIds) ? response.data.data.allowedDepartmentIds : [],
            });
          }
        } else {
          setPermission({
            id: '',
            userId: selectedUserId,
            moduleName: selectedModule,
            canAccess: false,
            canCreateRequests: false,
            canViewAllCostCenters: false,
            canApprove: false,
            canExecutePayments: false,
            canAccessSubscriptions: false,
            canViewAllSubscriptions: false,
            departmentIds: [],
            allowedDepartmentIds: [],
          });
        }
      } catch (error: any) {
        console.error('Erro ao carregar permissão:', error);
        
        // Se for 404 ou permissão não encontrada, criar objeto vazio
        if (error.response?.status === 404 || error.response?.status === 400) {
          setPermission({
            id: '',
            userId: selectedUserId,
            moduleName: selectedModule,
            canAccess: false,
            canCreateRequests: false,
            canViewAllCostCenters: false,
            canApprove: false,
            canExecutePayments: false,
            canAccessSubscriptions: false,
            canViewAllSubscriptions: false,
            departmentIds: [],
            allowedDepartmentIds: [],
          });
        } else {
          toast.error(error.response?.data?.message || 'Erro ao carregar permissões');
          setPermission({
            id: '',
            userId: selectedUserId,
            moduleName: selectedModule,
            canAccess: false,
            canCreateRequests: false,
            canViewAllCostCenters: false,
            canApprove: false,
            canExecutePayments: false,
            canAccessSubscriptions: false,
            canViewAllSubscriptions: false,
            departmentIds: [],
            allowedDepartmentIds: [],
          });
        }
      } finally {
        setIsLoadingPermission(false);
      }
    };

    loadPermission();
  }, [selectedUserId, selectedModule, selectedUser]);

  const filteredUsers = useMemo(() => {
    const normalized = searchTerm.toLowerCase();
    return users.filter((user) =>
      [user.name, user.email, user.department]
        .filter(Boolean)
        .some((value) => value!.toLowerCase().includes(normalized))
    );
  }, [users, searchTerm]);

  const handleTogglePermission = (field: keyof ModulePermission) => {
    if (!permission) return;

    if (field === 'canViewAllCostCenters') {
      // Se marcar "ver todos", limpar departamentos selecionados
      setPermission({
        ...permission,
        [field]: !permission[field],
        departmentIds: !permission[field] ? [] : permission.departmentIds,
      });
    } else {
      setPermission({
        ...permission,
        [field]: !permission[field],
      });
    }
  };

  const handleToggleDepartment = (departmentId: string) => {
    if (!permission) return;

    const currentIds = permission.departmentIds || [];
    const newIds = currentIds.includes(departmentId)
      ? currentIds.filter((id) => id !== departmentId)
      : [...currentIds, departmentId];

    setPermission({
      ...permission,
      departmentIds: newIds,
    });
  };

  const handleToggleSector = (sector: string) => {
    if (!permission) return;

    const currentSectors = permission.allowedSectors || [];
    const newSectors = currentSectors.includes(sector)
      ? currentSectors.filter((s) => s !== sector)
      : [...currentSectors, sector];

    setPermission({
      ...permission,
      allowedSectors: newSectors,
    });
  };

  const handleToggleSubscriptionDepartment = (departmentId: string) => {
    if (!permission) return;

    const current = permission.allowedDepartmentIds || [];
    const newIds = current.includes(departmentId)
      ? current.filter((id) => id !== departmentId)
      : [...current, departmentId];

    setPermission({
      ...permission,
      allowedDepartmentIds: newIds,
    });
  };

  const handleSave = async () => {
    if (!selectedUserId || !permission) return;

    try {
      setIsSaving(true);
      const response = await axios.post(
        `${API_BASE_URL}/module-permissions`,
        {
          userId: permission.userId,
          moduleName: permission.moduleName,
          canAccess: permission.canAccess,
          canCreateRequests: permission.canCreateRequests,
          canViewAllCostCenters: permission.canViewAllCostCenters,
          canApprove: permission.canApprove,
          canExecutePayments: permission.canExecutePayments,
          canAccessSubscriptions: permission.canAccessSubscriptions || false,
          canViewAllSubscriptions: permission.canViewAllSubscriptions || false,
          departmentIds: permission.departmentIds,
          allowedSectors: permission.allowedSectors || [],
          allowedDepartmentIds: permission.allowedDepartmentIds || [],
        },
        {
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeaders(),
          },
        }
      );

      if (response.data?.success) {
        toast.success('Permissões atualizadas com sucesso!');
        setPermission(response.data.data);
      } else {
        toast.error(response.data?.message || 'Erro ao salvar permissões');
      }
    } catch (error: any) {
      console.error('Erro ao salvar permissões:', error);
      toast.error(error.response?.data?.message || 'Erro ao salvar permissões');
    } finally {
      setIsSaving(false);
    }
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
                <h1 className="text-3xl font-bold text-slate-900">Permissões de Módulos</h1>
                <p className="text-sm text-slate-500 mt-1">
                  Defina acessos e permissões para os módulos JAPFinance e JAPPay
                </p>
              </div>
            </div>
            <button
              onClick={handleSave}
              disabled={!selectedUserId || !permission || isSaving}
              className="inline-flex items-center gap-2 px-6 py-3 bg-slate-900 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSaving ? <LoadingSpinner size="sm" /> : <Save className="h-5 w-5" />}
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
              <div className="flex items-center gap-2 mb-3">
                <UsersIcon className="h-4 w-4 text-slate-500" />
                <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">Usuários</h2>
              </div>
              <input
                type="text"
                placeholder="Buscar por nome, email ou departamento"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-300"
              />
            </div>
            <div className="max-h-[480px] overflow-y-auto">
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

          {/* Configuração de Permissões */}
          <div className="lg:col-span-2 bg-white border border-gray-200 rounded-xl p-6">
            {!selectedUserId ? (
              <div className="flex h-full min-h-[320px] flex-col items-center justify-center text-center text-slate-500">
                <Shield className="h-10 w-10 mb-3" />
                <p className="text-sm font-medium">Selecione um usuário para configurar suas permissões.</p>
              </div>
            ) : isLoadingPermission ? (
              <div className="flex h-full min-h-[320px] items-center justify-center">
                <LoadingSpinner />
              </div>
            ) : !permission ? (
              <div className="flex h-full min-h-[320px] flex-col items-center justify-center text-center text-slate-500">
                <Shield className="h-10 w-10 mb-3" />
                <p className="text-sm font-medium">Erro ao carregar permissões.</p>
              </div>
            ) : (
              <div className="space-y-8">
                {/* Seletor de Módulo */}
                <section>
                  <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wide mb-3">
                    Módulo
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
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
                        <p className="font-medium">JAPBudget</p>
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
                  </div>
                </section>

                {/* Informações do Usuário */}
                {selectedUser && (
                  <section>
                    <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-slate-900">{selectedUser.name}</p>
                          <p className="text-xs text-slate-500">{selectedUser.email}</p>
                          {selectedUser.department && (
                            <p className="text-xs text-slate-500 mt-1">Departamento: {selectedUser.department}</p>
                          )}
                        </div>
                    {permission && permission.id && (
                      <span className="inline-flex items-center rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-800">
                        Permissões Configuradas
                      </span>
                    )}
                      </div>
                      {/* Resumo das Permissões Atuais */}
                      {permission && permission.id && (
                        <div className="mt-4 pt-4 border-t border-gray-200">
                          <p className="text-xs font-semibold text-slate-700 uppercase tracking-wide mb-2">
                            Resumo das Permissões Atuais
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {permission.canAccess && (
                              <span className="inline-flex items-center rounded-full bg-blue-100 px-2 py-1 text-xs text-blue-800">
                                ✓ Acesso ao Módulo
                              </span>
                            )}
                            {permission.canCreateRequests && (
                              <span className="inline-flex items-center rounded-full bg-green-100 px-2 py-1 text-xs text-green-800">
                                ✓ Criar Solicitações
                              </span>
                            )}
                            {permission.canApprove && (
                              <span className="inline-flex items-center rounded-full bg-purple-100 px-2 py-1 text-xs text-purple-800">
                                ✓ Aprovar
                              </span>
                            )}
                            {permission.canExecutePayments && (
                              <span className="inline-flex items-center rounded-full bg-orange-100 px-2 py-1 text-xs text-orange-800">
                                ✓ Executar Pagamentos
                              </span>
                            )}
                            {permission.canViewAllCostCenters ? (
                              <span className="inline-flex items-center rounded-full bg-indigo-100 px-2 py-1 text-xs text-indigo-800">
                                ✓ Ver Todos os Centros
                              </span>
                            ) : permission.departmentIds && permission.departmentIds.length > 0 ? (
                              <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-1 text-xs text-gray-800">
                                {permission.departmentIds.length} Departamento(s)
                              </span>
                            ) : null}
                          </div>
                        </div>
                      )}
                    </div>
                  </section>
                )}

                {/* Permissões Básicas */}
                <section>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">
                      Permissões Básicas
                    </h3>
                  </div>
                  <div className="space-y-3">
                    {[
                      { key: 'canAccess', label: 'Acesso ao Módulo', description: 'Permite acesso ao módulo' },
                      {
                        key: 'canCreateRequests',
                        label: 'Criar Solicitações',
                        description: 'Permite criar solicitações de pagamento',
                      },
                      {
                        key: 'canApprove',
                        label: 'Aprovar Solicitações',
                        description: 'Permite aprovar solicitações de pagamento',
                      },
                      {
                        key: 'canExecutePayments',
                        label: 'Executar Pagamentos',
                        description: 'Permite executar pagamentos programados',
                      },
                    ].map(({ key, label, description }) => {
                      const isEnabled = permission[key as keyof ModulePermission];
                      const isDisabled = false; // Sempre permitir edição
                      
                      return (
                        <label
                          key={key}
                          className={`flex items-center justify-between rounded-lg border p-4 transition-colors ${
                            isEnabled
                              ? 'border-slate-900 bg-slate-900/5'
                              : 'border-gray-200 hover:border-slate-300'
                          } ${isDisabled ? 'opacity-75' : ''}`}
                        >
                          <div>
                            <p className="text-sm font-medium text-slate-900">{label}</p>
                            <p className="text-xs text-slate-500">{description}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => !isDisabled && handleTogglePermission(key as keyof ModulePermission)}
                            disabled={isDisabled}
                            className={`flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${
                              isEnabled
                                ? 'border-slate-900 bg-slate-900 text-white'
                                : 'border-gray-300 text-slate-500 hover:border-slate-400'
                            } ${isDisabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
                          >
                            {isEnabled ? (
                              <Check className="h-4 w-4" />
                            ) : (
                              <X className="h-4 w-4" />
                            )}
                          </button>
                        </label>
                      );
                    })}
                  </div>
                </section>

                {/* Visualização de Centros de Custo */}
                <section>
                  <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wide mb-3">
                    Visualização de Centros de Custo
                  </h3>
                  <label
                    className={`flex items-center justify-between rounded-lg border p-4 transition-colors ${
                      permission.canViewAllCostCenters
                        ? 'border-slate-900 bg-slate-900/5'
                        : 'border-gray-200 hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-medium text-slate-900">Ver Todos os Centros de Custo</p>
                      <p className="text-xs text-slate-500">
                        {permission.canViewAllCostCenters
                          ? 'Pode visualizar todos os departamentos e centros de custo'
                          : 'Apenas departamentos específicos (Gestor)'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        handleTogglePermission('canViewAllCostCenters');
                      }}
                      className={`flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${
                        permission.canViewAllCostCenters
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-gray-300 text-slate-500 hover:border-slate-400'
                      } cursor-pointer`}
                    >
                      {permission.canViewAllCostCenters ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <X className="h-4 w-4" />
                      )}
                    </button>
                  </label>

                  {/* Seleção de Departamentos (se não pode ver todos) */}
                  {!permission.canViewAllCostCenters && (
                    <div className="mt-4 rounded-lg border border-gray-200 p-4">
                      <p className="text-sm font-medium text-slate-900 mb-3">
                        Departamentos Permitidos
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
                            const isSelected = permission.departmentIds?.includes(dept.id);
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
                                  onChange={() => handleToggleDepartment(dept.id)}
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
                </section>

                {/* Gestão de Assinaturas – visibilidade por departamento (apenas JAPPay) */}
                {selectedModule === 'jappay' && (
                  <section className="space-y-4">
                    <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">
                      Gestão de Assinaturas – Visibilidade por departamento
                    </h3>
                    <p className="text-xs text-slate-500">
                      O usuário sempre vê assinaturas dos departamentos em que é <strong>gestor</strong> ou <strong>membro</strong>.
                      Ninguém vê assinaturas de outros departamentos, exceto admin ou quem for configurado abaixo.
                    </p>

                    <label className="flex items-center gap-3 rounded-lg border border-gray-200 p-3 cursor-pointer hover:border-slate-300">
                      <input
                        type="checkbox"
                        checked={permission.canViewAllSubscriptions ?? false}
                        onChange={() =>
                          setPermission({
                            ...permission,
                            canViewAllSubscriptions: !(permission.canViewAllSubscriptions ?? false),
                          })
                        }
                        className="rounded border-gray-300 text-slate-900 focus:ring-slate-500"
                      />
                      <div>
                        <p className="text-sm font-medium text-slate-900">Pode ver todas as assinaturas</p>
                        <p className="text-xs text-slate-500">Ignora filtro por departamento (como admin)</p>
                      </div>
                    </label>

                    {!(permission.canViewAllSubscriptions ?? false) && (
                      <div>
                        <p className="text-xs text-slate-500 mb-2">
                          Conceder acesso a departamentos adicionais (além dos que é gestor/membro):
                        </p>
                        <div className="max-h-64 overflow-y-auto space-y-2 rounded-lg border border-gray-200 p-4">
                          {departments.length === 0 ? (
                            <p className="text-xs text-slate-500">Nenhum departamento cadastrado.</p>
                          ) : (
                            departments.map((dept) => {
                              const isSelected = permission.allowedDepartmentIds?.includes(dept.id);
                              return (
                                <label
                                  key={dept.id}
                                  className={`flex items-center gap-3 rounded-lg border p-3 cursor-pointer transition-colors ${
                                    isSelected ? 'border-slate-900 bg-slate-900/5' : 'border-gray-200 hover:border-slate-300'
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={isSelected}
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
                  </section>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ModulePermissions;

