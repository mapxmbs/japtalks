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
  Eye
} from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { buildApiUrl, getAuthHeaders } from '../utils/apiConfig';
import { ModernLoading } from '../components/ui/ModernLoading';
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

  const filteredDepartments = departments.filter(dept => {
    const matchesSearch = dept.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (dept.description && dept.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
                         (dept.manager && dept.manager.name.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesStatus = statusFilter === 'all' || 
                         (statusFilter === 'active' && dept.isActive) ||
                         (statusFilter === 'inactive' && !dept.isActive);
    
    return matchesSearch && matchesStatus;
  });

  if (isLoading) {
    return <ModernLoading text="Carregando departamentos..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Departamentos</h1>
          <p className="mt-1 text-sm text-gray-500">
            Gerencie os departamentos e setores da organização
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            Atualizar
          </button>
          <button
            onClick={handleCreate}
            className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Novo Departamento
          </button>
        </div>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-lg shadow p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar por nome, descrição ou gestor..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="all">Todos os status</option>
              <option value="active">Ativos</option>
              <option value="inactive">Inativos</option>
            </select>
          </div>
        </div>
      </div>

      {/* Estatísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total</p>
              <p className="text-2xl font-bold text-gray-900">{departments.length}</p>
            </div>
            <Building2 className="h-8 w-8 text-gray-400" />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Ativos</p>
              <p className="text-2xl font-bold text-green-600">
                {departments.filter(d => d.isActive).length}
              </p>
            </div>
            <CheckCircle className="h-8 w-8 text-green-400" />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Centros de Custo</p>
              <p className="text-2xl font-bold text-blue-600">
                {departments.reduce((acc, d) => acc + (d._count?.costCenters || 0), 0)}
              </p>
            </div>
            <DollarSign className="h-8 w-8 text-blue-400" />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Usuários</p>
              <p className="text-2xl font-bold text-purple-600">
                {departments.reduce((acc, d) => acc + (d._count?.users || 0), 0)}
              </p>
            </div>
            <Users className="h-8 w-8 text-purple-400" />
          </div>
        </div>
      </div>

      {/* Lista de Departamentos */}
      {filteredDepartments.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <Building2 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {searchTerm || statusFilter !== 'all' 
              ? 'Nenhum departamento encontrado' 
              : 'Nenhum departamento cadastrado'}
          </h3>
          <p className="text-sm text-gray-500 mb-4">
            {searchTerm || statusFilter !== 'all'
              ? 'Tente ajustar os filtros de busca'
              : 'Comece criando seu primeiro departamento'}
          </p>
          {!searchTerm && statusFilter === 'all' && (
            <button
              onClick={handleCreate}
              className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 inline-flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Criar Departamento
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Departamento
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Gestor
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Centros de Custo
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Centro (ano {currentYear})
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Usuários
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredDepartments.map((department) => (
                  <tr key={department.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">{department.name}</div>
                        {department.description && (
                          <div className="text-sm text-gray-500">{department.description}</div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {department.manager ? (
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-gray-400" />
                          <div>
                            <div className="text-sm font-medium text-gray-900">
                              {department.manager.name}
                            </div>
                            <div className="text-sm text-gray-500">{department.manager.email}</div>
                          </div>
                        </div>
                      ) : (
                        <span className="text-sm text-gray-400">Sem gestor</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <DollarSign className="h-4 w-4 text-gray-400" />
                        <span className="text-sm text-gray-900">
                          {department._count?.costCenters || 0}
                        </span>
                      </div>
                    </td>
                  <td className="px-6 py-4 whitespace-nowrap">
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
                          <div className="flex flex-col gap-1 text-sm">
                            <span className="inline-flex items-center px-2 py-1 rounded bg-red-50 text-red-700 border border-red-200">
                              {currentYearCenters.length} centros em {currentYear}
                            </span>
                            {selected && (
                              <span className="text-gray-700">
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
                          <div className="text-sm text-gray-900">
                            <div className="font-medium">{selected.code}</div>
                            <div className="text-gray-500 text-xs">
                              Ano {selected.budgetYear}
                              {lastUpload ? ` · Atualizado ${new Date(lastUpload).toLocaleDateString('pt-BR')}` : ''}
                            </div>
                          </div>
                        );
                      }
                      return <span className="text-sm text-gray-400">Nenhum centro em {currentYear}</span>;
                    })()}
                  </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-gray-400" />
                        <span className="text-sm text-gray-900">
                          {department._count?.users || 0}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {department.isActive ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Ativo
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                          <XCircle className="h-3 w-3 mr-1" />
                          Inativo
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setSelectedDepartmentForDetail(department)}
                          className="text-blue-600 hover:text-blue-900 p-1 rounded hover:bg-blue-50"
                          title="Gerenciar Centros de Custo"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleEdit(department)}
                          className="text-primary-600 hover:text-primary-900 p-1 rounded hover:bg-primary-50"
                          title="Editar"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(department)}
                          className={`p-1 rounded ${
                            department.isActive
                              ? 'text-red-600 hover:text-red-900 hover:bg-red-50'
                              : 'text-green-600 hover:text-green-900 hover:bg-green-50'
                          }`}
                          title={department.isActive ? 'Desativar' : 'Ativar'}
                        >
                          {department.isActive ? (
                            <XCircle className="h-4 w-4" />
                          ) : (
                            <CheckCircle className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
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
  );
};

