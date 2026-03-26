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
  Eye,
} from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import clsx from 'clsx';
import { DesignTokens, LoadingSpinner, PageToolbar, type PageToolbarProps } from '@japhub/shared';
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

interface DepartmentsProps {
  leadingSlot?: React.ReactNode;
}

export const Departments: React.FC<DepartmentsProps> = ({ leadingSlot }) => {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [users, setUsers] = useState<DepartmentUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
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

  const toolbarFilters: PageToolbarProps['filters'] = [
    { id: 'total', label: 'Total', icon: Building2 as any },
    { id: 'active', label: 'Ativos', icon: CheckCircle as any },
    { id: 'inactive', label: 'Inativos', icon: XCircle as any },
  ];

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
        leadingSlot={leadingSlot}
        filters={toolbarFilters}
        activeFilter={cardFilter}
        onFilterChange={(id) => setCardFilter(id as typeof cardFilter)}
        searchPlaceholder="Buscar por nome, descrição ou gestor..."
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        primaryActionIcon={Plus as any}
        primaryActionLabel="Novo Departamento"
        onPrimaryAction={handleCreate}
        showPrimaryAction
      />

      {filteredDepartments.length === 0 ? (
        <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-12 text-center')}>
          <div className={clsx('w-12 h-12 bg-japhub-gray-dark flex items-center justify-center mx-auto mb-4', DesignTokens.border.radius)}>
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
        <section className={clsx(DesignTokens.japhub.card.baseBordered, 'overflow-hidden min-w-0 shadow-card')}>
          <div className="overflow-x-auto min-w-0 w-full">
            <table className="w-full table-fixed divide-y divide-zinc-100">
              <thead className="bg-zinc-50 border-b border-zinc-200">
                <tr>
                  <th scope="col" className={clsx(DesignTokens.japhub.card.sectionLabel, '!text-japhub-gray-dark px-3 py-3 text-left')}>
                    Departamento
                  </th>
                  <th scope="col" className={clsx(DesignTokens.japhub.card.sectionLabel, '!text-japhub-gray-dark px-3 py-3 text-left')}>
                    Gestor
                  </th>
                  <th scope="col" className={clsx(DesignTokens.japhub.card.sectionLabel, '!text-japhub-gray-dark px-3 py-3 text-left')}>
                    Centros de Custo
                  </th>
                  <th scope="col" className={clsx(DesignTokens.japhub.card.sectionLabel, '!text-japhub-gray-dark px-3 py-3 text-left')}>
                    Centro (ano {currentYear})
                  </th>
                  <th scope="col" className={clsx(DesignTokens.japhub.card.sectionLabel, '!text-japhub-gray-dark px-3 py-3 text-left')}>
                    Usuários
                  </th>
                  <th scope="col" className={clsx(DesignTokens.japhub.card.sectionLabel, '!text-japhub-gray-dark px-3 py-3 text-left')}>
                    Status
                  </th>
                  <th scope="col" className={clsx(DesignTokens.japhub.card.sectionLabel, '!text-japhub-gray-dark px-3 py-3 text-right')}>
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-zinc-100">
                {filteredDepartments.map((department) => (
                  <tr key={department.id} className={clsx('hover:bg-zinc-50/80', DesignTokens.animation.transition)}>
                    <td className="px-3 py-3">
                      <div className="min-w-0">
                        <div className={clsx(DesignTokens.typography.label, 'truncate')}>{department.name}</div>
                        {department.description && (
                          <div className={clsx(DesignTokens.typography.bodySmall, 'truncate')}>{department.description}</div>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      {department.manager ? (
                        <div className="flex items-center gap-2 min-w-0">
                          <User className="h-4 w-4 text-japhub-gray-medium flex-shrink-0" strokeWidth={2} />
                          <div className="min-w-0">
                            <div className={clsx(DesignTokens.typography.label, 'truncate')}>
                              {department.manager.name}
                            </div>
                            <div className={clsx(DesignTokens.typography.bodySmall, 'truncate')}>{department.manager.email}</div>
                          </div>
                        </div>
                      ) : (
                        <span className={DesignTokens.typography.bodySmall}>Sem gestor</span>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2">
                        <DollarSign className="h-4 w-4 text-japhub-gray-medium flex-shrink-0" strokeWidth={2} />
                        <span className={clsx(DesignTokens.typography.bodySmall, 'tabular-nums !text-japhub-text')}>
                          {department._count?.costCenters || 0}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-3 min-w-0">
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
                              <span className={clsx(DesignTokens.border.radiusSmall, 'inline-flex items-center px-2 py-1 bg-error-50 text-error-700 border border-error-200 text-sm')}>
                                {currentYearCenters.length} centros em {currentYear}
                              </span>
                              {selected && (
                                <span className={clsx(DesignTokens.typography.bodySmall, 'text-sm truncate')}>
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
                              <div className={clsx(DesignTokens.typography.bodySmall, 'truncate')}>
                                Ano {selected.budgetYear}
                                {lastUpload ? ` · Atualizado ${new Date(lastUpload).toLocaleDateString('pt-BR')}` : ''}
                              </div>
                            </div>
                          );
                        }
                        return <span className={DesignTokens.typography.bodySmall}>Nenhum centro em {currentYear}</span>;
                      })()}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-japhub-gray-medium flex-shrink-0" strokeWidth={2} />
                        <span className={clsx(DesignTokens.typography.bodySmall, 'tabular-nums !text-japhub-text')}>
                          {department._count?.users || 0}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      {department.isActive ? (
                        <span className={clsx(DesignTokens.border.radiusSmall, 'inline-flex items-center gap-1 px-2 py-0.5 text-sm font-medium bg-success-100 text-success-800')}>
                          <CheckCircle className="h-3 w-3" strokeWidth={2} />
                          Ativo
                        </span>
                      ) : (
                        <span className={clsx(DesignTokens.border.radiusSmall, 'inline-flex items-center gap-1 px-2 py-0.5 text-sm font-medium bg-error-100 text-error-800')}>
                          <XCircle className="h-3 w-3" strokeWidth={2} />
                          Inativo
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right">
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
