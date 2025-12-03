import React, { useState, useEffect } from 'react';
import { X, DollarSign, Building2, Percent, Hash, Upload, FileSpreadsheet, CheckCircle, AlertCircle } from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { API_BASE_URL, getAuthHeaders } from '../../utils/apiConfig';

interface CostCenter {
  id: string;
  code: string;
  description?: string;
  departmentId: string;
  budgetYear: number;
  budgetTotal: number;
  tolerancePercentage?: number;
  priority?: number;
}

interface Department {
  id: string;
  name: string;
  description?: string;
}

interface CostCenterModalProps {
  costCenter: CostCenter | null;
  departments: Department[];
  onClose: () => void;
  onSave: (data: {
    code: string;
    description?: string;
    departmentId: string;
    budgetYear: number;
    budgetTotal: number;
    tolerancePercentage?: number;
    priority?: number;
  }, file?: File) => void;
}

export const CostCenterModal: React.FC<CostCenterModalProps> = ({
  costCenter,
  departments,
  onClose,
  onSave,
}) => {
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [departmentId, setDepartmentId] = useState<string>('');
  const [budgetYear, setBudgetYear] = useState(new Date().getFullYear());
  const [budgetTotal, setBudgetTotal] = useState<string>('0');
  const [tolerancePercentage, setTolerancePercentage] = useState<string>('');
  const [priority, setPriority] = useState<string>('');
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [uploadingFile, setUploadingFile] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadResult, setUploadResult] = useState<{
    success: boolean;
    message?: string;
    processedItems?: number;
    errors?: Array<{ row: number; error: string }>;
  } | null>(null);

  useEffect(() => {
    if (costCenter) {
      setCode(costCenter.code);
      setDescription(costCenter.description || '');
      setDepartmentId(costCenter.departmentId);
      setBudgetYear(costCenter.budgetYear);
      setBudgetTotal(costCenter.budgetTotal.toString());
      setTolerancePercentage(costCenter.tolerancePercentage?.toString() || '');
      setPriority(costCenter.priority?.toString() || '');
    } else {
      setCode('');
      setDescription('');
      setDepartmentId('');
      setBudgetYear(new Date().getFullYear());
      setBudgetTotal('0');
      setTolerancePercentage('');
      setPriority('');
    }
    setErrors({});
    setSelectedFile(null);
    setUploadResult(null);
  }, [costCenter]);

  const validate = () => {
    const newErrors: { [key: string]: string } = {};

    if (!code.trim()) {
      newErrors.code = 'Código do centro de custo é obrigatório';
    }

    if (!departmentId) {
      newErrors.departmentId = 'Departamento é obrigatório';
    }

    const budgetTotalNum = parseFloat(budgetTotal);
    if (isNaN(budgetTotalNum) || budgetTotalNum < 0) {
      newErrors.budgetTotal = 'Orçamento total deve ser um número positivo';
    }

    if (tolerancePercentage) {
      const toleranceNum = parseFloat(tolerancePercentage);
      if (isNaN(toleranceNum) || toleranceNum < 0 || toleranceNum > 1) {
        newErrors.tolerancePercentage = 'Tolerância deve ser um valor entre 0 e 1 (ex: 0.85 para 85%)';
      }
    }

    if (priority) {
      const priorityNum = parseInt(priority);
      if (isNaN(priorityNum) || priorityNum < 0) {
        newErrors.priority = 'Prioridade deve ser um número inteiro positivo';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) {
      return;
    }

    // Passar o arquivo selecionado junto com os dados (se houver)
    onSave({
      code: code.trim(),
      description: description.trim() || undefined,
      departmentId,
      budgetYear,
      budgetTotal: parseFloat(budgetTotal),
      tolerancePercentage: tolerancePercentage ? parseFloat(tolerancePercentage) : undefined,
      priority: priority ? parseInt(priority) : undefined,
    }, selectedFile || undefined);
  };

  const formatCurrency = (value: string) => {
    // Remove tudo exceto números e vírgula/ponto
    const cleaned = value.replace(/[^\d,.-]/g, '');
    // Se tiver vírgula, substituir por ponto para parseFloat
    return cleaned.replace(',', '.');
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validar extensão
      const validExtensions = ['.xlsx', '.xls'];
      const fileExtension = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
      
      if (!validExtensions.includes(fileExtension)) {
        toast.error('Apenas arquivos Excel (.xlsx, .xls) são permitidos');
        return;
      }

      // Validar tamanho (10MB)
      if (file.size > 10 * 1024 * 1024) {
        toast.error('Arquivo muito grande. Tamanho máximo: 10MB');
        return;
      }

      setSelectedFile(file);
      setUploadResult(null);
    }
  };

  const handleFileUpload = async () => {
    if (!selectedFile || !costCenter) {
      return;
    }

    setUploadingFile(true);
    setUploadResult(null);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);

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
        setUploadResult({
          success: true,
          message: 'Planilha processada com sucesso',
          processedItems: response.data.data?.processing?.processedItems || 0,
          errors: response.data.data?.processing?.errors || [],
        });
        toast.success('Planilha processada com sucesso!');
        setSelectedFile(null);
        
        // Limpar input de arquivo
        const fileInput = document.getElementById('spreadsheet-file') as HTMLInputElement;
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
      setUploadingFile(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
        {/* Overlay */}
        <div
          className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75"
          onClick={onClose}
        />

        {/* Modal */}
        <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-2xl sm:w-full">
          {/* Header */}
          <div className="bg-white px-6 py-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary-100 rounded-lg">
                  <DollarSign className="h-5 w-5 text-primary-600" />
                </div>
                <div>
                  <h3 className="text-lg font-medium text-gray-900">
                    {costCenter ? 'Editar Centro de Custo' : 'Novo Centro de Custo'}
                  </h3>
                  <p className="text-sm text-gray-500">
                    {costCenter
                      ? 'Atualize as informações do centro de custo'
                      : 'Preencha os dados para criar um novo centro de custo'}
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-gray-500 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit}>
            <div className="bg-white px-6 py-4 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Código */}
                <div>
                  <label
                    htmlFor="code"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Código <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Hash className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      type="text"
                      id="code"
                      value={code}
                      onChange={(e) => setCode(e.target.value.toUpperCase())}
                      className={`w-full pl-10 pr-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent ${
                        errors.code ? 'border-red-300' : 'border-gray-300'
                      }`}
                      placeholder="Ex: CC-001"
                    />
                  </div>
                  {errors.code && (
                    <p className="mt-1 text-sm text-red-600">{errors.code}</p>
                  )}
                </div>

                {/* Ano do Orçamento */}
                <div>
                  <label
                    htmlFor="budgetYear"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Ano do Orçamento <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    id="budgetYear"
                    value={budgetYear}
                    onChange={(e) => setBudgetYear(parseInt(e.target.value) || new Date().getFullYear())}
                    min="2000"
                    max="2100"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>
              </div>

              {/* Descrição */}
              <div>
                <label
                  htmlFor="description"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Descrição
                </label>
                <textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="Descreva o propósito do centro de custo..."
                />
              </div>

              {/* Departamento */}
              <div>
                <label
                  htmlFor="department"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Departamento <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <select
                    id="department"
                    value={departmentId}
                    onChange={(e) => setDepartmentId(e.target.value)}
                    className={`w-full pl-10 pr-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent ${
                      errors.departmentId ? 'border-red-300' : 'border-gray-300'
                    }`}
                  >
                    <option value="">Selecione um departamento</option>
                    {departments.map((dept) => (
                      <option key={dept.id} value={dept.id}>
                        {dept.name}
                      </option>
                    ))}
                  </select>
                </div>
                {errors.departmentId && (
                  <p className="mt-1 text-sm text-red-600">{errors.departmentId}</p>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Orçamento Total */}
                <div>
                  <label
                    htmlFor="budgetTotal"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Orçamento Total (R$) <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      type="text"
                      id="budgetTotal"
                      value={budgetTotal}
                      onChange={(e) => {
                        const formatted = formatCurrency(e.target.value);
                        setBudgetTotal(formatted);
                      }}
                      onBlur={(e) => {
                        // Formatar para exibição ao perder foco
                        const num = parseFloat(e.target.value);
                        if (!isNaN(num)) {
                          setBudgetTotal(num.toFixed(2));
                        }
                      }}
                      className={`w-full pl-10 pr-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent ${
                        errors.budgetTotal ? 'border-red-300' : 'border-gray-300'
                      }`}
                      placeholder="0.00"
                    />
                  </div>
                  {errors.budgetTotal && (
                    <p className="mt-1 text-sm text-red-600">{errors.budgetTotal}</p>
                  )}
                </div>

                {/* Tolerância */}
                <div>
                  <label
                    htmlFor="tolerancePercentage"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Tolerância (%)
                  </label>
                  <div className="relative">
                    <Percent className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      type="text"
                      id="tolerancePercentage"
                      value={tolerancePercentage}
                      onChange={(e) => {
                        const value = e.target.value.replace(/[^\d,.-]/g, '');
                        setTolerancePercentage(value);
                      }}
                      className={`w-full pl-10 pr-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent ${
                        errors.tolerancePercentage ? 'border-red-300' : 'border-gray-300'
                      }`}
                      placeholder="0.85 (para 85%)"
                    />
                  </div>
                  {errors.tolerancePercentage && (
                    <p className="mt-1 text-sm text-red-600">{errors.tolerancePercentage}</p>
                  )}
                  <p className="mt-1 text-xs text-gray-500">
                    Valor entre 0 e 1. Ex: 0.85 = 85% de tolerância
                  </p>
                </div>
              </div>

              {/* Prioridade */}
              <div>
                <label
                  htmlFor="priority"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Prioridade
                </label>
                <input
                  type="number"
                  id="priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  min="1"
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent ${
                    errors.priority ? 'border-red-300' : 'border-gray-300'
                  }`}
                  placeholder="1 (maior prioridade)"
                />
                {errors.priority && (
                  <p className="mt-1 text-sm text-red-600">{errors.priority}</p>
                )}
                <p className="mt-1 text-xs text-gray-500">
                  Número inteiro. Quanto menor, maior a prioridade.
                </p>
              </div>

              {/* Upload de Planilha de Itens */}
              <div className="border-t border-gray-200 pt-4 mt-4">
                <div className="flex items-center gap-2 mb-3">
                  <FileSpreadsheet className="h-5 w-5 text-primary-600" />
                  <label className="block text-sm font-medium text-gray-700">
                    Planilha de Itens {costCenter ? '' : '(opcional)'}
                  </label>
                </div>
                <p className="text-sm text-gray-500 mb-4">
                  {costCenter 
                    ? 'Faça upload de uma planilha Excel (.xlsx) com os itens. A planilha será processada após salvar.'
                    : 'Selecione uma planilha Excel (.xlsx) para fazer upload dos itens após criar o centro de custo. A planilha deve conter as colunas: ITEM, CÓDIGO, CATEGORIA, EMPRESA.'}
                </p>

                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <label
                        htmlFor="spreadsheet-file"
                        className="flex-1 cursor-pointer"
                      >
                        <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 hover:border-primary-400 transition-colors text-center">
                          <Upload className="h-6 w-6 text-gray-400 mx-auto mb-2" />
                          <p className="text-sm text-gray-600">
                            {selectedFile ? selectedFile.name : 'Clique para selecionar arquivo Excel'}
                          </p>
                          <p className="text-xs text-gray-400 mt-1">
                            Apenas .xlsx ou .xls (máx. 10MB)
                          </p>
                        </div>
                        <input
                          id="spreadsheet-file"
                          type="file"
                          accept=".xlsx,.xls"
                          onChange={handleFileSelect}
                          className="hidden"
                          disabled={uploadingFile}
                        />
                      </label>
                    </div>

                    {selectedFile && !costCenter && (
                      <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                        <p className="text-sm text-blue-800 flex items-center gap-2">
                          <CheckCircle className="h-4 w-4" />
                          Arquivo selecionado. O upload será feito automaticamente após criar o centro de custo.
                        </p>
                      </div>
                    )}

                    {selectedFile && costCenter && !uploadResult && (
                      <button
                        type="button"
                        onClick={handleFileUpload}
                        disabled={uploadingFile}
                        className="w-full px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                      >
                        {uploadingFile ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                            Processando...
                          </>
                        ) : (
                          <>
                            <Upload className="h-4 w-4" />
                            Enviar Planilha
                          </>
                        )}
                      </button>
                    )}

                    {uploadResult && (
                      <div
                        className={`p-4 rounded-lg ${
                          uploadResult.success
                            ? 'bg-green-50 border border-green-200'
                            : 'bg-red-50 border border-red-200'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          {uploadResult.success ? (
                            <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                          ) : (
                            <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                          )}
                          <div className="flex-1">
                            <p
                              className={`text-sm font-medium ${
                                uploadResult.success ? 'text-green-800' : 'text-red-800'
                              }`}
                            >
                              {uploadResult.message}
                            </p>
                            {uploadResult.success && uploadResult.processedItems !== undefined && (
                              <p className="text-xs text-green-700 mt-1">
                                {uploadResult.processedItems} item(ns) processado(s) com sucesso.
                                {uploadResult.errors && uploadResult.errors.length > 0 && (
                                  <span className="block mt-1">
                                    {uploadResult.errors.length} linha(s) com erro(s).
                                  </span>
                                )}
                              </p>
                            )}
                            {uploadResult.errors && uploadResult.errors.length > 0 && (
                              <div className="mt-2 max-h-32 overflow-y-auto">
                                <p className="text-xs font-medium text-red-700 mb-1">Erros encontrados:</p>
                                <ul className="text-xs text-red-600 space-y-1">
                                  {uploadResult.errors.slice(0, 5).map((error, idx) => (
                                    <li key={idx}>
                                      Linha {error.row}: {error.error}
                                    </li>
                                  ))}
                                  {uploadResult.errors.length > 5 && (
                                    <li className="text-red-500">
                                      ... e mais {uploadResult.errors.length - 5} erro(s)
                                    </li>
                                  )}
                                </ul>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
              </div>
            </div>

            {/* Footer */}
            <div className="bg-gray-50 px-6 py-4 flex items-center justify-end gap-3 border-t border-gray-200">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors"
              >
                {costCenter ? 'Salvar Alterações' : 'Criar Centro de Custo'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

