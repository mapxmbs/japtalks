import React, { useEffect, useMemo, useState } from 'react';
import { Shield, Save, Users as UsersIcon, Check, X, Building2, Wallet } from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import clsx from 'clsx';
import { User } from '../types/user';
import { DesignTokens, LoadingSpinner, PageToolbar } from '@japhub/shared';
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
  allowedDepartmentIds?: string[];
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

  const selectedUser = useMemo(() => {
    return users.find((u) => u.id === selectedUserId);
  }, [users, selectedUserId]);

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
    <div className={clsx(DesignTokens.spacing.section, 'w-full min-w-0')}>
      <PageToolbar
        primaryActionIcon={Save as any}
        primaryActionLabel="Salvar alterações"
        onPrimaryAction={handleSave}
        showPrimaryAction={!!selectedUserId && !!permission}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Lista de Usuários */}
        <div className={clsx(DesignTokens.japhub.card.baseBordered, 'overflow-hidden')}>
          <div className="border-b border-gray-200 p-4">
            <div className="flex items-center gap-2 mb-3">
              <UsersIcon className="h-4 w-4 text-japhub-gray-medium" />
              <h2 className={DesignTokens.japhub.card.sectionLabel}>Usuários</h2>
            </div>
            <input
              type="text"
              placeholder="Buscar por nome, email ou departamento"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              className={DesignTokens.japhub.form.control}
            />
          </div>
          <div className="max-h-[480px] overflow-y-auto">
            {isLoadingUsers ? (
              <div className="flex items-center justify-center py-12">
                <LoadingSpinner />
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="p-6 text-center">
                <p className={DesignTokens.typography.bodySmall}>
                  Nenhum usuário encontrado para o filtro informado.
                </p>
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
                        className={clsx(
                          'w-full px-4 py-3 text-left text-sm',
                          DesignTokens.animation.transition,
                          isActive
                            ? 'bg-japhub-gray-dark text-white'
                            : 'hover:bg-japhub-gray-light/50'
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className={clsx('font-medium', isActive ? 'text-white' : 'text-japhub-black')}>
                              {user.name}
                            </p>
                            <p className={clsx('text-xs', isActive ? 'text-white/80' : 'text-japhub-gray-medium')}>
                              {user.email}
                            </p>
                          </div>
                          <span
                            className={clsx(
                              'inline-flex items-center px-2 py-0.5 text-xs font-medium',
                              DesignTokens.border.radiusSmall,
                              user.isActive
                                ? isActive
                                  ? 'bg-white/20 text-white'
                                  : 'bg-green-100 text-green-800'
                                : isActive
                                ? 'bg-white/20 text-white'
                                : 'bg-red-100 text-red-800'
                            )}
                          >
                            {user.isActive ? 'Ativo' : 'Inativo'}
                          </span>
                        </div>
                        {user.department && (
                          <p className={clsx('mt-1 text-xs', isActive ? 'text-white/80' : 'text-japhub-gray-medium')}>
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
        <div className={clsx('lg:col-span-2', DesignTokens.japhub.card.baseBordered, DesignTokens.card.padding)}>
          {!selectedUserId ? (
            <div className="flex h-full min-h-[320px] flex-col items-center justify-center text-center text-japhub-gray-medium">
              <Shield className="h-10 w-10 mb-3" />
              <p className={DesignTokens.typography.label}>Selecione um usuário para configurar suas permissões.</p>
            </div>
          ) : isLoadingPermission ? (
            <div className="flex h-full min-h-[320px] items-center justify-center">
              <LoadingSpinner />
            </div>
          ) : !permission ? (
            <div className="flex h-full min-h-[320px] flex-col items-center justify-center text-center text-japhub-gray-medium">
              <Shield className="h-10 w-10 mb-3" />
              <p className={DesignTokens.typography.label}>Erro ao carregar permissões.</p>
            </div>
          ) : (
            <div className="space-y-8">
              {/* Seletor de Módulo */}
              <section>
                <h3 className={clsx(DesignTokens.japhub.card.sectionLabel, 'mb-3')}>
                  Módulo
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => setSelectedModule('japfinance')}
                    className={clsx(
                      'flex items-center gap-3 border p-4',
                      DesignTokens.border.radius,
                      DesignTokens.animation.transition,
                      selectedModule === 'japfinance'
                        ? 'border-japhub-gray-dark bg-japhub-gray-dark text-white'
                        : 'border-gray-200 hover:border-gray-300'
                    )}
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
                    className={clsx(
                      'flex items-center gap-3 border p-4',
                      DesignTokens.border.radius,
                      DesignTokens.animation.transition,
                      selectedModule === 'jappay'
                        ? 'border-japhub-gray-dark bg-japhub-gray-dark text-white'
                        : 'border-gray-200 hover:border-gray-300'
                    )}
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
                  <div className={clsx(DesignTokens.border.radius, 'border border-gray-200 bg-gray-50 p-4')}>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className={DesignTokens.typography.label}>{selectedUser.name}</p>
                        <p className={DesignTokens.typography.bodySmall}>{selectedUser.email}</p>
                        {selectedUser.department && (
                          <p className={clsx(DesignTokens.typography.bodySmall, 'mt-1')}>
                            Departamento: {selectedUser.department}
                          </p>
                        )}
                      </div>
                      {permission && permission.id && (
                        <span className={clsx(
                          'inline-flex items-center px-3 py-1 text-xs font-medium bg-green-100 text-green-800',
                          DesignTokens.border.radiusSmall
                        )}>
                          Permissões Configuradas
                        </span>
                      )}
                    </div>
                    {permission && permission.id && (
                      <div className="mt-4 pt-4 border-t border-gray-200">
                        <p className={clsx(DesignTokens.japhub.card.sectionLabel, 'mb-2')}>
                          Resumo das Permissões Atuais
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {permission.canAccess && (
                            <span className={clsx('inline-flex items-center px-2 py-1 text-xs bg-blue-100 text-blue-800', DesignTokens.border.radiusSmall)}>
                              ✓ Acesso ao Módulo
                            </span>
                          )}
                          {permission.canCreateRequests && (
                            <span className={clsx('inline-flex items-center px-2 py-1 text-xs bg-green-100 text-green-800', DesignTokens.border.radiusSmall)}>
                              ✓ Criar Solicitações
                            </span>
                          )}
                          {permission.canApprove && (
                            <span className={clsx('inline-flex items-center px-2 py-1 text-xs bg-purple-100 text-purple-800', DesignTokens.border.radiusSmall)}>
                              ✓ Aprovar
                            </span>
                          )}
                          {permission.canExecutePayments && (
                            <span className={clsx('inline-flex items-center px-2 py-1 text-xs bg-orange-100 text-orange-800', DesignTokens.border.radiusSmall)}>
                              ✓ Executar Pagamentos
                            </span>
                          )}
                          {permission.canViewAllCostCenters ? (
                            <span className={clsx('inline-flex items-center px-2 py-1 text-xs bg-indigo-100 text-indigo-800', DesignTokens.border.radiusSmall)}>
                              ✓ Ver Todos os Centros
                            </span>
                          ) : permission.departmentIds && permission.departmentIds.length > 0 ? (
                            <span className={clsx('inline-flex items-center px-2 py-1 text-xs bg-gray-100 text-gray-800', DesignTokens.border.radiusSmall)}>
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
                  <h3 className={DesignTokens.japhub.card.sectionLabel}>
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
                    const isDisabled = false;
                    
                    return (
                      <label
                        key={key}
                        className={clsx(
                          'flex items-center justify-between border p-4',
                          DesignTokens.border.radius,
                          DesignTokens.animation.transition,
                          isEnabled
                            ? 'border-japhub-gray-dark bg-japhub-gray-dark/5'
                            : 'border-gray-200 hover:border-gray-300',
                          isDisabled && 'opacity-75'
                        )}
                      >
                        <div>
                          <p className={DesignTokens.typography.label}>{label}</p>
                          <p className={DesignTokens.typography.bodySmall}>{description}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => !isDisabled && handleTogglePermission(key as keyof ModulePermission)}
                          disabled={isDisabled}
                          className={clsx(
                            'flex h-10 w-10 items-center justify-center rounded-full border',
                            DesignTokens.animation.transition,
                            isEnabled
                              ? 'border-japhub-gray-dark bg-japhub-gray-dark text-white'
                              : 'border-gray-300 text-japhub-gray-medium hover:border-gray-400',
                            isDisabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'
                          )}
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
                <h3 className={clsx(DesignTokens.japhub.card.sectionLabel, 'mb-3')}>
                  Visualização de Centros de Custo
                </h3>
                <label
                  className={clsx(
                    'flex items-center justify-between border p-4',
                    DesignTokens.border.radius,
                    DesignTokens.animation.transition,
                    permission.canViewAllCostCenters
                      ? 'border-japhub-gray-dark bg-japhub-gray-dark/5'
                      : 'border-gray-200 hover:border-gray-300'
                  )}
                >
                  <div>
                    <p className={DesignTokens.typography.label}>Ver Todos os Centros de Custo</p>
                    <p className={DesignTokens.typography.bodySmall}>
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
                    className={clsx(
                      'flex h-10 w-10 items-center justify-center rounded-full border cursor-pointer',
                      DesignTokens.animation.transition,
                      permission.canViewAllCostCenters
                        ? 'border-japhub-gray-dark bg-japhub-gray-dark text-white'
                        : 'border-gray-300 text-japhub-gray-medium hover:border-gray-400'
                    )}
                  >
                    {permission.canViewAllCostCenters ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <X className="h-4 w-4" />
                    )}
                  </button>
                </label>

                {!permission.canViewAllCostCenters && (
                  <div className={clsx('mt-4 border border-gray-200 p-4', DesignTokens.border.radius)}>
                    <p className={clsx(DesignTokens.typography.label, 'mb-3')}>
                      Departamentos Permitidos
                    </p>
                    {isLoadingDepartments ? (
                      <div className="flex items-center justify-center py-4">
                        <LoadingSpinner size="sm" />
                      </div>
                    ) : departments.length === 0 ? (
                      <p className={DesignTokens.typography.bodySmall}>Nenhum departamento cadastrado.</p>
                    ) : (
                      <div className="max-h-48 overflow-y-auto space-y-2">
                        {departments.map((dept) => {
                          const isSelected = permission.departmentIds?.includes(dept.id);
                          return (
                            <label
                              key={dept.id}
                              className={clsx(
                                'flex items-center gap-3 border p-3 cursor-pointer',
                                DesignTokens.border.radius,
                                DesignTokens.animation.transition,
                                isSelected
                                  ? 'border-japhub-gray-dark bg-japhub-gray-dark/5'
                                  : 'border-gray-200 hover:border-gray-300'
                              )}
                            >
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => handleToggleDepartment(dept.id)}
                                className="rounded border-gray-300 text-japhub-gray-dark focus:ring-japhub-gray-dark"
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
              </section>

              {/* Gestão de Assinaturas – visibilidade por departamento (apenas JAPPay) */}
              {selectedModule === 'jappay' && (
                <section className="space-y-4">
                  <h3 className={DesignTokens.japhub.card.sectionLabel}>
                    Gestão de Assinaturas – Visibilidade por departamento
                  </h3>
                  <p className={DesignTokens.typography.bodySmall}>
                    O usuário sempre vê assinaturas dos departamentos em que é <strong>gestor</strong> ou <strong>membro</strong>.
                    Ninguém vê assinaturas de outros departamentos, exceto admin ou quem for configurado abaixo.
                  </p>

                  <label className={clsx(
                    'flex items-center gap-3 border border-gray-200 p-3 cursor-pointer hover:border-gray-300',
                    DesignTokens.border.radius,
                    DesignTokens.animation.transition
                  )}>
                    <input
                      type="checkbox"
                      checked={permission.canViewAllSubscriptions ?? false}
                      onChange={() =>
                        setPermission({
                          ...permission,
                          canViewAllSubscriptions: !(permission.canViewAllSubscriptions ?? false),
                        })
                      }
                      className="rounded border-gray-300 text-japhub-gray-dark focus:ring-japhub-gray-dark"
                    />
                    <div>
                      <p className={DesignTokens.typography.label}>Pode ver todas as assinaturas</p>
                      <p className={DesignTokens.typography.bodySmall}>Ignora filtro por departamento (como admin)</p>
                    </div>
                  </label>

                  {!(permission.canViewAllSubscriptions ?? false) && (
                    <div>
                      <p className={clsx(DesignTokens.typography.bodySmall, 'mb-2')}>
                        Conceder acesso a departamentos adicionais (além dos que é gestor/membro):
                      </p>
                      <div className={clsx('max-h-64 overflow-y-auto space-y-2 border border-gray-200 p-4', DesignTokens.border.radius)}>
                        {departments.length === 0 ? (
                          <p className={DesignTokens.typography.bodySmall}>Nenhum departamento cadastrado.</p>
                        ) : (
                          departments.map((dept) => {
                            const isSelected = permission.allowedDepartmentIds?.includes(dept.id);
                            return (
                              <label
                                key={dept.id}
                                className={clsx(
                                  'flex items-center gap-3 border p-3 cursor-pointer',
                                  DesignTokens.border.radius,
                                  DesignTokens.animation.transition,
                                  isSelected
                                    ? 'border-japhub-gray-dark bg-japhub-gray-dark/5'
                                    : 'border-gray-200 hover:border-gray-300'
                                )}
                              >
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => handleToggleSubscriptionDepartment(dept.id)}
                                  className="rounded border-gray-300 text-japhub-gray-dark focus:ring-japhub-gray-dark"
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
                </section>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ModulePermissions;
