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
  const [uploadResult, setUploadResult] = useState<{
    success: boolean;
    message?: string;
    processedItems?: number;
    errors?: Array<{ row: number; error: string }>;
  } | null>(null);
  const fileInputRefs = useRef<{ [key: string]: HTMLInputElement | null }>({});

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

  const handleCreate = () => {
    setSelectedCostCenter(null);
    setIsModalOpen(true);
  };

  const handleEdit = (costCenter: CostCenter) => {
    setSelectedCostCenter(costCenter);
    setIsModalOpen(true);
  };

  const handleDelete = async (costCenter: CostCenter) => {
    if (!window.confirm(`Tem certeza que deseja excluir o centro de custo "${costCenter.code}"?`)) {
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
        onRefresh();
      }
    } catch (error: any) {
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
          <button
            onClick={handleCreate}
            className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Novo Centro de Custo
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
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
                Comece criando seu primeiro centro de custo para este departamento
              </p>
              <button
                onClick={handleCreate}
                className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 inline-flex items-center gap-2"
              >
                <Plus className="h-4 w-4" />
                Criar Centro de Custo
              </button>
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
    </div>
  );
};

