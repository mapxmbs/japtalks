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
import { LoadingSpinner } from '@japhub/shared';
import { CostCenterModal } from '../components/cost-centers/CostCenterModal';
import { icons } from '../config/icons';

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
    return (
      <div className="min-h-full bg-japhub-gray-light flex flex-col items-center justify-center py-24">
        <LoadingSpinner size="lg" color="gray" />
        <p className="text-sm font-medium text-japhub-gray-dark mt-3">Carregando centros de custo...</p>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-japhub-gray-light overflow-x-hidden">
      <div className="max-w-7xl mx-auto w-full min-w-0">
        <section className="mb-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center overflow-hidden bg-japhub-gray-dark/10">
                <img src={icons.aro1} alt="" className="w-6 h-6 object-contain" aria-hidden />
              </div>
              <div>
                <h1 className="text-xl font-bold text-japhub-black">Centros de Custo</h1>
                <p className="text-sm text-japhub-gray-medium mt-0.5">Gerencie os centros de custo e seus orçamentos</p>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                type="button"
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-japhub-gray-dark shadow-sm hover:bg-japhub-gray-light hover:border-japhub-gray-dark/20 disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-offset-2"
              >
                {isRefreshing ? <LoadingSpinner size="sm" color="gray" /> : <RefreshCw className="h-4 w-4" strokeWidth={2} />}
                <span>Atualizar</span>
              </button>
              <button
                type="button"
                onClick={handleCreate}
                className="inline-flex items-center gap-2 rounded-xl bg-japhub-gray-dark px-4 py-2 text-sm font-semibold text-white shadow-sm hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-offset-2"
              >
                <Plus className="h-4 w-4" strokeWidth={2} />
                <span>Novo Centro de Custo</span>
              </button>
            </div>
          </div>
        </section>

        <section className="mb-3">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-japhub-gray-medium mb-2">Resumo</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-japhub-gray-light flex items-center justify-center flex-shrink-0">
                  <Building2 className="h-4 w-4 text-japhub-gray-dark" strokeWidth={2} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-japhub-gray-medium truncate">Total</p>
                  <p className="text-xl font-bold text-japhub-black tabular-nums">{stats.total}</p>
                </div>
              </div>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-japhub-gray-light flex items-center justify-center flex-shrink-0">
                  <DollarSign className="h-4 w-4 text-japhub-gray-dark" strokeWidth={2} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-japhub-gray-medium truncate">Orçamento Total</p>
                  <p className="text-xl font-bold text-japhub-black tabular-nums truncate">{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(stats.totalBudget)}</p>
                </div>
              </div>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-3">
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${stats.totalAvailable >= 0 ? 'bg-success-100' : 'bg-error-100'}`}>
                  {stats.totalAvailable >= 0 ? <TrendingUp className="h-4 w-4 text-success-600" strokeWidth={2} /> : <TrendingDown className="h-4 w-4 text-error-600" strokeWidth={2} />}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-japhub-gray-medium truncate">Disponível</p>
                  <p className={`text-xl font-bold tabular-nums truncate ${stats.totalAvailable >= 0 ? 'text-success-700' : 'text-error-700'}`}>{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(stats.totalAvailable)}</p>
                </div>
              </div>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-error-100 flex items-center justify-center flex-shrink-0">
                  <AlertTriangle className="h-4 w-4 text-error-600" strokeWidth={2} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-japhub-gray-medium truncate">Com Alertas</p>
                  <p className="text-xl font-bold text-japhub-black tabular-nums">{stats.withAlerts}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mb-3">
          <div className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm">
            <div className="flex flex-col lg:flex-row gap-2 lg:items-center">
              <div className="relative flex-1 min-w-0">
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-2.5 text-japhub-gray-medium">
                  <Search className="h-4 w-4" strokeWidth={2} />
                </span>
                <input
                  type="text"
                  placeholder="Buscar por código, descrição ou departamento..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="input-with-icon-left w-full rounded-xl border border-gray-200 bg-white py-2 pr-3 text-sm text-japhub-black placeholder:text-japhub-gray-medium focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark focus:ring-offset-0"
                />
              </div>
              <div className="flex flex-wrap gap-2 lg:flex-shrink-0">
                <select value={departmentFilter} onChange={(e) => setDepartmentFilter(e.target.value)} className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-japhub-black focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark focus:ring-offset-0">
                  <option value="all">Todos os departamentos</option>
                  {departments.map((dept) => <option key={dept.id} value={dept.id}>{dept.name}</option>)}
                </select>
                <select value={yearFilter} onChange={(e) => setYearFilter(Number(e.target.value))} className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-japhub-black focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark focus:ring-offset-0">
                  {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i).map((year) => <option key={year} value={year}>{year}</option>)}
                </select>
              </div>
            </div>
          </div>
        </section>

        {filteredCostCenters.length === 0 ? (
          <section className="rounded-xl border border-gray-200 bg-white shadow-sm p-12 text-center">
            <div className="w-12 h-12 rounded-xl bg-japhub-gray-light flex items-center justify-center mx-auto mb-4">
              <Building2 className="h-6 w-6 text-japhub-gray-dark" strokeWidth={2} />
            </div>
            <h3 className="text-base font-semibold text-japhub-black mb-2">
              {searchTerm || departmentFilter !== 'all' ? 'Nenhum centro de custo encontrado' : 'Nenhum centro de custo cadastrado'}
            </h3>
            <p className="text-sm text-japhub-gray-medium mb-4">
              {searchTerm || departmentFilter !== 'all' ? 'Tente ajustar os filtros de busca' : 'Comece criando seu primeiro centro de custo'}
            </p>
            {!searchTerm && departmentFilter === 'all' && (
              <button type="button" onClick={handleCreate} className="inline-flex items-center gap-2 rounded-xl bg-japhub-gray-dark px-4 py-2 text-sm font-semibold text-white shadow-sm hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-offset-2">
                <Plus className="h-4 w-4" strokeWidth={2} /> Criar Centro de Custo
              </button>
            )}
          </section>
        ) : (
          <section className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden min-w-0">
            <div className="overflow-hidden min-w-0 w-full">
              <table className="w-full table-fixed divide-y divide-gray-200">
                <thead className="bg-japhub-gray-light">
                  <tr>
                    <th scope="col" className="px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-widest text-japhub-gray-medium">Código</th>
                    <th scope="col" className="px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-widest text-japhub-gray-medium">Descrição</th>
                    <th scope="col" className="px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-widest text-japhub-gray-medium">Departamento</th>
                    <th scope="col" className="px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-widest text-japhub-gray-medium">Ano</th>
                    <th scope="col" className="px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-widest text-japhub-gray-medium">Orçamento</th>
                    <th scope="col" className="px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-widest text-japhub-gray-medium">Disponível</th>
                    <th scope="col" className="px-3 py-2.5 text-right text-xs font-semibold uppercase tracking-widest text-japhub-gray-medium">Ações</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredCostCenters.map((costCenter) => {
                    const balance = costCenter.balances?.[0];
                    const available = balance?.budgetAvailable || 0;
                    const isNegative = available < 0;
                    return (
                      <tr key={costCenter.id} className="hover:bg-gray-50">
                        <td className="px-3 py-2.5"><div className="text-sm font-medium text-japhub-black truncate">{costCenter.code}</div></td>
                        <td className="px-3 py-2.5"><div className="text-sm text-japhub-black truncate">{costCenter.description || '-'}</div></td>
                        <td className="px-3 py-2.5"><div className="text-sm text-japhub-black truncate">{costCenter.department?.name || '-'}</div></td>
                        <td className="px-3 py-2.5">
                          <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-japhub-gray-medium flex-shrink-0" strokeWidth={2} />
                            <span className="text-sm text-japhub-black tabular-nums">{costCenter.budgetYear}</span>
                          </div>
                        </td>
                        <td className="px-3 py-2.5"><div className="text-sm font-medium text-japhub-black tabular-nums">{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(costCenter.budgetTotal || 0)}</div></td>
                        <td className="px-3 py-2.5">
                          <div className={`text-sm font-medium tabular-nums ${isNegative ? 'text-error-600' : 'text-success-600'}`}>{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(available)}</div>
                          {isNegative && <div className="flex items-center gap-1 mt-0.5"><AlertTriangle className="h-3 w-3 text-error-500" strokeWidth={2} /><span className="text-xs text-error-600">Saldo negativo</span></div>}
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button type="button" onClick={() => handleEdit(costCenter)} className="p-2 rounded-xl text-japhub-gray-dark hover:bg-japhub-gray-light focus:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark focus-visible:ring-inset" title="Editar"><Edit className="h-4 w-4" strokeWidth={2} /></button>
                            <button type="button" onClick={() => handleDelete(costCenter)} className="p-2 rounded-xl text-error-600 hover:bg-error-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-error-500 focus-visible:ring-inset" title="Excluir"><Trash2 className="h-4 w-4" strokeWidth={2} /></button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {isModalOpen && (
          <CostCenterModal
            costCenter={selectedCostCenter}
            departments={departments}
            onClose={() => { setIsModalOpen(false); setSelectedCostCenter(null); }}
            onSave={handleSave}
            onRefresh={loadCostCenters}
          />
        )}
      </div>
    </div>
  );
};

