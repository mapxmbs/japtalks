import React, { useState, useEffect } from 'react';
import { 
  Plus, 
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
import clsx from 'clsx';
import { DesignTokens, LoadingSpinner, PageToolbar } from '@japhub/shared';
import { API_BASE_URL, getAuthHeaders } from '../utils/apiConfig';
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
          moduleName: 'japfinance',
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
        const response = await axios.post(
          `${API_BASE_URL}/cost-centers/cost-centers`,
          data,
          { headers: getAuthHeaders() }
        );
        
        if (response.data.success) {
          const newCostCenter = response.data.data;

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
      <div className="flex flex-1 items-center justify-center min-h-[60vh]">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className={clsx(DesignTokens.spacing.section, 'w-full min-w-0')}>
      <PageToolbar
        searchPlaceholder="Buscar por código, descrição ou departamento..."
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        primaryActionIcon={Plus as any}
        primaryActionLabel="Novo Centro de Custo"
        onPrimaryAction={handleCreate}
        showPrimaryAction
        customActions={
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className={clsx(DesignTokens.japhub.button.primary, 'disabled:opacity-50')}
          >
            {isRefreshing ? <LoadingSpinner size="sm" color="gray" /> : <RefreshCw className="h-4 w-4" strokeWidth={2} />}
            <span>Atualizar</span>
          </button>
        }
        rightActions={
          <>
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className={clsx(DesignTokens.japhub.form.control, 'h-10 !w-auto !rounded-lg')}
            >
              <option value="all">Todos os departamentos</option>
              {departments.map((dept) => <option key={dept.id} value={dept.id}>{dept.name}</option>)}
            </select>
            <select
              value={yearFilter}
              onChange={(e) => setYearFilter(Number(e.target.value))}
              className={clsx(DesignTokens.japhub.form.control, 'h-10 !w-auto !rounded-lg')}
            >
              {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i).map((year) => <option key={year} value={year}>{year}</option>)}
            </select>
          </>
        }
      />

      <section className={clsx('mb-3', DesignTokens.spacing.section)}>
        <h2 className={clsx(DesignTokens.japhub.card.sectionLabel, 'mb-2')}>Resumo</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className={clsx(DesignTokens.japhub.card.baseBordered, DesignTokens.card.paddingSmall, DesignTokens.animation.transition)}>
            <div className="flex items-center gap-3">
              <div className={clsx('w-9 h-9 flex items-center justify-center flex-shrink-0 bg-japhub-gray-dark', DesignTokens.border.radiusSmall)}>
                <Building2 className="h-4 w-4 text-white" strokeWidth={2} />
              </div>
              <div className="min-w-0">
                <p className={clsx(DesignTokens.typography.sectionSubtitle, 'text-japhub-gray-medium truncate')}>Total</p>
                <p className={clsx(DesignTokens.typography.valueSmall, 'tabular-nums')}>{stats.total}</p>
              </div>
            </div>
          </div>
          <div className={clsx(DesignTokens.japhub.card.baseBordered, DesignTokens.card.paddingSmall, DesignTokens.animation.transition)}>
            <div className="flex items-center gap-3">
              <div className={clsx('w-9 h-9 flex items-center justify-center flex-shrink-0 bg-japhub-gray-dark', DesignTokens.border.radiusSmall)}>
                <DollarSign className="h-4 w-4 text-white" strokeWidth={2} />
              </div>
              <div className="min-w-0">
                <p className={clsx(DesignTokens.typography.sectionSubtitle, 'text-japhub-gray-medium truncate')}>Orçamento Total</p>
                <p className={clsx(DesignTokens.typography.valueSmall, 'tabular-nums truncate')}>{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(stats.totalBudget)}</p>
              </div>
            </div>
          </div>
          <div className={clsx(DesignTokens.japhub.card.baseBordered, DesignTokens.card.paddingSmall, DesignTokens.animation.transition)}>
            <div className="flex items-center gap-3">
              <div className={clsx('w-9 h-9 flex items-center justify-center flex-shrink-0', DesignTokens.border.radiusSmall, stats.totalAvailable >= 0 ? 'bg-success-100' : 'bg-error-100')}>
                {stats.totalAvailable >= 0 ? <TrendingUp className="h-4 w-4 text-success-600" strokeWidth={2} /> : <TrendingDown className="h-4 w-4 text-error-600" strokeWidth={2} />}
              </div>
              <div className="min-w-0">
                <p className={clsx(DesignTokens.typography.sectionSubtitle, 'text-japhub-gray-medium truncate')}>Disponível</p>
                <p className={clsx(DesignTokens.typography.valueSmall, 'tabular-nums truncate', stats.totalAvailable >= 0 ? '!text-success-700' : '!text-error-700')}>{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(stats.totalAvailable)}</p>
              </div>
            </div>
          </div>
          <div className={clsx(DesignTokens.japhub.card.baseBordered, DesignTokens.card.paddingSmall, DesignTokens.animation.transition)}>
            <div className="flex items-center gap-3">
              <div className={clsx('w-9 h-9 flex items-center justify-center flex-shrink-0 bg-error-100', DesignTokens.border.radiusSmall)}>
                <AlertTriangle className="h-4 w-4 text-error-600" strokeWidth={2} />
              </div>
              <div className="min-w-0">
                <p className={clsx(DesignTokens.typography.sectionSubtitle, 'text-japhub-gray-medium truncate')}>Com Alertas</p>
                <p className={clsx(DesignTokens.typography.valueSmall, 'tabular-nums')}>{stats.withAlerts}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {filteredCostCenters.length === 0 ? (
        <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-12 text-center')}>
          <div className={clsx('w-12 h-12 bg-japhub-gray-dark flex items-center justify-center mx-auto mb-4', DesignTokens.border.radius)}>
            <Building2 className="h-6 w-6 text-white" strokeWidth={2} />
          </div>
          <h3 className={clsx(DesignTokens.typography.label, 'mb-2')}>
            {searchTerm || departmentFilter !== 'all' ? 'Nenhum centro de custo encontrado' : 'Nenhum centro de custo cadastrado'}
          </h3>
          <p className={clsx(DesignTokens.typography.bodySmall, 'mb-4')}>
            {searchTerm || departmentFilter !== 'all' ? 'Tente ajustar os filtros de busca' : 'Comece criando seu primeiro centro de custo'}
          </p>
          {!searchTerm && departmentFilter === 'all' && (
            <button type="button" onClick={handleCreate} className={clsx(DesignTokens.japhub.button.primary)}>
              <Plus className="h-4 w-4" strokeWidth={2} /> Criar Centro de Custo
            </button>
          )}
        </section>
      ) : (
        <section className={clsx(DesignTokens.japhub.card.base, 'overflow-hidden min-w-0')}>
          <div className="overflow-hidden min-w-0 w-full">
            <table className="w-full table-fixed divide-y divide-gray-200">
              <thead className="bg-japhub-gray-dark border-b-2 border-japhub-gray-dark">
                <tr>
                  <th scope="col" className={clsx(DesignTokens.typography.sectionSubtitle, '!text-white px-3 py-2.5 text-left')}>Código</th>
                  <th scope="col" className={clsx(DesignTokens.typography.sectionSubtitle, '!text-white px-3 py-2.5 text-left')}>Descrição</th>
                  <th scope="col" className={clsx(DesignTokens.typography.sectionSubtitle, '!text-white px-3 py-2.5 text-left')}>Departamento</th>
                  <th scope="col" className={clsx(DesignTokens.typography.sectionSubtitle, '!text-white px-3 py-2.5 text-left')}>Ano</th>
                  <th scope="col" className={clsx(DesignTokens.typography.sectionSubtitle, '!text-white px-3 py-2.5 text-left')}>Orçamento</th>
                  <th scope="col" className={clsx(DesignTokens.typography.sectionSubtitle, '!text-white px-3 py-2.5 text-left')}>Disponível</th>
                  <th scope="col" className={clsx(DesignTokens.typography.sectionSubtitle, '!text-white px-3 py-2.5 text-right')}>Ações</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredCostCenters.map((costCenter) => {
                  const balance = costCenter.balances?.[0];
                  const available = balance?.budgetAvailable || 0;
                  const isNegative = available < 0;
                  return (
                    <tr key={costCenter.id} className={clsx('hover:bg-japhub-gray-light/50', DesignTokens.animation.transition)}>
                      <td className="px-3 py-2.5"><div className={clsx(DesignTokens.typography.label, 'truncate')}>{costCenter.code}</div></td>
                      <td className="px-3 py-2.5"><div className={clsx(DesignTokens.typography.bodySmall, 'truncate')}>{costCenter.description || '-'}</div></td>
                      <td className="px-3 py-2.5"><div className={clsx(DesignTokens.typography.bodySmall, 'truncate')}>{costCenter.department?.name || '-'}</div></td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-japhub-gray-medium flex-shrink-0" strokeWidth={2} />
                          <span className={clsx(DesignTokens.typography.bodySmall, 'tabular-nums')}>{costCenter.budgetYear}</span>
                        </div>
                      </td>
                      <td className="px-3 py-2.5"><div className={clsx(DesignTokens.typography.label, 'tabular-nums')}>{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(costCenter.budgetTotal || 0)}</div></td>
                      <td className="px-3 py-2.5">
                        <div className={clsx(DesignTokens.typography.label, 'tabular-nums', isNegative ? '!text-error-600' : '!text-success-600')}>{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(available)}</div>
                        {isNegative && (
                          <div className={clsx('flex items-center gap-1 mt-0.5', DesignTokens.border.radiusSmall)}>
                            <AlertTriangle className="h-3 w-3 text-error-500" strokeWidth={2} />
                            <span className="text-xs text-error-600">Saldo negativo</span>
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button type="button" onClick={() => handleEdit(costCenter)} className={clsx(DesignTokens.button.icon)} title="Editar"><Edit className="h-4 w-4" strokeWidth={2} /></button>
                          <button type="button" onClick={() => handleDelete(costCenter)} className={clsx(DesignTokens.button.icon, '!text-error-600 hover:!bg-error-50')} title="Excluir"><Trash2 className="h-4 w-4" strokeWidth={2} /></button>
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
  );
};
