import React, { useState, useEffect, useRef } from 'react';
import { X, Plus, Edit, Trash2, Upload, FileSpreadsheet, DollarSign, Building2, Calendar, TrendingUp, TrendingDown, Eye, CheckCircle, AlertCircle } from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { API_BASE_URL, getAuthHeaders } from '../../utils/apiConfig';
import { CostCenterModal } from '../cost-centers/CostCenterModal';

interface Department {
  id: string;
  name: string;
  description?: string;
}

interface CostCenter {
  id: string;
  code: string;
  description?: string;
  departmentId: string;
  budgetYear: number;
  budgetTotal: number;
  tolerancePercentage?: number;
  priority?: number;
  balances?: Array<{
    budgetYear: number;
    budgetTotal: number;
    budgetCommitted: number;
    budgetSpent: number;
    budgetAvailable: number;
  }>;
}

interface DepartmentDetailModalProps {
  department: Department;
  onClose: () => void;
  onRefresh: () => void;
}

type BudgetReviewItem = {
  item: string;
  code: string;
  monthlyValues: number[];
  totalAnual: number;
};

type BudgetReviewData = {
  filename?: string;
  budgetYear: number;
  items: BudgetReviewItem[];
  totals: {
    monthly: number[];
    annual: number;
  };
  errors?: Array<{ row: number; message: string }>;
};

export const DepartmentDetailModal: React.FC<DepartmentDetailModalProps> = ({
  department,
  onClose,
  onRefresh,
}) => {
  const [costCenters, setCostCenters] = useState<CostCenter[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCostCenter, setSelectedCostCenter] = useState<CostCenter | null>(null);
  const [yearFilter, setYearFilter] = useState<number>(new Date().getFullYear());
  const [uploadingFile, setUploadingFile] = useState<string | null>(null);
  // Removido: seletor de tipo, sempre upload de ITENS
  const [budgetUploadFile, setBudgetUploadFile] = useState<File | null>(null);
  const [isUploadingBudget, setIsUploadingBudget] = useState(false);
  const [isCommittingBudget, setIsCommittingBudget] = useState(false);
  const [budgetUploadResult, setBudgetUploadResult] = useState<{
    success: boolean;
    message: string;
    created?: number;
    updated?: number;
    errors?: string[];
  } | null>(null);
  const [reviewData, setReviewData] = useState<BudgetReviewData | null>(null);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [uploadResult, setUploadResult] = useState<{
    success: boolean;
    message?: string;
    processedItems?: number;
    errors?: Array<{ row: number; error: string }>;
  } | null>(null);
  const fileInputRefs = useRef<{ [key: string]: HTMLInputElement | null }>({});
  const monthLabels = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

  useEffect(() => {
    loadCostCenters();
  }, [department.id, yearFilter]);

  const loadCostCenters = async () => {
    try {
      setIsLoading(true);
      const response = await axios.get(`${API_BASE_URL}/cost-centers/cost-centers`, {
        headers: getAuthHeaders(),
        params: {
          departmentId: department.id,
          budgetYear: yearFilter,
        },
      });

      if (response.data.success) {
        setCostCenters(response.data.data);
      }
    } catch (error: any) {
      console.error('Erro ao carregar centros de custo:', error);
      toast.error(error.response?.data?.message || 'Erro ao carregar centros de custo');
    } finally {
      setIsLoading(false);
    }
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
        onRefresh(); // Atualiza a lista de departamentos também
      } else {
        throw new Error(response.data.message || 'Erro ao excluir centro de custo');
      }
    } catch (error: any) {
      console.error('Erro ao excluir centro de custo:', error);
      toast.error(error.response?.data?.message || 'Erro ao excluir centro de custo');
    }
  };

  const handleFileSelect = (costCenterId: string, event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const validExtensions = ['.xlsx', '.xls'];
      const fileExtension = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
      
      if (!validExtensions.includes(fileExtension)) {
        toast.error('Apenas arquivos Excel (.xlsx, .xls) são permitidos');
        return;
      }

      if (file.size > 10 * 1024 * 1024) {
        toast.error('Arquivo muito grande. Tamanho máximo: 10MB');
        return;
      }

      handleFileUpload(costCenterId, file);
    }
  };

  const handleFileUpload = async (costCenterId: string, file: File) => {
    setUploadingFile(costCenterId);
    setUploadResult(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await axios.post(
        `${API_BASE_URL}/cost-centers/cost-centers/${costCenterId}/spreadsheet`,
        formData,
        {
          headers: {
            ...getAuthHeaders(),
            'Content-Type': 'multipart/form-data',
          },
        }
      );

      if (response.data.success) {
        const processing = response.data.data?.processing || {};
        setUploadResult({
          success: true,
          message: 'Planilha processada com sucesso',
          processedItems: processing.processedItems || 0,
          errors: processing.errors || [],
        });
        toast.success(`Planilha processada! ${processing.processedItems || 0} itens processados.`);
        
        // Limpar input
        const fileInput = fileInputRefs.current[costCenterId];
        if (fileInput) {
          fileInput.value = '';
        }
      } else {
        throw new Error(response.data.message || 'Erro ao processar planilha');
      }
    } catch (error: any) {
      console.error('Erro ao fazer upload da planilha:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Erro ao processar planilha';
      setUploadResult({
        success: false,
        message: errorMessage,
      });
      toast.error(errorMessage);
    } finally {
      setUploadingFile(null);
    }
  };

  const handleBudgetFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const validExtensions = ['.xlsx', '.xls'];
    const fileExtension = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
    if (!validExtensions.includes(fileExtension)) {
      toast.error('Apenas arquivos Excel (.xlsx, .xls) são permitidos');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error('Arquivo muito grande. Tamanho máximo: 10MB');
      return;
    }

    setBudgetUploadFile(file);
    setBudgetUploadResult(null);
  };

  // NOVO: Upload de itens para os centros de custo existentes
  const handleItemsUpload = async () => {
    if (!budgetUploadFile) {
      toast.error('Selecione um arquivo de itens');
      return;
    }

    if (costCenters.length === 0) {
      toast.error('Nenhum centro de custo encontrado para este departamento. Crie um centro de custo primeiro.');
      return;
    }

    setIsUploadingBudget(true);
    setBudgetUploadResult(null);

    try {
      let totalItems = 0;
      const errors: string[] = [];

      // Upload para CADA centro de custo do departamento
      for (const costCenter of costCenters) {
        try {
          const formData = new FormData();
          formData.append('file', budgetUploadFile);

          const response = await axios.post(
            `${API_BASE_URL}/cost-centers/cost-centers/${costCenter.id}/spreadsheet`,
            formData,
            {
              headers: {
                ...getAuthHeaders(),
                'Content-Type': 'multipart/form-data',
              },
            }
          );

          if (response.data.success) {
            const processing = response.data.data?.processing || {};
            totalItems += processing.processedItems || 0;
          } else {
            errors.push(`${costCenter.code}: ${response.data.message}`);
          }
        } catch (error: any) {
          errors.push(`${costCenter.code}: ${error.response?.data?.message || error.message}`);
        }
      }

      setBudgetUploadResult({
        success: errors.length === 0,
        message: errors.length === 0 
          ? `✅ ${totalItems} itens salvos em ${costCenters.length} centro(s) de custo!`
          : `⚠️ ${totalItems} itens salvos, mas houve ${errors.length} erro(s)`,
        errors,
      });

      if (errors.length === 0) {
        toast.success(`${totalItems} itens salvos com sucesso!`);
      } else {
        toast.error(`Alguns erros ocorreram. Veja os detalhes.`);
      }

      setBudgetUploadFile(null);
      await loadCostCenters();
      onRefresh();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || 'Erro ao processar planilha';
      setBudgetUploadResult({
        success: false,
        message: errorMessage,
      });
      toast.error(errorMessage);
    } finally {
      setIsUploadingBudget(false);
    }
  };

  const handleBudgetUpload = async () => {
    if (!budgetUploadFile) {
      toast.error('Selecione um arquivo para o centro de custo');
      return;
    }

    setIsUploadingBudget(true);
    setBudgetUploadResult(null);
    setReviewData(null);

    try {
      const formData = new FormData();
      formData.append('file', budgetUploadFile);
      formData.append('departmentId', department.id);
      formData.append('budgetYear', String(yearFilter));

      const response = await axios.post(
        `${API_BASE_URL}/cost-centers/upload-spreadsheet/preview`,
        formData,
        {
          headers: {
            ...getAuthHeaders(),
          },
        }
      );

      if (response.data.success) {
        const data = response.data.data || {};
        const items: BudgetReviewItem[] = (data.items || []).map((it: any) => {
          const monthly = Array.isArray(it.monthlyValues)
            ? it.monthlyValues.map((v: any) => Number(v) || 0)
            : [];
          // garantir 12 posições
          while (monthly.length < 12) monthly.push(0);
          return {
            item: it.item || '',
            code: it.code || '',
            monthlyValues: monthly.slice(0, 12),
            totalAnual: Number(it.totalAnual) || monthly.reduce((sum: number, v: number) => sum + (Number(v) || 0), 0),
          };
        });

        setReviewData({
          filename: data.filename,
          budgetYear: data.budgetYear || yearFilter,
          items,
          totals: {
            monthly: data.totals?.monthly || Array(12).fill(0),
            annual: data.totals?.annual || 0,
          },
          errors: data.errors || [],
        });
        toast.success('Pré-visualização gerada. Revise e confirme.');
      } else {
        throw new Error(response.data.message || 'Erro ao processar planilha');
      }
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || 'Erro ao processar planilha';
      setBudgetUploadResult({
        success: false,
        message: errorMessage,
      });
      toast.error(errorMessage);
    } finally {
      setIsUploadingBudget(false);
    }
  };

  const recalcTotals = (items: BudgetReviewItem[]) => {
    const monthly = Array(12).fill(0);
    let annual = 0;
    items.forEach((it) => {
      (it.monthlyValues || []).forEach((v, idx) => {
        monthly[idx] = (monthly[idx] || 0) + (Number(v) || 0);
      });
      annual += Number(it.totalAnual) || 0;
    });
    return { monthly, annual };
  };

  const updateReviewItem = (index: number, updater: (item: BudgetReviewItem) => BudgetReviewItem) => {
    setReviewData((prev) => {
      if (!prev) return prev;
      const newItems = prev.items.map((it, idx) => (idx === index ? updater({ ...it }) : it));
      const totals = recalcTotals(newItems);
      return { ...prev, items: newItems, totals };
    });
  };

  const handleReviewFieldChange = (index: number, field: 'item' | 'code' | 'totalAnual', value: string) => {
    updateReviewItem(index, (it) => {
      if (field === 'totalAnual') {
        it.totalAnual = Number(value) || 0;
      } else {
        (it as any)[field] = value;
      }
      return it;
    });
  };

  const handleReviewMonthlyChange = (index: number, monthIndex: number, value: string) => {
    updateReviewItem(index, (it) => {
      const monthlyValues = [...(it.monthlyValues || [])];
      monthlyValues[monthIndex] = Number(value) || 0;
      it.monthlyValues = monthlyValues;
      it.totalAnual = monthlyValues.reduce((sum, v) => sum + (Number(v) || 0), 0);
      return it;
    });
  };

  const handleCommitBudget = async () => {
    if (!reviewData) return;
    setIsCommittingBudget(true);
    setBudgetUploadResult(null);
    try {
      const payload = {
        departmentId: department.id,
        budgetYear: reviewData.budgetYear,
        filename: reviewData.filename,
        items: reviewData.items,
      };

      const response = await axios.post(
        `${API_BASE_URL}/cost-centers/upload-spreadsheet/commit`,
        payload,
        {
          headers: getAuthHeaders(),
        }
      );

      if (response.data.success) {
        const data = response.data.data || {};
        setBudgetUploadResult({
          success: true,
          message: `Plano salvo para ${yearFilter}`,
          created: data.created,
          updated: data.updated,
          errors: data.errors || [],
        });
        toast.success('Centro de custo salvo após revisão');
        setBudgetUploadFile(null);
        setReviewData(null);
        await loadCostCenters();
        onRefresh();
      } else {
        throw new Error(response.data.message || 'Erro ao salvar planilha');
      }
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || 'Erro ao salvar planilha';
      setBudgetUploadResult({
        success: false,
        message: errorMessage,
      });
      toast.error(errorMessage);
    } finally {
      setIsCommittingBudget(false);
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
        // Update
        const response = await axios.put(
          `${API_BASE_URL}/cost-centers/cost-centers/${selectedCostCenter.id}`,
          data,
          { headers: getAuthHeaders() }
        );

        if (response.data.success) {
          toast.success('Centro de custo atualizado com sucesso!');
          setIsModalOpen(false);
          await loadCostCenters();
          onRefresh();
        }
      } else {
        // Create
        const response = await axios.post(
          `${API_BASE_URL}/cost-centers/cost-centers`,
          { ...data, departmentId: department.id },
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

          setIsModalOpen(false);
          await loadCostCenters();
          onRefresh();
        }
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Erro ao salvar centro de custo');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-6xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <Building2 className="h-6 w-6 text-primary-600" />
              {department.name}
            </h2>
            {department.description && (
              <p className="text-sm text-gray-500 mt-1">{department.description}</p>
            )}
            <p className="text-sm text-gray-400 mt-2">Gerenciar Centros de Custo</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 p-2 rounded-lg hover:bg-gray-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Filters */}
        <div className="p-4 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Ano Orçamentário:
              <select
                value={yearFilter}
                onChange={(e) => setYearFilter(Number(e.target.value))}
                className="ml-2 px-3 py-1.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              >
                {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - 2 + i).map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="text-xs text-gray-500">
            Gestão via upload/revisão; criação manual desabilitada.
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="bg-white border border-gray-200 rounded-lg p-4 mb-6">
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-gray-900">📋 Upload de Itens do Centro de Custo</p>
                <p className="text-xs text-gray-500 mt-1">
                  Cadastra os itens na tabela expense_items. Planilha deve conter: <strong>ITEM, CÓDIGO, CATEGORIA, EMPRESA</strong>
                </p>
                {costCenters.length > 0 ? (
                  <p className="text-xs text-green-600 mt-1">
                    ✅ {costCenters.length} centro(s) de custo encontrado(s). Os itens serão cadastrados em todos.
                  </p>
                ) : (
                  <p className="text-xs text-orange-600 mt-1">
                    ⚠️ Nenhum centro de custo encontrado para {yearFilter}. Crie um centro de custo primeiro.
                  </p>
                )}
              </div>
              <div className="flex flex-col md:flex-row items-start md:items-center gap-3">
                <input
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleBudgetFileSelect}
                  disabled={isUploadingBudget}
                  className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100"
                />
                <button
                  onClick={handleItemsUpload}
                  disabled={isUploadingBudget || !budgetUploadFile || costCenters.length === 0}
                  className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium whitespace-nowrap"
                >
                  {isUploadingBudget ? '⏳ Enviando...' : '📤 Enviar Planilha'}
                </button>
              </div>
            </div>
            {budgetUploadFile && (
              <p className="text-xs text-gray-500 mt-2">Arquivo selecionado: {budgetUploadFile.name}</p>
            )}
            {budgetUploadResult && (
              <div
                className={`mt-3 p-3 rounded-lg border text-sm ${
                  budgetUploadResult.success ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'
                }`}
              >
                {budgetUploadResult.message}
                {budgetUploadResult.success && (
                  <span className="ml-2 text-xs text-gray-600">
                    {budgetUploadResult.created ?? 0} criado(s), {budgetUploadResult.updated ?? 0} atualizado(s)
                  </span>
                )}
                {budgetUploadResult.errors && budgetUploadResult.errors.length > 0 && (
                  <div className="text-xs text-red-700 mt-1">
                    {budgetUploadResult.errors.slice(0, 3).join('; ')}
                    {budgetUploadResult.errors.length > 3 && ' ...'}
                  </div>
                )}
              </div>
            )}
          </div>

          {isLoading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
              <p className="mt-4 text-gray-500">Carregando centros de custo...</p>
            </div>
          ) : costCenters.length === 0 ? (
            <div className="text-center py-12">
              <DollarSign className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Nenhum centro de custo cadastrado
              </h3>
              <p className="text-sm text-gray-500 mb-4">
                Utilize o upload para criar o centro de custo deste departamento.
              </p>
            </div>
          ) : (
            <div className="grid gap-4">
              {costCenters.map((costCenter) => {
                const balance = costCenter.balances?.[0];
                return (
                  <div
                    key={costCenter.id}
                    className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <DollarSign className="h-5 w-5 text-primary-600" />
                          <h3 className="text-lg font-semibold text-gray-900">{costCenter.code}</h3>
                          {costCenter.description && (
                            <span className="text-sm text-gray-500">- {costCenter.description}</span>
                          )}
                        </div>

                        {balance && (
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                            <div>
                              <p className="text-xs text-gray-500">Orçamento Total</p>
                              <p className="text-sm font-medium text-gray-900">
                                R$ {balance.budgetTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs text-gray-500">Comprometido</p>
                              <p className="text-sm font-medium text-yellow-600">
                                R$ {balance.budgetCommitted.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs text-gray-500">Gasto</p>
                              <p className="text-sm font-medium text-red-600">
                                R$ {balance.budgetSpent.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs text-gray-500">Disponível</p>
                              <p className="text-sm font-medium text-green-600">
                                R$ {balance.budgetAvailable.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                              </p>
                            </div>
                          </div>
                        )}

                        {uploadResult && uploadResult.processedItems !== undefined && (
                          <div className={`mt-4 p-3 rounded-lg flex items-start gap-2 ${
                            uploadResult.success ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
                          }`}>
                            {uploadResult.success ? (
                              <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
                            ) : (
                              <AlertCircle className="h-5 w-5 text-red-600 mt-0.5" />
                            )}
                            <div className="flex-1">
                              <p className={`text-sm font-medium ${
                                uploadResult.success ? 'text-green-800' : 'text-red-800'
                              }`}>
                                {uploadResult.message}
                              </p>
                              {uploadResult.success && uploadResult.processedItems > 0 && (
                                <p className="text-xs text-green-600 mt-1">
                                  {uploadResult.processedItems} itens processados com sucesso
                                </p>
                              )}
                              {uploadResult.errors && uploadResult.errors.length > 0 && (
                                <div className="mt-2">
                                  <p className="text-xs text-red-600 font-medium">Erros encontrados:</p>
                                  <ul className="text-xs text-red-600 mt-1 list-disc list-inside">
                                    {uploadResult.errors.slice(0, 3).map((error, idx) => (
                                      <li key={idx}>Linha {error.row}: {error.error}</li>
                                    ))}
                                    {uploadResult.errors.length > 3 && (
                                      <li>... e mais {uploadResult.errors.length - 3} erro(s)</li>
                                    )}
                                  </ul>
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 ml-4">
                        <div className="relative">
                          <input
                            ref={(el) => (fileInputRefs.current[costCenter.id] = el)}
                            type="file"
                            accept=".xlsx,.xls"
                            onChange={(e) => handleFileSelect(costCenter.id, e)}
                            className="hidden"
                            id={`file-input-${costCenter.id}`}
                            disabled={uploadingFile === costCenter.id}
                          />
                          <label
                            htmlFor={`file-input-${costCenter.id}`}
                            className={`p-2 rounded-lg cursor-pointer ${
                              uploadingFile === costCenter.id
                                ? 'text-gray-400 cursor-not-allowed'
                                : 'text-blue-600 hover:text-blue-900 hover:bg-blue-50'
                            }`}
                            title="Upload Planilha de Itens"
                          >
                            {uploadingFile === costCenter.id ? (
                              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                            ) : (
                              <Upload className="h-4 w-4" />
                            )}
                          </label>
                        </div>
                        <button
                          onClick={() => handleEdit(costCenter)}
                          className="p-2 text-primary-600 hover:text-primary-900 hover:bg-primary-50 rounded-lg"
                          title="Editar"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(costCenter)}
                          className="p-2 text-red-600 hover:text-red-900 hover:bg-red-50 rounded-lg"
                          title="Excluir"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Cost Center Modal */}
      {isModalOpen && (
        <CostCenterModal
          costCenter={selectedCostCenter}
          departments={[department]}
          onClose={() => {
            setIsModalOpen(false);
            setSelectedCostCenter(null);
          }}
          onSave={handleSave}
        />
      )}

      {reviewData && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-6xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            {(() => {
              const missingCodes = reviewData.items.filter((it) => !it.code?.trim()).length;
              const hasErrors = missingCodes > 0 || (reviewData.errors?.length || 0) > 0;
              return (
                hasErrors && (
                  <div className="bg-yellow-50 border-b border-yellow-200 text-yellow-800 text-sm px-4 py-2 flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 mt-0.5" />
                    <div className="space-y-1">
                      {missingCodes > 0 && (
                        <p>{missingCodes} linha(s) sem código. Preencha os códigos antes de salvar.</p>
                      )}
                      {(reviewData.errors || []).slice(0, 3).map((err, idx) => (
                        <p key={idx}>Linha {err.row}: {err.message}</p>
                      ))}
                      {(reviewData.errors || []).length > 3 && (
                        <p>... e mais {(reviewData.errors || []).length - 3} aviso(s)</p>
                      )}
                    </div>
                  </div>
                )
              );
            })()}
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <div>
                <h3 className="text-xl font-semibold text-gray-900">Revisar centro de custo</h3>
                <p className="text-sm text-gray-500">
                  Departamento: {department.name} · Ano: {reviewData.budgetYear} {reviewData.filename && `· Arquivo: ${reviewData.filename}`}
                </p>
              </div>
              <button
                onClick={() => setReviewData(null)}
                className="text-gray-400 hover:text-gray-600 p-2 rounded-lg hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-auto p-4 space-y-4">
              <div className="flex flex-wrap gap-4 text-sm text-gray-700">
                <div className="bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
                  <p className="text-xs text-gray-500">Itens</p>
                  <p className="font-semibold">{reviewData.items.length}</p>
                </div>
                <div className="bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
                  <p className="text-xs text-gray-500">Total anual</p>
                  <p className="font-semibold">R$ {reviewData.totals.annual.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                </div>
                <div className="bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
                  <p className="text-xs text-gray-500">Totais mensais</p>
                  <div className="grid grid-cols-3 md:grid-cols-6 gap-2 mt-1 text-xs">
                    {reviewData.totals.monthly.map((v, idx) => (
                      <div key={idx} className="flex justify-between">
                        <span className="text-gray-500">{monthLabels[idx]}:</span>
                        <span className="font-medium">R$ {Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 0 })}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="border border-gray-200 rounded-lg overflow-x-auto max-h-[60vh]">
                <table className="min-w-[1200px] w-full text-sm border-collapse">
                  <thead className="bg-gray-50 sticky top-0 z-10 border-b border-gray-200">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 w-64 border-r border-gray-200">Item</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 w-48 border-r border-gray-200">Código</th>
                      {monthLabels.map((m, idx) => (
                        <th key={idx} className="px-3 py-3 text-right text-xs font-semibold text-gray-600 w-24 border-r border-gray-200">{m}</th>
                      ))}
                      <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 w-28 border-r border-gray-200">Total</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 w-24">Editar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {reviewData.items.map((item, idx) => (
                      <tr
                        key={idx}
                        className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}
                      >
                        <td className="px-4 py-2 text-sm text-gray-900 whitespace-nowrap overflow-hidden text-ellipsis border-r border-gray-100">{item.item}</td>
                        <td className={`px-4 py-2 text-sm whitespace-nowrap overflow-hidden text-ellipsis border-r border-gray-100 ${!item.code?.trim() ? 'text-red-600 font-medium' : 'text-gray-900'}`}>
                          {item.code || '—'}
                        </td>
                        {monthLabels.map((_, mIdx) => (
                          <td key={mIdx} className="px-3 py-2 text-right text-gray-700 border-r border-gray-100">
                            {Number(item.monthlyValues?.[mIdx] || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 0 })}
                          </td>
                        ))}
                        <td className="px-4 py-2 text-right font-semibold text-gray-900">
                          {Number(item.totalAnual || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 0 })}
                        </td>
                        <td className="px-4 py-2 text-right">
                          <button
                            type="button"
                            className="text-primary-600 hover:text-primary-800 text-xs font-medium"
                            onClick={() => setEditingIndex(idx)}
                          >
                            Editar
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="p-4 border-t border-gray-200 flex items-center justify-end gap-3">
              <button
                onClick={() => setReviewData(null)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
                disabled={isCommittingBudget}
              >
                Cancelar
              </button>
              <button
                onClick={handleCommitBudget}
                disabled={isCommittingBudget || reviewData.items.some((it) => !it.code?.trim())}
                className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isCommittingBudget ? 'Salvando...' : 'Salvar e aplicar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {editingIndex !== null && reviewData && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-auto flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Editar item</h3>
                <p className="text-xs text-gray-500">Linha {editingIndex + 1} · Departamento: {department.name} · Ano: {reviewData.budgetYear}</p>
              </div>
              <button
                onClick={() => setEditingIndex(null)}
                className="text-gray-400 hover:text-gray-600 p-2 rounded-lg hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {reviewData.items[editingIndex] && (
              <div className="p-4 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                  <div className="flex-1">
                    <label className="text-xs text-gray-500">Item</label>
                    <input
                      value={reviewData.items[editingIndex].item}
                      onChange={(e) => handleReviewFieldChange(editingIndex, 'item', e.target.value)}
                      className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-base text-gray-900 bg-white focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                      placeholder="Nome do item"
                    />
                  </div>
                  <div className="w-full md:w-64">
                    <label className="text-xs text-gray-500">Código</label>
                    <input
                      value={reviewData.items[editingIndex].code}
                      onChange={(e) => handleReviewFieldChange(editingIndex, 'code', e.target.value)}
                      className={`w-full border rounded-lg px-4 py-2.5 text-base text-gray-900 bg-white focus:ring-2 focus:ring-primary-500 focus:border-primary-500 ${
                        !reviewData.items[editingIndex].code?.trim() ? 'border-red-400 bg-red-50' : 'border-gray-300'
                      }`}
                      placeholder="Código do plano de contas"
                      inputMode="text"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {monthLabels.map((m, mIdx) => (
                    <div key={mIdx} className="flex flex-col">
                      <span className="text-xs text-gray-500 mb-1">{m}</span>
                      <input
                        type="number"
                        value={Number(reviewData.items[editingIndex].monthlyValues?.[mIdx] || 0)}
                        onChange={(e) => handleReviewMonthlyChange(editingIndex, mIdx, e.target.value)}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-right focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                      />
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between text-sm text-gray-700">
                  <div className="font-semibold">
                    Total anual: R$ {Number(reviewData.items[editingIndex].totalAnual || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingIndex(null)}
                    className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 text-sm"
                  >
                    Concluir edição
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

