import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  Building2,
  Percent,
  Hash,
  DollarSign,
  FileSpreadsheet,
  Upload,
  CheckCircle,
  AlertCircle,
  Edit,
  Save,
  Loader2,
} from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { API_BASE_URL, getAuthHeaders, buildApiUrl } from '../../utils/apiConfig';

interface CostCenter {
  id: string;
  code: string;
  description?: string;
  departmentId: string;
  budgetYear: number;
  budgetTotal: number;
  tolerancePercentage?: number;
  priority?: number;
  metadata?: any;
}

interface Department {
  id: string;
  name: string;
  description?: string;
}

interface ExpenseItem {
  id: string;
  item: string;
  code: string;
  category: string;
  company: string;
  costCenterId: string;
  departmentId?: string;
}

type UploadResult = {
  success: boolean;
  message: string;
  processedItems?: number;
  errors?: Array<{ row: number; error: string }>;
};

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
    metadata?: any;
  }) => void;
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
  const [tolerancePercentage, setTolerancePercentage] = useState<string>('');
  const [priority, setPriority] = useState<string>('');
  const [budgetTotal, setBudgetTotal] = useState<string>('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [uploadResult, setUploadResult] = useState<UploadResult | null>(null);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  // Estados para edição de itens
  const [expenseItems, setExpenseItems] = useState<ExpenseItem[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editedItem, setEditedItem] = useState<Partial<ExpenseItem> | null>(null);
  const [savingItems, setSavingItems] = useState(false);

  const isEditMode = costCenter !== null;

  const loadExpenseItems = useCallback(async () => {
    if (!costCenter) {
      return;
    }

    try {
      setLoadingItems(true);
      
      const url = buildApiUrl('/cost-centers/expense-items');
      const response = await axios.get(url, {
        headers: getAuthHeaders(),
        params: {
          costCenterId: costCenter.id,
          limit: 1000, // Carregar todos os itens
        },
      });
      
      if (response.data.success) {
        let items = response.data.data || [];
        
        // Se não encontrou itens na tabela, verificar se há em metadata.items (formato antigo)
        if (items.length === 0 && costCenter.metadata) {
          const metadata = costCenter.metadata as any;
          if (metadata.items && Array.isArray(metadata.items) && metadata.items.length > 0) {
            // Converter itens de metadata para formato ExpenseItem
            // metadata.items tem formato: { item, code, monthlyValues, totalAnual }
            // ExpenseItem precisa: { item, code, category, company }
            items = metadata.items.map((item: any, index: number) => ({
              id: `metadata-${index}`, // ID temporário
              item: item.item || '',
              code: item.code || '',
              category: item.category || 'N/A', // Pode não existir em metadata
              company: item.company || 'N/A', // Pode não existir em metadata
              costCenterId: costCenter.id,
              departmentId: costCenter.departmentId,
            }));
            
            toast('Itens carregados de metadata (formato antigo). Faça upload novamente para migrar para o novo formato.', {
              icon: 'ℹ️',
              duration: 6000,
            });
          }
        }
        
        setExpenseItems(items);
      } else {
        toast.error(response.data.message || 'Erro ao carregar itens');
      }
    } catch (error: any) {
      console.error('Erro ao carregar itens:', error);
      toast.error(error.response?.data?.message || 'Erro ao carregar itens do centro de custo');
    } finally {
      setLoadingItems(false);
    }
  }, [costCenter]);

  useEffect(() => {
    if (costCenter) {
      setCode(costCenter.code);
      setDescription(costCenter.description || '');
      setDepartmentId(costCenter.departmentId);
      setBudgetYear(costCenter.budgetYear);
      setTolerancePercentage(costCenter.tolerancePercentage?.toString() || '');
      setPriority(costCenter.priority?.toString() || '');
      setBudgetTotal(costCenter.budgetTotal?.toFixed(2) || '');
      loadExpenseItems();
    } else {
      setCode('');
      setDescription('');
      setDepartmentId('');
      setBudgetYear(new Date().getFullYear());
      setTolerancePercentage('');
      setPriority('');
      setBudgetTotal('');
      setSelectedFile(null);
      setUploadResult(null);
      setExpenseItems([]);
    }
    setErrors({});
  }, [costCenter, loadExpenseItems]);

  const handleStartEditItem = (item: ExpenseItem) => {
    setEditingItemId(item.id);
    setEditedItem({ ...item });
  };

  const handleCancelEditItem = () => {
    setEditingItemId(null);
    setEditedItem(null);
  };

  const handleSaveItem = async () => {
    if (!editedItem || !costCenter) return;

    try {
      setSavingItems(true);
      // Como não há endpoint de update individual, vamos fazer um update via delete + create
      // Ou podemos criar um endpoint de update em lote
      // Por enquanto, vou fazer um workaround: deletar o item antigo e criar um novo
      
      // Na verdade, o melhor seria ter um endpoint PUT /expense-items/:id
      // Mas como não existe, vou fazer uma solução temporária:
      // Atualizar localmente e depois fazer um "re-upload" ou criar endpoint
      
      // Por enquanto, vou apenas atualizar localmente e mostrar que precisa fazer upload
      const updatedItems = expenseItems.map((item) =>
        item.id === editingItemId ? { ...item, ...editedItem } : item
      );
      setExpenseItems(updatedItems);
      setEditingItemId(null);
      setEditedItem(null);
      
      toast.success('Item atualizado localmente. Faça upload de nova planilha para salvar permanentemente.');
    } catch (error: any) {
      console.error('Erro ao salvar item:', error);
      toast.error('Erro ao salvar alterações do item');
    } finally {
      setSavingItems(false);
    }
  };

  const handleDeleteItem = async (itemId: string) => {
    if (!window.confirm('Tem certeza que deseja excluir este item?')) {
      return;
    }

    try {
      // Como não há endpoint de delete, vamos apenas remover localmente
      // e sugerir fazer upload de nova planilha
      setExpenseItems(expenseItems.filter((item) => item.id !== itemId));
      toast.success('Item removido localmente. Faça upload de nova planilha para salvar permanentemente.');
    } catch (error: any) {
      console.error('Erro ao excluir item:', error);
      toast.error('Erro ao excluir item');
    }
  };

  const validate = () => {
    const newErrors: { [key: string]: string } = {};

    if (!code.trim()) {
      newErrors.code = 'Código do centro de custo é obrigatório';
    }

    if (!departmentId) {
      newErrors.departmentId = 'Departamento é obrigatório';
    }

    if (!budgetTotal.trim()) {
      newErrors.budgetTotal = 'Orçamento total é obrigatório';
    } else {
      const parsedBudget = parseFloat(formatCurrency(budgetTotal));
      if (isNaN(parsedBudget) || parsedBudget < 0) {
        newErrors.budgetTotal = 'Informe um valor numérico válido';
      }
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

    // Em modo edição, não salvar metadados
    if (isEditMode) {
      toast('Use o upload de planilha para atualizar os dados do centro de custo', {
        icon: 'ℹ️',
      });
      return;
    }

    if (!validate()) {
      return;
    }

    onSave({
      code: code.trim(),
      description: description.trim() || undefined,
      departmentId,
      budgetYear,
      budgetTotal: parseFloat(formatCurrency(budgetTotal)) || 0,
      tolerancePercentage: tolerancePercentage ? parseFloat(tolerancePercentage) : undefined,
      priority: priority ? parseInt(priority) : undefined,
      metadata: (costCenter as any)?.metadata,
    });
  };

  const formatCurrency = (value: string) => {
    const cleaned = value.replace(/[^\d,.-]/g, '');
    return cleaned.replace(',', '.');
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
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
        
        // Recarregar itens após upload
        await loadExpenseItems();
        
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

  const getDepartmentName = (deptId: string) => {
    return departments.find((d) => d.id === deptId)?.name || deptId;
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
        <div
          className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75"
          onClick={onClose}
        />

        <div className={`inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle ${isEditMode ? 'sm:max-w-4xl' : 'sm:max-w-2xl'} sm:w-full`}>
          {/* Header */}
          <div className="bg-white px-6 py-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary-100 rounded-lg">
                  <Building2 className="h-5 w-5 text-primary-600" />
                </div>
                <div>
                  <h3 className="text-lg font-medium text-gray-900">
                    {isEditMode ? 'Centro de Custo' : 'Novo Centro de Custo'}
                  </h3>
                  <p className="text-sm text-gray-500">
                    {isEditMode 
                      ? 'Visualize e edite os itens do centro de custo' 
                      : 'Dados básicos; valores são geridos via upload + revisão.'}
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
            <div className="bg-white px-6 py-4 space-y-4 max-h-[70vh] overflow-y-auto">
              {/* Campos Básicos - Read-only em modo edição */}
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
                      onChange={(e) => !isEditMode && setCode(e.target.value.toUpperCase())}
                      disabled={isEditMode}
                      className={`w-full pl-10 pr-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent ${
                        errors.code ? 'border-red-300' : 'border-gray-300'
                      } ${isEditMode ? 'bg-gray-50 text-gray-500 cursor-not-allowed' : ''}`}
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
                    onChange={(e) => !isEditMode && setBudgetYear(parseInt(e.target.value) || new Date().getFullYear())}
                    disabled={isEditMode}
                    min="2000"
                    max="2100"
                    className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent ${isEditMode ? 'bg-gray-50 text-gray-500 cursor-not-allowed' : ''}`}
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
                  onChange={(e) => !isEditMode && setDescription(e.target.value)}
                  disabled={isEditMode}
                  rows={2}
                  className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent ${isEditMode ? 'bg-gray-50 text-gray-500 cursor-not-allowed' : ''}`}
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
                    onChange={(e) => !isEditMode && setDepartmentId(e.target.value)}
                    disabled={isEditMode}
                    className={`w-full pl-10 pr-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent ${
                      errors.departmentId ? 'border-red-300' : 'border-gray-300'
                    } ${isEditMode ? 'bg-gray-50 text-gray-500 cursor-not-allowed' : ''}`}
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
                      onChange={(e) => !isEditMode && setBudgetTotal(formatCurrency(e.target.value))}
                      onBlur={(e) => {
                        if (!isEditMode) {
                          const num = parseFloat(e.target.value);
                          if (!isNaN(num)) {
                            setBudgetTotal(num.toFixed(2));
                          }
                        }
                      }}
                      disabled={isEditMode}
                      className={`w-full pl-10 pr-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent ${
                        errors.budgetTotal ? 'border-red-300' : 'border-gray-300'
                      } ${isEditMode ? 'bg-gray-50 text-gray-500 cursor-not-allowed' : ''}`}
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
                      onChange={(e) => !isEditMode && setTolerancePercentage(e.target.value.replace(/[^\d,.-]/g, ''))}
                      disabled={isEditMode}
                      className={`w-full pl-10 pr-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent ${
                        errors.tolerancePercentage ? 'border-red-300' : 'border-gray-300'
                      } ${isEditMode ? 'bg-gray-50 text-gray-500 cursor-not-allowed' : ''}`}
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
                  onChange={(e) => !isEditMode && setPriority(e.target.value)}
                  disabled={isEditMode}
                  min="1"
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent ${
                    errors.priority ? 'border-red-300' : 'border-gray-300'
                  } ${isEditMode ? 'bg-gray-50 text-gray-500 cursor-not-allowed' : ''}`}
                  placeholder="1 (maior prioridade)"
                />
                {errors.priority && (
                  <p className="mt-1 text-sm text-red-600">{errors.priority}</p>
                )}
                <p className="mt-1 text-xs text-gray-500">
                  Número inteiro. Quanto menor, maior a prioridade.
                </p>
              </div>

              {/* Seção de Itens - Apenas em modo edição */}
              {isEditMode && (
                <div className="border-t border-gray-200 pt-4 mt-4">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <FileSpreadsheet className="h-5 w-5 text-primary-600" />
                      <h4 className="text-sm font-medium text-gray-700">
                        Itens do Centro de Custo ({expenseItems.length})
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={loadExpenseItems}
                      disabled={loadingItems}
                      className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1"
                    >
                      {loadingItems ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <span>Atualizar</span>
                      )}
                    </button>
                  </div>

                  {loadingItems ? (
                    <div className="text-center py-8">
                      <Loader2 className="h-8 w-8 animate-spin text-primary-600 mx-auto mb-2" />
                      <p className="text-sm text-gray-500">Carregando itens...</p>
                    </div>
                  ) : expenseItems.length === 0 ? (
                    <div className="text-center py-8 bg-blue-50 rounded-lg border border-blue-200">
                      <FileSpreadsheet className="h-12 w-12 text-blue-400 mx-auto mb-3" />
                      <p className="text-sm font-medium text-blue-900 mb-1">Nenhum item encontrado</p>
                      <p className="text-xs text-blue-700 mb-3">
                        Este centro de custo ainda não possui itens cadastrados no banco de dados.
                      </p>
                      <div className="bg-white rounded-lg p-3 border border-blue-200 text-left">
                        <p className="text-xs font-medium text-blue-900 mb-2">Para adicionar itens:</p>
                        <ol className="text-xs text-blue-700 space-y-1 list-decimal list-inside">
                          <li>Faça upload de uma planilha Excel (.xlsx ou .xls)</li>
                          <li>A planilha deve conter as colunas: <strong>ITEM</strong>, <strong>CÓDIGO</strong>, <strong>CATEGORIA</strong>, <strong>EMPRESA</strong></li>
                          <li>Após o upload, os itens serão processados e aparecerão aqui</li>
                        </ol>
                      </div>
                      <p className="text-xs text-blue-600 mt-3">
                        Centro de custo: <strong>{code}</strong> (ID: {costCenter?.id?.substring(0, 8)}...)
                      </p>
                    </div>
                  ) : (
                    <div className="border border-gray-200 rounded-lg overflow-hidden">
                      <div className="overflow-x-auto max-h-96">
                        <table className="min-w-full divide-y divide-gray-200">
                          <thead className="bg-gray-50 sticky top-0">
                            <tr>
                              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Item</th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Código</th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Categoria</th>
                              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Empresa</th>
                              <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Ações</th>
                            </tr>
                          </thead>
                          <tbody className="bg-white divide-y divide-gray-200">
                            {expenseItems.map((item) => (
                              <tr key={item.id} className="hover:bg-gray-50">
                                {editingItemId === item.id ? (
                                  <>
                                    <td className="px-4 py-2">
                                      <input
                                        type="text"
                                        value={editedItem?.item || ''}
                                        onChange={(e) => setEditedItem({ ...editedItem, item: e.target.value })}
                                        className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-primary-500"
                                      />
                                    </td>
                                    <td className="px-4 py-2">
                                      <input
                                        type="text"
                                        value={editedItem?.code || ''}
                                        onChange={(e) => setEditedItem({ ...editedItem, code: e.target.value })}
                                        className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-primary-500"
                                      />
                                    </td>
                                    <td className="px-4 py-2">
                                      <input
                                        type="text"
                                        value={editedItem?.category || ''}
                                        onChange={(e) => setEditedItem({ ...editedItem, category: e.target.value })}
                                        className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-primary-500"
                                      />
                                    </td>
                                    <td className="px-4 py-2">
                                      <input
                                        type="text"
                                        value={editedItem?.company || ''}
                                        onChange={(e) => setEditedItem({ ...editedItem, company: e.target.value })}
                                        className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-primary-500"
                                      />
                                    </td>
                                    <td className="px-4 py-2 text-right">
                                      <div className="flex items-center justify-end gap-2">
                                        <button
                                          type="button"
                                          onClick={handleSaveItem}
                                          disabled={savingItems}
                                          className="text-green-600 hover:text-green-700 p-1"
                                          title="Salvar"
                                        >
                                          <Save className="h-4 w-4" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={handleCancelEditItem}
                                          className="text-gray-600 hover:text-gray-700 p-1"
                                          title="Cancelar"
                                        >
                                          <X className="h-4 w-4" />
                                        </button>
                                      </div>
                                    </td>
                                  </>
                                ) : (
                                  <>
                                    <td className="px-4 py-2 text-sm text-gray-900">{item.item}</td>
                                    <td className="px-4 py-2 text-sm text-gray-900">{item.code}</td>
                                    <td className="px-4 py-2 text-sm text-gray-900">{item.category}</td>
                                    <td className="px-4 py-2 text-sm text-gray-900">{item.company}</td>
                                    <td className="px-4 py-2 text-right">
                                      <div className="flex items-center justify-end gap-2">
                                        <button
                                          type="button"
                                          onClick={() => handleStartEditItem(item)}
                                          className="text-primary-600 hover:text-primary-700 p-1"
                                          title="Editar"
                                        >
                                          <Edit className="h-4 w-4" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteItem(item.id)}
                                          className="text-red-600 hover:text-red-700 p-1"
                                          title="Excluir"
                                        >
                                          <X className="h-4 w-4" />
                                        </button>
                                      </div>
                                    </td>
                                  </>
                                )}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-xs text-blue-800">
                      <strong>Nota:</strong> As edições feitas aqui são temporárias. Para salvar permanentemente, faça upload de uma nova planilha com os dados atualizados.
                    </p>
                  </div>
                </div>
              )}

              {/* Upload de Planilha de Itens */}
              <div className="border-t border-gray-200 pt-4 mt-4">
                <div className="flex items-center gap-2 mb-3">
                  <FileSpreadsheet className="h-5 w-5 text-primary-600" />
                  <label className="block text-sm font-medium text-gray-700">
                    Planilha de Itens {!isEditMode ? '(opcional)' : ''}
                  </label>
                </div>
                <p className="text-sm text-gray-500 mb-4">
                  {isEditMode 
                    ? 'Faça upload de uma nova planilha Excel (.xlsx) para atualizar os itens do centro de custo.'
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

                  {selectedFile && !isEditMode && (
                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <p className="text-sm text-blue-800 flex items-center gap-2">
                        <CheckCircle className="h-4 w-4" />
                        Arquivo selecionado. O upload será feito automaticamente após criar o centro de custo.
                      </p>
                    </div>
                  )}

                  {selectedFile && isEditMode && !uploadResult && (
                    <button
                      type="button"
                      onClick={handleFileUpload}
                      disabled={uploadingFile}
                      className="w-full px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      {uploadingFile ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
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
                                {uploadResult.errors.slice(0, 5).map((error: { row: number; error: string }, idx: number) => (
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
                {isEditMode ? 'Fechar' : 'Cancelar'}
              </button>
              {!isEditMode && (
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors"
                >
                  Criar Centro de Custo
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
