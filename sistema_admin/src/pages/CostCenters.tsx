import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Edit, 
  Trash2,
  Building2,
  DollarSign,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Calendar,
  RefreshCw,
} from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { API_BASE_URL, getAuthHeaders } from '../utils/apiConfig';
import { ModernLoading } from '../components/ui/ModernLoading';
import { CostCenterModal } from '../components/cost-centers/CostCenterModal';

interface CostCenter {
  id: string;
  code: string;
  description?: string;
  departmentId: string;
  budgetYear: number;
  budgetTotal: number;
  tolerancePercentage?: number;
  priority?: number;
  department?: {
    id: string;
    name: string;
  };
  balances?: Array<{
    budgetYear: number;
    budgetTotal: number;
    budgetCommitted: number;
    budgetSpent: number;
    budgetAvailable: number;
  }>;
  metadata?: any;
}

interface Department {
  id: string;
  name: string;
  description?: string;
}

export const CostCenters: React.FC = () => {
  const [costCenters, setCostCenters] = useState<CostCenter[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCostCenter, setSelectedCostCenter] = useState<CostCenter | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState<string>('all');
  const [yearFilter, setYearFilter] = useState<number>(new Date().getFullYear());

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [yearFilter]);

  const loadData = async () => {
    try {
      setIsLoading(true);
      await Promise.all([loadCostCenters(), loadDepartments()]);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadCostCenters = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/cost-centers/cost-centers`, {
        headers: getAuthHeaders(),
        params: {
          budgetYear: yearFilter,
          moduleName: 'japfinance', // Sistema admin sempre usa japfinance
        },
      });
      
      if (response.data.success) {
        setCostCenters(response.data.data);
      } else {
        toast.error('Erro ao carregar centros de custo');
      }
    } catch (error: any) {
      console.error('Erro ao carregar centros de custo:', error);
      toast.error(error.response?.data?.message || 'Erro ao carregar centros de custo');
    }
  };

  const loadDepartments = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/cost-centers/departments`, {
        headers: getAuthHeaders(),
      });
      
      if (response.data.success) {
        setDepartments(response.data.data);
      }
    } catch (error: any) {
      console.error('Erro ao carregar departamentos:', error);
    }
  };

  const handleRefresh = async () => {
    try {
      setIsRefreshing(true);
      await loadCostCenters();
      toast.success('Centros de custo atualizados!');
    } catch (error) {
      toast.error('Erro ao atualizar centros de custo');
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleCreate = () => {
    setSelectedCostCenter(null);
    setIsModalOpen(true);
  };

  const handleEdit = (costCenter: CostCenter) => {
    setSelectedCostCenter(costCenter);
    setIsModalOpen(true);
  };

  const handleDelete = async (costCenter: CostCenter) => {
    if (!window.confirm(`Tem certeza que deseja excluir o centro de custo "${costCenter.code}"?\n\nEsta ação não pode ser desfeita e só será permitida se não houver solicitações de pagamento vinculadas.`)) {
      return;
    }

    try {
      const response = await axios.delete(
        `${API_BASE_URL}/cost-centers/cost-centers/${costCenter.id}`,
        { headers: getAuthHeaders() }
      );
      
      if (response.data.success) {
        toast.success('Centro de custo excluído com sucesso!');
        await loadCostCenters();
      } else {
        throw new Error(response.data.message || 'Erro ao excluir centro de custo');
      }
    } catch (error: any) {
      console.error('Erro ao excluir centro de custo:', error);
      toast.error(error.response?.data?.message || 'Erro ao excluir centro de custo');
    }
  };

  const handleSave = async (
    data: {
      code: string;
      description?: string;
      departmentId: string;
      budgetYear: number;
      budgetTotal: number;
      tolerancePercentage?: number;
      priority?: number;
    },
    file?: File
  ) => {
    try {
      if (selectedCostCenter) {
        // Atualizar centro de custo existente
        const response = await axios.put(
          `${API_BASE_URL}/cost-centers/cost-centers/${selectedCostCenter.id}`,
          data,
          { headers: getAuthHeaders() }
        );
        
        if (response.data.success) {
          toast.success('Centro de custo atualizado com sucesso!');
          await loadCostCenters();
        } else {
          throw new Error(response.data.message || 'Erro ao atualizar centro de custo');
        }
      } else {
        // Criar novo centro de custo
        const response = await axios.post(
          `${API_BASE_URL}/cost-centers/cost-centers`,
          data,
          { headers: getAuthHeaders() }
        );
        
        if (response.data.success) {
          const newCostCenter = response.data.data;

          // Se houver arquivo, fazer upload automaticamente após criar
          if (file) {
            try {
              const formData = new FormData();
              formData.append('file', file);

              const uploadResponse = await axios.post(
                `${API_BASE_URL}/cost-centers/cost-centers/${newCostCenter.id}/spreadsheet`,
                formData,
                {
                  headers: {
                    ...getAuthHeaders(),
                    'Content-Type': 'multipart/form-data',
                  },
                }
              );

              if (uploadResponse.data.success) {
                const processing = uploadResponse.data.data?.processing || {};
                toast.success(
                  `Centro de custo criado e planilha processada! ${processing.processedItems || 0} itens processados.`
                );
              } else {
                toast.error('Centro de custo criado, mas erro ao processar planilha');
              }
            } catch (uploadError: any) {
              // Centro de custo foi criado, mas upload falhou
              const errorMessage = uploadError.response?.data?.message || 'Erro desconhecido';
              toast.error(`Centro de custo criado, mas erro ao processar planilha: ${errorMessage}`);
            }
          } else {
            toast.success('Centro de custo criado com sucesso!');
          }

          await loadCostCenters();
        } else {
          throw new Error(response.data.message || 'Erro ao criar centro de custo');
        }
      }
      setIsModalOpen(false);
      setSelectedCostCenter(null);
    } catch (error: any) {
      console.error('Erro ao salvar centro de custo:', error);
      toast.error(error.response?.data?.message || 'Erro ao salvar centro de custo');
    }
  };

  const filteredCostCenters = costCenters.filter(cc => {
    const matchesSearch = cc.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (cc.description && cc.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
                         (cc.department && cc.department.name.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesDepartment = departmentFilter === 'all' || cc.departmentId === departmentFilter;
    const matchesYear = cc.budgetYear === yearFilter;
    
    return matchesSearch && matchesDepartment && matchesYear;
  });

  // Calcular estatísticas
  const stats = {
    total: costCenters.length,
    totalBudget: costCenters.reduce((sum, cc) => sum + (cc.budgetTotal || 0), 0),
    totalAvailable: costCenters.reduce((sum, cc) => {
      const balance = cc.balances?.[0];
      return sum + (balance?.budgetAvailable || 0);
    }, 0),
    withAlerts: costCenters.filter(cc => {
      const balance = cc.balances?.[0];
      return balance && balance.budgetAvailable < 0;
    }).length,
  };

  if (isLoading) {
    return <ModernLoading text="Carregando centros de custo..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Centros de Custo</h1>
          <p className="mt-1 text-sm text-gray-500">
            Gerencie os centros de custo e seus orçamentos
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
            Novo Centro de Custo
          </button>
        </div>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-lg shadow p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar por código, descrição ou departamento..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
          <div>
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              <option value="all">Todos os departamentos</option>
              {departments.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <select
              value={yearFilter}
              onChange={(e) => setYearFilter(Number(e.target.value))}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i).map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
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
              <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
            </div>
            <Building2 className="h-8 w-8 text-gray-400" />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Orçamento Total</p>
              <p className="text-2xl font-bold text-blue-600">
                {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(stats.totalBudget)}
              </p>
            </div>
            <DollarSign className="h-8 w-8 text-blue-400" />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Disponível</p>
              <p className={`text-2xl font-bold ${stats.totalAvailable >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(stats.totalAvailable)}
              </p>
            </div>
            {stats.totalAvailable >= 0 ? (
              <TrendingUp className="h-8 w-8 text-green-400" />
            ) : (
              <TrendingDown className="h-8 w-8 text-red-400" />
            )}
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Com Alertas</p>
              <p className="text-2xl font-bold text-red-600">{stats.withAlerts}</p>
            </div>
            <AlertTriangle className="h-8 w-8 text-red-400" />
          </div>
        </div>
      </div>

      {/* Lista de Centros de Custo */}
      {filteredCostCenters.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <Building2 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {searchTerm || departmentFilter !== 'all' 
              ? 'Nenhum centro de custo encontrado' 
              : 'Nenhum centro de custo cadastrado'}
          </h3>
          <p className="text-sm text-gray-500 mb-4">
            {searchTerm || departmentFilter !== 'all'
              ? 'Tente ajustar os filtros de busca'
              : 'Comece criando seu primeiro centro de custo'}
          </p>
          {!searchTerm && departmentFilter === 'all' && (
            <button
              onClick={handleCreate}
              className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 inline-flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Criar Centro de Custo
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
                    Código
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Descrição
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Departamento
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Ano
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Orçamento Total
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Disponível
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredCostCenters.map((costCenter) => {
                  const balance = costCenter.balances?.[0];
                  const available = balance?.budgetAvailable || 0;
                  const isNegative = available < 0;

                  return (
                    <tr key={costCenter.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">{costCenter.code}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">
                          {costCenter.description || '-'}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {costCenter.department?.name || '-'}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-gray-400" />
                          <span className="text-sm text-gray-900">{costCenter.budgetYear}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(costCenter.budgetTotal || 0)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className={`text-sm font-medium ${isNegative ? 'text-red-600' : 'text-green-600'}`}>
                          {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(available)}
                        </div>
                        {isNegative && (
                          <div className="flex items-center gap-1 mt-1">
                            <AlertTriangle className="h-3 w-3 text-red-500" />
                            <span className="text-xs text-red-500">Saldo negativo</span>
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleEdit(costCenter)}
                            className="text-primary-600 hover:text-primary-900 p-1 rounded hover:bg-primary-50"
                            title="Editar"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(costCenter)}
                            className="text-red-600 hover:text-red-900 p-1 rounded hover:bg-red-50"
                            title="Excluir"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal */}
      {isModalOpen && (
        <CostCenterModal
          costCenter={selectedCostCenter}
          departments={departments}
          onClose={() => {
            setIsModalOpen(false);
            setSelectedCostCenter(null);
          }}
          onSave={handleSave}
          onRefresh={loadCostCenters}
        />
      )}
    </div>
  );
};

