import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, Plus, Edit, Trash2, Upload, FileSpreadsheet, DollarSign, Building2, Calendar, CheckCircle, AlertCircle, Save, Loader2 } from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import clsx from 'clsx';
import { API_BASE_URL, getAuthHeaders } from '../../utils/apiConfig';
import { CostCenterModal } from '../cost-centers/CostCenterModal';
import { DesignTokens, LoadingSpinner } from '@japhub/shared';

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
  
  // Estados para modal de revisão de planilha de itens
  const [showItemsReviewModal, setShowItemsReviewModal] = useState(false);
  const [itemsReviewData, setItemsReviewData] = useState<{
    costCenterId?: string; // Opcional porque pode ser criação de novo centro
    departmentId: string;
    budgetYear: number;
    items: Array<{ 
      item: string; 
      code: string; 
      category: string; 
      company: string; 
      value: number;
      monthlyValues?: number[]; // Valores mensais (Jan-Dez)
    }>;
    budgetTotal: number;
    currentBudgetTotal: number;
    processing: any;
    file: File;
    fileId?: string;
  } | null>(null);
  const [isMounted, setIsMounted] = useState(false);

  // Garantir que o componente está montado antes de renderizar o portal
  useEffect(() => {
    setIsMounted(true);
    return () => setIsMounted(false);
  }, []);

  useEffect(() => {
    loadCostCenters();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [department.id, yearFilter]);

  // Debug: Monitorar mudanças no estado do modal de revisão
  useEffect(() => {
    console.log('Estado do modal de revisão de itens:', {
      showItemsReviewModal,
      hasItemsReviewData: !!itemsReviewData,
      itemsCount: itemsReviewData?.items?.length || 0,
      costCenterId: itemsReviewData?.costCenterId,
    });
  }, [showItemsReviewModal, itemsReviewData]);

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
    console.log('handleFileSelect chamado', { costCenterId, hasFile: !!event.target.files?.[0] });
    const file = event.target.files?.[0];
    if (file) {
      console.log('Arquivo selecionado:', file.name, file.size);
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

      console.log('Arquivo válido, chamando handleFileUpload...');
      handleFileUpload(costCenterId, file);
    } else {
      console.log('Nenhum arquivo selecionado');
    }
  };

  const handleFileUpload = async (costCenterId: string, file: File) => {
    console.log('handleFileUpload chamado', { costCenterId, fileName: file.name });
    setUploadingFile(costCenterId);
    setUploadResult(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const previewUrl = `${API_BASE_URL}/cost-centers/cost-centers/${costCenterId}/spreadsheet/preview`;
      console.log('Enviando para preview:', previewUrl);

      // Fazer preview primeiro (sem salvar)
      const previewResponse = await axios.post(
        previewUrl,
        formData,
        {
          headers: {
            ...getAuthHeaders(),
            'Content-Type': 'multipart/form-data',
          },
        }
      );

      console.log('Resposta do preview:', previewResponse.data);

      if (previewResponse.data.success) {
        const processing = previewResponse.data.data?.processing || {};
        const costCenterData = previewResponse.data.data?.costCenter || {};
        
        console.log('Processing:', processing);
        console.log('CostCenter:', costCenterData);
        console.log('Items:', processing.items);
        
        // Encontrar o centro de custo para obter departmentId e budgetYear
        const costCenter = costCenters.find(cc => cc.id === costCenterId);
        
        // Mostrar modal de revisão
        // Mapear itens e calcular valores
        const mappedItems = (processing.items || []).map((it: any) => ({
          item: it.item || '',
          code: it.code || '',
          category: it.category || 'Não especificada',
          company: it.company || 'JAPURA',
          value: it.value || it.totalAnual || 0,
          monthlyValues: Array.isArray(it.monthlyValues) ? it.monthlyValues.map((v: any) => Number(v) || 0) : Array(12).fill(0),
        }));
        
        // Calcular orçamento total: usar calculatedBudgetTotal se disponível, senão somar valores dos itens
        const calculatedFromItems = mappedItems.reduce((sum: number, item: any) => sum + (item.value || 0), 0);
        const budgetTotalFromSpreadsheet = costCenterData.calculatedBudgetTotal !== undefined && costCenterData.calculatedBudgetTotal > 0
          ? costCenterData.calculatedBudgetTotal 
          : calculatedFromItems > 0
          ? calculatedFromItems
          : costCenterData.currentBudgetTotal || 0;
        
        const reviewDataToSet = {
          costCenterId,
          departmentId: costCenter?.departmentId || department.id,
          budgetYear: costCenter?.budgetYear || yearFilter,
          items: mappedItems,
          budgetTotal: budgetTotalFromSpreadsheet,
          currentBudgetTotal: costCenterData.currentBudgetTotal || 0,
          processing: processing,
          file: file,
          fileId: previewResponse.data.data?.fileId,
        };
        
        console.log('Setando itemsReviewData:', reviewDataToSet);
        setItemsReviewData(reviewDataToSet);
        setShowItemsReviewModal(true);
        setUploadingFile(null);
        
        toast.success(`${processing.items?.length || 0} itens processados! Revise os dados antes de confirmar.`, {
          duration: 3000,
        });
      } else {
        console.error('Preview falhou:', previewResponse.data);
        throw new Error(previewResponse.data.message || 'Erro ao processar planilha');
      }
    } catch (error: any) {
      console.error('Erro ao fazer preview da planilha:', error);
      console.error('Erro completo:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
      });
      
      // Se a rota de preview não existir, pode estar retornando 404
      if (error.response?.status === 404) {
        toast.error('Rota de preview não encontrada. Verifique se o backend está atualizado.');
      }
      
      const errorMessage = error.response?.data?.message || error.message || 'Erro ao processar planilha';
      setUploadResult({
        success: false,
        message: errorMessage,
      });
      toast.error(errorMessage);
      setUploadingFile(null);
    }
  };

  const handleConfirmItemsUpload = async () => {
    if (!itemsReviewData) {
      return;
    }

    console.log('Confirmando upload de itens...', itemsReviewData);

    // Se tem costCenterId, usar rota de commit do centro de custo existente
    if (itemsReviewData.costCenterId) {
      setUploadingFile(itemsReviewData.costCenterId);

      try {
        // Usar budgetTotal calculado do backend (se disponível) ou calcular a partir dos itens
        // O budgetTotal já foi calculado corretamente no preview quando a planilha tem colunas de orçamento
        const budgetTotalToUse = itemsReviewData.budgetTotal !== undefined && itemsReviewData.budgetTotal > 0
          ? itemsReviewData.budgetTotal
          : itemsReviewData.items.reduce((sum, item) => sum + (item.value || 0), 0);
        
        const commitData = {
          items: itemsReviewData.items,
          budgetTotal: budgetTotalToUse,
          ...(itemsReviewData.fileId ? { fileId: itemsReviewData.fileId } : {}),
        };

        const response = await axios.post(
          `${API_BASE_URL}/cost-centers/cost-centers/${itemsReviewData.costCenterId}/spreadsheet/commit`,
          commitData,
          {
            headers: {
              ...getAuthHeaders(),
              'Content-Type': 'application/json',
            },
          }
        );

        if (response.data.success) {
          toast.success('Planilha processada e salva com sucesso!');
          setShowItemsReviewModal(false);
          setItemsReviewData(null);
          setBudgetUploadFile(null);
          
          await loadCostCenters();
          onRefresh();
        } else {
          throw new Error(response.data.message || 'Erro ao salvar planilha');
        }
      } catch (error: any) {
        console.error('Erro ao confirmar upload da planilha:', error);
        const errorMessage = error.response?.data?.message || error.message || 'Erro ao salvar planilha';
        toast.error(errorMessage);
      } finally {
        setUploadingFile(null);
      }
    } else {
      // Se não tem costCenterId, criar novo centro de custo usando a rota upload-items
      setIsUploadingBudget(true);

      try {
        const formData = new FormData();
        formData.append('file', itemsReviewData.file);
        formData.append('departmentId', itemsReviewData.departmentId);
        formData.append('budgetYear', String(itemsReviewData.budgetYear));

        const response = await axios.post(
          `${API_BASE_URL}/cost-centers/upload-items`,
          formData,
          {
            headers: {
              ...getAuthHeaders(),
              'Content-Type': 'multipart/form-data',
            },
          }
        );

        if (response.data.success) {
          toast.success('Centro de custo criado e itens salvos com sucesso!');
          setShowItemsReviewModal(false);
          setItemsReviewData(null);
          setBudgetUploadFile(null);
          
          await loadCostCenters();
          onRefresh();
        } else {
          throw new Error(response.data.message || 'Erro ao salvar planilha');
        }
      } catch (error: any) {
        console.error('Erro ao confirmar upload da planilha:', error);
        const errorMessage = error.response?.data?.message || error.message || 'Erro ao salvar planilha';
        toast.error(errorMessage);
      } finally {
        setIsUploadingBudget(false);
      }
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

  // Upload de itens com criação automática de centro de custo - AGORA COM PREVIEW
  const handleItemsUpload = async () => {
    console.log('handleItemsUpload chamado');
    if (!budgetUploadFile) {
      toast.error('Selecione um arquivo de itens');
      return;
    }

    setIsUploadingBudget(true);
    setBudgetUploadResult(null);

    try {
      // Verificar se já existe centro de custo para este departamento/ano
      const existingCostCenter = costCenters.find(cc => cc.budgetYear === yearFilter);
      
      if (existingCostCenter) {
        // Se existe, usar a rota de preview do centro de custo existente
        console.log('Centro de custo existente encontrado:', existingCostCenter.id);
        const formData = new FormData();
        formData.append('file', budgetUploadFile);

        const previewResponse = await axios.post(
          `${API_BASE_URL}/cost-centers/cost-centers/${existingCostCenter.id}/spreadsheet/preview`,
          formData,
          {
            headers: {
              ...getAuthHeaders(),
              'Content-Type': 'multipart/form-data',
            },
          }
        );

        if (previewResponse.data.success) {
          const processing = previewResponse.data.data?.processing || {};
          const costCenterData = previewResponse.data.data?.costCenter || {};
          
          const reviewDataToSet = {
            costCenterId: existingCostCenter.id,
            departmentId: department.id,
            budgetYear: yearFilter,
            items: (processing.items || []).map((it: any) => ({
              item: it.item || '',
              code: it.code || '',
              category: it.category || 'Não especificada',
              company: it.company || 'JAPURA',
              value: it.value || it.totalAnual || 0,
              monthlyValues: Array.isArray(it.monthlyValues) ? it.monthlyValues.map((v: any) => Number(v) || 0) : Array(12).fill(0),
            })),
            budgetTotal: costCenterData.currentBudgetTotal || 0,
            currentBudgetTotal: costCenterData.currentBudgetTotal || 0,
            processing: processing,
            file: budgetUploadFile,
            fileId: previewResponse.data.data?.fileId,
          };
          
          console.log('Setando itemsReviewData (centro existente):', reviewDataToSet);
          setItemsReviewData(reviewDataToSet);
          setShowItemsReviewModal(true);
          setIsUploadingBudget(false);
          
          toast.success(`${processing.items?.length || 0} itens processados! Revise os dados antes de confirmar.`, {
            duration: 3000,
          });
          return;
        }
      }

      // Se não existe centro de custo, processar a planilha para preview
      console.log('Nenhum centro de custo existente, processando planilha...');
      const formData = new FormData();
      formData.append('file', budgetUploadFile);
      formData.append('departmentId', department.id);
      formData.append('budgetYear', String(yearFilter));
      
      // Usar a rota de preview de departamento (que processa mas não salva)
      console.log('Enviando para preview de departamento...');
      const previewResponse = await axios.post(
        `${API_BASE_URL}/cost-centers/upload-spreadsheet/preview`,
        formData,
        {
          headers: {
            ...getAuthHeaders(),
            'Content-Type': 'multipart/form-data',
          },
        }
      );

      console.log('Resposta do preview de departamento:', previewResponse.data);

      if (previewResponse.data.success) {
        const data = previewResponse.data.data || {};
        const items = data.items || [];
        
        console.log('Items recebidos:', items);
        
        // Calcular orçamento total dos itens (se houver valores)
        const budgetTotal = data.totals?.annual || 0;
        
        // Mapear itens para o formato esperado pelo modal
        // Os itens da rota de preview de departamento têm formato: { item, code, monthlyValues, totalAnual }
        const mappedItems = items.map((it: any) => ({
          item: it.item || '',
          code: it.code || '',
          category: it.category || 'Não especificada',
          company: it.company || 'JAPURA',
          value: it.totalAnual || it.value || 0,
          monthlyValues: Array.isArray(it.monthlyValues) ? it.monthlyValues.map((v: any) => Number(v) || 0) : Array(12).fill(0),
        }));
        
        console.log('Items mapeados:', mappedItems);
        
        const reviewDataToSet = {
          departmentId: department.id,
          budgetYear: yearFilter,
          items: mappedItems,
          budgetTotal: budgetTotal,
          currentBudgetTotal: budgetTotal,
          processing: {
            processedItems: items.length,
            errors: data.errors || [],
          },
          file: budgetUploadFile,
        };
        
        console.log('Setando itemsReviewData:', reviewDataToSet);
        setItemsReviewData(reviewDataToSet);
        setShowItemsReviewModal(true);
        setIsUploadingBudget(false);
        
        toast.success(`${items.length} itens processados! Revise os dados antes de confirmar.`, {
          duration: 3000,
        });
      } else {
        console.error('Preview não foi bem-sucedido:', previewResponse.data);
        throw new Error(previewResponse.data.message || 'Erro ao processar planilha');
      }
    } catch (error: any) {
      console.error('Erro ao fazer preview:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Erro ao processar planilha';
      setBudgetUploadResult({
        success: false,
        message: errorMessage,
      });
      toast.error(errorMessage);
      setIsUploadingBudget(false);
    }
  };

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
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
      metadata?: any;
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

  if (!isMounted || typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <div className={DesignTokens.modal.overlay}>
      <div className={clsx(DesignTokens.modal.container, 'max-w-6xl')}>
        {/* Header */}
        <div className={clsx(DesignTokens.modal.header, 'flex items-center justify-between border-b border-zinc-200/70')}>
          <div>
            <h2 className={clsx(DesignTokens.typography.pageTitle, 'flex items-center gap-2')}>
              <Building2 className="h-5 w-5 text-japhub-gray-dark" />
              {department.name}
            </h2>
            {department.description && (
              <p className={clsx(DesignTokens.typography.bodySmall, 'mt-1')}>{department.description}</p>
            )}
            <p className={clsx(DesignTokens.typography.bodySmall, 'mt-2')}>Gerenciar Centros de Custo</p>
          </div>
          <button
            onClick={onClose}
            className={DesignTokens.button.icon}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Filters */}
        <div className="px-6 py-4 border-b border-zinc-200/70 bg-zinc-50/70 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <label className={clsx(DesignTokens.typography.label, 'flex items-center gap-2')}>
              <Calendar className="h-4 w-4" />
              Ano Orçamentário:
              <select
                value={yearFilter}
                onChange={(e) => setYearFilter(Number(e.target.value))}
                className={clsx(DesignTokens.japhub.form.control, 'ml-2 !h-10 !w-auto')}
              >
                {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - 2 + i).map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleCreate}
              className={clsx(DesignTokens.japhub.button.primary, 'h-10')}
            >
              <Plus className="h-4 w-4" />
              Novo Centro de Custo
            </button>
          </div>
        </div>

        {/* Content */}
        <div className={clsx(DesignTokens.modal.body, 'space-y-6')}>
          <div className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4')}>
            <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
              <div className="space-y-1.5">
                <p className={clsx(DesignTokens.typography.label, '!text-japhub-black')}>Upload de Itens do Centro de Custo</p>
                <p className={clsx(DesignTokens.typography.bodySmall)}>
                  Cadastra os itens na tabela expense_items. Planilha deve conter: <strong>ITEM, CÓDIGO, CATEGORIA, EMPRESA</strong>
                </p>
                {costCenters.length > 0 ? (
                  <div className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-50 px-2.5 py-1.5">
                    <AlertCircle className="h-3.5 w-3.5 text-zinc-600" strokeWidth={2} />
                    <p className={clsx(DesignTokens.typography.bodySmall, 'text-zinc-700')}>
                      Já existe {costCenters.length} centro(s) de custo para {yearFilter}. O upload atualizará os itens.
                    </p>
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1.5">
                    <CheckCircle className="h-3.5 w-3.5 text-emerald-600" strokeWidth={2} />
                    <p className={clsx(DesignTokens.typography.bodySmall, '!text-emerald-700')}>
                      Um novo centro de custo será criado automaticamente para {yearFilter}.
                    </p>
                  </div>
                )}
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex items-center gap-2">
                  <input
                    id="department-budget-upload-file"
                    type="file"
                    accept=".xlsx,.xls"
                    onChange={handleBudgetFileSelect}
                    disabled={isUploadingBudget}
                    className="hidden"
                  />
                  <label
                    htmlFor="department-budget-upload-file"
                    className={clsx(DesignTokens.japhub.button.secondary, 'h-10 !px-3 cursor-pointer')}
                  >
                    <FileSpreadsheet className="h-4 w-4" strokeWidth={2} />
                    Escolher arquivo
                  </label>
                  <span className={clsx(DesignTokens.typography.bodySmall, 'max-w-[220px] truncate')}>
                    {budgetUploadFile ? budgetUploadFile.name : 'Nenhum arquivo selecionado'}
                  </span>
                </div>
                <button
                  onClick={handleItemsUpload}
                  disabled={isUploadingBudget || !budgetUploadFile}
                  className={clsx(DesignTokens.japhub.button.primary, 'h-10 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed')}
                >
                  {isUploadingBudget ? 'Enviando...' : 'Enviar Planilha'}
                </button>
              </div>
            </div>
            {budgetUploadResult && (
              <div className={clsx(
                'mt-3 p-3 rounded-xl ring-1',
                budgetUploadResult.success ? 'bg-emerald-50 ring-emerald-200' : 'bg-red-50 ring-red-200'
              )}>
                <p className={clsx(DesignTokens.typography.label, budgetUploadResult.success ? '!text-emerald-800' : '!text-red-800')}>
                  {budgetUploadResult.message}
                </p>
                {budgetUploadResult.success && (
                  <p className={clsx(DesignTokens.typography.bodySmall, '!text-emerald-600 mt-0.5')}>
                    {budgetUploadResult.created ?? 0} criado(s), {budgetUploadResult.updated ?? 0} atualizado(s)
                  </p>
                )}
                {budgetUploadResult.errors && budgetUploadResult.errors.length > 0 && (
                  <p className={clsx(DesignTokens.typography.bodySmall, '!text-red-700 mt-1')}>
                    {budgetUploadResult.errors.slice(0, 3).join('; ')}
                    {budgetUploadResult.errors.length > 3 && ' ...'}
                  </p>
                )}
              </div>
            )}
          </div>

          {isLoading ? (
            <div className="text-center py-12">
              <div className="mx-auto w-fit">
                <LoadingSpinner />
              </div>
              <p className={clsx(DesignTokens.typography.bodySmall, 'mt-4')}>Carregando centros de custo...</p>
            </div>
          ) : costCenters.length === 0 ? (
            <div className="text-center py-12">
              <DollarSign className="h-12 w-12 text-zinc-400 mx-auto mb-4" />
              <h3 className={clsx(DesignTokens.typography.cardTitle, 'mb-2')}>
                Nenhum centro de custo cadastrado
              </h3>
              <p className={clsx(DesignTokens.typography.bodySmall, 'mb-4')}>
                Utilize o upload para criar o centro de custo deste departamento.
              </p>
            </div>
          ) : (
            <div className="grid gap-3">
              {costCenters.map((costCenter) => {
                const balance = costCenter.balances?.[0];
                return (
                  <div
                    key={costCenter.id}
                    className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4 hover:shadow-md')}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2.5">
                          <DollarSign className="h-4 w-4 shrink-0 text-zinc-500" />
                          <span className={clsx(DesignTokens.typography.label, '!text-zinc-900')}>{costCenter.code}</span>
                          {costCenter.description && (
                            <span className={DesignTokens.typography.bodySmall}>- {costCenter.description}</span>
                          )}
                        </div>

                        {balance && (
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-3 pl-6.5">
                            <div>
                              <p className={DesignTokens.japhub.card.sectionLabel}>Orçamento Total</p>
                              <p className={clsx(DesignTokens.typography.label, '!text-zinc-900 mt-0.5')}>
                                R$ {balance.budgetTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                              </p>
                            </div>
                            <div>
                              <p className={DesignTokens.japhub.card.sectionLabel}>Comprometido</p>
                              <p className={clsx(DesignTokens.typography.label, '!text-yellow-600 mt-0.5')}>
                                R$ {balance.budgetCommitted.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                              </p>
                            </div>
                            <div>
                              <p className={DesignTokens.japhub.card.sectionLabel}>Gasto</p>
                              <p className={clsx(DesignTokens.typography.label, '!text-red-600 mt-0.5')}>
                                R$ {balance.budgetSpent.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                              </p>
                            </div>
                            <div>
                              <p className={DesignTokens.japhub.card.sectionLabel}>Disponível</p>
                              <p className={clsx(DesignTokens.typography.label, '!text-emerald-600 mt-0.5')}>
                                R$ {balance.budgetAvailable.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                              </p>
                            </div>
                          </div>
                        )}

                        {uploadResult && uploadResult.processedItems !== undefined && (
                          <div className={clsx(
                            'mt-3 p-3 rounded-xl flex items-start gap-2',
                            uploadResult.success ? 'bg-emerald-50 ring-1 ring-emerald-200' : 'bg-red-50 ring-1 ring-red-200'
                          )}>
                            {uploadResult.success ? (
                              <CheckCircle className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                            ) : (
                              <AlertCircle className="h-4 w-4 text-red-600 mt-0.5 shrink-0" />
                            )}
                            <div className="flex-1 min-w-0">
                              <p className={clsx(DesignTokens.typography.label, uploadResult.success ? '!text-emerald-800' : '!text-red-800')}>
                                {uploadResult.message}
                              </p>
                              {uploadResult.success && uploadResult.processedItems > 0 && (
                                <p className={clsx(DesignTokens.typography.bodySmall, '!text-emerald-600 mt-0.5')}>
                                  {uploadResult.processedItems} itens processados com sucesso
                                </p>
                              )}
                              {uploadResult.errors && uploadResult.errors.length > 0 && (
                                <div className="mt-1.5">
                                  <p className={clsx(DesignTokens.typography.bodySmall, '!text-red-700 !font-medium')}>Erros encontrados:</p>
                                  <ul className={clsx(DesignTokens.typography.bodySmall, '!text-red-600 mt-0.5 list-disc list-inside')}>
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

                      <div className="flex items-center gap-1 ml-4">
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
                            className={clsx(
                              DesignTokens.button.icon,
                              'cursor-pointer',
                              uploadingFile === costCenter.id && 'opacity-50 cursor-not-allowed'
                            )}
                            title="Upload Planilha de Itens"
                          >
                            {uploadingFile === costCenter.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Upload className="h-4 w-4" />
                            )}
                          </label>
                        </div>
                        <button
                          onClick={() => handleEdit(costCenter)}
                          className={DesignTokens.button.icon}
                          title="Editar"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(costCenter)}
                          className={clsx(DesignTokens.button.icon, '!text-red-600 hover:!bg-red-50 hover:!text-red-700')}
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
        <div className={DesignTokens.modal.overlay}>
          <div className={clsx(DesignTokens.modal.container, 'max-w-6xl')}>
            {(() => {
              const missingCodes = reviewData.items.filter((it) => !it.code?.trim()).length;
              const hasErrors = missingCodes > 0 || (reviewData.errors?.length || 0) > 0;
              return (
                hasErrors && (
                  <div className="bg-amber-50 ring-1 ring-amber-200 px-4 py-2.5 flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
                    <div className="space-y-0.5">
                      {missingCodes > 0 && (
                        <p className={clsx(DesignTokens.typography.bodySmall, '!text-amber-800')}>{missingCodes} linha(s) sem código. Preencha os códigos antes de salvar.</p>
                      )}
                      {(reviewData.errors || []).slice(0, 3).map((err, idx) => (
                        <p key={idx} className={clsx(DesignTokens.typography.bodySmall, '!text-amber-800')}>Linha {err.row}: {err.message}</p>
                      ))}
                      {(reviewData.errors || []).length > 3 && (
                        <p className={clsx(DesignTokens.typography.bodySmall, '!text-amber-800')}>... e mais {(reviewData.errors || []).length - 3} aviso(s)</p>
                      )}
                    </div>
                  </div>
                )
              );
            })()}
            <div className={clsx(DesignTokens.modal.header, 'flex items-center justify-between border-b border-zinc-200/70')}>
              <div>
                <h3 className={DesignTokens.typography.pageTitle}>Revisar centro de custo</h3>
                <p className={clsx(DesignTokens.typography.bodySmall, 'mt-1')}>
                  Departamento: {department.name} · Ano: {reviewData.budgetYear} {reviewData.filename && `· Arquivo: ${reviewData.filename}`}
                </p>
              </div>
              <button onClick={() => setReviewData(null)} className={DesignTokens.button.icon}>
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className={clsx(DesignTokens.modal.body, 'space-y-4')}>
              <div className="flex flex-wrap gap-3">
                <div className={clsx(DesignTokens.japhub.card.baseBordered, 'px-3 py-2')}>
                  <p className={DesignTokens.japhub.card.sectionLabel}>Itens</p>
                  <p className={clsx(DesignTokens.typography.label, '!text-zinc-900 mt-0.5')}>{reviewData.items.length}</p>
                </div>
                <div className={clsx(DesignTokens.japhub.card.baseBordered, 'px-3 py-2')}>
                  <p className={DesignTokens.japhub.card.sectionLabel}>Total anual</p>
                  <p className={clsx(DesignTokens.typography.label, '!text-zinc-900 mt-0.5')}>R$ {reviewData.totals.annual.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                </div>
                <div className={clsx(DesignTokens.japhub.card.baseBordered, 'px-3 py-2')}>
                  <p className={DesignTokens.japhub.card.sectionLabel}>Totais mensais</p>
                  <div className="grid grid-cols-3 md:grid-cols-6 gap-x-4 gap-y-0.5 mt-1">
                    {reviewData.totals.monthly.map((v, idx) => (
                      <div key={idx} className="flex justify-between gap-1.5">
                        <span className={DesignTokens.typography.bodySmall}>{monthLabels[idx]}:</span>
                        <span className={clsx(DesignTokens.typography.label, '!text-zinc-900')}>R$ {Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 0 })}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="rounded-xl ring-1 ring-zinc-200 overflow-x-auto max-h-[60vh]">
                <table className="min-w-[1200px] w-full border-collapse">
                  <thead className="bg-zinc-50 sticky top-0 z-10">
                    <tr>
                      <th className={clsx(DesignTokens.japhub.card.sectionLabel, 'px-4 py-3 text-left w-64 border-r border-zinc-100')}>Item</th>
                      <th className={clsx(DesignTokens.japhub.card.sectionLabel, 'px-4 py-3 text-left w-48 border-r border-zinc-100')}>Código</th>
                      {monthLabels.map((m, idx) => (
                        <th key={idx} className={clsx(DesignTokens.japhub.card.sectionLabel, 'px-3 py-3 text-right w-24 border-r border-zinc-100')}>{m}</th>
                      ))}
                      <th className={clsx(DesignTokens.japhub.card.sectionLabel, 'px-4 py-3 text-right w-28 border-r border-zinc-100')}>Total</th>
                      <th className={clsx(DesignTokens.japhub.card.sectionLabel, 'px-4 py-3 text-right w-24')}>Editar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {reviewData.items.map((item, idx) => (
                      <tr key={idx} className={clsx(idx % 2 === 0 ? 'bg-white' : 'bg-zinc-50/50', 'hover:bg-zinc-50')}>
                        <td className={clsx(DesignTokens.typography.bodySmall, 'px-4 py-2.5 !text-zinc-900 whitespace-nowrap overflow-hidden text-ellipsis border-r border-zinc-50')}>{item.item}</td>
                        <td className={clsx(DesignTokens.typography.bodySmall, 'px-4 py-2.5 whitespace-nowrap overflow-hidden text-ellipsis border-r border-zinc-50', !item.code?.trim() ? '!text-red-600 !font-medium' : '!text-zinc-900')}>
                          {item.code || '—'}
                        </td>
                        {monthLabels.map((_, mIdx) => (
                          <td key={mIdx} className={clsx(DesignTokens.typography.bodySmall, 'px-3 py-2.5 text-right !text-zinc-700 border-r border-zinc-50 tabular-nums')}>
                            {Number(item.monthlyValues?.[mIdx] || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 0 })}
                          </td>
                        ))}
                        <td className={clsx(DesignTokens.typography.label, 'px-4 py-2.5 text-right !text-zinc-900 tabular-nums')}>
                          {Number(item.totalAnual || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 0 })}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <button type="button" className={DesignTokens.button.ghost} onClick={() => setEditingIndex(idx)}>
                            <Edit className="h-3.5 w-3.5" /> Editar
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className={clsx(DesignTokens.modal.footer)}>
              <button
                onClick={() => setReviewData(null)}
                className={DesignTokens.button.secondary}
                disabled={isCommittingBudget}
              >
                Cancelar
              </button>
              <button
                onClick={handleCommitBudget}
                disabled={isCommittingBudget || reviewData.items.some((it) => !it.code?.trim())}
                className={clsx(DesignTokens.button.primary, 'disabled:opacity-50 disabled:cursor-not-allowed')}
              >
                {isCommittingBudget ? 'Salvando...' : 'Salvar e aplicar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {editingIndex !== null && reviewData && (
        <div className={DesignTokens.modal.overlay}>
          <div className={clsx(DesignTokens.modal.container, 'max-w-4xl')}>
            <div className={clsx(DesignTokens.modal.header, 'flex items-center justify-between border-b border-zinc-200/70')}>
              <div>
                <h3 className={DesignTokens.typography.pageTitle}>Editar item</h3>
                <p className={clsx(DesignTokens.typography.bodySmall, 'mt-1')}>Linha {editingIndex + 1} · Departamento: {department.name} · Ano: {reviewData.budgetYear}</p>
              </div>
              <button onClick={() => setEditingIndex(null)} className={DesignTokens.button.icon}>
                <X className="h-4 w-4" />
              </button>
            </div>

            {reviewData.items[editingIndex] && (
              <div className={clsx(DesignTokens.modal.body, 'space-y-4')}>
                <div className="flex flex-col md:flex-row md:items-end gap-3">
                  <div className="flex-1">
                    <label className={clsx(DesignTokens.typography.label, 'mb-1.5 block')}>Item</label>
                    <input
                      value={reviewData.items[editingIndex].item}
                      onChange={(e) => handleReviewFieldChange(editingIndex, 'item', e.target.value)}
                      className={DesignTokens.japhub.form.control}
                      placeholder="Nome do item"
                    />
                  </div>
                  <div className="w-full md:w-64">
                    <label className={clsx(DesignTokens.typography.label, 'mb-1.5 block')}>Código</label>
                    <input
                      value={reviewData.items[editingIndex].code}
                      onChange={(e) => handleReviewFieldChange(editingIndex, 'code', e.target.value)}
                      className={clsx(
                        DesignTokens.japhub.form.control,
                        !reviewData.items[editingIndex].code?.trim() && '!border-red-400 !bg-red-50'
                      )}
                      placeholder="Código do plano de contas"
                      inputMode="text"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {monthLabels.map((m, mIdx) => (
                    <div key={mIdx} className="flex flex-col">
                      <span className={clsx(DesignTokens.japhub.card.sectionLabel, 'mb-1')}>{m}</span>
                      <input
                        type="number"
                        value={Number(reviewData.items[editingIndex].monthlyValues?.[mIdx] || 0)}
                        onChange={(e) => handleReviewMonthlyChange(editingIndex, mIdx, e.target.value)}
                        className={clsx(DesignTokens.japhub.form.control, 'text-right')}
                      />
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between pt-2">
                  <p className={clsx(DesignTokens.typography.label, '!text-zinc-900')}>
                    Total anual: R$ {Number(reviewData.items[editingIndex].totalAnual || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </p>
                  <button type="button" onClick={() => setEditingIndex(null)} className={DesignTokens.button.primary}>
                    Concluir edição
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {isMounted && showItemsReviewModal && itemsReviewData && typeof window !== 'undefined' && document.body && createPortal(
        <div
          className="fixed inset-0 z-[9999] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowItemsReviewModal(false);
              setItemsReviewData(null);
            }
          }}
        >
          <div
            className={clsx(DesignTokens.modal.container, 'max-w-6xl')}
            style={{ zIndex: 10000 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={clsx(DesignTokens.modal.header, 'flex items-center justify-between border-b border-zinc-200/70')}>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-zinc-100 rounded-xl">
                  <FileSpreadsheet className="h-4 w-4 text-zinc-600" />
                </div>
                <div>
                  <h3 className={DesignTokens.typography.pageTitle}>Revisar Planilha de Itens</h3>
                  <p className={clsx(DesignTokens.typography.bodySmall, 'mt-0.5')}>Revise e edite os dados antes de confirmar</p>
                </div>
              </div>
              <button
                onClick={() => { setShowItemsReviewModal(false); setItemsReviewData(null); }}
                className={DesignTokens.button.icon}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className={clsx(DesignTokens.modal.body, 'space-y-5')}>
              <div className="border-b border-zinc-200/70 pb-4">
                <label className={clsx(DesignTokens.typography.label, 'mb-1.5 block')}>
                  Orçamento Total (R$) - Calculado automaticamente
                </label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                  <input
                    type="text"
                    readOnly
                    value={itemsReviewData.items.reduce((sum, item) => sum + (item.value || 0), 0).toLocaleString('pt-BR', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                    className={clsx(DesignTokens.japhub.form.control, '!pl-10 !bg-zinc-50 cursor-not-allowed')}
                    placeholder="0,00"
                  />
                </div>
                <p className={clsx(DesignTokens.typography.bodySmall, 'mt-1.5')}>
                  Orçamento atual do centro de custo: R$ {itemsReviewData.currentBudgetTotal.toLocaleString('pt-BR', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <p className={DesignTokens.typography.label}>Itens ({itemsReviewData.items.length})</p>
                  {itemsReviewData.processing.errors && itemsReviewData.processing.errors.length > 0 && (
                    <p className={clsx(DesignTokens.typography.bodySmall, '!text-red-600')}>
                      {itemsReviewData.processing.errors.length} erro(s) encontrado(s)
                    </p>
                  )}
                </div>

                <div className="rounded-xl ring-1 ring-zinc-200 overflow-x-auto">
                  <table className="min-w-full border-collapse">
                    <thead className="bg-zinc-50 sticky top-0 z-10">
                      <tr>
                        <th className={clsx(DesignTokens.japhub.card.sectionLabel, 'px-4 py-3 text-left min-w-[200px]')}>Item</th>
                        <th className={clsx(DesignTokens.japhub.card.sectionLabel, 'px-4 py-3 text-left min-w-[120px]')}>Código</th>
                        {monthLabels.map((m) => (
                          <th key={m} className={clsx(DesignTokens.japhub.card.sectionLabel, 'px-2 py-3 text-right min-w-[80px]')}>{m}</th>
                        ))}
                        <th className={clsx(DesignTokens.japhub.card.sectionLabel, 'px-4 py-3 text-right min-w-[100px] bg-zinc-100/80')}>Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {itemsReviewData.items.map((item, index) => (
                        <tr key={index} className={clsx(index % 2 === 0 ? 'bg-white' : 'bg-zinc-50/50', 'hover:bg-zinc-50')}>
                          <td className="px-3 py-1.5">
                            <input
                              type="text"
                              value={item.item}
                              onChange={(e) => {
                                const newItems = [...itemsReviewData.items];
                                newItems[index].item = e.target.value;
                                setItemsReviewData({ ...itemsReviewData, items: newItems });
                              }}
                              className={clsx(DesignTokens.form.controlSm)}
                            />
                          </td>
                          <td className="px-3 py-1.5">
                            <input
                              type="text"
                              value={item.code}
                              onChange={(e) => {
                                const newItems = [...itemsReviewData.items];
                                newItems[index].code = e.target.value;
                                setItemsReviewData({ ...itemsReviewData, items: newItems });
                              }}
                              className={clsx(
                                DesignTokens.form.controlSm,
                                !item.code?.trim() && '!border !border-red-400 !bg-red-50'
                              )}
                            />
                          </td>
                          {monthLabels.map((_, mIdx) => (
                            <td key={mIdx} className="px-1 py-1.5">
                              <input
                                type="number"
                                value={item.monthlyValues?.[mIdx] || 0}
                                onChange={(e) => {
                                  const newItems = [...itemsReviewData.items];
                                  const monthlyValues = [...(newItems[index].monthlyValues || Array(12).fill(0))];
                                  monthlyValues[mIdx] = Number(e.target.value) || 0;
                                  newItems[index].monthlyValues = monthlyValues;
                                  newItems[index].value = monthlyValues.reduce((sum, v) => sum + (Number(v) || 0), 0);
                                  setItemsReviewData({ ...itemsReviewData, items: newItems });
                                }}
                                className={clsx(DesignTokens.form.controlSm, 'text-right tabular-nums')}
                                style={{ minWidth: '70px' }}
                              />
                            </td>
                          ))}
                          <td className={clsx(DesignTokens.typography.label, 'px-3 py-2 text-right !text-zinc-900 bg-zinc-50/80 whitespace-nowrap tabular-nums')}>
                            {Number(item.value || 0).toLocaleString('pt-BR', {
                              style: 'currency',
                              currency: 'BRL',
                              minimumFractionDigits: 0,
                              maximumFractionDigits: 0,
                            })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {itemsReviewData.processing.errors && itemsReviewData.processing.errors.length > 0 && (
                  <div className="mt-3 p-3 bg-red-50 rounded-xl ring-1 ring-red-200">
                    <p className={clsx(DesignTokens.typography.label, '!text-red-800 mb-1.5')}>Erros encontrados:</p>
                    <ul className={clsx(DesignTokens.typography.bodySmall, '!text-red-700 space-y-0.5')}>
                      {itemsReviewData.processing.errors.map((error: any, idx: number) => (
                        <li key={idx}>Linha {error.row}: {error.error}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>

            <div className={DesignTokens.modal.footer}>
              <button
                type="button"
                onClick={() => { setShowItemsReviewModal(false); setItemsReviewData(null); }}
                className={DesignTokens.button.secondary}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmItemsUpload}
                disabled={uploadingFile === itemsReviewData.costCenterId || isUploadingBudget}
                className={clsx(DesignTokens.button.primary, 'disabled:opacity-50 disabled:cursor-not-allowed')}
              >
                {(uploadingFile === itemsReviewData.costCenterId || isUploadingBudget) ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Salvando...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    Confirmar e Salvar
                  </>
                )}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>,
    document.body
  );
};

