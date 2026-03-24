import React, { useState, useEffect } from 'react';
import {
  Plus,
  Edit,
  Building2,
  User,
  Users,
  DollarSign,
  CheckCircle,
  XCircle,
  RefreshCw,
  Eye,
} from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import clsx from 'clsx';
import { DesignTokens, LoadingSpinner, PageToolbar } from '@japhub/shared';
import { buildApiUrl, getAuthHeaders } from '../utils/apiConfig';
import { DepartmentModal } from '../components/departments/DepartmentModal';
import { DepartmentDetailModal } from '../components/departments/DepartmentDetailModal';

interface Department {
  id: string;
  name: string;
  description?: string;
  manager?: {
    id: string;
    name: string;
    email: string;
  };
  isActive: boolean;
  costCenters?: Array<{
    id: string;
    code: string;
    description?: string;
    budgetTotal: number;
    budgetYear?: number;
    updatedAt?: string;
    metadata?: any;
  }>;
  users?: Array<{
    user: {
      id: string;
      name: string;
      email: string;
    };
    role: string;
  }>;
  _count?: {
    costCenters: number;
    users: number;
  };
  createdAt: string;
  updatedAt: string;
}

interface DepartmentUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

export const Departments: React.FC = () => {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [users, setUsers] = useState<DepartmentUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedDepartment, setSelectedDepartment] = useState<Department | null>(null);
  const [selectedDepartmentForDetail, setSelectedDepartmentForDetail] = useState<Department | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [cardFilter, setCardFilter] = useState<'total' | 'active' | 'inactive'>('total');
  const currentYear = new Date().getFullYear();

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadData = async () => {
    try {
      setIsLoading(true);
      await Promise.all([loadDepartments(), loadUsers()]);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadDepartments = async () => {
    try {
      const response = await axios.get(buildApiUrl('/cost-centers/departments'), {
        headers: getAuthHeaders(),
      });
      
      if (response.data.success) {
        setDepartments(response.data.data);
      } else {
        toast.error('Erro ao carregar departamentos');
      }
    } catch (error: any) {
      console.error('Erro ao carregar departamentos:', error);
      toast.error(error.response?.data?.message || 'Erro ao carregar departamentos');
    }
  };

  const loadUsers = async () => {
    try {
      const response = await axios.get(buildApiUrl('/users'), {
        headers: getAuthHeaders(),
      });
      
      if (response.data.success) {
        setUsers(response.data.data);
      }
    } catch (error: any) {
      console.error('Erro ao carregar usuários:', error);
    }
  };

  const handleRefresh = async () => {
    try {
      setIsRefreshing(true);
      await loadDepartments();
      toast.success('Departamentos atualizados!');
    } catch (error) {
      toast.error('Erro ao atualizar departamentos');
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleCreate = () => {
    setSelectedDepartment(null);
    setIsModalOpen(true);
  };

  const handleEdit = (department: Department) => {
    setSelectedDepartment(department);
    setIsModalOpen(true);
  };

  const handleDelete = async (department: Department) => {
    if (!window.confirm(`Tem certeza que deseja ${department.isActive ? 'desativar' : 'ativar'} o departamento "${department.name}"?`)) {
      return;
    }

    try {
      const response = await axios.put(
        buildApiUrl(`/cost-centers/departments/${department.id}`),
        { isActive: !department.isActive },
        { headers: getAuthHeaders() }
      );
      
      if (response.data.success) {
        toast.success(`Departamento ${department.isActive ? 'desativado' : 'ativado'} com sucesso!`);
        await loadDepartments();
      } else {
        throw new Error(response.data.message || 'Erro ao alterar status do departamento');
      }
    } catch (error: any) {
      console.error('Erro ao alterar status do departamento:', error);
      toast.error(error.response?.data?.message || 'Erro ao alterar status do departamento');
    }
  };

  const handleSave = async (data: any) => {
    try {
      if (selectedDepartment) {
        const response = await axios.put(
          buildApiUrl(`/cost-centers/departments/${selectedDepartment.id}`),
          data,
          { headers: getAuthHeaders() }
        );
        
        if (response.data.success) {
          toast.success('Departamento atualizado com sucesso!');
          await loadDepartments();
        } else {
          throw new Error(response.data.message || 'Erro ao atualizar departamento');
        }
      } else {
        const response = await axios.post(
          buildApiUrl('/cost-centers/departments'),
          data,
          { headers: getAuthHeaders() }
        );
        
        if (response.data.success) {
          toast.success('Departamento criado com sucesso!');
          await loadDepartments();
        } else {
          throw new Error(response.data.message || 'Erro ao criar departamento');
        }
      }
      setIsModalOpen(false);
      setSelectedDepartment(null);
    } catch (error: any) {
      console.error('Erro ao salvar departamento:', error);
      toast.error(error.response?.data?.message || 'Erro ao salvar departamento');
    }
  };

  const filteredDepartments = departments.filter((dept) => {
    const matchesCard =
      cardFilter === 'total' ||
      (cardFilter === 'active' && dept.isActive) ||
      (cardFilter === 'inactive' && !dept.isActive);
    const matchesSearch =
      dept.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (dept.description && dept.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (dept.manager && dept.manager.name.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && dept.isActive) ||
      (statusFilter === 'inactive' && !dept.isActive);
    return matchesCard && matchesSearch && matchesStatus;
  });

  const totalCentros = departments.reduce((acc, d) => acc + (d._count?.costCenters || 0), 0);
  const totalUsers = departments.reduce((acc, d) => acc + (d._count?.users || 0), 0);
  const activeCount = departments.filter((d) => d.isActive).length;
  const inactiveCount = departments.length - activeCount;

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center min-h-[60vh]">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className={clsx(DesignTokens.spacing.section, 'w-full min-w-0')}>
      <PageToolbar
        searchPlaceholder="Buscar por nome, descrição ou gestor..."
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        primaryActionIcon={Plus as any}
        primaryActionLabel="Novo Departamento"
        onPrimaryAction={handleCreate}
        showPrimaryAction
        customActions={
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className={clsx(DesignTokens.japhub.button.secondary, 'disabled:opacity-50 disabled:cursor-not-allowed')}
          >
            {isRefreshing ? <LoadingSpinner size="sm" color="gray" /> : <RefreshCw className="h-4 w-4" strokeWidth={2} />}
            <span>Atualizar</span>
          </button>
        }
        rightActions={
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={clsx(DesignTokens.japhub.form.control, 'h-10 !w-auto !rounded-lg')}
          >
            <option value="all">Todos os status</option>
            <option value="active">Ativos</option>
            <option value="inactive">Inativos</option>
          </select>
        }
      />

      <section className={clsx('mb-3', DesignTokens.spacing.section)}>
        <h2 className={clsx(DesignTokens.japhub.card.sectionLabel, 'mb-2')}>Resumo</h2>
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <button
            type="button"
            onClick={() => setCardFilter('total')}
            className={clsx(
              DesignTokens.border.radius,
              DesignTokens.card.paddingSmall,
              'shadow-card',
              DesignTokens.animation.transition,
              'border text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-offset-2',
              cardFilter === 'total'
                ? 'border-japhub-gray-dark bg-japhub-gray-dark ring-1 ring-japhub-gray-dark/30'
                : 'border-gray-200 bg-white hover:shadow-md hover:border-japhub-gray-dark/30'
            )}
          >
            <div className="flex items-center gap-3">
              <div className={clsx('w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0', cardFilter === 'total' ? 'bg-white/20' : 'bg-japhub-gray-dark')}>
                <Building2 className="h-4 w-4 text-white" strokeWidth={2} />
              </div>
              <div className="min-w-0">
                <p className={clsx(DesignTokens.typography.sectionSubtitle, 'truncate', cardFilter === 'total' ? '!text-white/90' : '!text-japhub-gray-medium')}>Total</p>
                <p className={clsx(DesignTokens.typography.valueSmall, 'tabular-nums', cardFilter === 'total' ? '!text-white' : '!text-japhub-text')}>{departments.length}</p>
              </div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setCardFilter('active')}
            className={clsx(
              DesignTokens.border.radius,
              DesignTokens.card.paddingSmall,
              'shadow-card',
              DesignTokens.animation.transition,
              'border text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-offset-2',
              cardFilter === 'active'
                ? 'border-success-500 bg-success-50 ring-1 ring-success-500/40'
                : 'border-gray-200 bg-white hover:shadow-md hover:border-success-300'
            )}
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-success-100 flex items-center justify-center flex-shrink-0">
                <CheckCircle className="h-4 w-4 text-success-600" strokeWidth={2} />
              </div>
              <div className="min-w-0">
                <p className={clsx(DesignTokens.typography.sectionSubtitle, 'truncate !text-japhub-gray-medium')}>Ativos</p>
                <p className={clsx(DesignTokens.typography.valueSmall, 'tabular-nums !text-japhub-text')}>{activeCount}</p>
              </div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setCardFilter('inactive')}
            className={clsx(
              DesignTokens.border.radius,
              DesignTokens.card.paddingSmall,
              'shadow-card',
              DesignTokens.animation.transition,
              'border text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-offset-2',
              cardFilter === 'inactive'
                ? 'border-error-500 bg-error-50 ring-1 ring-error-500/40'
                : 'border-gray-200 bg-white hover:shadow-md hover:border-error-300'
            )}
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-error-100 flex items-center justify-center flex-shrink-0">
                <XCircle className="h-4 w-4 text-error-600" strokeWidth={2} />
              </div>
              <div className="min-w-0">
                <p className={clsx(DesignTokens.typography.sectionSubtitle, 'truncate !text-japhub-gray-medium')}>Inativos</p>
                <p className={clsx(DesignTokens.typography.valueSmall, 'tabular-nums !text-japhub-text')}>{inactiveCount}</p>
              </div>
            </div>
          </button>
          <div className={clsx(DesignTokens.japhub.card.baseBordered, DesignTokens.card.paddingSmall)}>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-japhub-gray-dark flex items-center justify-center flex-shrink-0">
                <DollarSign className="h-4 w-4 text-white" strokeWidth={2} />
              </div>
              <div className="min-w-0">
                <p className={clsx(DesignTokens.typography.sectionSubtitle, 'truncate !text-japhub-gray-medium')}>Centros de Custo</p>
                <p className={clsx(DesignTokens.typography.valueSmall, 'tabular-nums !text-japhub-text')}>{totalCentros}</p>
              </div>
            </div>
          </div>
          <div className={clsx(DesignTokens.japhub.card.baseBordered, DesignTokens.card.paddingSmall)}>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-japhub-gray-light flex items-center justify-center flex-shrink-0">
                <Users className="h-4 w-4 text-japhub-text" strokeWidth={2} />
              </div>
              <div className="min-w-0">
                <p className={clsx(DesignTokens.typography.sectionSubtitle, 'truncate !text-japhub-gray-medium')}>Usuários</p>
                <p className={clsx(DesignTokens.typography.valueSmall, 'tabular-nums !text-japhub-text')}>{totalUsers}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {filteredDepartments.length === 0 ? (
        <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-12 text-center')}>
          <div className="w-12 h-12 rounded-xl bg-japhub-gray-dark flex items-center justify-center mx-auto mb-4">
            <Building2 className="h-6 w-6 text-white" strokeWidth={2} />
          </div>
          <h3 className={clsx(DesignTokens.typography.label, 'text-base mb-2')}>
            {searchTerm || statusFilter !== 'all' || cardFilter !== 'total'
              ? 'Nenhum departamento encontrado'
              : 'Nenhum departamento cadastrado'}
          </h3>
          <p className={clsx(DesignTokens.typography.bodySmall, 'mb-4')}>
            {searchTerm || statusFilter !== 'all' || cardFilter !== 'total'
              ? 'Tente ajustar os filtros de busca'
              : 'Comece criando seu primeiro departamento'}
          </p>
          {!searchTerm && statusFilter === 'all' && cardFilter === 'total' && (
            <button
              type="button"
              onClick={handleCreate}
              className={clsx(DesignTokens.japhub.button.primary, 'inline-flex items-center gap-2')}
            >
              <Plus className="h-4 w-4" strokeWidth={2} />
              Criar Departamento
            </button>
          )}
        </section>
      ) : (
        <section className={clsx(DesignTokens.japhub.card.base, 'overflow-hidden min-w-0')}>
          <div className="overflow-hidden min-w-0 w-full">
            <table className="w-full table-fixed divide-y divide-gray-200">
              <thead className="bg-japhub-gray-dark border-b-2 border-japhub-gray-dark">
                <tr>
                  <th scope="col" className={clsx(DesignTokens.typography.sectionSubtitle, '!text-white px-3 py-2.5 text-left')}>
                    Departamento
                  </th>
                  <th scope="col" className={clsx(DesignTokens.typography.sectionSubtitle, '!text-white px-3 py-2.5 text-left')}>
                    Gestor
                  </th>
                  <th scope="col" className={clsx(DesignTokens.typography.sectionSubtitle, '!text-white px-3 py-2.5 text-left')}>
                    Centros de Custo
                  </th>
                  <th scope="col" className={clsx(DesignTokens.typography.sectionSubtitle, '!text-white px-3 py-2.5 text-left')}>
                    Centro (ano {currentYear})
                  </th>
                  <th scope="col" className={clsx(DesignTokens.typography.sectionSubtitle, '!text-white px-3 py-2.5 text-left')}>
                    Usuários
                  </th>
                  <th scope="col" className={clsx(DesignTokens.typography.sectionSubtitle, '!text-white px-3 py-2.5 text-left')}>
                    Status
                  </th>
                  <th scope="col" className={clsx(DesignTokens.typography.sectionSubtitle, '!text-white px-3 py-2.5 text-right')}>
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredDepartments.map((department) => (
                  <tr key={department.id} className={clsx('hover:bg-japhub-gray-light/50', DesignTokens.animation.transition)}>
                    <td className="px-3 py-2.5">
                      <div className="min-w-0">
                        <div className={clsx(DesignTokens.typography.label, 'truncate')}>{department.name}</div>
                        {department.description && (
                          <div className={clsx(DesignTokens.typography.bodySmall, 'text-xs truncate')}>{department.description}</div>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      {department.manager ? (
                        <div className="flex items-center gap-2 min-w-0">
                          <User className="h-4 w-4 text-japhub-gray-medium flex-shrink-0" strokeWidth={2} />
                          <div className="min-w-0">
                            <div className={clsx(DesignTokens.typography.label, 'truncate')}>
                              {department.manager.name}
                            </div>
                            <div className={clsx(DesignTokens.typography.bodySmall, 'text-xs truncate')}>{department.manager.email}</div>
                          </div>
                        </div>
                      ) : (
                        <span className={DesignTokens.typography.bodySmall}>Sem gestor</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <DollarSign className="h-4 w-4 text-japhub-gray-medium flex-shrink-0" strokeWidth={2} />
                        <span className={clsx(DesignTokens.typography.bodySmall, 'tabular-nums !text-japhub-text')}>
                          {department._count?.costCenters || 0}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 min-w-0">
                      {(() => {
                        const centers = department.costCenters || [];
                        const currentYearCenters = centers.filter(cc => cc.budgetYear === currentYear);
                        const hasMultiple = currentYearCenters.length > 1;
                        const selected =
                          currentYearCenters.sort((a, b) =>
                            new Date(b.updatedAt || '').getTime() - new Date(a.updatedAt || '').getTime()
                          )[0];
                        if (hasMultiple) {
                          return (
                            <div className="flex flex-col gap-1 text-sm min-w-0">
                              <span className={clsx(DesignTokens.border.radiusSmall, 'inline-flex items-center px-2 py-1 bg-error-50 text-error-700 border border-error-200 text-xs')}>
                                {currentYearCenters.length} centros em {currentYear}
                              </span>
                              {selected && (
                                <span className={clsx(DesignTokens.typography.bodySmall, 'text-xs truncate')}>
                                  Preferido: {selected.code} · {selected.budgetYear}
                                </span>
                              )}
                            </div>
                          );
                        }
                        if (selected) {
                          const lastUpload =
                            (selected.metadata && selected.metadata.lastUpload) ||
                            selected.updatedAt;
                          return (
                            <div className="min-w-0">
                              <div className={clsx(DesignTokens.typography.label, 'truncate')}>{selected.code}</div>
                              <div className={clsx(DesignTokens.typography.bodySmall, 'text-xs truncate')}>
                                Ano {selected.budgetYear}
                                {lastUpload ? ` · Atualizado ${new Date(lastUpload).toLocaleDateString('pt-BR')}` : ''}
                              </div>
                            </div>
                          );
                        }
                        return <span className={DesignTokens.typography.bodySmall}>Nenhum centro em {currentYear}</span>;
                      })()}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-japhub-gray-medium flex-shrink-0" strokeWidth={2} />
                        <span className={clsx(DesignTokens.typography.bodySmall, 'tabular-nums !text-japhub-text')}>
                          {department._count?.users || 0}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      {department.isActive ? (
                        <span className={clsx(DesignTokens.border.radiusSmall, 'inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-success-100 text-success-800')}>
                          <CheckCircle className="h-3 w-3" strokeWidth={2} />
                          Ativo
                        </span>
                      ) : (
                        <span className={clsx(DesignTokens.border.radiusSmall, 'inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-error-100 text-error-800')}>
                          <XCircle className="h-3 w-3" strokeWidth={2} />
                          Inativo
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right text-sm font-medium">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setSelectedDepartmentForDetail(department)}
                          className={DesignTokens.button.icon}
                          title="Gerenciar Centros de Custo"
                        >
                          <Eye className="h-4 w-4" strokeWidth={2} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEdit(department)}
                          className={DesignTokens.button.icon}
                          title="Editar"
                        >
                          <Edit className="h-4 w-4" strokeWidth={2} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(department)}
                          className={clsx(
                            DesignTokens.button.icon,
                            department.isActive
                              ? '!text-error-600 hover:!bg-error-50'
                              : '!text-success-600 hover:!bg-success-50'
                          )}
                          title={department.isActive ? 'Desativar' : 'Ativar'}
                        >
                          {department.isActive ? (
                            <XCircle className="h-4 w-4" strokeWidth={2} />
                          ) : (
                            <CheckCircle className="h-4 w-4" strokeWidth={2} />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {isModalOpen && (
        <DepartmentModal
          department={selectedDepartment}
          users={users}
          onClose={() => {
            setIsModalOpen(false);
            setSelectedDepartment(null);
          }}
          onSave={handleSave}
        />
      )}

      {selectedDepartmentForDetail && (
        <DepartmentDetailModal
          department={selectedDepartmentForDetail}
          onClose={() => setSelectedDepartmentForDetail(null)}
          onRefresh={loadData}
        />
      )}
    </div>
  );
};
