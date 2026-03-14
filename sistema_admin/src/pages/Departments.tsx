import React, { useState, useEffect } from 'react';
import {
  Plus,
  Search,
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
import { buildApiUrl, getAuthHeaders } from '../utils/apiConfig';
import { LoadingSpinner } from '@japhub/shared';
import { DepartmentModal } from '../components/departments/DepartmentModal';
import { DepartmentDetailModal } from '../components/departments/DepartmentDetailModal';
import { icons } from '../config/icons';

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
      // Não mostrar erro, apenas log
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
        // Atualizar departamento existente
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
        // Criar novo departamento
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
      <div className="min-h-full bg-japhub-gray-light flex flex-col items-center justify-center py-24">
        <LoadingSpinner size="lg" color="gray" />
        <p className="text-sm font-medium text-japhub-text mt-3">Carregando departamentos...</p>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-japhub-gray-light overflow-x-hidden">
      <div className="max-w-7xl mx-auto w-full min-w-0">
        {/* Header — padrão Japura: ícone ARO 1, botões rounded-xl, japhub-gray-dark */}
        <section className="mb-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center overflow-hidden bg-japhub-gray-dark/10">
                <img src={icons.aro1} alt="" className="w-6 h-6 object-contain" aria-hidden />
              </div>
              <div>
                <h1 className="text-xl font-bold text-japhub-text">Departamentos</h1>
                <p className="text-sm text-japhub-gray-medium mt-0.5">
                  Gerencie os departamentos e setores da organização
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                type="button"
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-japhub-text shadow-sm transition-colors hover:bg-japhub-gray-light hover:border-japhub-gray-dark/20 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-offset-2"
              >
                {isRefreshing ? (
                  <LoadingSpinner size="sm" color="gray" />
                ) : (
                  <RefreshCw className="h-4 w-4" strokeWidth={2} />
                )}
                <span>Atualizar</span>
              </button>
              <button
                type="button"
                onClick={handleCreate}
                className="inline-flex items-center gap-2 rounded-xl bg-japhub-gray-dark px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-offset-2"
              >
                <Plus className="h-4 w-4" strokeWidth={2} />
                <span>Novo Departamento</span>
              </button>
            </div>
          </div>
        </section>

        {/* Cards de resumo — clicáveis como filtros (Total, Ativos, Inativos) + Centros de Custo */}
        <section className="mb-3">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-japhub-gray-dark mb-2">Resumo</h2>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <button
              type="button"
              onClick={() => setCardFilter('total')}
              className={`rounded-xl border p-4 shadow-sm transition-all text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-offset-2 ${
                cardFilter === 'total'
                  ? 'border-japhub-gray-dark bg-japhub-gray-dark ring-1 ring-japhub-gray-dark/30'
                  : 'border-gray-200 bg-white hover:shadow-md hover:border-japhub-gray-dark/30'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${cardFilter === 'total' ? 'bg-white/20' : 'bg-japhub-gray-dark'}`}>
                  <Building2 className="h-4 w-4 text-white" strokeWidth={2} />
                </div>
                <div className="min-w-0">
                  <p className={`text-xs font-semibold uppercase tracking-wide truncate ${cardFilter === 'total' ? 'text-white/90' : 'text-japhub-gray-medium'}`}>Total</p>
                  <p className={`text-xl font-bold tabular-nums ${cardFilter === 'total' ? 'text-white' : 'text-japhub-text'}`}>{departments.length}</p>
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setCardFilter('active')}
              className={`rounded-xl border p-4 shadow-sm transition-all text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-offset-2 ${
                cardFilter === 'active'
                  ? 'border-success-500 bg-success-50 ring-1 ring-success-500/40'
                  : 'border-gray-200 bg-white hover:shadow-md hover:border-success-300'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-success-100 flex items-center justify-center flex-shrink-0">
                  <CheckCircle className="h-4 w-4 text-success-600" strokeWidth={2} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-japhub-gray-medium truncate">Ativos</p>
                  <p className="text-xl font-bold text-japhub-text tabular-nums">{activeCount}</p>
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setCardFilter('inactive')}
              className={`rounded-xl border p-4 shadow-sm transition-all text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-offset-2 ${
                cardFilter === 'inactive'
                  ? 'border-error-500 bg-error-50 ring-1 ring-error-500/40'
                  : 'border-gray-200 bg-white hover:shadow-md hover:border-error-300'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-error-100 flex items-center justify-center flex-shrink-0">
                  <XCircle className="h-4 w-4 text-error-600" strokeWidth={2} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-japhub-gray-medium truncate">Inativos</p>
                  <p className="text-xl font-bold text-japhub-text tabular-nums">{inactiveCount}</p>
                </div>
              </div>
            </button>
            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-japhub-gray-dark flex items-center justify-center flex-shrink-0">
                  <DollarSign className="h-4 w-4 text-white" strokeWidth={2} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-japhub-gray-medium truncate">Centros de Custo</p>
                  <p className="text-xl font-bold text-japhub-text tabular-nums">{totalCentros}</p>
                </div>
              </div>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-japhub-gray-light flex items-center justify-center flex-shrink-0">
                  <Users className="h-4 w-4 text-japhub-text" strokeWidth={2} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-japhub-gray-medium truncate">Usuários</p>
                  <p className="text-xl font-bold text-japhub-text tabular-nums">{totalUsers}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Filtros */}
        <section className="mb-3">
          <div className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm">
            <div className="flex flex-col lg:flex-row gap-2 lg:items-center">
              <div className="relative flex-1 min-w-0">
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-2.5 text-japhub-gray-medium">
                  <Search className="h-4 w-4" strokeWidth={2} />
                </span>
                <input
                  type="text"
                  placeholder="Buscar por nome, descrição ou gestor..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="input-with-icon-left w-full rounded-xl border border-gray-200 bg-white py-2 pr-3 text-sm text-japhub-text placeholder:text-japhub-gray-medium focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark focus:ring-offset-0"
                />
              </div>
              <div className="flex flex-wrap gap-2 lg:flex-shrink-0">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-japhub-text focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark focus:ring-offset-0"
                >
                  <option value="all">Todos os status</option>
                  <option value="active">Ativos</option>
                  <option value="inactive">Inativos</option>
                </select>
              </div>
            </div>
          </div>
        </section>

        {/* Lista de Departamentos */}
        {filteredDepartments.length === 0 ? (
          <section className="rounded-xl border border-gray-200 bg-white shadow-sm p-12 text-center">
            <div className="w-12 h-12 rounded-xl bg-japhub-gray-dark flex items-center justify-center mx-auto mb-4">
              <Building2 className="h-6 w-6 text-white" strokeWidth={2} />
            </div>
            <h3 className="text-base font-semibold text-japhub-text mb-2">
              {searchTerm || statusFilter !== 'all' || cardFilter !== 'total'
                ? 'Nenhum departamento encontrado'
                : 'Nenhum departamento cadastrado'}
            </h3>
            <p className="text-sm text-japhub-gray-medium mb-4">
              {searchTerm || statusFilter !== 'all' || cardFilter !== 'total'
                ? 'Tente ajustar os filtros de busca'
                : 'Comece criando seu primeiro departamento'}
            </p>
            {!searchTerm && statusFilter === 'all' && cardFilter === 'total' && (
              <button
                type="button"
                onClick={handleCreate}
                className="inline-flex items-center gap-2 rounded-xl bg-japhub-gray-dark px-4 py-2 text-sm font-semibold text-white shadow-sm hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-offset-2"
              >
                <Plus className="h-4 w-4" strokeWidth={2} />
                Criar Departamento
              </button>
            )}
          </section>
        ) : (
          <section className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden min-w-0">
            <div className="overflow-hidden min-w-0 w-full">
              <table className="w-full table-fixed divide-y divide-gray-200">
                <thead className="bg-japhub-gray-dark border-b-2 border-japhub-gray-dark">
                <tr>
                  <th scope="col" className="px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-widest text-white">
                    Departamento
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-widest text-white">
                    Gestor
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-widest text-white">
                    Centros de Custo
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-widest text-white">
                    Centro (ano {currentYear})
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-widest text-white">
                    Usuários
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-widest text-white">
                    Status
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right text-xs font-semibold uppercase tracking-widest text-white">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredDepartments.map((department) => (
                  <tr key={department.id} className="hover:bg-gray-50">
                    <td className="px-3 py-2.5">
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-japhub-text truncate">{department.name}</div>
                        {department.description && (
                          <div className="text-xs text-japhub-gray-medium truncate">{department.description}</div>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      {department.manager ? (
                        <div className="flex items-center gap-2 min-w-0">
                          <User className="h-4 w-4 text-japhub-gray-medium flex-shrink-0" strokeWidth={2} />
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-japhub-text truncate">
                              {department.manager.name}
                            </div>
                            <div className="text-xs text-japhub-gray-medium truncate">{department.manager.email}</div>
                          </div>
                        </div>
                      ) : (
                        <span className="text-sm text-japhub-gray-medium">Sem gestor</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <DollarSign className="h-4 w-4 text-japhub-gray-medium flex-shrink-0" strokeWidth={2} />
                        <span className="text-sm text-japhub-text tabular-nums">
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
                            <span className="inline-flex items-center px-2 py-1 rounded-lg bg-error-50 text-error-700 border border-error-200 text-xs">
                              {currentYearCenters.length} centros em {currentYear}
                            </span>
                            {selected && (
                              <span className="text-xs text-japhub-gray-medium truncate">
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
                          <div className="text-sm text-japhub-text min-w-0">
                            <div className="font-medium truncate">{selected.code}</div>
                            <div className="text-japhub-gray-medium text-xs truncate">
                              Ano {selected.budgetYear}
                              {lastUpload ? ` · Atualizado ${new Date(lastUpload).toLocaleDateString('pt-BR')}` : ''}
                            </div>
                          </div>
                        );
                      }
                      return <span className="text-sm text-japhub-gray-medium">Nenhum centro em {currentYear}</span>;
                    })()}
                  </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-japhub-gray-medium flex-shrink-0" strokeWidth={2} />
                        <span className="text-sm text-japhub-text tabular-nums">
                          {department._count?.users || 0}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      {department.isActive ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-success-100 text-success-800">
                          <CheckCircle className="h-3 w-3" strokeWidth={2} />
                          Ativo
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-error-100 text-error-800">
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
                          className="p-2 rounded-xl text-japhub-text hover:bg-japhub-gray-light focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-inset"
                          title="Gerenciar Centros de Custo"
                        >
                          <Eye className="h-4 w-4" strokeWidth={2} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEdit(department)}
                          className="p-2 rounded-xl text-japhub-text hover:bg-japhub-gray-light focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-inset"
                          title="Editar"
                        >
                          <Edit className="h-4 w-4" strokeWidth={2} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(department)}
                          className={`p-2 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-inset ${
                            department.isActive
                              ? 'text-error-600 hover:bg-error-50 focus-visible:ring-error-500'
                              : 'text-success-600 hover:bg-success-50 focus-visible:ring-success-500'
                          }`}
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

        {/* Department Edit Modal */}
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

        {/* Department Detail Modal */}
        {selectedDepartmentForDetail && (
          <DepartmentDetailModal
            department={selectedDepartmentForDetail}
            onClose={() => setSelectedDepartmentForDetail(null)}
            onRefresh={loadData}
          />
        )}
      </div>
    </div>
  );
};

