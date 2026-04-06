import { useCallback, useEffect, useMemo, useState, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useSearchParams } from 'react-router-dom';
import clsx from 'clsx';
import {
  PlusCircle,
  Filter,
  Table2,
  FileText,
  AlertCircle,
  FileSpreadsheet,
  ClipboardList,
  Tag,
  User,
  Building2,
  Wallet,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { DesignTokens, PageToolbar } from '@japhub/shared';
import { japFinanceApi, costCentersApi, filesApi } from '../../../services/japFinanceApi';
import { Autocomplete } from '../../../components/ui/Autocomplete';
import { PaymentInstallment } from '../../../services/types';
import { useModulePermissions } from '../../../contexts/ModulePermissionContext';
import { FileUpload, UploadedFile } from '../../../components/ui/FileUpload';
import { CurrencyInput } from '../../../components/ui/CurrencyInput';
import { Tooltip } from '../../../components/ui/Tooltip';
import { validateCNPJ, applyCnpjMask as applyCnpjMaskUtil, validateCPF, applyCpfMask, debounce, validateAgency, validateAccount } from '../../../utils/validators';
import { BatchItemsList } from '../../../components/requests/BatchItemsList';
import { ISSGuidesList, ISSGuideItem, ISSType } from '../../../components/requests/ISSGuidesList';
import {
  CreatePaymentRequestPayload,
  ListPaymentRequestsQuery,
  PaymentRequest,
  PaymentRequestStatus,
} from '../../../services/types';
import { Button } from '../../../components/ui/Button';
import { PaymentRequestCard } from '../../../components/requests/PaymentRequestCard';
import { LoadingView } from '../../../components/ui/LoadingView';
import { PaymentRequestDetailsModal } from '../../../components/requests/PaymentRequestDetailsModal';
import { PaymentRequestHistoryModal } from '../../../components/requests/PaymentRequestHistoryModal';
import { CancelRequestModal } from '../../../components/requests/CancelRequestModal';
import { EditRequestModal } from '../../../components/requests/EditRequestModal';
import { OverlayModal } from '../../../components/ui/OverlayModal';
import { EmptyState } from '../../../components/ui/EmptyState';
import type { FilterTab } from '../../../components/ui/FilterTabs';
import { AdvancedFilters } from '../../../components/filters/AdvancedFilters';
import { CardPagination } from '../../../components/ui/CardPagination';
import { ReportGenerator } from '../../../components/reports/ReportGenerator';
import { useAuthGuard } from '../../../hooks/useAuthGuard';

import {
  isRequestCompleted,
  isRequestPending,
  isRequestRejected,
} from '../../../utils/status';
import {
  jappayNotice,
  jappayToolbarIconClass,
  JappayListLoadingBanner,
  jappayCardStack,
  jappayListBlock,
} from '../jappayUi';
import { JappayPageScaffold } from '../JappayPageScaffold';

// Configuração: Emails dos usuários permitidos para ver "MM Enterprise" (além do admin)
const ALLOWED_USERS_FOR_MM_ENTERPRISE = [
  'anatassia@japura.com.br',
  'rejane@japura.com.br',
  'helena@japura.com.br',
];

// Função auxiliar para verificar se o usuário tem permissão
function canUserSeeMMEnterprise(userEmail: string | undefined, userRole: string | undefined): boolean {
  // Admin sempre pode ver
  if (userRole === 'admin') {
    return true;
  }

  if (!userEmail) {
    return false;
  }

  // Verificar se está na lista de usuários permitidos
  const normalizedUserEmail = userEmail.toLowerCase().trim();
  return ALLOWED_USERS_FOR_MM_ENTERPRISE.some(
    (allowedEmail) => allowedEmail.toLowerCase().trim() === normalizedUserEmail
  );
}

// Interface para centro de custo
interface CostCenter {
  id: string;
  code: string;
  description: string | null;
  budgetTotal: number;
  metadata?: {
    skipCompliance?: boolean;
    hideExpenseUnit?: boolean;
    itemsAreSuppliers?: boolean;
    requiresCompanyOnly?: boolean;
  } | null;
  balances?: Array<{
    budgetYear: number;
    budgetTotal: number;
    budgetCommitted: number;
    budgetSpent: number;
    budgetAvailable: number;
  }>;
}

type StatusFilterKey = 'all' | 'drafts' | 'pending' | 'completed' | 'rejected' | 'unplanned';

const STATUS_FILTERS: Record<StatusFilterKey, { label: string; statuses?: PaymentRequestStatus[]; isUnplannedExpense?: boolean }> = {
  all: { label: 'Todas' },
  drafts: {
    label: 'Rascunhos',
    statuses: ['DRAFT'],
  },
  pending: {
    label: 'Pendentes',
    statuses: ['SUBMITTED', 'BUDGET_APPROVED', 'BUDGET_WARNING', 'COMPLIANCE_PENDING', 'AWAITING_SCHEDULING', 'SCHEDULED'],
  },
  completed: {
    label: 'Concluídas',
    statuses: ['PAID', 'CLOSED'],
  },
  rejected: {
    label: 'Reprovadas ou canceladas',
    statuses: ['BUDGET_REJECTED', 'COMPLIANCE_REJECTED', 'CANCELED'],
  },
  unplanned: {
    label: 'Não previstas',
    isUnplannedExpense: true,
  },
};

const STATUS_TABS: FilterTab[] = [
  { id: 'all', label: 'Todas' },
  { id: 'drafts', label: 'Rascunhos' },
  { id: 'pending', label: 'Pendentes' },
  { id: 'completed', label: 'Concluídas' },
  { id: 'rejected', label: 'Reprovadas' },
  { id: 'unplanned', label: 'Não previstas' },
];

// Padrões de parcelamento pré-definidos para PIX e Boleto
type InstallmentPattern = 'custom' | '30' | '30/60' | '30/60/90' | '28/56' | '30/60/90/120' | '5x' | '6x' | '7x' | '8x' | '9x' | '10x' | '11x' | '12x';

interface InstallmentPatternConfig {
  id: InstallmentPattern;
  label: string;
  days: number[];
}

const INSTALLMENT_PATTERNS: InstallmentPatternConfig[] = [
  { id: 'custom', label: 'Personalizado (definir datas)', days: [1] },
  { id: '30', label: '30 dias', days: [30] },
  { id: '30/60', label: '30/60 dias', days: [30, 60] },
  { id: '30/60/90', label: '30/60/90 dias', days: [30, 60, 90] },
  { id: '28/56', label: '28/56 dias', days: [28, 56] },
  { id: '30/60/90/120', label: '30/60/90/120 dias', days: [30, 60, 90, 120] },
  { id: '5x', label: '5x (30/60/90/120/150)', days: [30, 60, 90, 120, 150] },
  { id: '6x', label: '6x (30/60/90/120/150/180)', days: [30, 60, 90, 120, 150, 180] },
  { id: '7x', label: '7x (30 em 30 dias)', days: [30, 60, 90, 120, 150, 180, 210] },
  { id: '8x', label: '8x (30 em 30 dias)', days: [30, 60, 90, 120, 150, 180, 210, 240] },
  { id: '9x', label: '9x (30 em 30 dias)', days: [30, 60, 90, 120, 150, 180, 210, 240, 270] },
  { id: '10x', label: '10x (30 em 30 dias)', days: [30, 60, 90, 120, 150, 180, 210, 240, 270, 300] },
  { id: '11x', label: '11x (30 em 30 dias)', days: [30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330] },
  { id: '12x', label: '12x (30 em 30 dias)', days: [30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330, 360] },
];

export const PaymentRequestsPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { canCreateRequests, canViewAllRequests, canApprove, canExecutePayments } = useModulePermissions();
  const { user } = useAuthGuard();
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilterKey>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Verificar se o usuário pode ver MM Enterprise
  const canSeeMMEnterprise = useMemo(() => {
    return canUserSeeMMEnterprise(user?.email, user?.role);
  }, [user?.email, user?.role]);
  
  // Ref para cancelar requisições pendentes
  const abortControllerRef = useRef<AbortController | null>(null);
  const [costCenters, setCostCenters] = useState<CostCenter[]>([]);
  const [isLoadingCostCenters, setIsLoadingCostCenters] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [departments, setDepartments] = useState<Array<{ id: string; name: string }>>([]);
  const [expenseItems, setExpenseItems] = useState<Array<{ id: string; item: string; code: string; category: string; company: string }>>([]);
  const [expenseUnits, setExpenseUnits] = useState<Array<{ id: string; name: string; code?: string }>>([]);
  const [isLoadingExpenseItems, setIsLoadingExpenseItems] = useState(false);
  const [selectedExpenseItem, setSelectedExpenseItem] = useState<any>(null);
  const [batchItems, setBatchItems] = useState<Array<{
    id: string;
    item: string;
    itemId?: string;
    itemCode?: string;
    itemCategory?: string;
    amount: number;
  }>>([]);
  const [selectedDepartmentName, setSelectedDepartmentName] = useState<string | null>(null);
  const [itemMode, setItemMode] = useState<'single' | 'batch'>('single'); // Modo: item único ou lote
  const [installmentType, setInstallmentType] = useState<'single' | 'installments' | 'down_payment_installments' | 'installments_no_down_payment'>('single');
  const [installments, setInstallments] = useState<PaymentInstallment[]>([]);
  const [installmentsCount, setInstallmentsCount] = useState<number>(1);
  const [firstInstallmentDate, setFirstInstallmentDate] = useState<string>('');
  const [downPaymentAmount, setDownPaymentAmount] = useState<number>(0);
  const [installmentPattern, setInstallmentPattern] = useState<InstallmentPattern | ''>('');
  const [customParcelDate, setCustomParcelDate] = useState<string>('');
  // Overrides de vencimento: mapa de installmentNumber → dueDate (YYYY-MM-DD)
  const [installmentDueDateOverrides, setInstallmentDueDateOverrides] = useState<Map<number, string>>(new Map());
  // Overrides de valor: mapa de installmentNumber → amount (number)
  const [installmentAmountOverrides, setInstallmentAmountOverrides] = useState<Map<number, number>>(new Map());
  const [expandedCards, setExpandedCards] = useState<Set<string>>(new Set());
  const [selectedRequestForDetails, setSelectedRequestForDetails] = useState<PaymentRequest | null>(null);
  const [selectedRequestForHistory, setSelectedRequestForHistory] = useState<PaymentRequest | null>(null);
  const [selectedRequestForCancel, setSelectedRequestForCancel] = useState<PaymentRequest | null>(null);
  const [selectedRequestForEdit, setSelectedRequestForEdit] = useState<PaymentRequest | null>(null);
  const [advancedFilters, setAdvancedFilters] = useState<Partial<ListPaymentRequestsQuery>>({});
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [showReportGenerator, setShowReportGenerator] = useState(false);
  
  // Estados para guias de ISS (inline no formulário)
  const [issGuias, setIssGuias] = useState<ISSGuideItem[]>([]);
  const [selectedISSType, setSelectedISSType] = useState<ISSType | null>(null);

  // Estado para tipo de pessoa (PJ/PF) em itens ALUGUEL do centro de custo COMERCIAL
  const [aluguelPessoaTipo, setAluguelPessoaTipo] = useState<'PJ' | 'PF'>('PJ');

  // Estado para tipo de pessoa (PJ/PF) na seção geral de fornecedor
  const [fornecedorPessoaTipo, setFornecedorPessoaTipo] = useState<'PJ' | 'PF'>('PJ');

  const {
    register,
    handleSubmit,
    watch,
    reset,
    getValues,
    setValue,
    formState: { isSubmitting, errors, dirtyFields },
  } = useForm<CreatePaymentRequestPayload>({
    defaultValues: {
      requestType: 'SUPPLIER', // Tipo padrão (campos de fornecedor sempre visíveis)
      expenseType: '',
      costCenter: '',
      amount: 0,
      dueDate: new Date().toISOString().substring(0, 10),
      budgetRequired: true,
      paymentMethod: undefined,
      isUnaccountedExpense: false,
      isUnplannedExpense: false,
      unplannedJustification: '',
      isAlreadyPaid: false,
      executedDate: undefined,
      invoiceLaunched: false,
      installments: [],
      // Campos bancários
      bankName: '',
      agency: '',
      account: '',
      pixKey: '',
      beneficiaryName: '',
      cardLastDigits: '',
    } as CreatePaymentRequestPayload,
  });

  const selectedDepartmentId = watch('departmentId');
  // requestType sempre será 'SUPPLIER' (campos de fornecedor sempre visíveis)
  const selectedRequestType = 'SUPPLIER' as const;
  const selectedCostCenter = watch('costCenter');
  const totalAmount = watch('amount');
  const isUnaccountedExpense = watch('isUnaccountedExpense');
  const isUnplannedExpense = watch('isUnplannedExpense');
  const isAlreadyPaid = watch('isAlreadyPaid' as any) as boolean | undefined;
  const selectedPaymentMethod = watch('paymentMethod');
  const [cnpjError, setCnpjError] = useState<string>('');
  const [cpfError, setCpfError] = useState<string>('');
  const [installmentsError, setInstallmentsError] = useState<string>('');

  // Verificar se é departamento Fiscal (para mostrar botão de guias ISS)
  const isFiscalDepartment = useMemo(() => {
    if (!selectedDepartmentName) return false;
    const normalized = selectedDepartmentName.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return normalized.includes('FISCAL');
  }, [selectedDepartmentName]);

  // Verificar se o item selecionado é ISS (para mostrar seção de guias)
  // Usa \bISS\b para evitar falso positivo com palavras como "COMISSAO"
  const selectedItem = watch('item');
  const issItemInfo = useMemo(() => {
    if (!selectedItem) return null;
    const normalized = selectedItem.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const hasISS = /\bISS\b/.test(normalized);
    
    if (hasISS && normalized.includes('PROPRIO')) {
      return { type: 'ISS_PROPRIO' as ISSType, label: 'ISS Próprio (a recolher)', isGeneric: false };
    }
    if (hasISS && normalized.includes('RETIDO')) {
      return { type: 'ISS_RETIDO' as ISSType, label: 'ISS Retido', isGeneric: false };
    }
    // ISS genérico (sem especificar tipo) - usuário escolhe
    if (hasISS && !normalized.includes('PROPRIO') && !normalized.includes('RETIDO')) {
      const resolvedType = selectedISSType || 'ISS_PROPRIO';
      const resolvedLabel = selectedISSType === 'ISS_RETIDO' ? 'ISS Retido' : 'ISS Próprio (a recolher)';
      return { type: resolvedType as ISSType, label: resolvedLabel, isGeneric: true };
    }
    return null;
  }, [selectedItem, selectedISSType]);

  // Flag para saber se é item de ISS
  const isISSItem = !!issItemInfo;

  // Resetar selectedISSType quando mudar o item
  useEffect(() => {
    if (!issItemInfo?.isGeneric) {
      setSelectedISSType(null);
    }
  }, [issItemInfo?.isGeneric]);

  // Atualizar valor automaticamente quando as guias de ISS mudarem
  useEffect(() => {
    if (isISSItem && issGuias.length > 0) {
      const totalISS = issGuias.reduce((sum, g) => sum + g.valor, 0);
      setValue('amount', totalISS);
    }
  }, [isISSItem, issGuias, setValue]);

  // Buscar centros de custo
  const fetchCostCenters = useCallback(async (departmentId?: string) => {
    if (!departmentId) {
      setCostCenters([]);
      setIsLoadingCostCenters(false);
      return;
    }

    // Se for a opção especial "Compras e gastos 2025", não buscar centros de custo
    if (departmentId === 'COMPRAS_GASTOS_2025') {
      setCostCenters([]);
      setIsLoadingCostCenters(false);
      setValue('costCenter', ''); // Limpar centro de custo selecionado
      return;
    }

    try {
      setIsLoadingCostCenters(true);
      // Para criação de solicitação, não passar moduleName para ver todos os centros de custo
      // (sem aplicar filtros de permissão)
      const data = await costCentersApi.listCostCenters(departmentId, undefined, undefined);
      setCostCenters(data);
    } catch (error) {
      console.error('Erro ao carregar centros de custo:', error);
      toast.error('Não foi possível carregar os centros de custo.');
    } finally {
      setIsLoadingCostCenters(false);
    }
  }, [setValue]);

  // Buscar centros de custo ao montar o componente
  useEffect(() => {
    fetchDepartments();
    fetchExpenseUnits();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Atualizar centros de custo quando o departamento mudar
  useEffect(() => {
    if (!selectedDepartmentId) {
      setCostCenters([]);
      setValue('costCenter', '');
      setExpenseItems([]);
      setSelectedExpenseItem(null);
      return;
    }

    // Se for "Compras e gastos 2025", limpar centro de custo e não buscar
    if (selectedDepartmentId === 'COMPRAS_GASTOS_2025') {
      setCostCenters([]);
      setValue('costCenter', '');
      setExpenseItems([]);
      setSelectedExpenseItem(null);
      // Limpar campos relacionados ao item (mas manter o item se já foi digitado)
      setValue('itemId', undefined);
      setValue('itemCode', undefined);
      setValue('itemCategory', undefined);
      return;
    }

    setValue('costCenter', '');
    setExpenseItems([]);
    setSelectedExpenseItem(null);
    // Limpar campos relacionados ao item quando mudar de departamento
    setValue('itemId', undefined);
    setValue('itemCode', undefined);
    setValue('itemCategory', undefined);
    fetchCostCenters(selectedDepartmentId);
  }, [selectedDepartmentId, fetchCostCenters, setValue]);

  // Auto-selecionar centro de custo quando houver apenas um disponível
  useEffect(() => {
    if (costCenters.length === 1 && !selectedCostCenter && !isLoadingCostCenters) {
      const singleCostCenter = costCenters[0];
      setValue('costCenter', singleCostCenter.code, { shouldValidate: true });
    }
  }, [costCenters, selectedCostCenter, isLoadingCostCenters, setValue]);

  // Buscar departamentos
  const fetchDepartments = useCallback(async () => {
    try {
      const data = await costCentersApi.listDepartments();
      if (Array.isArray(data)) {
        const activeDepartments = data
          .filter((d: any) => d && d.isActive !== false && d.id && d.name)
          .map((d: any) => ({
            id: d.id,
            name: d.name,
          }));
        
        // Adicionar opção "Compras e gastos 2025" na lista de departamentos
        const departmentsWithExpenseType = [
          ...activeDepartments,
          {
            id: 'COMPRAS_GASTOS_2025',
            name: 'Compras e gastos 2025',
          },
        ];
        
        setDepartments(departmentsWithExpenseType);
        if (activeDepartments.length === 0) {
          toast.error('Nenhum departamento disponível. Cadastre departamentos no sistema administrativo.');
        }
      }
    } catch (error: any) {
      console.error('Erro ao carregar departamentos:', error);
      toast.error('Não foi possível carregar os departamentos.');
      setDepartments([]);
    }
  }, []);

  // Detectar se é departamento INSUMOS (case-insensitive e sem acentos)
  const normalizeDepartmentName = (name: string | null) => {
    if (!name) return '';
    return name.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  };
  
  const isInsumosDepartment = (() => {
    if (!selectedDepartmentName) return false;
    const normalized = normalizeDepartmentName(selectedDepartmentName);
    return normalized === 'INSUMOS MSM' || normalized === 'INSUMOS JAPURA';
  })();

  // Atualizar nome do departamento quando selecionado
  useEffect(() => {
    if (selectedDepartmentId) {
      const department = departments.find((d) => d.id === selectedDepartmentId);
      setSelectedDepartmentName(department?.name || null);
      
      // Limpar itens em lote quando mudar de departamento que não seja INSUMOS
      const normalizedDeptName = department?.name ? normalizeDepartmentName(department.name) : '';
      if (normalizedDeptName !== 'INSUMOS MSM' && normalizedDeptName !== 'INSUMOS JAPURA') {
        setBatchItems([]);
      }
    } else {
      setSelectedDepartmentName(null);
      setBatchItems([]);
    }
  }, [selectedDepartmentId, departments]);

  // Calcular total dos itens em lote e atualizar amount
  useEffect(() => {
    if (isInsumosDepartment && itemMode === 'batch' && batchItems.length > 0) {
      const total = batchItems.reduce((sum, item) => sum + (item.amount || 0), 0);
      setValue('amount', total, { shouldValidate: true });
    }
  }, [batchItems, isInsumosDepartment, itemMode, setValue]);

  // Buscar unidades de despesa
  const fetchExpenseUnits = useCallback(async () => {
    try {
      const data = await costCentersApi.listExpenseUnits({ isActive: true });
      setExpenseUnits(data);
    } catch (error) {
      console.error('Erro ao carregar unidades de despesa:', error);
    }
  }, []);

  // Buscar itens quando centro de custo ou busca mudar
  const fetchExpenseItems = useCallback(async (search: string = '') => {
    console.log('[fetchExpenseItems]', { search, selectedCostCenter });
    if (!selectedCostCenter) {
      console.log('[fetchExpenseItems] Sem centro de custo selecionado');
      setExpenseItems([]);
      return;
    }

    try {
      setIsLoadingExpenseItems(true);
      const costCenter = costCenters.find((cc) => cc.code === selectedCostCenter);
      if (!costCenter) {
        console.log('[fetchExpenseItems] Centro de custo não encontrado:', selectedCostCenter);
        setExpenseItems([]);
        return;
      }

      console.log('[fetchExpenseItems] Buscando itens', { costCenterId: costCenter.id, search });
      const data = await costCentersApi.listExpenseItems({
        costCenterId: costCenter.id,
        search,
        limit: 20,
        activeOnly: true, // Apenas itens da última planilha importada
      });
      console.log('[fetchExpenseItems] Itens carregados:', data.length);
      setExpenseItems(data);
    } catch (error) {
      console.error('[fetchExpenseItems] Erro ao carregar itens:', error);
    } finally {
      setIsLoadingExpenseItems(false);
    }
  }, [selectedCostCenter, costCenters]);

  // Debounced search para expense items
  const debouncedFetchExpenseItems = useMemo(
    () => debounce((search: string) => {
      // Busca sempre - se vazio, retorna todos os itens
      fetchExpenseItems(search);
    }, 300),
    [fetchExpenseItems]
  );

  // Verificar se há alterações não salvas
  const hasUnsavedChanges = Object.keys(dirtyFields).length > 0;

  // Função para fechar modal com confirmação (apenas para cancelamento)
  const handleCloseModal = (skipConfirmation: boolean = false) => {
    if (!skipConfirmation && hasUnsavedChanges) {
      const confirmClose = window.confirm(
        'Você tem alterações não salvas. Deseja realmente sair sem salvar?'
      );
      if (!confirmClose) return;
    }

    // Limpar formulário e estados
    setShowCreateModal(false);
    reset();
    setUploadedFiles([]);
    setSelectedExpenseItem(null);
    setBatchItems([]);
    setItemMode('single');
    setInstallmentType('single');
    setInstallments([]);
    setInstallmentsCount(1);
    setFirstInstallmentDate('');
    setDownPaymentAmount(0);
    setInstallmentPattern('');
    setCustomParcelDate('');
    setInstallmentDueDateOverrides(new Map()); // Limpar overrides de vencimento
    setInstallmentAmountOverrides(new Map()); // Limpar overrides de valor
    setCnpjError('');
    setCpfError('');
    setInstallmentsError('');
    setIssGuias([]); // Limpar guias de ISS
    setFornecedorPessoaTipo('PJ');
  };

  // Carregar itens quando centro de custo mudar (carregar todos inicialmente)
  useEffect(() => {
    if (selectedCostCenter) {
      console.log('[fetchExpenseItems] Centro de custo mudou, recarregando itens');
      fetchExpenseItems(''); // Busca vazia = retorna todos os itens
    } else {
      setExpenseItems([]);
      setSelectedExpenseItem(null);
      // Limpar campos auto-preenchidos
      setValue('itemId', undefined);
      setValue('itemCode', undefined);
      setValue('itemCategory', undefined);
      setValue('itemCompany', undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCostCenter]);

  // Resetar tipo de pessoa (PJ/PF) ao trocar item ou centro de custo
  useEffect(() => {
    setAluguelPessoaTipo('PJ');
    setFornecedorPessoaTipo('PJ');
  }, [selectedItem, selectedCostCenter]);

  // Zerar parcelas quando a forma de pagamento mudar (mas permitir CARD, PIX, BOLETO e TRANSFER terem parcelas)
  useEffect(() => {
    if (!selectedPaymentMethod || !['CARD', 'PIX', 'BOLETO', 'TRANSFER'].includes(selectedPaymentMethod)) {
      setInstallmentType('single');
      setInstallments([]);
      setInstallmentsCount(1);
      setFirstInstallmentDate('');
      setDownPaymentAmount(0);
      setInstallmentPattern('');
      setCustomParcelDate('');
    }
  }, [selectedPaymentMethod]);

  const fetchRequests = useCallback(async (page: number = 1) => {
    // Cancelar requisição anterior
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // Criar novo AbortController
    abortControllerRef.current = new AbortController();

    try {
      setIsLoading(true);

      const currentFilter = STATUS_FILTERS[statusFilter];
      const filters = currentFilter.statuses;

      const response = await japFinanceApi.listRequests({
        page,
        limit: 20,
        status: filters,
        search: searchTerm || undefined,
        sortBy: statusFilter === 'all' ? 'statusPriority' : undefined,
        isUnplannedExpense: currentFilter.isUnplannedExpense,
        ...advancedFilters,
      }, abortControllerRef.current.signal);

      if (!abortControllerRef.current.signal.aborted) {
        setRequests(response.data);
        setTotal(response.pagination?.total || 0);
        setCurrentPage(page);
      }
    } catch (error: any) {
      // Ignorar erros de cancelamento
      if (error.name === 'AbortError' || error.code === 'ERR_CANCELED') {
        return;
      }
      console.error(error);
      toast.error('Não foi possível carregar as solicitações.');
    } finally {
      if (!abortControllerRef.current?.signal.aborted) {
        setIsLoading(false);
      }
    }
  }, [statusFilter, searchTerm, advancedFilters]);


  // Função para buscar todos os dados para relatório (ignorando paginação)
  const fetchAllDataForReport = useCallback(async (): Promise<PaymentRequest[]> => {
    const currentFilter = STATUS_FILTERS[statusFilter];
    const filters = currentFilter.statuses;
    const allRequests: PaymentRequest[] = [];
    let currentPageNum = 1;
    let hasMore = true;
    const maxLimit = 100;

    try {
      while (hasMore) {
        const response = await japFinanceApi.listRequests({
          page: currentPageNum,
          limit: maxLimit,
          status: filters,
          search: searchTerm || undefined,
          isUnplannedExpense: currentFilter.isUnplannedExpense,
          ...advancedFilters,
        });

        allRequests.push(...response.data);
        const totalPages = Math.ceil((response.pagination?.total || 0) / maxLimit);
        hasMore = currentPageNum < totalPages && response.data.length === maxLimit;
        currentPageNum++;

        // Limitar a 10.000 itens para relatórios (mais que suficiente)
        if (allRequests.length >= 10000) {
          hasMore = false;
        }
      }

      return allRequests;
    } catch (error) {
      console.error('Erro ao buscar todos os dados para relatório:', error);
      toast.error('Erro ao carregar dados para relatório.');
      return [];
    }
  }, [statusFilter, searchTerm, advancedFilters]);

  // Carregar primeira página quando filtros mudarem
  useEffect(() => {
    setCurrentPage(1);
    fetchRequests(1);
  }, [statusFilter, searchTerm, advancedFilters]);

  // Abrir modal de detalhes se houver requestId na query string (vindo de notificação)
  useEffect(() => {
    const requestId = searchParams.get('requestId');
    if (requestId && requests.length > 0) {
      const request = requests.find(r => r.id === requestId);
      if (request) {
        setSelectedRequestForDetails(request);
        // Limpar query param após abrir o modal
        const newSearchParams = new URLSearchParams(searchParams);
        newSearchParams.delete('requestId');
        setSearchParams(newSearchParams, { replace: true });
      }
    }
  }, [searchParams, requests, statusFilter, setSearchParams]);

  // Funções auxiliares para trabalhar com datas no timezone local
  const formatLocalDate = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const createLocalDate = (dateString: string): Date => {
    const [year, month, day] = dateString.split('-').map(Number);
    return new Date(year, month - 1, day); // month é 0-indexed, cria no timezone local
  };

  // Função helper para verificar se uma data está no passado
  const isDateInPast = (dateString: string): boolean => {
    if (!dateString) return false;
    const date = createLocalDate(dateString);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    date.setHours(0, 0, 0, 0);
    return date < today;
  };

  // Converter data local (YYYY-MM-DD) para ISO string preservando o dia
  const localDateStringToISO = (dateString: string): string => {
    // Se já for uma ISO string, retornar como está
    if (dateString.includes('T')) {
      return dateString;
    }
    // Se for apenas YYYY-MM-DD, converter para ISO preservando o dia
    const localDate = createLocalDate(dateString);
    const year = localDate.getFullYear();
    const month = String(localDate.getMonth() + 1).padStart(2, '0');
    const day = String(localDate.getDate()).padStart(2, '0');
    // Usar meio-dia no timezone local para evitar mudança de dia
    return `${year}-${month}-${day}T12:00:00`;
  };

  // Função para adicionar meses de forma segura (preserva o dia quando possível)
  const addMonths = (date: Date, months: number): Date => {
    const result = new Date(date);
    const originalDay = result.getDate();
    
    // Adicionar meses
    result.setMonth(result.getMonth() + months);
    
    // Se o dia mudou (ex: 31/01 -> 03/03), significa que o mês de destino não tem esse dia
    // Nesse caso, ajustar para o último dia do mês anterior
    if (result.getDate() !== originalDay) {
      result.setDate(0); // Vai para o último dia do mês anterior
    }
    
    return result;
  };

  // Função para gerar parcelas
  const generateInstallments = useCallback(() => {
    const amount = Number(totalAmount) || 0;
    if (amount <= 0) {
      setInstallments([]);
      return;
    }

    const currentDueDate = watch('dueDate') || formatLocalDate(new Date());

    if (installmentType === 'single') {
      // A vista - não criar parcelas
      setInstallments([]);
    } else if (installmentType === 'installments') {
      // Parcelado - parcelas iguais (apenas para CARD)
      if (installmentsCount <= 0 || !firstInstallmentDate) {
        setInstallments([]);
        return;
      }
      const installmentAmount = amount / installmentsCount;
      const installments: PaymentInstallment[] = [];
      const startDate = createLocalDate(firstInstallmentDate);
      
      for (let i = 0; i < installmentsCount; i++) {
        const dueDate = addMonths(startDate, i); // Usar função segura para adicionar meses
        const instNumber = i + 1;
        const calculatedAmount = i === installmentsCount - 1 ? amount - (installmentAmount * (installmentsCount - 1)) : installmentAmount;
        installments.push({
          installmentNumber: instNumber,
          amount: installmentAmountOverrides.get(instNumber) ?? calculatedAmount, // Aplicar override de valor se existir
          dueDate: installmentDueDateOverrides.get(instNumber) || formatLocalDate(dueDate), // Aplicar override se existir
          isDownPayment: false,
        });
      }
      setInstallments(installments);
    } else if (installmentType === 'down_payment_installments') {
      if (!installmentPattern || !firstInstallmentDate || downPaymentAmount <= 0) {
        setInstallments([]);
        return;
      }

      // Padrão personalizado: entrada + 1 parcela com data escolhida pelo usuário
      if (installmentPattern === 'custom') {
        if (!customParcelDate) {
          setInstallments([]);
          return;
        }

        const remainingAmount = amount - downPaymentAmount;
        if (remainingAmount <= 0) {
          setInstallments([]);
          return;
        }

        const entryDate = createLocalDate(firstInstallmentDate);
        const installments: PaymentInstallment[] = [
          {
            installmentNumber: 1,
            amount: installmentAmountOverrides.get(1) ?? downPaymentAmount,
            dueDate: installmentDueDateOverrides.get(1) || formatLocalDate(entryDate),
            isDownPayment: true,
          },
          {
            installmentNumber: 2,
            amount: installmentAmountOverrides.get(2) ?? remainingAmount,
            dueDate: installmentDueDateOverrides.get(2) || customParcelDate,
            isDownPayment: false,
          },
        ];

        setInstallments(installments);
        return;
      }

      const pattern = INSTALLMENT_PATTERNS.find(p => p.id === installmentPattern);
      if (!pattern) {
        setInstallments([]);
        return;
      }

      const remainingAmount = amount - downPaymentAmount;
      if (remainingAmount <= 0) {
        setInstallments([]);
        return;
      }

      const installments: PaymentInstallment[] = [];
      const entryDate = createLocalDate(firstInstallmentDate);
      
      installments.push({
        installmentNumber: 1,
        amount: installmentAmountOverrides.get(1) ?? downPaymentAmount,
        dueDate: installmentDueDateOverrides.get(1) || formatLocalDate(entryDate),
        isDownPayment: true,
      });

      const parcelAmount = remainingAmount / pattern.days.length;
      
      pattern.days.forEach((days, index) => {
        const dueDate = new Date(entryDate);
        dueDate.setDate(dueDate.getDate() + days);
        
        const isLastParcel = index === pattern.days.length - 1;
        const calculatedAmount = isLastParcel 
          ? remainingAmount - (parcelAmount * (pattern.days.length - 1))
          : parcelAmount;

        const instNumber = index + 2;
        installments.push({
          installmentNumber: instNumber,
          amount: installmentAmountOverrides.get(instNumber) ?? calculatedAmount,
          dueDate: installmentDueDateOverrides.get(instNumber) || formatLocalDate(dueDate),
          isDownPayment: false,
        });
      });

      setInstallments(installments);
    } else if (installmentType === 'installments_no_down_payment') {
      // Parcelas sem entrada (para PIX, BOLETO e TRANSFER com padrões de dias)
      if (!installmentPattern || !firstInstallmentDate) {
        setInstallments([]);
        return;
      }

      const pattern = INSTALLMENT_PATTERNS.find(p => p.id === installmentPattern);
      if (!pattern) {
        setInstallments([]);
        return;
      }

      const installments: PaymentInstallment[] = [];
      const startDate = createLocalDate(firstInstallmentDate);
      
      // Calcular valor de cada parcela (dividir igualmente o valor total)
      const parcelAmount = amount / pattern.days.length;
      
      // Adicionar parcelas baseadas nos dias do padrão (sem entrada)
      pattern.days.forEach((days, index) => {
        const dueDate = new Date(startDate);
        dueDate.setDate(dueDate.getDate() + days);
        
        // Ajustar última parcela para garantir soma exata
        const isLastParcel = index === pattern.days.length - 1;
        const calculatedAmount = isLastParcel 
          ? amount - (parcelAmount * (pattern.days.length - 1))
          : parcelAmount;

        const instNumber = index + 1; // Começar em 1 (sem entrada)
        installments.push({
          installmentNumber: instNumber,
          amount: installmentAmountOverrides.get(instNumber) ?? calculatedAmount, // Aplicar override de valor se existir
          dueDate: installmentDueDateOverrides.get(instNumber) || formatLocalDate(dueDate), // Aplicar override se existir
          isDownPayment: false,
        });
      });

      setInstallments(installments);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [installmentType, totalAmount, installmentsCount, firstInstallmentDate, downPaymentAmount, installmentPattern, customParcelDate, installmentDueDateOverrides, installmentAmountOverrides]);

  // Gerar parcelas quando parâmetros mudarem (ou limpar se condições não forem atendidas)
  useEffect(() => {
    if (installmentType === 'single') {
      generateInstallments();
    } else if (installmentType === 'installments') {
      if (installmentsCount > 0 && firstInstallmentDate) {
        generateInstallments();
      } else {
        setInstallments([]);
      }
    } else if (installmentType === 'down_payment_installments') {
      if (installmentPattern && downPaymentAmount > 0 && firstInstallmentDate) {
        generateInstallments();
      } else {
        setInstallments([]);
      }
    } else if (installmentType === 'installments_no_down_payment') {
      if (installmentPattern && firstInstallmentDate) {
        generateInstallments();
      } else {
        setInstallments([]);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [installmentType, installmentsCount, firstInstallmentDate, totalAmount, downPaymentAmount, installmentPattern, customParcelDate]); // generateInstallments removido das dependências para evitar loop

  // Regenerar parcelas quando os overrides de valor forem limpos (botão "Recalcular valores")
  useEffect(() => {
    if (installmentAmountOverrides.size === 0 && installments.length > 0 && installmentType !== 'single') {
      generateInstallments();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [installmentAmountOverrides]);

  // Limpar overrides quando mudar o tipo de parcela ou quando quantidade de parcelas diminuir
  useEffect(() => {
    if (installmentType === 'single') {
      // Limpar todos os overrides ao voltar para pagamento à vista
      setInstallmentDueDateOverrides(new Map());
      setInstallmentAmountOverrides(new Map());
    } else {
      // Remover overrides de parcelas que não existem mais
      const newDateOverrides = new Map(installmentDueDateOverrides);
      const newAmountOverrides = new Map(installmentAmountOverrides);
      let hasChanges = false;
      
      // Remover overrides de data de parcelas que não existem mais
      for (const instNumber of newDateOverrides.keys()) {
        const existsInCurrent = installments.some(inst => inst.installmentNumber === instNumber);
        if (!existsInCurrent) {
          newDateOverrides.delete(instNumber);
          hasChanges = true;
        }
      }
      
      // Remover overrides de valor de parcelas que não existem mais
      for (const instNumber of newAmountOverrides.keys()) {
        const existsInCurrent = installments.some(inst => inst.installmentNumber === instNumber);
        if (!existsInCurrent) {
          newAmountOverrides.delete(instNumber);
          hasChanges = true;
        }
      }
      
      if (hasChanges) {
        setInstallmentDueDateOverrides(newDateOverrides);
        setInstallmentAmountOverrides(newAmountOverrides);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [installmentType, installments.length]);

  // Função para atualizar o vencimento de uma parcela
  const handleInstallmentDueDateChange = (installmentNumber: number, newDate: string) => {
    const newOverrides = new Map(installmentDueDateOverrides);
    newOverrides.set(installmentNumber, newDate);
    setInstallmentDueDateOverrides(newOverrides);
    
    // Atualizar imediatamente a parcela no estado
    setInstallments(prev => prev.map(inst => 
      inst.installmentNumber === installmentNumber 
        ? { ...inst, dueDate: newDate }
        : inst
    ));
  };

  // Função para atualizar o valor de uma parcela
  const handleInstallmentAmountChange = (installmentNumber: number, newAmount: number) => {
    const newOverrides = new Map(installmentAmountOverrides);
    newOverrides.set(installmentNumber, newAmount);
    setInstallmentAmountOverrides(newOverrides);
    
    // Atualizar imediatamente a parcela no estado
    setInstallments(prev => prev.map(inst => 
      inst.installmentNumber === installmentNumber 
        ? { ...inst, amount: newAmount }
        : inst
    ));
  };

  // Estado de salvamento de rascunho
  const [isSavingDraft, setIsSavingDraft] = useState(false);

  // Função para salvar rascunho de ISS
  const onSaveDraft = async () => {
    setIsSavingDraft(true);
    try {
      const payload = getValues();
      
      // Validação mínima para rascunho: item deve ser ISS
      // Usa \bISS\b para evitar falso positivo com palavras como "COMISSAO"
      const itemNorm = payload.item?.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') || '';
      const isISS = /\bISS\b/.test(itemNorm);
      if (!isISS) {
        toast.error('Rascunho só está disponível para ISS');
        setIsSavingDraft(false);
        return;
      }

      // Preparar descrição com guias se houver
      let descricaoFinal = payload.description || '';
      let anexosIds = uploadedFiles.map((f) => f.id);
      const isISSProprioDraft = (/\bISS\b/.test(itemNorm) && itemNorm.includes('PROPRIO'))
        || (/\bISS\b/.test(itemNorm) && selectedISSType === 'ISS_PROPRIO')
        || (/\bISS\b/.test(itemNorm) && !selectedISSType); // Default é próprio
      
      if (issGuias.length > 0) {
        const tipoISS = isISSProprioDraft ? 'ISS Próprio' : 'ISS Retido';
        // Ordenar por vencimento para coincidir com a numeração das parcelas no banco
        const issGuiasSortedDraft = [...issGuias].sort((a, b) => a.vencimento.localeCompare(b.vencimento));
        const guiasDetalhes = issGuiasSortedDraft.map((g, i) => {
          const mesLabel = ['', 'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'][g.competenciaMes];
          const venc = g.vencimento ? new Date(g.vencimento + 'T12:00:00').toLocaleDateString('pt-BR') : 'N/D';
          const pessoaTipoLabel = isISSProprioDraft && g.pessoaTipo ? (g.pessoaTipo === 'PF' ? ' (PF)' : ' (PJ)') : '';
          const unidadeLabel = g.expenseUnitId ? ` | Unidade: ${expenseUnits.find(u => u.id === g.expenseUnitId)?.name || g.expenseUnitId}` : '';
          return `${i + 1}.${pessoaTipoLabel} Comp: ${mesLabel}/${g.competenciaAno} | Valor: R$ ${g.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} | Venc: ${venc}${unidadeLabel}`;
        }).join('\n');
        
        descricaoFinal = `${tipoISS}\n\nGuias (${issGuias.length}) - Cada guia é uma parcela com vencimento próprio:\n${guiasDetalhes}${descricaoFinal ? `\n\nObservações:\n${descricaoFinal}` : ''}`;
        
        issGuias.forEach(g => {
          g.anexos.forEach(a => {
            if (!anexosIds.includes(a.id)) {
              anexosIds.push(a.id);
            }
          });
        });
      }

      // Calcular valores disponíveis
      const valorTotal = issGuias.length > 0 ? issGuias.reduce((sum, g) => sum + g.valor, 0) : 0;
      const dueDateISS = issGuias.length > 0
        ? issGuias.reduce((min, g) => (!min || g.vencimento < min) ? g.vencimento : min, '')
        : undefined;

      // Criar parcelas a partir das guias (mesma lista já ordenada por vencimento)
      const issGuiasSortedDraftForInstallments = [...issGuias].sort((a, b) => a.vencimento.localeCompare(b.vencimento));
      const installments = issGuias.length > 0
        ? issGuiasSortedDraftForInstallments.map((guia, index) => ({
            installmentNumber: index + 1,
            amount: guia.valor,
            dueDate: guia.vencimento ? new Date(guia.vencimento + 'T12:00:00').toISOString() : new Date().toISOString(),
            isDownPayment: false,
          }))
        : undefined;

      const prepared: CreatePaymentRequestPayload = {
        requestType: 'SUPPLIER',
        amount: valorTotal || 0,
        dueDate: dueDateISS ? new Date(dueDateISS + 'T12:00:00').toISOString() : undefined,
        description: descricaoFinal,
        attachmentIds: anexosIds,
        budgetRequired: true,
        departmentId: payload.departmentId || undefined,
        item: payload.item,
        itemId: payload.itemId || undefined,
        itemCode: payload.itemCode || undefined,
        itemCategory: payload.itemCategory || undefined,
        itemCompany: payload.itemCompany || undefined,
        costCenter: payload.costCenter || '',
        paymentMethod: payload.paymentMethod || undefined,
        ...(installments && installments.length > 0 ? { installments } : {}),
        isDraft: true,
      };

      await japFinanceApi.createRequest(prepared);
      toast.success('Rascunho salvo com sucesso! Você pode continuar depois.');
      handleCloseModal(true);
      setCurrentPage(1);
      fetchRequests(1);
    } catch (error: any) {
      console.error('Erro ao salvar rascunho:', error);
      const errorData = error?.response?.data;
      // Mostrar erros detalhados de validação se existirem
      if (errorData?.errors && Array.isArray(errorData.errors) && errorData.errors.length > 0) {
        errorData.errors.forEach((err: any) => {
          const fieldName = err.path ? err.path.split('.').pop() : 'Campo';
          toast.error(`${fieldName}: ${err.message || 'Erro de validação'}`, { duration: 5000 });
        });
      } else {
        toast.error(errorData?.message || 'Erro ao salvar rascunho');
      }
    } finally {
      setIsSavingDraft(false);
    }
  };

  const onCreateRequest = handleSubmit(async (payload) => {
    try {
      // Validar campos obrigatórios
      if (!payload.departmentId) {
        toast.error('Departamento é obrigatório');
        return;
      }
      
      // Se for "Compras e gastos 2025", definir expenseType e não validar costCenter
      const isComprasGastos2025 = payload.departmentId === 'COMPRAS_GASTOS_2025';
      
      // Validar se é departamento INSUMOS
      if (isInsumosDepartment) {
        if (itemMode === 'batch') {
          // Validar itens em lote
          if (!batchItems || batchItems.length === 0) {
            toast.error('É necessário adicionar pelo menos um item em lote');
            return;
          }
          
          // Validar que todos os itens têm item e valor
          for (const item of batchItems) {
            if (!item.item || !item.item.trim()) {
              toast.error(`Item ${batchItems.indexOf(item) + 1}: nome do item é obrigatório`);
              return;
            }
            if (!item.amount || item.amount <= 0) {
              toast.error(`Item ${batchItems.indexOf(item) + 1}: valor deve ser maior que zero`);
              return;
            }
          }
        } else {
          // Modo item único - validar item
          if (!payload.item || !payload.item.trim()) {
            toast.error('Item é obrigatório');
            return;
          }
        }
        
        // Validar empresa (obrigatória em ambos os modos)
        if (!payload.itemCompany || !payload.itemCompany.trim()) {
          const allowedCompanies = canSeeMMEnterprise ? 'JAPURA, MSM ou MM Enterprise' : 'JAPURA ou MSM';
          toast.error(`Empresa é obrigatória. Selecione entre ${allowedCompanies}.`);
          return;
        }
        
        const validCompanies = canSeeMMEnterprise ? ['JAPURA', 'MSM', 'MM Enterprise'] : ['JAPURA', 'MSM'];
        if (!validCompanies.includes(payload.itemCompany)) {
          const allowedCompanies = canSeeMMEnterprise ? 'JAPURA, MSM ou MM Enterprise' : 'JAPURA ou MSM';
          toast.error(`Empresa inválida. Selecione ${allowedCompanies}.`);
          return;
        }
      } else {
        // Validações para solicitações normais
        if (isComprasGastos2025) {
          (payload as any).expenseType = 'Compras e gastos 2025';
          // Não validar costCenter neste caso
        } else if (!payload.costCenter) {
          toast.error('Centro de custo é obrigatório');
          return;
        }
        
        // Verificar se o centro de custo tem a opção de esconder unidade de despesa
        const costCenter = costCenters.find((cc) => cc.code === payload.costCenter);
        const shouldHideExpenseUnit = costCenter?.metadata?.hideExpenseUnit;
        
        // Para ISS (qualquer tipo, incluindo genérico), unidade de despesa não é obrigatória no
        // formulário principal pois é selecionada individualmente em cada guia
        const itemNormalizedForExpUnit = payload.item?.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') || '';
        const isISSForExpUnit = /\bISS\b/.test(itemNormalizedForExpUnit);
        
        if (!shouldHideExpenseUnit && !isISSForExpUnit && !payload.expenseUnitId) {
          toast.error('Unidade da despesa é obrigatória');
          return;
        }
        
        if (!payload.item || !payload.item.trim()) {
          toast.error('Item é obrigatório');
          return;
        }

        // Validar empresa (obrigatória quando item é selecionado)
        if (!payload.itemCompany || !payload.itemCompany.trim()) {
          const allowedCompanies = canSeeMMEnterprise ? 'JAPURA, MSM ou MM Enterprise' : 'JAPURA ou MSM';
          toast.error(`Empresa é obrigatória. Selecione entre ${allowedCompanies}.`);
          return;
        }

        const validCompanies = canSeeMMEnterprise ? ['JAPURA', 'MSM', 'MM Enterprise'] : ['JAPURA', 'MSM'];
        if (!validCompanies.includes(payload.itemCompany)) {
          const allowedCompanies = canSeeMMEnterprise ? 'JAPURA, MSM ou MM Enterprise' : 'JAPURA ou MSM';
          toast.error(`Empresa inválida. Selecione ${allowedCompanies}.`);
          return;
        }
      }

      // Campos extras do formulário sem tipagem completa no tipo do payload
      const payloadAny = payload as any;

      // Validar guias de ISS se item for ISS (próprio, retido ou genérico com tipo selecionado)
      const itemNormalizedForISS = payload.item?.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') || '';
      const hasISSForISS = /\bISS\b/.test(itemNormalizedForISS);
      const isISSProprio = (hasISSForISS && itemNormalizedForISS.includes('PROPRIO'))
        || (hasISSForISS && selectedISSType === 'ISS_PROPRIO');
      const isISSRetido = (hasISSForISS && itemNormalizedForISS.includes('RETIDO'))
        || (hasISSForISS && selectedISSType === 'ISS_RETIDO');

      if (isISSItem) {
        if (issGuias.length === 0) {
          toast.error('Adicione pelo menos uma guia de ISS');
          return;
        }

        // Validar cada guia
        for (let i = 0; i < issGuias.length; i++) {
          const guia = issGuias[i];
          if (guia.valor <= 0) {
            toast.error(`Guia ${i + 1}: informe o valor`);
            return;
          }
          if (!guia.vencimento) {
            toast.error(`Guia ${i + 1}: informe o vencimento`);
            return;
          }
        }
      }

      // Calcular valor total (se for ISS, usar soma das guias)
      const valorFinal = isISSItem 
        ? issGuias.reduce((sum, g) => sum + g.valor, 0)
        : Number(totalAmount);

      // Validar que o valor seja positivo (maior que zero)
      if (valorFinal <= 0) {
        toast.error('O valor da solicitação deve ser maior que R$ 0,00');
        return;
      }

      // Verificar se o item é "EMPRÉSTIMO COLABORADORES", "LIQUIDO RESCISÕES" no DP Japurá ou "RPA" (case-insensitive, sem acentos)
      const itemNormalized = payload.item?.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') || '';
      const departmentNormalized = selectedDepartmentName ? selectedDepartmentName.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') : '';
      const isEmprestimoColaboradores = itemNormalized.includes('EMPRESTIMO') && itemNormalized.includes('COLABORADORES');
      const isLiquidoRescisoes = itemNormalized.includes('LIQUIDO') && itemNormalized.includes('RESCISOES');
      const isRPA = itemNormalized.includes('RPA');
      const isPensao = itemNormalized.includes('PENSAO');
      const isPhysicalPersonItem = isRPA || isPensao;
      // Verificar se é ALUGUEL no centro de custo COMERCIAL (ou Compras e Gastos 2025) com tipo PF selecionado
      const isAluguel = itemNormalized.includes('ALUGUEL');
      const currentCostCenterObj = costCenters.find((cc) => cc.code === payload.costCenter);
      const costCenterDescNorm = currentCostCenterObj?.description?.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') || '';
      const isCostCenterComercial = costCenterDescNorm.includes('COMERCIAL') || (payload.costCenter?.toUpperCase() || '').includes('COMERCIAL');
      const isAluguelComercial = isAluguel && (isCostCenterComercial || isComprasGastos2025);
      const isAluguelComercialPF = isAluguelComercial && aluguelPessoaTipo === 'PF';
      const isDPJapura = departmentNormalized.includes('DP') && departmentNormalized.includes('JAPURA');
      const isDPMSM = departmentNormalized.includes('DP') && departmentNormalized.includes('MSM');
      const isImpostosFederais = itemNormalized.includes('IMPOSTOS') && itemNormalized.includes('FEDERAIS');
      const isImpostosFederaisInAllowedDepts = isImpostosFederais && (isDPJapura || isDPMSM);
      const isFGTS = itemNormalized.includes('FGTS');
      const isFGTSInAllowedDepts = isFGTS && (isDPJapura || isDPMSM);
      const isCardPayment = payload.paymentMethod === 'CARD';
      // Verificar se é departamento Fiscal Japurá ou Fiscal MSM
      const isFiscalJapura = departmentNormalized.includes('FISCAL') && departmentNormalized.includes('JAPURA');
      const isFiscalMSM = departmentNormalized.includes('FISCAL') && departmentNormalized.includes('MSM');
      // Verificar se o fornecedor geral é PF (não é aluguel, não é RPA/PENSÃO, não é empréstimo, etc.)
      const isFornecedorGeralPF = fornecedorPessoaTipo === 'PF' && !isPhysicalPersonItem && !isAluguelComercial && !isEmprestimoColaboradores && !(isLiquidoRescisoes && isDPJapura) && !isISSItem;
      const shouldSkipSupplierValidation = isEmprestimoColaboradores || (isLiquidoRescisoes && isDPJapura) || isPhysicalPersonItem || isAluguelComercialPF || isFornecedorGeralPF || isImpostosFederaisInAllowedDepts || isFGTSInAllowedDepts || isCardPayment || isFiscalJapura || isFiscalMSM || isISSItem || isDPJapura || isDPMSM;

      // Validar CNPJ e fornecedor (obrigatórios no JAPPAY, exceto para EMPRÉSTIMO COLABORADORES, LIQUIDO RESCISÕES no DP Japurá, IMPOSTOS FEDERAIS/FGTS no DP Japurá/MSM, Fiscal Japurá/MSM, DP Japurá/MSM, pagamento com cartão de crédito ou fornecedor PF)
      if (!shouldSkipSupplierValidation) {
        // Se CNPJ foi preenchido, validar mesmo que seja opcional
        if (payload.supplierCnpj && payload.supplierCnpj.trim()) {
          if (!validateCNPJ(payload.supplierCnpj)) {
            setCnpjError('CNPJ inválido. Verifique os dígitos verificadores.');
            toast.error('CNPJ inválido. Verifique os dígitos verificadores.');
            return;
          }
          setCnpjError('');
        } else if (!isImpostosFederaisInAllowedDepts && !isFGTSInAllowedDepts && !isFiscalJapura && !isFiscalMSM) {
          // CNPJ é obrigatório apenas se não for IMPOSTOS FEDERAIS, FGTS nos departamentos permitidos ou Fiscal Japurá/MSM
          toast.error('CNPJ é obrigatório');
          return;
        }
        
        // Se fornecedor foi preenchido ou não é opcional, validar
        if (!isImpostosFederaisInAllowedDepts && !isFGTSInAllowedDepts && !isFiscalJapura && !isFiscalMSM && (!payload.supplierName || !payload.supplierName.trim())) {
          toast.error('Fornecedor é obrigatório');
          return;
        }
      }

      // Validar campos de pessoa física para fornecedor geral PF
      if (isFornecedorGeralPF) {
        if (!(payloadAny.physicalPersonName || '').trim()) {
          toast.error('Nome da pessoa física é obrigatório');
          return;
        }
        if (!(payloadAny.cpf || '').trim()) {
          toast.error('CPF é obrigatório');
          return;
        }
        if (!validateCPF(payloadAny.cpf)) {
          setCpfError('CPF inválido. Verifique os dígitos verificadores.');
          toast.error('CPF inválido. Verifique os dígitos verificadores.');
          return;
        }
        setCpfError('');
      }

      // Validar campos de pessoa física (obrigatórios para RPA e PENSÃO ALIMENTÍCIA)
      if (isPhysicalPersonItem) {
        if (!payload.physicalPersonName || !payload.physicalPersonName.trim()) {
          toast.error('Nome da pessoa física é obrigatório');
          return;
        }
        if (!payload.cpf || !payload.cpf.trim()) {
          toast.error('CPF é obrigatório');
          return;
        }
        // Validar CPF
        if (!validateCPF(payload.cpf)) {
          setCpfError('CPF inválido. Verifique os dígitos verificadores.');
          toast.error('CPF inválido. Verifique os dígitos verificadores.');
          return;
        }
        setCpfError('');
      }

      // Validar campos de pessoa física para ALUGUEL COMERCIAL com tipo PF
      if (isAluguelComercialPF) {
        if (!(payloadAny.physicalPersonName || '').trim()) {
          toast.error('Nome do locador (pessoa física) é obrigatório');
          return;
        }
        if (!(payloadAny.cpf || '').trim()) {
          toast.error('CPF do locador é obrigatório');
          return;
        }
        if (!validateCPF(payloadAny.cpf)) {
          setCpfError('CPF inválido. Verifique os dígitos verificadores.');
          toast.error('CPF inválido. Verifique os dígitos verificadores.');
          return;
        }
        setCpfError('');
      }

      // Validar campos específicos ANTES de checar parcelas vazias (para dar mensagens úteis)
      if (installmentType === 'down_payment_installments') {
        if (downPaymentAmount <= 0) {
          toast.error('Informe o valor da entrada para gerar as parcelas');
          return;
        }
        if (!firstInstallmentDate) {
          toast.error('Informe a data da entrada para gerar as parcelas');
          return;
        }
        if (!installmentPattern) {
          toast.error('Selecione um padrão de parcelamento para gerar as parcelas');
          return;
        }
        if (installmentPattern === 'custom' && !customParcelDate) {
          toast.error('Informe a data do restante do pagamento');
          return;
        }
        if (downPaymentAmount >= Number(totalAmount)) {
          toast.error('O valor da entrada deve ser menor que o valor total');
          return;
        }
      }

      if (installmentType === 'installments_no_down_payment') {
        if (!firstInstallmentDate) {
          toast.error('Informe a data da primeira parcela');
          return;
        }
        if (!installmentPattern) {
          toast.error('Selecione um padrão de parcelamento');
          return;
        }
      }

      if (installmentType === 'installments') {
        if (installmentsCount <= 0) {
          toast.error('Informe o número de parcelas');
          return;
        }
        if (!firstInstallmentDate) {
          toast.error('Informe a data da primeira parcela');
          return;
        }
      }

      // Validar parcelas (genérico — só chega aqui se campos específicos estão OK)
      if (installmentType !== 'single' && installments.length === 0) {
        setInstallmentsError('Preencha as parcelas antes de enviar ou selecione pagamento à vista.');
        toast.error('Preencha as parcelas antes de enviar ou selecione pagamento à vista.');
        return;
      }

      // Validar soma das parcelas
      if (installmentType !== 'single') {
        const totalInstallments = installments.reduce((sum, inst) => sum + inst.amount, 0);
        const tolerance = 0.01;
        if (Math.abs(totalInstallments - Number(totalAmount)) > tolerance) {
          setInstallmentsError(`A soma das parcelas (${totalInstallments.toFixed(2)}) deve igualar o valor total (${Number(totalAmount).toFixed(2)}).`);
          toast.error('A soma das parcelas não corresponde ao valor total.');
          return;
        }
      }
      setInstallmentsError('');

      // Preparar parcelas
      let finalInstallments: PaymentInstallment[] = [];
      let finalDueDate = payload.dueDate;
      
      // Para cartão, usar data atual se não tiver dueDate
      if (payload.paymentMethod === 'CARD' && !finalDueDate) {
        finalDueDate = new Date().toISOString().substring(0, 10);
      }
      
      if (installmentType === 'single') {
        // A vista - não criar parcelas, usar apenas a data limite
        finalInstallments = [];
      } else {
        // Usar parcelas geradas - converter datas para ISO para evitar problemas de timezone
        finalInstallments = installments.map(inst => ({
          ...inst,
          dueDate: localDateStringToISO(inst.dueDate),
        }));
        // Para parcelado, usar a data da última parcela como dueDate geral (já convertida para ISO)
        if (finalInstallments.length > 0) {
          const lastInstallment = finalInstallments[finalInstallments.length - 1];
          finalDueDate = lastInstallment.dueDate;
        }
      }

      // Para ISS, criar parcelas automáticas a partir das guias (mesma lista já ordenada por vencimento acima)
      if (isISSItem && issGuias.length > 0) {
        const issGuiasSortedForInstallments = [...issGuias].sort((a, b) => a.vencimento.localeCompare(b.vencimento));
        finalInstallments = issGuiasSortedForInstallments.map((guia, index) => ({
          installmentNumber: index + 1,
          amount: guia.valor,
          dueDate: localDateStringToISO(guia.vencimento),
          isDownPayment: false,
        }));
      }

      // Verificar se o campo "Unidade da despesa" deve ser ocultado
      const costCenter = isComprasGastos2025 ? null : costCenters.find((cc) => cc.code === payload.costCenter);
      const shouldHideExpenseUnit = costCenter?.metadata?.hideExpenseUnit;
      
      // Determinar dueDate final: para ENCONTRO_DE_CONTAS sem data, não enviar; para outros sem data, usar data atual
      let finalDueDateValue: string | undefined;
      if (payload.paymentMethod === 'ENCONTRO_DE_CONTAS' && !finalDueDate) {
        finalDueDateValue = undefined;
      } else if (finalDueDate) {
        finalDueDateValue = localDateStringToISO(finalDueDate);
      } else {
        finalDueDateValue = new Date().toISOString();
      }
      
      // Extrair valores de isAlreadyPaid e executedDate do payload (que pode não ter tipagem completa)
      const isAlreadyPaidValue = payloadAny.isAlreadyPaid || false;
      const executedDateValue = isAlreadyPaidValue && payloadAny.executedDate ? new Date(payloadAny.executedDate).toISOString() : undefined;
      
      // Preparar descrição com guias de ISS se aplicável
      let descricaoFinal = payload.description || '';
      let anexosIds = uploadedFiles.map((f) => f.id);
      
      if (isISSItem && issGuias.length > 0) {
        const tipoISS = isISSProprio ? 'ISS Próprio' : 'ISS Retido';
        // Ordenar por vencimento para coincidir com a numeração das parcelas no banco
        const issGuiasSortedFinal = [...issGuias].sort((a, b) => a.vencimento.localeCompare(b.vencimento));
        const guiasDetalhes = issGuiasSortedFinal.map((g, i) => {
          const mesLabel = ['', 'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'][g.competenciaMes];
          const venc = g.vencimento ? new Date(g.vencimento + 'T12:00:00').toLocaleDateString('pt-BR') : 'N/D';
          const pessoaTipoLabel = isISSProprio && g.pessoaTipo ? (g.pessoaTipo === 'PF' ? ' (PF)' : ' (PJ)') : '';
          const unidadeLabel = g.expenseUnitId ? ` | Unidade: ${expenseUnits.find(u => u.id === g.expenseUnitId)?.name || g.expenseUnitId}` : '';
          return `${i + 1}.${pessoaTipoLabel} Comp: ${mesLabel}/${g.competenciaAno} | Valor: R$ ${g.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} | Venc: ${venc}${unidadeLabel}`;
        }).join('\n');
        
        descricaoFinal = `${tipoISS}\n\nGuias (${issGuias.length}) - Cada guia é uma parcela com vencimento próprio:\n${guiasDetalhes}${descricaoFinal ? `\n\nObservações:\n${descricaoFinal}` : ''}`;
        
        // Adicionar anexos das guias
        issGuias.forEach(g => {
          g.anexos.forEach(a => {
            if (!anexosIds.includes(a.id)) {
              anexosIds.push(a.id);
            }
          });
        });
      }

      // Determinar data de vencimento para ISS (usar o primeiro vencimento das guias)
      const dueDateFinalISS = isISSItem && issGuias.length > 0
        ? issGuias.reduce((min, g) => (!min || g.vencimento < min) ? g.vencimento : min, '')
        : finalDueDateValue;

      // Criar objeto sem tipagem explícita primeiro para evitar erros de TypeScript
      const preparedBase = {
        ...payload,
        requestType: 'SUPPLIER' as const, // Sempre SUPPLIER para JAPPAY
        amount: isISSItem ? valorFinal : Number(payload.amount),
        dueDate: isISSItem ? dueDateFinalISS : finalDueDateValue,
        description: descricaoFinal,
        // Para EMPRÉSTIMO COLABORADORES, pessoa física (RPA/PENSÃO), ALUGUEL COMERCIAL PF, fornecedor geral PF ou ISS, não enviar fornecedor PJ e CNPJ
        supplierName: (isEmprestimoColaboradores || isPhysicalPersonItem || isAluguelComercialPF || isFornecedorGeralPF || isISSItem) ? undefined : (payload.supplierName?.trim() || undefined),
        supplierCnpj: (isEmprestimoColaboradores || isPhysicalPersonItem || isAluguelComercialPF || isFornecedorGeralPF || isISSItem) ? undefined : (payload.supplierCnpj?.replace(/[^\d]/g, '') || undefined),
        documentNumber: (isPhysicalPersonItem || isAluguelComercialPF || isISSItem) ? undefined : (payload.documentNumber?.trim() || undefined),
        // Campos de pessoa física (RPA, PENSÃO ALIMENTÍCIA, ALUGUEL COMERCIAL PF e fornecedor geral PF)
        physicalPersonName: (isPhysicalPersonItem || isAluguelComercialPF || isFornecedorGeralPF) ? (payloadAny.physicalPersonName?.trim() || undefined) : undefined,
        cpf: (isPhysicalPersonItem || isAluguelComercialPF || isFornecedorGeralPF) ? (payloadAny.cpf?.replace(/[^\d]/g, '') || undefined) : undefined,
        attachmentIds: anexosIds,
        budgetRequired: true, // Sempre requer validação orçamentária
        // Novos campos
        departmentId: payload.departmentId,
        // Para INSUMOS em modo lote, não enviar item individual (usa items)
        // Para INSUMOS em modo único, enviar item normalmente
        item: (isInsumosDepartment && itemMode === 'batch') ? undefined : payload.item,
        itemId: (isInsumosDepartment && itemMode === 'batch') ? undefined : payload.itemId,
        itemCode: (isInsumosDepartment && itemMode === 'batch') ? undefined : payload.itemCode,
        itemCategory: (isInsumosDepartment && itemMode === 'batch') ? undefined : payload.itemCategory,
        itemCompany: payload.itemCompany,
        // Se hideExpenseUnit estiver marcado ou for ISS, não enviar expenseUnitId do formulário principal
        expenseUnitId: (shouldHideExpenseUnit || isISSItem) ? undefined : payload.expenseUnitId,
        paymentMethod: payload.paymentMethod,
        isUnaccountedExpense: payload.isUnaccountedExpense || false,
        isUnplannedExpense: payload.isUnplannedExpense || false,
        unplannedJustification: payload.isUnplannedExpense ? (payload.unplannedJustification || undefined) : undefined,
        isAlreadyPaid: isAlreadyPaidValue,
        executedDate: executedDateValue,
        invoiceLaunched: isAlreadyPaidValue ? (payloadAny.invoiceLaunched || false) : undefined,
        isBatchRequest: isInsumosDepartment && itemMode === 'batch',
        // Incluir itens em lote se for INSUMOS em modo lote
        ...(isInsumosDepartment && itemMode === 'batch' && batchItems.length > 0 ? {
          items: batchItems.map(item => ({
            item: item.item,
            itemId: item.itemId,
            itemCode: item.itemCode,
            itemCategory: item.itemCategory,
            amount: item.amount,
          }))
        } : {}),
        // Se for "Compras e gastos 2025", não enviar costCenter
        costCenter: isComprasGastos2025 ? '' : payload.costCenter,
        // Incluir parcelas apenas se houver (não incluir para pagamento à vista)
        ...(finalInstallments.length > 0 ? { installments: finalInstallments } : {}),
        // Campos bancários
        bankName: payload.bankName,
        agency: payload.agency,
        account: payload.account,
        pixKey: payload.pixKey,
        beneficiaryName: payload.beneficiaryName,
        cardLastDigits: payload.cardLastDigits,
      };
      
      // Fazer cast para o tipo correto
      const prepared = preparedBase as CreatePaymentRequestPayload;

      await japFinanceApi.createRequest(prepared);
      toast.success('Solicitação criada com sucesso!');
      handleCloseModal(true); // true = pular confirmação pois foi salvo com sucesso
      // Recarregar primeira página
      setCurrentPage(1);
      fetchRequests(1);
    } catch (error: any) {
      console.error('Erro ao criar solicitação:', error);
      console.error('Response data:', error?.response?.data);
      console.error('Response status:', error?.response?.status);
      console.error('Error message:', error?.message);
      
      const errorData = error?.response?.data;
      
      // Se houver erros de validação detalhados (do Zod)
      if (errorData?.errors && Array.isArray(errorData.errors) && errorData.errors.length > 0) {
        errorData.errors.forEach((err: any, index: number) => {
          const fieldName = err.path ? err.path.split('.').pop() : 'Campo';
          const message = err.message || 'Erro de validação';
          
          if (index === 0) {
            toast.error(`${fieldName}: ${message}`, {
              duration: 5000
            });
          } else {
            setTimeout(() => {
              toast.error(`${fieldName}: ${message}`, {
                duration: 5000
              });
            }, index * 300);
          }
        });
      } 
      // Se houver mensagem de erro específica
      else if (errorData?.message) {
        const isBudgetError = errorData.message.toLowerCase().includes('orçamento') || 
                             errorData.message.toLowerCase().includes('insuficiente');
        toast.error(errorData.message, {
          duration: isBudgetError ? 10000 : 6000
        });
      }
      // Se o backend retornou texto ou formato inesperado
      else if (typeof errorData === 'string' && errorData.length > 0) {
        toast.error(`Erro do servidor: ${errorData.substring(0, 200)}`, {
          duration: 6000
        });
      }
      // Erro de timeout
      else if (error?.code === 'ECONNABORTED' || error?.message?.includes('timeout')) {
        toast.error('A operação está demorando mais que o esperado. Verifique sua conexão e tente novamente. Se o problema persistir, entre em contato com o suporte.', {
          duration: 8000
        });
      }
      // Erro de rede (sem resposta do servidor)
      else if (error?.request && !error?.response) {
        toast.error('Não foi possível conectar ao servidor. Verifique sua conexão de internet e tente novamente.', {
          duration: 6000
        });
      }
      // Erro genérico com status HTTP
      else if (error?.response?.status) {
        toast.error(`Erro ao criar solicitação (código ${error.response.status}). Tente novamente ou entre em contato com o suporte.`, {
          duration: 6000
        });
      }
      // Erro completamente genérico
      else {
        toast.error('Não foi possível criar a solicitação. Tente novamente ou entre em contato com o suporte.', {
          duration: 6000
        });
      }
    }
  });

  const handleFilesUploaded = (files: UploadedFile[]) => {
    setUploadedFiles(files);
  };

  const emptyDescription = useMemo(() => {
    if (isLoading) return 'Buscando solicitações em andamento.';
    if (statusFilter === 'drafts') {
      return 'Nenhum rascunho encontrado. Ao criar uma solicitação de ISS, você pode salvar como rascunho.';
    }
    if (statusFilter === 'pending') {
      return 'Nenhuma solicitação aguardando aprovação. Excelente sinal!';
    }
    if (statusFilter === 'completed') {
      return 'Nenhum pagamento concluído encontrado para o filtro selecionado.';
    }
    if (statusFilter === 'rejected') {
      return 'Nenhuma reprovação no período. Continue assim!';
    }
    return 'Nenhum resultado para o filtro atual. Ajuste os filtros ou cadastre uma nova solicitação.';
  }, [statusFilter, isLoading]);

  // Nota: A ordenação por prioridade de status agora é feita no backend
  // via sortBy=statusPriority (para aba "Todas")

  // Handlers para rascunhos
  const handleSubmitDraft = async (request: PaymentRequest) => {
    if (!confirm('Deseja submeter este rascunho? A solicitação entrará no fluxo de aprovação.')) return;
    try {
      await japFinanceApi.submitDraft(request.id);
      toast.success('Rascunho submetido com sucesso!');
      fetchRequests(currentPage);
    } catch (error: any) {
      const msg = error?.response?.data?.message || 'Erro ao submeter rascunho';
      toast.error(msg);
    }
  };

  const handleDeleteDraft = async (request: PaymentRequest) => {
    if (!confirm('Tem certeza que deseja excluir este rascunho? Esta ação não pode ser desfeita.')) return;
    try {
      await japFinanceApi.deleteDraft(request.id);
      toast.success('Rascunho excluído com sucesso!');
      fetchRequests(currentPage);
    } catch (error: any) {
      const msg = error?.response?.data?.message || 'Erro ao excluir rascunho';
      toast.error(msg);
    }
  };

  return (
    <>
      <JappayPageScaffold
        toolbar={
          <PageToolbar
            filters={STATUS_TABS.map((t) => ({ id: t.id, label: t.label }))}
            activeFilter={statusFilter}
            onFilterChange={(id) => setStatusFilter(id as StatusFilterKey)}
            onSearchChange={setSearchTerm}
            searchValue={searchTerm}
            searchPlaceholder="Buscar por ID, fornecedor, CNPJ, item..."
            rightActions={
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => navigate('/jappay/requests/table')}
                  className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}
                  title="Ver em tabela"
                >
                  <Table2 className={jappayToolbarIconClass} strokeWidth={2} />
                </button>
                <button
                  type="button"
                  onClick={() => setShowAdvancedFilters(true)}
                  className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}
                  title="Filtros avançados"
                >
                  <Filter className={jappayToolbarIconClass} strokeWidth={2} />
                </button>
                <button
                  type="button"
                  onClick={() => setShowReportGenerator(true)}
                  className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}
                  title="Gerar relatório"
                >
                  <FileSpreadsheet className={jappayToolbarIconClass} strokeWidth={2} />
                </button>
                {canCreateRequests() && (
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(true)}
                    className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}
                    title="Nova solicitação"
                  >
                    <PlusCircle className={jappayToolbarIconClass} strokeWidth={2} />
                    <span className="hidden sm:inline">Nova</span>
                  </button>
                )}
              </div>
            }
          />
        }
        filters={
          <AdvancedFilters
            filters={advancedFilters}
            onApply={(filters) => {
              setAdvancedFilters(filters);
              setShowAdvancedFilters(false);
            }}
            onClear={() => {
              setAdvancedFilters({});
            }}
            isOpen={showAdvancedFilters}
            onClose={() => setShowAdvancedFilters(false)}
          />
        }
        notice={
          !canViewAllRequests() && !canApprove() && !canExecutePayments() ? (
            <div className={jappayNotice}>
              <AlertCircle className="h-3.5 w-3.5 flex-shrink-0 text-japhub-gray-medium" />
              <p className={clsx(DesignTokens.typography.bodySmall, 'text-japhub-gray-dark')}>
                Mostrando apenas suas solicitações. Você só tem acesso às solicitações que criou.
              </p>
            </div>
          ) : undefined
        }
      >
        {isLoading && requests.length === 0 ? (
          <LoadingView inline />
        ) : requests.length === 0 && !isLoading ? (
          <EmptyState
            icon={FileText}
            title="Nenhum resultado para o filtro atual"
            description={emptyDescription}
            action={
              canCreateRequests()
                ? {
                    label: 'Registrar solicitação',
                    onClick: () => setShowCreateModal(true),
                  }
                : undefined
            }
          />
        ) : (
          <div className={jappayListBlock}>
            {isLoading && requests.length > 0 && <JappayListLoadingBanner compact message="Atualizando…" />}
            <div
              className={clsx(
                jappayCardStack,
                isLoading && requests.length > 0 && 'pointer-events-none opacity-50',
              )}
            >
              {requests.map((request) => {
                const isExpanded = expandedCards.has(request.id);
                return (
                  <PaymentRequestCard
                    key={request.id}
                    request={request}
                    expanded={isExpanded}
                    onToggle={() => {
                      setExpandedCards((prev) => {
                        const next = new Set(prev);
                        if (next.has(request.id)) next.delete(request.id);
                        else next.add(request.id);
                        return next;
                      });
                    }}
                    onOpenDetails={() => setSelectedRequestForDetails(request)}
                    onViewHistory={() => setSelectedRequestForHistory(request)}
                    onCancel={() => setSelectedRequestForCancel(request)}
                    onEdit={() => setSelectedRequestForEdit(request)}
                    onSubmitDraft={request.status === 'DRAFT' ? () => handleSubmitDraft(request) : undefined}
                    onDeleteDraft={request.status === 'DRAFT' ? () => handleDeleteDraft(request) : undefined}
                    hidePrimaryAction={true}
                  />
                );
              })}
            </div>
            {total > 0 && (
              <CardPagination
                page={currentPage}
                limit={20}
                total={total}
                onPageChange={(newPage) => {
                  setCurrentPage(newPage);
                  fetchRequests(newPage);
                }}
              />
            )}
          </div>
        )}
      </JappayPageScaffold>

      <OverlayModal
        isOpen={showCreateModal}
        onClose={handleCloseModal}
        title="Nova solicitação de pagamento"
        description="Preencha os dados obrigatórios para iniciar o fluxo de aprovação."
        footer={
          <div className="flex items-center justify-between w-full">
            <Button variant="ghost" onClick={() => handleCloseModal()}>
              Cancelar
            </Button>
            <div className="flex items-center gap-2">
              {isISSItem && (
                <Button
                  variant="outline"
                  onClick={onSaveDraft}
                  isLoading={isSavingDraft}
                  disabled={isSavingDraft || isSubmitting}
                >
                  Salvar rascunho
                </Button>
              )}
              <Button 
                onClick={onCreateRequest} 
                isLoading={isSubmitting}
                disabled={isSubmitting || isSavingDraft || !!installmentsError || !!cnpjError}
              >
                Salvar solicitação
              </Button>
            </div>
          </div>
        }
        size="lg"
      >
        <form className="grid gap-6">
          {/* Seção 1: Informações Básicas */}
          <div className="space-y-4 pb-4 border-b border-zinc-200">
            <h3 className={clsx(DesignTokens.typography.label, 'font-semibold uppercase tracking-wider flex items-center gap-2')}>
              <ClipboardList className="h-4 w-4 shrink-0 text-zinc-500" aria-hidden />
              Informações Básicas
            </h3>
            <div className="grid gap-3 md:grid-cols-2">
              <label className="flex flex-col gap-1 text-sm">
                <span className="flex items-center gap-2">
                  Departamento *
                  <Tooltip content="Selecione o departamento responsável por esta despesa" />
                </span>
                <select
                className={`rounded-xl border ${errors.departmentId ? 'border-error-500 bg-error-50' : 'border-zinc-200 bg-white'} px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 disabled:bg-zinc-50 disabled:text-japhub-gray-medium`}
                {...register('departmentId', { required: 'Departamento é obrigatório' })}
                disabled={departments.length === 0}
              >
                <option value="">
                  {departments.length === 0 ? 'Nenhum departamento disponível' : 'Selecione um departamento'}
                </option>
                {departments.map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.name}
                  </option>
                ))}
              </select>
              {departments.length === 0 && (
                <span className="text-sm text-warning-600">
                  Cadastre departamentos no sistema administrativo primeiro
                </span>
              )}
              {errors.departmentId && (
                <span className="text-sm text-error-500 flex items-center gap-1 mt-1">
                  <AlertCircle className="h-3 w-3" />
                  {errors.departmentId.message as string}
                </span>
              )}
            </label>

            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <label className="flex flex-col gap-1 text-sm">
                <span className="flex items-center gap-2">
                  Centro de custo {selectedDepartmentId !== 'COMPRAS_GASTOS_2025' && '*'}
                  <Tooltip content="Centro de custo que receberá o débito desta despesa." />
                </span>
              {!selectedDepartmentId ? (
                <div className="rounded-xl border border-zinc-200 bg-japhub-gray-light px-3 py-2 text-sm text-japhub-text">
                  Selecione um departamento para listar os centros de custo.
                </div>
              ) : selectedDepartmentId === 'COMPRAS_GASTOS_2025' ? (
                <div className="rounded-xl border border-zinc-200 bg-japhub-gray-light px-3 py-2 text-sm text-japhub-text">
                  Centro de custo não é necessário para "Compras e gastos 2025".
                </div>
              ) : isLoadingCostCenters ? (
                <div className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-japhub-gray-medium">
                  Carregando centros de custo...
                </div>
              ) : costCenters.length === 0 ? (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
                  Nenhum centro de custo disponível para este departamento. Cadastre centros de custo no sistema
                  administrativo.
                </div>
              ) : (
                <>
                  <select
                    className={`rounded-xl border ${errors.costCenter ? 'border-error-500 bg-error-50' : 'border-zinc-200 bg-white'} px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1`}
                    {...register('costCenter', { 
                      required: selectedDepartmentId !== 'COMPRAS_GASTOS_2025' ? 'Centro de custo é obrigatório' : false
                    })}
                  >
                    <option value="">Selecione um centro de custo</option>
                    {costCenters.map((cc) => (
                      <option key={cc.id} value={cc.code}>
                        {cc.code} - {cc.description || 'Sem descrição'}
                      </option>
                    ))}
                  </select>
                  {errors.costCenter && (
                    <span className="text-sm text-error-500 flex items-center gap-1 mt-1">
                      <AlertCircle className="h-3 w-3" />
                      {errors.costCenter.message as string}
                    </span>
                  )}
                </>
              )}
              </label>

              {/* Ocultar campo "Unidade da despesa" se hideExpenseUnit estiver marcado ou se for ISS */}
              {(() => {
                const costCenter = costCenters.find((cc) => cc.code === selectedCostCenter);
                const shouldHideExpenseUnit = costCenter?.metadata?.hideExpenseUnit;
                
                // Ocultar para ISS (unidade será selecionada na aba de guias)
                if (shouldHideExpenseUnit || isISSItem) {
                  return null; // Não renderizar o campo
                }
                
                return (
                  <label className="flex flex-col gap-1 text-sm">
                    <span className="flex items-center gap-2">
                      Unidade da despesa *
                      <Tooltip content="Unidade organizacional que está realizando esta despesa" />
                    </span>
                    <select
                      className={`rounded-xl border ${errors.expenseUnitId ? 'border-error-500 bg-error-50' : 'border-zinc-200 bg-white'} px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1`}
                      {...register('expenseUnitId', { 
                        required: (() => {
                          // Verificar dinamicamente se o campo deve ser obrigatório
                          const currentCostCenter = costCenters.find((cc) => cc.code === selectedCostCenter);
                          const shouldHide = currentCostCenter?.metadata?.hideExpenseUnit;
                          return shouldHide ? false : 'Unidade da despesa é obrigatória';
                        })()
                      })}
                    >
                      <option value="">Selecione uma unidade</option>
                      {expenseUnits.map((unit) => (
                        <option key={unit.id} value={unit.id}>
                          {unit.name} {unit.code && `(${unit.code})`}
                        </option>
                      ))}
                    </select>
                    {errors.expenseUnitId && (
                      <span className="text-sm text-error-500 flex items-center gap-1 mt-1">
                        <AlertCircle className="h-3 w-3" />
                        {errors.expenseUnitId.message as string}
                      </span>
                    )}
                  </label>
                );
              })()}
            </div>
          </div>

          {/* Seção: Despesa não prevista */}
          <div className="space-y-3 pb-4 border-b border-zinc-200">
            <div className={`flex items-center gap-2 p-3 rounded-md border ${isUnplannedExpense ? 'bg-orange-50 border-orange-300' : 'bg-zinc-50 border-zinc-200'}`}>
              <input
                type="checkbox"
                id="isUnplannedExpense"
                className="h-4 w-4 rounded border-neutral-300 text-orange-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                {...register('isUnplannedExpense')}
                onChange={(e) => {
                  setValue('isUnplannedExpense', e.target.checked);
                  if (e.target.checked) {
                    setValue('itemId', undefined);
                    setValue('itemCode', undefined);
                    setValue('itemCategory', undefined);
                    setSelectedExpenseItem(null);
                  }
                }}
              />
              <label htmlFor="isUnplannedExpense" className="flex items-center gap-2 text-sm font-medium text-japhub-text cursor-pointer">
                Despesa não prevista
                <Tooltip content="Marque se esta despesa não estava prevista no orçamento. Você poderá digitar o nome do item manualmente." />
              </label>
            </div>
            {isUnplannedExpense && (
              <label className="flex flex-col gap-1 text-sm">
                <span className="flex items-center gap-2 font-medium text-orange-700">
                  Por que esta despesa não foi prevista? *
                </span>
                <textarea
                  className={`rounded-xl border ${(errors as any).unplannedJustification ? 'border-error-500 bg-error-50' : 'border-orange-200 bg-orange-50'} px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-orange-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 min-h-[80px]`}
                  placeholder="Explique detalhadamente por que esta despesa não foi prevista no orçamento (mínimo 20 caracteres)..."
                  {...register('unplannedJustification', {
                    required: isUnplannedExpense ? 'Justificativa é obrigatória para despesa não prevista' : false,
                    minLength: isUnplannedExpense ? { value: 20, message: 'Justificativa deve ter no mínimo 20 caracteres' } : undefined,
                  })}
                  rows={3}
                />
                <div className="flex justify-between">
                  {(errors as any).unplannedJustification ? (
                    <span className="text-sm text-error-500 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {(errors as any).unplannedJustification.message as string}
                    </span>
                  ) : (
                    <span className="text-sm text-orange-500">Mínimo 20 caracteres</span>
                  )}
                  <span className="text-sm text-japhub-gray-medium">
                    {(watch('unplannedJustification') || '').length} caracteres
                  </span>
                </div>
              </label>
            )}
          </div>

          {/* Seção 2: Item e Categoria */}
          <div className="space-y-4 pb-4 border-b border-zinc-200">
            <h3 className={clsx(DesignTokens.typography.label, 'font-semibold uppercase tracking-wider flex items-center gap-2')}>
              <Tag className="h-4 w-4 shrink-0 text-zinc-500" aria-hidden />
              Item e Categoria
            </h3>
            
            {/* Para departamentos INSUMOS: opção de escolher entre item único ou lote */}
            {isInsumosDepartment ? (
              <>
                {/* Seletor de modo: Item único ou Lote */}
                <div className="flex items-center gap-4 p-3 bg-zinc-50 rounded-lg border border-zinc-200">
                  <span className="text-sm font-medium text-japhub-text">Modo de lançamento:</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setItemMode('single');
                        setBatchItems([]);
                      }}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                        itemMode === 'single'
                          ? 'bg-japhub-gray-dark text-white shadow-sm'
                          : 'bg-white text-japhub-gray-dark border border-neutral-300 hover:bg-zinc-50'
                      }`}
                    >
                      Item Único
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setItemMode('batch');
                        // Limpar campos de item único quando mudar para lote
                        setValue('item', '');
                        setValue('itemId', undefined);
                        setValue('itemCode', undefined);
                        setValue('itemCategory', undefined);
                        setSelectedExpenseItem(null);
                      }}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                        itemMode === 'batch'
                          ? 'bg-japhub-gray-dark text-white shadow-sm'
                          : 'bg-white text-japhub-gray-dark border border-neutral-300 hover:bg-zinc-50'
                      }`}
                    >
                      Itens em Lote
                    </button>
                  </div>
                </div>

                {/* Conteúdo baseado no modo selecionado */}
                {itemMode === 'batch' ? (
                  <>
                    <BatchItemsList
                      items={batchItems}
                      onChange={setBatchItems}
                      expenseItems={expenseItems}
                      onSearchItems={debouncedFetchExpenseItems}
                      isLoadingItems={isLoadingExpenseItems}
                      errors={{
                        items: batchItems.length === 0 ? 'É necessário adicionar pelo menos um item' : undefined,
                      }}
                    />
                    
                    {/* Campo Empresa para toda a solicitação (apenas em lote) */}
                    <div className="grid gap-3 md:grid-cols-1">
                      <label className="flex flex-col gap-1 text-sm">
                        <span className="flex items-center gap-2">
                          Empresa *
                          <Tooltip content="Selecione a empresa responsável por esta solicitação" />
                        </span>
                        <select
                          className={`rounded-xl border ${errors.itemCompany ? 'border-error-500 bg-error-50' : 'border-zinc-200 bg-white'} px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1`}
                          {...register('itemCompany', { 
                            required: 'Empresa é obrigatória'
                          })}
                        >
                          <option value="">Selecione a empresa</option>
                          <option value="JAPURA">JAPURA</option>
                          <option value="MSM">MSM</option>
                          {canSeeMMEnterprise && <option value="MM Enterprise">MM Enterprise</option>}
                        </select>
                        {errors.itemCompany && (
                          <span className="text-sm text-error-500 flex items-center gap-1 mt-1">
                            <AlertCircle className="h-3 w-3" />
                            {errors.itemCompany.message as string}
                          </span>
                        )}
                      </label>
                    </div>
                  </>
                ) : (
                  /* Modo item único para INSUMOS */
                  <div className="grid gap-3 md:grid-cols-2">
                    <label className="flex flex-col gap-1 text-sm">
                      <span className="flex items-center gap-2">
                        Item *
                        <Tooltip content={isUnplannedExpense ? "Digite o nome do item manualmente (despesa não prevista)" : "Digite para buscar um item cadastrado ou escreva livremente"} />
                      </span>
                      {isUnplannedExpense ? (
                        <input
                          type="text"
                          className={`rounded-xl border ${errors.item ? 'border-error-500 bg-error-50' : 'border-orange-200 bg-orange-50'} px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-orange-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1`}
                          placeholder="Digite o nome do item (despesa não prevista)"
                          {...register('item', { required: 'Item é obrigatório' })}
                          onChange={(e) => {
                            setValue('item', e.target.value, { shouldValidate: true });
                            setValue('itemId', undefined);
                            setValue('itemCode', undefined);
                            setValue('itemCategory', undefined);
                            setSelectedExpenseItem(null);
                          }}
                        />
                      ) : (
                      <Autocomplete
                        options={expenseItems.map((item) => ({
                          ...item,
                          id: item.id,
                          label: `${item.code} - ${item.item} (${item.category})`,
                          value: item.item,
                        }))}
                        value={watch('item') || ''}
                        onChange={(value) => {
                          console.log('[Autocomplete item] onChange', { value, selectedCostCenter });
                          setValue('item', value, { shouldValidate: true });
                          if (selectedCostCenter) {
                            debouncedFetchExpenseItems(value);
                          }
                        }}
                        onFocus={() => {
                          console.log('[Autocomplete item] foco, buscando itens');
                          if (selectedCostCenter && expenseItems.length === 0) {
                            fetchExpenseItems('');
                          }
                        }}
                        onSelect={(option) => {
                          if (option) {
                            console.log('[Autocomplete item] selecionado:', option);
                            setSelectedExpenseItem(option);
                            setValue('item', option.item, { shouldValidate: true });
                            setValue('itemId', option.id);
                            setValue('itemCode', option.code);
                            setValue('itemCategory', option.category);
                            
                            if (selectedCostCenter) {
                              const costCenter = costCenters.find((cc) => cc.code === selectedCostCenter);
                              setValue('itemCompany', '');
                              if (costCenter?.metadata?.itemsAreSuppliers) {
                                setValue('supplierName', option.item, { shouldValidate: true });
                              }
                            } else {
                              setValue('itemCompany', '');
                            }
                          } else {
                            setSelectedExpenseItem(null);
                            setValue('item', '', { shouldValidate: true });
                            setValue('itemId', undefined);
                            setValue('itemCode', undefined);
                            setValue('itemCategory', undefined);
                            setValue('itemCompany', undefined);
                            
                            if (selectedCostCenter) {
                              const costCenter = costCenters.find((cc) => cc.code === selectedCostCenter);
                              if (costCenter?.metadata?.itemsAreSuppliers) {
                                setValue('supplierName', '');
                              }
                            }
                          }
                        }}
                        placeholder="Digite para buscar ou escreva livremente"
                        loading={isLoadingExpenseItems}
                        displayValue={(option) => option.item}
                        required
                      />
                      )}
                      {errors.item && (
                        <span className="text-sm text-error-500 flex items-center gap-1 mt-1">
                          <AlertCircle className="h-3 w-3" />
                          {errors.item.message as string}
                        </span>
                      )}
                    </label>
                    
                    {/* Campo Empresa para item único */}
                    <label className="flex flex-col gap-1 text-sm">
                      <span className="flex items-center gap-2">
                        Empresa *
                        <Tooltip content="Selecione a empresa responsável por este item" />
                      </span>
                      <select
                        className={`rounded-xl border ${errors.itemCompany ? 'border-error-500 bg-error-50' : 'border-zinc-200 bg-white'} px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1`}
                        {...register('itemCompany', { 
                          required: 'Empresa é obrigatória'
                        })}
                      >
                        <option value="">Selecione a empresa</option>
                        <option value="JAPURA">JAPURA</option>
                        <option value="MSM">MSM</option>
                        {canSeeMMEnterprise && <option value="MM Enterprise">MM Enterprise</option>}
                      </select>
                      {errors.itemCompany && (
                        <span className="text-sm text-error-500 flex items-center gap-1 mt-1">
                          <AlertCircle className="h-3 w-3" />
                          {errors.itemCompany.message as string}
                        </span>
                      )}
                    </label>
                  </div>
                )}
              </>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                <label className="flex flex-col gap-1 text-sm">
                  <span className="flex items-center gap-2">
                    Item *
                    <Tooltip content={isUnplannedExpense ? "Digite o nome do item manualmente (despesa não prevista)" : selectedDepartmentId === 'COMPRAS_GASTOS_2025' ? "Digite o nome do item livremente" : "Digite para buscar um item cadastrado ou escreva livremente"} />
                  </span>
                  {(selectedDepartmentId === 'COMPRAS_GASTOS_2025' || isUnplannedExpense) ? (
                  <input
                    type="text"
                    className={`rounded-xl border ${errors.item ? 'border-error-500 bg-error-50' : isUnplannedExpense ? 'border-orange-200 bg-orange-50' : 'border-zinc-200 bg-white'} px-3 py-2 text-sm text-japhub-text shadow-sm ${isUnplannedExpense ? 'focus:border-orange-400' : 'focus:border-japhub-gray-dark'} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1`}
                    placeholder={isUnplannedExpense ? "Digite o nome do item (despesa não prevista)" : "Digite o nome do item"}
                    {...register('item', { required: 'Item é obrigatório' })}
                    onChange={(e) => {
                      setValue('item', e.target.value, { shouldValidate: true });
                      setValue('itemId', undefined);
                      setValue('itemCode', undefined);
                      setValue('itemCategory', undefined);
                      setSelectedExpenseItem(null);
                    }}
                  />
                ) : (
                  <Autocomplete
                  options={expenseItems.map((item) => ({
                    ...item,
                    id: item.id,
                    label: `${item.code} - ${item.item} (${item.category})`,
                    value: item.item,
                  }))}
                  value={watch('item') || ''}
                  onChange={(value) => {
                    console.log('[Autocomplete item] onChange', { value, selectedCostCenter });
                    setValue('item', value, { shouldValidate: true });
                    if (selectedCostCenter) {
                      debouncedFetchExpenseItems(value);
                    }
                  }}
                  onFocus={() => {
                    console.log('[Autocomplete item] foco, buscando itens');
                    if (selectedCostCenter && expenseItems.length === 0) {
                      fetchExpenseItems('');
                    }
                  }}
                  onSelect={(option) => {
                    if (option) {
                      console.log('[Autocomplete item] selecionado:', option);
                      setSelectedExpenseItem(option);
                      setValue('item', option.item, { shouldValidate: true });
                      setValue('itemId', option.id);
                      setValue('itemCode', option.code);
                      setValue('itemCategory', option.category);
                      
                      if (selectedCostCenter) {
                        const costCenter = costCenters.find((cc) => cc.code === selectedCostCenter);
                        setValue('itemCompany', '');
                        if (costCenter?.metadata?.itemsAreSuppliers) {
                          setValue('supplierName', option.item, { shouldValidate: true });
                        }
                      } else {
                        setValue('itemCompany', '');
                      }
                    } else {
                      setSelectedExpenseItem(null);
                      setValue('item', '', { shouldValidate: true });
                      setValue('itemId', undefined);
                      setValue('itemCode', undefined);
                      setValue('itemCategory', undefined);
                      setValue('itemCompany', undefined);
                      
                      if (selectedCostCenter) {
                        const costCenter = costCenters.find((cc) => cc.code === selectedCostCenter);
                        if (costCenter?.metadata?.itemsAreSuppliers) {
                          setValue('supplierName', '');
                        }
                      }
                    }
                  }}
                  placeholder="Digite para buscar ou escreva livremente"
                  loading={isLoadingExpenseItems}
                  displayValue={(option) => option.item}
                  required
                />
                )}
              {errors.item && (
                <span className="text-sm text-error-500 flex items-center gap-1 mt-1">
                  <AlertCircle className="h-3 w-3" />
                  {errors.item.message as string}
                </span>
              )}
            </label>
              </div>
            )}

            {/* Campo Empresa para "Compras e gastos 2025" - apenas quando não for INSUMOS */}
            {!isInsumosDepartment && selectedDepartmentId === 'COMPRAS_GASTOS_2025' && watch('item') && (
              <div className="grid gap-3 md:grid-cols-1">
                <label className="flex flex-col gap-1 text-sm">
                  <span className="flex items-center gap-2">
                    Empresa *
                    <Tooltip content="Selecione a empresa responsável por esta despesa" />
                  </span>
                  <select
                    className={`rounded-xl border ${errors.itemCompany ? 'border-error-500 bg-error-50' : 'border-zinc-200 bg-white'} px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1`}
                    {...register('itemCompany', { 
                      required: 'Empresa é obrigatória'
                    })}
                  >
                    <option value="">Selecione a empresa</option>
                    <option value="JAPURA">JAPURA</option>
                    <option value="MSM">MSM</option>
                    {canSeeMMEnterprise && <option value="MM Enterprise">MM Enterprise</option>}
                  </select>
                  {errors.itemCompany && (
                    <span className="text-sm text-error-500 flex items-center gap-1 mt-1">
                      <AlertCircle className="h-3 w-3" />
                      {errors.itemCompany.message as string}
                    </span>
                  )}
                </label>
              </div>
            )}

            {/* Campos auto-preenchidos - apenas quando não for "Compras e gastos 2025", não for INSUMOS e houver código/categoria */}
            {!isInsumosDepartment && selectedDepartmentId !== 'COMPRAS_GASTOS_2025' && (watch('itemCode') || watch('itemCategory') || watch('item')) && (
              <div className="grid gap-3 md:grid-cols-3">
                <label className="flex flex-col gap-1 text-sm">
                  Código
                  <input
                    type="text"
                    readOnly
                    value={watch('itemCode') || ''}
                    className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-japhub-text shadow-sm cursor-not-allowed"
                    placeholder="Preenchido automaticamente"
                  />
                </label>
                <label className="flex flex-col gap-1 text-sm">
                  Categoria
                  <input
                    type="text"
                    readOnly
                    value={watch('itemCategory') || ''}
                    className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-japhub-text shadow-sm cursor-not-allowed"
                    placeholder="Preenchido automaticamente"
                  />
                </label>
                <label className="flex flex-col gap-1 text-sm">
                  <span className="flex items-center gap-2">
                    Empresa *
                    <Tooltip content="Selecione a empresa responsável por esta despesa" />
                  </span>
                  <select
                    className={`rounded-xl border ${errors.itemCompany ? 'border-error-500 bg-error-50' : 'border-zinc-200 bg-white'} px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1`}
                    {...register('itemCompany', { 
                      required: watch('item') ? 'Empresa é obrigatória quando um item é selecionado' : false
                    })}
                    disabled={!watch('item')}
                  >
                    <option value="">
                      {watch('item') ? 'Selecione a empresa' : 'Selecione um item primeiro'}
                    </option>
                    <option value="JAPURA">JAPURA</option>
                    <option value="MSM">MSM</option>
                    {canSeeMMEnterprise && <option value="MM Enterprise">MM Enterprise</option>}
                  </select>
                  {errors.itemCompany && (
                    <span className="text-sm text-error-500 flex items-center gap-1 mt-1">
                      <AlertCircle className="h-3 w-3" />
                      {errors.itemCompany.message as string}
                    </span>
                  )}
                </label>
              </div>
            )}
          </div>

          {/* Seção 3: Dados do Fornecedor */}
          {(() => {
            const itemNormalized = watch('item')?.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') || '';
            const departmentNormalized = selectedDepartmentName ? selectedDepartmentName.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') : '';
            const isEmprestimoColaboradores = itemNormalized.includes('EMPRESTIMO') && itemNormalized.includes('COLABORADORES');
            const isLiquidoRescisoes = itemNormalized.includes('LIQUIDO') && itemNormalized.includes('RESCISOES');
            const isRPA = itemNormalized.includes('RPA');
            const isPensao = itemNormalized.includes('PENSAO');
            const isPhysicalPersonItem = isRPA || isPensao;
            const isDPJapura = departmentNormalized.includes('DP') && departmentNormalized.includes('JAPURA');
            const isDPMSM = departmentNormalized.includes('DP') && departmentNormalized.includes('MSM');
            const isImpostosFederais = itemNormalized.includes('IMPOSTOS') && itemNormalized.includes('FEDERAIS');
            const isImpostosFederaisInAllowedDepts = isImpostosFederais && (isDPJapura || isDPMSM);
            const isFGTS = itemNormalized.includes('FGTS');
            const isFGTSInAllowedDepts = isFGTS && (isDPJapura || isDPMSM);
            // Verificar se é departamento Fiscal Japurá ou Fiscal MSM
            const isFiscalJapura = departmentNormalized.includes('FISCAL') && departmentNormalized.includes('JAPURA');
            const isFiscalMSM = departmentNormalized.includes('FISCAL') && departmentNormalized.includes('MSM');
            // Verificar se é item de ISS (inclui ISS genérico, ISS Próprio e ISS Retido)
            // Usa \bISS\b para evitar falso positivo com palavras como "COMISSAO"
            const isISSItemLocal = /\bISS\b/.test(itemNormalized);
            const shouldHideSupplierFields = isEmprestimoColaboradores || (isLiquidoRescisoes && isDPJapura);
            const shouldMakeSupplierOptional = isImpostosFederaisInAllowedDepts || isFGTSInAllowedDepts || isFiscalJapura || isFiscalMSM || isDPJapura || isDPMSM;
            const isUnaccountedExpense = watch('isUnaccountedExpense') || false;
            // Verificar se é ALUGUEL no centro de custo COMERCIAL ou Compras e Gastos 2025
            const isAluguelLocal = itemNormalized.includes('ALUGUEL');
            const currentCostCenterObjLocal = costCenters.find((cc) => cc.code === selectedCostCenter);
            const costCenterDescNormLocal = currentCostCenterObjLocal?.description?.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') || '';
            const isCostCenterComercialLocal = costCenterDescNormLocal.includes('COMERCIAL') || (selectedCostCenter?.toUpperCase() || '').includes('COMERCIAL');
            const isComprasGastos2025Local = selectedDepartmentId === 'COMPRAS_GASTOS_2025';
            const isAluguelComercialLocal = isAluguelLocal && (isCostCenterComercialLocal || isComprasGastos2025Local);
            
            // Para ISS, ocultar completamente a seção de fornecedor
            if (isISSItemLocal) {
              return null;
            }

            // Para itens ALUGUEL no centro de custo COMERCIAL: mostrar toggle PJ/PF
            if (isAluguelComercialLocal) {
              const isPF = aluguelPessoaTipo === 'PF';
              return (
                <div className="space-y-4 pb-4 border-b border-zinc-200">
                  <div className="flex items-center justify-between">
                    <h3 className={clsx(DesignTokens.typography.label, 'font-semibold uppercase tracking-wider flex items-center gap-2')}>
                      🏢 Dados do Locador
                    </h3>
                  </div>

                  <div className="p-3 bg-info-50 rounded-md border border-info-200 flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 text-japhub-gray-medium mt-0.5 flex-shrink-0" />
                    <p className="text-sm text-japhub-text">
                      Para <strong>Aluguel</strong> no Comercial, selecione se o locador é <strong>Pessoa Jurídica (PJ)</strong> ou <strong>Pessoa Física (PF)</strong>.
                    </p>
                  </div>

                  {/* Toggle PJ / PF */}
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setAluguelPessoaTipo('PJ')}
                      className={clsx(
                        'flex-1 py-2 px-4 rounded-xl border text-sm font-medium transition-colors',
                        !isPF
                          ? 'bg-japhub-gray-dark text-white border-japhub-gray-dark'
                          : 'bg-white text-japhub-text border-zinc-200 hover:border-zinc-400'
                      )}
                    >
                      🏢 Pessoa Jurídica (PJ)
                    </button>
                    <button
                      type="button"
                      onClick={() => setAluguelPessoaTipo('PF')}
                      className={clsx(
                        'flex-1 py-2 px-4 rounded-xl border text-sm font-medium transition-colors',
                        isPF
                          ? 'bg-japhub-gray-dark text-white border-japhub-gray-dark'
                          : 'bg-white text-japhub-text border-zinc-200 hover:border-zinc-400'
                      )}
                    >
                      👤 Pessoa Física (PF)
                    </button>
                  </div>

                  {isPF ? (
                    /* Campos de Pessoa Física */
                    <>
                      <label className="flex flex-col gap-1 text-sm">
                        <span className="flex items-center gap-2">
                          Nome do locador (Pessoa Física) *
                          <Tooltip content="Nome completo do locador pessoa física" />
                        </span>
                        <input
                          type="text"
                          className={`rounded-xl border ${(errors as any).physicalPersonName ? 'border-error-500 bg-error-50' : 'border-zinc-200 bg-white'} px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1`}
                          placeholder="Nome completo"
                          {...register('physicalPersonName' as any, {
                            required: isPF ? 'Nome do locador é obrigatório' : false,
                          })}
                        />
                        {(errors as any).physicalPersonName && (
                          <span className="text-sm text-error-500 flex items-center gap-1 mt-1">
                            <AlertCircle className="h-3 w-3" />
                            {(errors as any).physicalPersonName.message as string}
                          </span>
                        )}
                      </label>

                      <label className="flex flex-col gap-1 text-sm">
                        <span className="flex items-center gap-2">
                          CPF do locador *
                          <Tooltip content="CPF com dígitos verificadores válidos" />
                        </span>
                        <input
                          type="text"
                          className={`rounded-xl border ${cpfError ? 'border-error-500 bg-error-50' : 'border-zinc-200 bg-white'} px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1`}
                          placeholder="000.000.000-00"
                          maxLength={14}
                          {...register('cpf' as any, {
                            required: isPF ? 'CPF é obrigatório' : false,
                            onChange: (e) => {
                              const maskedValue = applyCpfMask(e.target.value);
                              e.target.value = maskedValue;
                              setValue('cpf' as any, maskedValue);
                              if (maskedValue.length === 0) {
                                setCpfError('');
                              } else if (maskedValue.length === 14) {
                                if (!validateCPF(maskedValue)) {
                                  setCpfError('CPF inválido');
                                } else {
                                  setCpfError('');
                                }
                              } else if (maskedValue.length > 0) {
                                setCpfError('');
                              }
                            },
                          })}
                        />
                        {cpfError && (
                          <span className="flex items-center gap-1 text-sm text-error-600">
                            <AlertCircle className="h-3 w-3" />
                            {cpfError}
                          </span>
                        )}
                      </label>
                    </>
                  ) : (
                    /* Campos de Pessoa Jurídica (CNPJ + Fornecedor) */
                    <>
                      <label className="flex flex-col gap-1 text-sm">
                        <span className="flex items-center gap-2">
                          Fornecedor *
                          <Tooltip content="Nome ou razão social do locador pessoa jurídica" />
                        </span>
                        <input
                          type="text"
                          className={`rounded-xl border ${errors.supplierName ? 'border-error-500 bg-error-50' : 'border-zinc-200 bg-white'} px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1`}
                          placeholder="Razão social ou nome do fornecedor"
                          {...register('supplierName', { required: 'Fornecedor é obrigatório' })}
                        />
                        {errors.supplierName && (
                          <span className="text-sm text-error-500 flex items-center gap-1 mt-1">
                            <AlertCircle className="h-3 w-3" />
                            {errors.supplierName.message as string}
                          </span>
                        )}
                      </label>

                      <label className="flex flex-col gap-1 text-sm">
                        <span className="flex items-center gap-2">
                          CNPJ *
                          <Tooltip content="CNPJ com dígitos verificadores válidos" />
                        </span>
                        <input
                          type="text"
                          className={`rounded-xl border ${cnpjError ? 'border-error-500 bg-error-50' : 'border-zinc-200 bg-white'} px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1`}
                          placeholder="00.000.000/0000-00"
                          maxLength={18}
                          {...register('supplierCnpj', {
                            required: 'CNPJ é obrigatório',
                            onChange: (e) => {
                              const maskedValue = applyCnpjMaskUtil(e.target.value);
                              e.target.value = maskedValue;
                              setValue('supplierCnpj', maskedValue);
                              if (maskedValue.replace(/\D/g, '').length === 14) {
                                if (!validateCNPJ(maskedValue)) {
                                  setCnpjError('CNPJ inválido');
                                } else {
                                  setCnpjError('');
                                }
                              } else {
                                setCnpjError('');
                              }
                            },
                          })}
                        />
                        {cnpjError && (
                          <span className="flex items-center gap-1 text-sm text-error-600">
                            <AlertCircle className="h-3 w-3" />
                            {cnpjError}
                          </span>
                        )}
                      </label>
                    </>
                  )}
                </div>
              );
            }

            // Para itens de pessoa física (RPA, PENSÃO ALIMENTÍCIA): mostrar campos de pessoa física e CPF
            if (isPhysicalPersonItem) {
              const sectionTitle = isPensao ? 'Dados do Beneficiário (Pessoa Física)' : 'Dados do Autônomo (RPA)';
              const sectionDescription = isPensao
                ? 'Para <strong>Pensão</strong>, preencha os dados da pessoa física beneficiária.'
                : 'Para <strong>RPA (Recibo de Pagamento a Autônomo)</strong>, preencha os dados da pessoa física ao invés de fornecedor.';
              return (
                <div className="space-y-4 pb-4 border-b border-zinc-200">
                  <div className="flex items-center justify-between">
                    <h3 className={clsx(DesignTokens.typography.label, 'font-semibold uppercase tracking-wider flex items-center gap-2')}>
                      <User className="h-4 w-4 shrink-0 text-zinc-500" aria-hidden />
                      {sectionTitle}
                    </h3>
                  </div>
                  
                  <div className="p-3 bg-info-50 rounded-md border border-info-200 flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 text-japhub-gray-medium mt-0.5 flex-shrink-0" />
                    <p className="text-sm text-japhub-text" dangerouslySetInnerHTML={{ __html: sectionDescription }} />
                  </div>

                  <label className="flex flex-col gap-1 text-sm">
                    <span className="flex items-center gap-2">
                      Nome da pessoa física *
                      <Tooltip content="Nome completo da pessoa física" />
                    </span>
                    <input
                      type="text"
                      className={`rounded-xl border ${(errors as any).physicalPersonName ? 'border-error-500 bg-error-50' : 'border-zinc-200 bg-white'} px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1`}
                      placeholder="Nome completo"
                      {...register('physicalPersonName' as any, { 
                        required: 'Nome da pessoa física é obrigatório'
                      })}
                    />
                    {(errors as any).physicalPersonName && (
                      <span className="text-sm text-error-500 flex items-center gap-1 mt-1">
                        <AlertCircle className="h-3 w-3" />
                        {(errors as any).physicalPersonName.message as string}
                      </span>
                    )}
                  </label>

                  <label className="flex flex-col gap-1 text-sm">
                    <span className="flex items-center gap-2">
                      CPF *
                      <Tooltip content="CPF com dígitos verificadores válidos" />
                    </span>
                    <input
                      type="text"
                      className={`rounded-xl border ${cpfError ? 'border-error-500 bg-error-50' : 'border-zinc-200 bg-white'} px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1`}
                      placeholder="000.000.000-00"
                      maxLength={14}
                      {...register('cpf' as any, { 
                        required: 'CPF é obrigatório',
                        onChange: (e) => {
                          const maskedValue = applyCpfMask(e.target.value);
                          e.target.value = maskedValue;
                          setValue('cpf' as any, maskedValue);
                          if (maskedValue.length === 0) {
                            setCpfError('');
                          } else if (maskedValue.length === 14) {
                            if (!validateCPF(maskedValue)) {
                              setCpfError('CPF inválido');
                            } else {
                              setCpfError('');
                            }
                          } else if (maskedValue.length > 0) {
                            setCpfError('');
                          }
                        }
                      })}
                    />
                    {cpfError && (
                      <span className="flex items-center gap-1 text-sm text-error-600">
                        <AlertCircle className="h-3 w-3" />
                        {cpfError}
                      </span>
                    )}
                  </label>
                </div>
              );
            }
            
            const isDocumentOptionalForDept = isDPJapura || isDPMSM;
            
            if (shouldHideSupplierFields) {
              // Para EMPRÉSTIMO COLABORADORES ou LIQUIDO RESCISÕES no DP Japurá: mostrar apenas número do documento
              return (
                <div className="space-y-4 pb-4 border-b border-zinc-200">
                  <label className="flex flex-col gap-1 text-sm">
                    <span className="flex items-center gap-2">
                      Número do documento {!isUnaccountedExpense && !isDocumentOptionalForDept && '*'}
                      {isDocumentOptionalForDept && (
                        <span className="px-2 py-0.5 text-sm font-medium bg-zinc-100 text-japhub-gray-dark rounded">
                          Opcional
                        </span>
                      )}
                      <Tooltip content="Número da nota fiscal, contrato ou recibo" />
                    </span>
                    <input
                      type="text"
                      className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                      placeholder="NF, contrato, recibo..."
                      {...register('documentNumber', { 
                        required: !isUnaccountedExpense && !isDocumentOptionalForDept
                      })}
                      disabled={isUnaccountedExpense}
                    />
                    {isUnaccountedExpense && (
                      <p className="text-sm text-zinc-500 mt-1">Não obrigatório para despesa não contabilizada</p>
                    )}
                  </label>

                  {/* Despesa não contabilizada */}
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="isUnaccountedExpense"
                      {...register('isUnaccountedExpense')}
                      className="h-4 w-4 text-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 border-zinc-300 rounded"
                    />
                    <label htmlFor="isUnaccountedExpense" className="flex items-center gap-2 text-sm text-japhub-text">
                      Despesa não contabilizada
                      <Tooltip content="Marque se esta é uma despesa sem nota fiscal ou documento contábil" />
                    </label>
                  </div>
                </div>
              );
            }
            
            // Para outros itens: mostrar todos os campos normalmente
            const isUnaccountedExpenseOther = watch('isUnaccountedExpense') || false;
            const isSupplierOptional = shouldMakeSupplierOptional || selectedPaymentMethod === 'CARD';
            const isFornecedorPF = fornecedorPessoaTipo === 'PF';
            return (
              <div className="space-y-4 pb-4 border-b border-zinc-200">
                <div className="flex items-center justify-between">
                  <h3 className={clsx(DesignTokens.typography.label, 'font-semibold uppercase tracking-wider flex items-center gap-2')}>
                    <Building2 className="h-4 w-4 shrink-0 text-zinc-500" aria-hidden />
                    Dados do Fornecedor
                  </h3>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => { setFornecedorPessoaTipo('PJ'); setValue('physicalPersonName' as any, ''); setValue('cpf' as any, ''); setCpfError(''); }}
                    className={clsx(
                      'flex-1 rounded-xl border px-3 py-2 text-sm font-medium transition-colors',
                      !isFornecedorPF
                        ? 'bg-zinc-900 text-white border-zinc-900'
                        : 'bg-white text-japhub-text border-zinc-200 hover:border-zinc-400'
                    )}
                  >
                    Pessoa Jurídica (PJ)
                  </button>
                  <button
                    type="button"
                    onClick={() => { setFornecedorPessoaTipo('PF'); setValue('supplierName', ''); setValue('supplierCnpj', ''); setCnpjError(''); }}
                    className={clsx(
                      'flex-1 rounded-xl border px-3 py-2 text-sm font-medium transition-colors',
                      isFornecedorPF
                        ? 'bg-zinc-900 text-white border-zinc-900'
                        : 'bg-white text-japhub-text border-zinc-200 hover:border-zinc-400'
                    )}
                  >
                    Pessoa Física (PF)
                  </button>
                </div>
                
                {shouldMakeSupplierOptional && (
                  <div className="p-3 bg-info-50 rounded-md border border-info-200 flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 text-japhub-gray-medium mt-0.5 flex-shrink-0" />
                    <p className="text-sm text-japhub-text">
                      {isDPJapura || isDPMSM ? (
                        <>
                          <strong>Para os departamentos DP Japurá e DP MSM</strong>, os campos de fornecedor são <strong>opcionais</strong>. Você pode preenchê-los se necessário ou deixá-los em branco.
                        </>
                      ) : isFiscalJapura || isFiscalMSM ? (
                        <>
                          <strong>Para os departamentos Fiscal Japurá e Fiscal MSM</strong>, os campos de fornecedor são <strong>opcionais</strong>. Você pode preenchê-los se necessário ou deixá-los em branco.
                        </>
                      ) : (
                        <>
                          <strong>Para os itens IMPOSTOS FEDERAIS ou FGTS</strong>, os campos de fornecedor são <strong>opcionais</strong>. Você pode preenchê-los se necessário ou deixá-los em branco.
                        </>
                      )}
                    </p>
                  </div>
                )}

                {isFornecedorPF ? (
                  <>
                    <label className="flex flex-col gap-1 text-sm">
                      <span className="flex items-center gap-2">
                        Nome completo (Pessoa Física) {!isSupplierOptional && '*'}
                        {shouldMakeSupplierOptional && (
                          <span className="px-2 py-0.5 text-sm font-medium bg-zinc-100 text-japhub-gray-dark rounded">
                            Opcional
                          </span>
                        )}
                        <Tooltip content="Nome completo da pessoa física" />
                      </span>
                      <input
                        type="text"
                        className={`rounded-xl border ${(errors as any).physicalPersonName ? 'border-error-500 bg-error-50' : 'border-zinc-200 bg-white'} px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1`}
                        placeholder="Nome completo"
                        {...register('physicalPersonName' as any, {
                          required: !isSupplierOptional ? 'Nome da pessoa física é obrigatório' : false,
                        })}
                      />
                      {(errors as any).physicalPersonName && (
                        <span className="text-sm text-error-500 flex items-center gap-1 mt-1">
                          <AlertCircle className="h-3 w-3" />
                          {(errors as any).physicalPersonName.message as string}
                        </span>
                      )}
                    </label>

                    <div className="grid gap-3 md:grid-cols-2">
                      <label className="flex flex-col gap-1 text-sm">
                        <span className="flex items-center gap-2">
                          CPF {!isSupplierOptional && '*'}
                          {shouldMakeSupplierOptional && (
                            <span className="px-2 py-0.5 text-sm font-medium bg-zinc-100 text-japhub-gray-dark rounded">
                              Opcional
                            </span>
                          )}
                          <Tooltip content="CPF com dígitos verificadores válidos" />
                        </span>
                        <input
                          type="text"
                          className={`rounded-xl border ${cpfError ? 'border-error-500 bg-error-50' : 'border-zinc-200 bg-white'} px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1`}
                          placeholder="000.000.000-00"
                          maxLength={14}
                          {...register('cpf' as any, {
                            required: !isSupplierOptional ? 'CPF é obrigatório' : false,
                            onChange: (e) => {
                              const maskedValue = applyCpfMask(e.target.value);
                              e.target.value = maskedValue;
                              setValue('cpf' as any, maskedValue);
                              if (maskedValue.length === 0) {
                                setCpfError('');
                              } else if (maskedValue.length === 14) {
                                if (!validateCPF(maskedValue)) {
                                  setCpfError('CPF inválido');
                                } else {
                                  setCpfError('');
                                }
                              } else if (maskedValue.length > 0) {
                                setCpfError('');
                              }
                            }
                          })}
                        />
                        {cpfError && (
                          <span className="flex items-center gap-1 text-sm text-error-600">
                            <AlertCircle className="h-3 w-3" />
                            {cpfError}
                          </span>
                        )}
                        {shouldMakeSupplierOptional && !cpfError && (
                          <p className="text-sm text-japhub-gray-medium mt-1">
                            {isDPJapura || isDPMSM
                              ? 'Este campo é opcional para os departamentos DP Japurá e DP MSM'
                              : isFiscalJapura || isFiscalMSM
                                ? 'Este campo é opcional para os departamentos Fiscal Japurá e Fiscal MSM'
                                : 'Este campo é opcional para IMPOSTOS FEDERAIS e FGTS'}
                          </p>
                        )}
                      </label>

                      <label className="flex flex-col gap-1 text-sm">
                        <span className="flex items-center gap-2">
                          Número do documento {!isUnaccountedExpenseOther && !isDocumentOptionalForDept && '*'}
                          {isDocumentOptionalForDept && (
                            <span className="px-2 py-0.5 text-sm font-medium bg-zinc-100 text-japhub-gray-dark rounded">
                              Opcional
                            </span>
                          )}
                          <Tooltip content="Número da nota fiscal, contrato ou recibo" />
                        </span>
                        <input
                          type="text"
                          className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                          placeholder="NF, contrato, recibo..."
                          {...register('documentNumber', {
                            required: !isUnaccountedExpenseOther && !isDocumentOptionalForDept
                          })}
                          disabled={isUnaccountedExpenseOther}
                        />
                        {isUnaccountedExpenseOther && (
                          <p className="text-sm text-zinc-500 mt-1">Não obrigatório para despesa não contabilizada</p>
                        )}
                        {isDocumentOptionalForDept && !isUnaccountedExpenseOther && (
                          <p className="text-sm text-japhub-gray-medium mt-1">Este campo é opcional para os departamentos DP Japurá e DP MSM</p>
                        )}
                      </label>
                    </div>
                  </>
                ) : (
                  <>
                    <label className="flex flex-col gap-1 text-sm">
                      <span className="flex items-center gap-2">
                        Fornecedor {!isSupplierOptional && '*'}
                        {shouldMakeSupplierOptional && (
                          <span className="px-2 py-0.5 text-sm font-medium bg-zinc-100 text-japhub-gray-dark rounded">
                            Opcional
                          </span>
                        )}
                        <Tooltip content="Razão social completa do fornecedor ou empresa" />
                      </span>
                      <input
                        type="text"
                        className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                        placeholder="Razão social do fornecedor"
                        {...register('supplierName', { 
                          required: !isSupplierOptional ? 'Fornecedor é obrigatório' : false
                        })}
                      />
                    </label>

                    <div className="grid gap-3 md:grid-cols-2">
                      <label className="flex flex-col gap-1 text-sm">
                        <span className="flex items-center gap-2">
                          CNPJ {!isSupplierOptional && '*'}
                          {shouldMakeSupplierOptional && (
                            <span className="px-2 py-0.5 text-sm font-medium bg-zinc-100 text-japhub-gray-dark rounded">
                              Opcional
                            </span>
                          )}
                          <Tooltip content="CNPJ com dígitos verificadores válidos" />
                        </span>
                        <input
                          type="text"
                          className={`rounded-xl border ${cnpjError ? 'border-error-500 bg-error-50' : 'border-zinc-200 bg-white'} px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1`}
                          placeholder="00.000.000/0000-00"
                          maxLength={18}
                          {...register('supplierCnpj', { 
                            required: !isSupplierOptional ? 'CNPJ é obrigatório' : false,
                            onChange: (e) => {
                              const maskedValue = applyCnpjMaskUtil(e.target.value);
                              e.target.value = maskedValue;
                              setValue('supplierCnpj', maskedValue);
                              if (maskedValue.length === 0 && isSupplierOptional) {
                                setCnpjError('');
                              } else if (maskedValue.length === 18) {
                                if (!validateCNPJ(maskedValue)) {
                                  setCnpjError('CNPJ inválido');
                                } else {
                                  setCnpjError('');
                                }
                              } else if (maskedValue.length > 0) {
                                setCnpjError('');
                              }
                            }
                          })}
                        />
                        {cnpjError && (
                          <span className="flex items-center gap-1 text-sm text-error-600">
                            <AlertCircle className="h-3 w-3" />
                            {cnpjError}
                          </span>
                        )}
                        {shouldMakeSupplierOptional && !cnpjError && (
                          <p className="text-sm text-japhub-gray-medium mt-1">
                            {isDPJapura || isDPMSM
                              ? 'Este campo é opcional para os departamentos DP Japurá e DP MSM'
                              : isFiscalJapura || isFiscalMSM 
                                ? 'Este campo é opcional para os departamentos Fiscal Japurá e Fiscal MSM'
                                : 'Este campo é opcional para IMPOSTOS FEDERAIS e FGTS'}
                          </p>
                        )}
                      </label>

                      <label className="flex flex-col gap-1 text-sm">
                        <span className="flex items-center gap-2">
                          Número do documento {!isUnaccountedExpenseOther && !isDocumentOptionalForDept && '*'}
                          {isDocumentOptionalForDept && (
                            <span className="px-2 py-0.5 text-sm font-medium bg-zinc-100 text-japhub-gray-dark rounded">
                              Opcional
                            </span>
                          )}
                          <Tooltip content="Número da nota fiscal, contrato ou recibo" />
                        </span>
                        <input
                          type="text"
                          className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                          placeholder="NF, contrato, recibo..."
                          {...register('documentNumber', { 
                            required: !isUnaccountedExpenseOther && !isDocumentOptionalForDept
                          })}
                          disabled={isUnaccountedExpenseOther}
                        />
                        {isUnaccountedExpenseOther && (
                          <p className="text-sm text-zinc-500 mt-1">Não obrigatório para despesa não contabilizada</p>
                        )}
                        {isDocumentOptionalForDept && !isUnaccountedExpenseOther && (
                          <p className="text-sm text-japhub-gray-medium mt-1">Este campo é opcional para os departamentos DP Japurá e DP MSM</p>
                        )}
                      </label>
                    </div>
                  </>
                )}

                {/* Despesa não contabilizada */}
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="isUnaccountedExpense"
                    {...register('isUnaccountedExpense')}
                    className="h-4 w-4 text-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 border-zinc-300 rounded"
                  />
                  <label htmlFor="isUnaccountedExpense" className="flex items-center gap-2 text-sm text-japhub-text">
                    Despesa não contabilizada
                    <Tooltip content="Marque se esta é uma despesa sem nota fiscal ou documento contábil" />
                  </label>
                </div>
              </div>
            );
          })()}

          {/* Seção 4: Valores e Pagamento */}
          <div className="space-y-4 pb-4 border-b border-zinc-200">
            <h3 className={clsx(DesignTokens.typography.label, 'font-semibold uppercase tracking-wider flex items-center gap-2')}>
              <Wallet className="h-4 w-4 shrink-0 text-zinc-500" aria-hidden />
              Valores e Pagamento
            </h3>
            
            {/* Checkbox para lançar pagamento já realizado */}
            <div className="flex items-center gap-2 p-3 bg-info-50 rounded-md border border-info-200">
              <input
                type="checkbox"
                id="isAlreadyPaid"
                className="h-4 w-4 rounded border-neutral-300 text-japhub-gray-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                {...register('isAlreadyPaid' as any)}
                onChange={(e) => {
                  setValue('isAlreadyPaid' as any, e.target.checked);
                  if (e.target.checked) {
                    // Se marcar, definir data de pagamento como hoje se não estiver definida
                    if (!watch('executedDate' as any)) {
                      setValue('executedDate' as any, new Date().toISOString().substring(0, 10));
                    }
                  }
                }}
              />
              <label htmlFor="isAlreadyPaid" className="text-sm font-medium text-japhub-text cursor-pointer">
                Lançar pagamento já realizado
              </label>
              <Tooltip content="Marque esta opção se o pagamento já foi realizado e deve ir direto para Pagamentos Realizados sem passar pelo fluxo de aprovação" />
            </div>

            {/* Campo de data de pagamento quando isAlreadyPaid = true */}
            {isAlreadyPaid && (
              <label className="flex flex-col gap-1 text-sm">
                <span className="flex items-center gap-2">
                  Data de pagamento *
                  <Tooltip content="Data em que o pagamento foi realizado" />
                </span>
                <input
                  type="date"
                  className={`rounded-xl border ${(errors as any).executedDate ? 'border-error-500 bg-error-50' : 'border-zinc-200 bg-white'} px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1`}
                  {...register('executedDate' as any, { 
                    required: isAlreadyPaid ? 'Data de pagamento é obrigatória para pagamentos já realizados' : false,
                    validate: (value: any) => {
                      if (!isAlreadyPaid) return true;
                      if (!value) return 'Data de pagamento é obrigatória';
                      const selectedDate = new Date(value);
                      const today = new Date();
                      today.setHours(23, 59, 59, 999);
                      if (selectedDate > today) {
                        return 'Data de pagamento não pode ser futura';
                      }
                      return true;
                    }
                  })}
                />
                {(errors as any).executedDate && (
                  <span className="text-sm text-error-500 flex items-center gap-1 mt-1">
                    <AlertCircle className="h-3 w-3" />
                    {(errors as any).executedDate.message as string}
                  </span>
                )}
              </label>
            )}

            {/* Checkbox para Nota Lançada quando isAlreadyPaid = true */}
            {isAlreadyPaid && (
              <div className="flex items-center gap-2 p-3 bg-japhub-gray-light rounded-md border border-zinc-200">
                <input
                  type="checkbox"
                  id="invoiceLaunched"
                  className="h-4 w-4 rounded border-neutral-300 text-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  {...register('invoiceLaunched' as any)}
                />
                <label htmlFor="invoiceLaunched" className="text-sm font-medium text-japhub-text cursor-pointer flex items-center gap-2">
                  <span>Marque essa opção se a Nota foi lançada e está sendo anexada junto a essa solicitação</span>
                  <Tooltip content="Marque esta opção se a Nota Fiscal já foi lançada no sistema contábil" />
                </label>
              </div>
            )}

            <div className="grid gap-3 md:grid-cols-2">
              <label className="flex flex-col gap-1 text-sm">
                <span className="flex items-center gap-2">
                  Valor (R$) *
                  <Tooltip content={isISSItem ? "Valor calculado automaticamente pela soma das guias" : "Valor total da despesa"} />
                </span>
                {isISSItem ? (
                  <>
                    <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-900">
                      {watch('amount').toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                    </div>
                    <p className="text-sm text-amber-700 mt-1">
                      Valor calculado automaticamente pela soma das guias
                    </p>
                  </>
                ) : (
                  <CurrencyInput
                    value={watch('amount')}
                    onChange={(value) => {
                      setValue('amount', value ?? 0);
                      generateInstallments();
                    }}
                    className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                    placeholder="0,00"
                    required
                    min={0}
                  />
                )}
              </label>
              <label className="flex flex-col gap-1 text-sm">
                <span className="flex items-center gap-2">
                  Forma de pagamento {isAlreadyPaid ? '*' : '*'}
                  <Tooltip content="Selecione a forma de pagamento. Parcelamento está disponível para CARTÃO, PIX, BOLETO e TRANSFERÊNCIA" />
                </span>
                <select
                  className={`rounded-xl border ${errors.paymentMethod ? 'border-error-500 bg-error-50' : 'border-zinc-200 bg-white'} px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1`}
                  {...register('paymentMethod', { 
                    required: isAlreadyPaid ? 'Forma de pagamento é obrigatória para pagamentos já realizados' : 'Forma de pagamento é obrigatória' 
                  })}
                >
                  <option value="">Selecione a forma de pagamento</option>
                  <option value="PIX">PIX</option>
                  <option value="BOLETO">BOLETO</option>
                  <option value="CARD">CARTÃO</option>
                  <option value="TRANSFER">TRANSFERÊNCIA</option>
                  <option value="ENCONTRO_DE_CONTAS">ENCONTRO DE CONTAS</option>
                  <option value="ARQUIVO_BANCARIO">ARQUIVO BANCÁRIO</option>
                  <option value="DINHEIRO">DINHEIRO</option>
                  <option value="DINHEIRO_LOGISTICA">DINHEIRO LOGÍSTICA</option>
                  <option value="DEBITO_AUTOMATICO">DÉBITO AUTOMÁTICO</option>
                </select>
                {errors.paymentMethod && (
                  <span className="text-sm text-error-500 flex items-center gap-1 mt-1">
                    <AlertCircle className="h-3 w-3" />
                    {errors.paymentMethod.message as string}
                  </span>
                )}
              </label>
            </div>

            {/* Campos bancários conforme forma de pagamento */}
            {selectedPaymentMethod && (
              <>
                {selectedPaymentMethod === 'PIX' && (
                  <div className="grid gap-3 md:grid-cols-3">
                    <label className="flex flex-col gap-1 text-sm">
                      <span className="flex items-center gap-2">
                        Nome/Razão Social *
                        <Tooltip content="Nome ou razão social do beneficiário" />
                      </span>
                      <input
                        type="text"
                        className={`rounded-xl border ${errors.beneficiaryName ? 'border-error-500 bg-error-50' : 'border-zinc-200 bg-white'} px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1`}
                        placeholder="Nome completo ou razão social"
                        {...register('beneficiaryName', { 
                          required: selectedPaymentMethod === 'PIX' ? 'Nome/Razão Social é obrigatório' : false 
                        })}
                      />
                      {errors.beneficiaryName && (
                        <span className="text-sm text-error-500 flex items-center gap-1 mt-1">
                          <AlertCircle className="h-3 w-3" />
                          {errors.beneficiaryName.message as string}
                        </span>
                      )}
                    </label>
                    <label className="flex flex-col gap-1 text-sm">
                      <span className="flex items-center gap-2">D
                        Banco *
                        <Tooltip content="Nome do banco" />
                      </span>
                      <input
                        type="text"
                        className={`rounded-xl border ${errors.bankName ? 'border-error-500 bg-error-50' : 'border-zinc-200 bg-white'} px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1`}
                        placeholder="Ex: Banco do Brasil"
                        {...register('bankName', { 
                          required: selectedPaymentMethod === 'PIX' ? 'Banco é obrigatório' : false 
                        })}
                      />
                      {errors.bankName && (
                        <span className="text-sm text-error-500 flex items-center gap-1 mt-1">
                          <AlertCircle className="h-3 w-3" />
                          {errors.bankName.message as string}
                        </span>
                      )}
                    </label>
                    <label className="flex flex-col gap-1 text-sm">
                      <span className="flex items-center gap-2">
                        Chave PIX *
                        <Tooltip content="Chave PIX do beneficiário (CPF, CNPJ, e-mail, telefone ou chave aleatória)" />
                      </span>
                      <input
                        type="text"
                        className={`rounded-xl border ${errors.pixKey ? 'border-error-500 bg-error-50' : 'border-zinc-200 bg-white'} px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1`}
                        placeholder="CPF, CNPJ, e-mail, telefone ou chave aleatória"
                        {...register('pixKey', { 
                          required: selectedPaymentMethod === 'PIX' ? 'Chave PIX é obrigatória' : false 
                        })}
                      />
                      {errors.pixKey && (
                        <span className="text-sm text-error-500 flex items-center gap-1 mt-1">
                          <AlertCircle className="h-3 w-3" />
                          {errors.pixKey.message as string}
                        </span>
                      )}
                    </label>
                  </div>
                )}

                {selectedPaymentMethod === 'CARD' && (
                  <label className="flex flex-col gap-1 text-sm">
                    <span className="flex items-center gap-2">
                      Últimos 4 dígitos do cartão *
                      <Tooltip content="Últimos 4 dígitos do cartão de crédito/débito" />
                    </span>
                    <input
                      type="text"
                      maxLength={4}
                      className={`rounded-xl border ${errors.cardLastDigits ? 'border-error-500 bg-error-50' : 'border-zinc-200 bg-white'} px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1`}
                      placeholder="1234"
                      {...register('cardLastDigits', { 
                        required: selectedPaymentMethod === 'CARD' ? 'Últimos 4 dígitos são obrigatórios' : false,
                        pattern: {
                          value: /^\d{4}$/,
                          message: 'Digite exatamente 4 dígitos numéricos'
                        },
                        onChange: (e) => {
                          // Permitir apenas números e limitar a 4 dígitos
                          const value = e.target.value.replace(/\D/g, '').slice(0, 4);
                          e.target.value = value;
                          setValue('cardLastDigits', value);
                        }
                      })}
                    />
                    {errors.cardLastDigits && (
                      <span className="text-sm text-error-500 flex items-center gap-1 mt-1">
                        <AlertCircle className="h-3 w-3" />
                        {errors.cardLastDigits.message as string}
                      </span>
                    )}
                  </label>
                )}

                {selectedPaymentMethod === 'TRANSFER' && (
                  <div className="grid gap-3 md:grid-cols-3">
                    <label className="flex flex-col gap-1 text-sm">
                      <span className="flex items-center gap-2">
                        Banco *
                        <Tooltip content="Nome do banco" />
                      </span>
                      <input
                        type="text"
                        className={`rounded-xl border ${errors.bankName ? 'border-error-500 bg-error-50' : 'border-zinc-200 bg-white'} px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1`}
                        placeholder="Ex: Banco do Brasil"
                        {...register('bankName', { 
                          required: selectedPaymentMethod === 'TRANSFER' ? 'Banco é obrigatório' : false 
                        })}
                      />
                      {errors.bankName && (
                        <span className="text-sm text-error-500 flex items-center gap-1 mt-1">
                          <AlertCircle className="h-3 w-3" />
                          {errors.bankName.message as string}
                        </span>
                      )}
                    </label>
                    <label className="flex flex-col gap-1 text-sm">
                      <span className="flex items-center gap-2">
                        Agência *
                        <Tooltip content="Número da agência bancária" />
                      </span>
                      <input
                        type="text"
                        className={`rounded-xl border ${errors.agency ? 'border-error-500 bg-error-50' : 'border-zinc-200 bg-white'} px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1`}
                        placeholder="0000"
                        {...register('agency', { 
                          required: selectedPaymentMethod === 'TRANSFER' ? 'Agência é obrigatória' : false,
                          validate: (value) => {
                            if (selectedPaymentMethod !== 'TRANSFER') return true;
                            if (!value) return true; // required já trata isso
                            if (!validateAgency(value)) {
                              return 'Agência inválida. Use o formato 0000 ou 0000-0';
                            }
                            return true;
                          }
                        })}
                      />
                      {errors.agency && (
                        <span className="text-sm text-error-500 flex items-center gap-1 mt-1">
                          <AlertCircle className="h-3 w-3" />
                          {errors.agency.message as string}
                        </span>
                      )}
                    </label>
                    <label className="flex flex-col gap-1 text-sm">
                      <span className="flex items-center gap-2">
                        Conta *
                        <Tooltip content="Número da conta bancária" />
                      </span>
                      <input
                        type="text"
                        className={`rounded-xl border ${errors.account ? 'border-error-500 bg-error-50' : 'border-zinc-200 bg-white'} px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1`}
                        placeholder="00000-0"
                        {...register('account', { 
                          required: selectedPaymentMethod === 'TRANSFER' ? 'Conta é obrigatória' : false,
                          validate: (value) => {
                            if (selectedPaymentMethod !== 'TRANSFER') return true;
                            if (!value) return true; // required já trata isso
                            if (!validateAccount(value)) {
                              return 'Conta inválida. Use o formato 00000-0 ou 00000/0';
                            }
                            return true;
                          }
                        })}
                      />
                      {errors.account && (
                        <span className="text-sm text-error-500 flex items-center gap-1 mt-1">
                          <AlertCircle className="h-3 w-3" />
                          {errors.account.message as string}
                        </span>
                      )}
                    </label>
                  </div>
                )}

                {selectedPaymentMethod === 'ARQUIVO_BANCARIO' && (
                  <label className="flex flex-col gap-1 text-sm">
                    <span className="flex items-center gap-2">
                      Data *
                      <Tooltip content="Data do arquivo bancário" />
                    </span>
                    <input
                      type="date"
                      className={`rounded-xl border ${errors.dueDate ? 'border-error-500 bg-error-50' : 'border-zinc-200 bg-white'} px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1`}
                      {...register('dueDate', { 
                        required: selectedPaymentMethod === 'ARQUIVO_BANCARIO' ? 'Data é obrigatória' : false 
                      })}
                    />
                    {errors.dueDate && (
                      <span className="text-sm text-error-500 flex items-center gap-1 mt-1">
                        <AlertCircle className="h-3 w-3" />
                        {errors.dueDate.message as string}
                      </span>
                    )}
                    {watch('dueDate') && isDateInPast(watch('dueDate') as string) && !isAlreadyPaid && (
                      <span className="text-sm text-warning-600 flex items-center gap-1 mt-1">
                        <AlertCircle className="h-3 w-3" />
                        Atenção: A data de vencimento do boleto ou da forma de pagamento já passou.
                      </span>
                    )}
                  </label>
                )}

                {selectedPaymentMethod === 'DEBITO_AUTOMATICO' && (
                  <label className="flex flex-col gap-1 text-sm">
                    <span className="flex items-center gap-2">
                      Data de Vencimento *
                      <Tooltip content="Data de vencimento do débito automático. A solicitação seguirá o fluxo normal de aprovação (compliance → programação → pagamento)." />
                    </span>
                    <input
                      type="date"
                      className={`rounded-xl border ${errors.dueDate ? 'border-error-500 bg-error-50' : 'border-zinc-200 bg-white'} px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1`}
                      {...register('dueDate', { 
                        required: selectedPaymentMethod === 'DEBITO_AUTOMATICO' ? 'Data de vencimento é obrigatória' : false 
                      })}
                    />
                    {errors.dueDate && (
                      <span className="text-sm text-error-500 flex items-center gap-1 mt-1">
                        <AlertCircle className="h-3 w-3" />
                        {errors.dueDate.message as string}
                      </span>
                    )}
                    {watch('dueDate') && isDateInPast(watch('dueDate') as string) && !isAlreadyPaid && (
                      <span className="text-sm text-warning-600 flex items-center gap-1 mt-1">
                        <AlertCircle className="h-3 w-3" />
                        Atenção: A data de vencimento já passou.
                      </span>
                    )}
                  </label>
                )}
              </>
            )}
          </div>

          {/* Seção de Guias de ISS - Aparece quando item contém ISS */}
          {issItemInfo && (
            <div className="space-y-4 pb-4 border-b border-zinc-200">
              {/* Seletor de tipo ISS - aparece quando o item é ISS genérico */}
              {issItemInfo.isGeneric && (
                <div className="space-y-3">
                  <h3 className={clsx(DesignTokens.typography.label, 'font-semibold uppercase tracking-wider flex items-center gap-2')}>
                    <ClipboardList className="h-4 w-4 shrink-0 text-zinc-500" aria-hidden />
                    Tipo de ISS
                  </h3>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedISSType('ISS_PROPRIO');
                        // Limpar guias ao trocar tipo para evitar inconsistências
                        if (selectedISSType && selectedISSType !== 'ISS_PROPRIO') setIssGuias([]);
                      }}
                      className={`flex-1 py-3 px-4 rounded-xl border-2 text-sm font-medium transition-all ${
                        (!selectedISSType || selectedISSType === 'ISS_PROPRIO')
                          ? 'border-amber-500 bg-amber-50 text-amber-800 shadow-sm'
                          : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300'
                      }`}
                    >
                      <div className="flex flex-col items-center gap-1">
                        <Building2 className="h-6 w-6 text-zinc-600" aria-hidden />
                        <span>ISS Próprio</span>
                        <span className="text-sm font-normal text-zinc-500">(a recolher)</span>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedISSType('ISS_RETIDO');
                        // Limpar guias ao trocar tipo para evitar inconsistências
                        if (selectedISSType && selectedISSType !== 'ISS_RETIDO') setIssGuias([]);
                      }}
                      className={`flex-1 py-3 px-4 rounded-xl border-2 text-sm font-medium transition-all ${
                        selectedISSType === 'ISS_RETIDO'
                          ? 'border-orange-500 bg-orange-50 text-orange-800 shadow-sm'
                          : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300'
                      }`}
                    >
                      <div className="flex flex-col items-center gap-1">
                        <FileText className="h-6 w-6 text-zinc-600" aria-hidden />
                        <span>ISS Retido</span>
                        <span className="text-sm font-normal text-zinc-500">(retido na fonte)</span>
                      </div>
                    </button>
                  </div>
                </div>
              )}
              <ISSGuidesList
                issType={issItemInfo.type}
                guias={issGuias}
                onChange={setIssGuias}
                expenseUnits={expenseUnits}
              />
            </div>
          )}

          {/* Seção 5: Detalhes e Anexos */}
          <div className="space-y-4">
            <h3 className={clsx(DesignTokens.typography.label, 'font-semibold uppercase tracking-wider flex items-center gap-2')}>
              <FileText className="h-4 w-4 shrink-0 text-zinc-500" aria-hidden />
              Detalhes e Anexos
            </h3>
            <label className="flex flex-col gap-1 text-sm">
              <span className="flex items-center gap-2">
                Descrição detalhada <span className="text-error-600">*</span>
                <Tooltip content="Detalhe itens, contratos ou observações importantes para o fluxo de aprovação" />
              </span>
              <textarea
              rows={4}
              className={`rounded-2xl border ${errors.description ? 'border-error-500 bg-error-50' : 'border-zinc-200 bg-white'} px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1`}
              placeholder="Detalhe itens, contratos associados ou observações importantes para o fluxo."
              {...register('description', { required: 'Descrição detalhada é obrigatória' })}
            />
            {errors.description && (
              <span className="text-sm text-error-500 flex items-center gap-1 mt-1">
                <AlertCircle className="h-3 w-3" />
                {errors.description.message as string}
              </span>
            )}
            </label>

            {/* Seção de Parcelas - Ocultar quando for ISS (parcelas vêm automaticamente das guias) */}
            {['CARD', 'PIX', 'BOLETO', 'TRANSFER'].includes(selectedPaymentMethod || '') && !isISSItem && (
            <div className="border-t border-zinc-200 pt-4">
              <h3 className={clsx(DesignTokens.typography.label, '!text-japhub-text', 'mb-4 flex items-center gap-2')}>
                Parcelamento {
                  selectedPaymentMethod === 'CARD' ? '(CARTÃO)' : 
                  selectedPaymentMethod === 'PIX' ? '(PIX)' : 
                  selectedPaymentMethod === 'BOLETO' ? '(BOLETO)' : 
                  selectedPaymentMethod === 'TRANSFER' ? '(TRANSFERÊNCIA)' : 
                  selectedPaymentMethod === 'ENCONTRO_DE_CONTAS' ? '(ENCONTRO DE CONTAS)' : ''
                }
                <Tooltip content="Configure as parcelas do pagamento. A soma deve igualar o valor total" />
              </h3>
              
              <div className="space-y-4">
                {/* Radio buttons para tipo de pagamento */}
                <div className="flex flex-col gap-3">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="installmentType"
                      value="single"
                      checked={installmentType === 'single'}
                      onChange={(e) => {
                        setInstallmentType(e.target.value as any);
                        setValue('dueDate', new Date().toISOString().substring(0, 10));
                      }}
                      className="h-4 w-4 text-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                    />
                    <span className="text-sm text-japhub-text">À vista</span>
                  </label>

                  {selectedPaymentMethod === 'CARD' && (
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="installmentType"
                        value="installments"
                        checked={installmentType === 'installments'}
                      onChange={(e) => {
                        setInstallmentType(e.target.value as any);
                      }}
                        className="h-4 w-4 text-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                      />
                      <span className="text-sm text-japhub-text">Parcelado</span>
                    </label>
                  )}

                  {(selectedPaymentMethod === 'PIX' || selectedPaymentMethod === 'BOLETO' || selectedPaymentMethod === 'TRANSFER' || selectedPaymentMethod === 'ENCONTRO_DE_CONTAS') && (
                    <>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="installmentType"
                          value="down_payment_installments"
                          checked={installmentType === 'down_payment_installments'}
                          onChange={(e) => {
                            setInstallmentType(e.target.value as any);
                          }}
                          className="h-4 w-4 text-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                        />
                        <span className="text-sm text-japhub-text">Entrada + Parcela(s)</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="installmentType"
                          value="installments_no_down_payment"
                          checked={installmentType === 'installments_no_down_payment'}
                          onChange={(e) => {
                            setInstallmentType(e.target.value as any);
                          }}
                          className="h-4 w-4 text-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                        />
                        <span className="text-sm text-japhub-text">Sem Entrada</span>
                      </label>
                    </>
                  )}

                </div>

                {/* Campos para parcelado (CARD) */}
                {installmentType === 'installments' && (
                  <div className="grid gap-3 md:grid-cols-2">
                    <label className="flex flex-col gap-1 text-sm">
                      Número de parcelas *
                      <input
                        type="number"
                        min="1"
                        max="36"
                        value={installmentsCount}
                        required
                        onChange={(e) => {
                          const count = Math.max(1, Math.min(36, parseInt(e.target.value) || 1));
                          setInstallmentsCount(count);
                        }}
                        className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-sm">
                      Data da primeira parcela *
                      <input
                        type="date"
                        value={firstInstallmentDate}
                        required
                        onChange={(e) => setFirstInstallmentDate(e.target.value)}
                        className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                      />
                      {firstInstallmentDate && isDateInPast(firstInstallmentDate) && !isAlreadyPaid && (
                        <span className="text-sm text-warning-600 flex items-center gap-1 mt-1">
                          <AlertCircle className="h-3 w-3" />
                          Atenção: A data de vencimento do boleto ou da forma de pagamento já passou.
                        </span>
                      )}
                    </label>
                  </div>
                )}

                {/* Campos para entrada + parcelas (PIX/BOLETO/TRANSFER) */}
                {installmentType === 'down_payment_installments' && (
                  <div className="space-y-4">
                    <div className="grid gap-3 md:grid-cols-3">
                      <label className="flex flex-col gap-1 text-sm">
                        Valor da entrada *
                        <CurrencyInput
                          value={downPaymentAmount}
                          onChange={(value) => {
                            setDownPaymentAmount(value || 0);
                          }}
                          className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                        />
                      </label>
                      <label className="flex flex-col gap-1 text-sm">
                        Data da entrada *
                        <input
                          type="date"
                          value={firstInstallmentDate}
                          required
                          onChange={(e) => setFirstInstallmentDate(e.target.value)}
                          className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                        />
                        {firstInstallmentDate && isDateInPast(firstInstallmentDate) && !isAlreadyPaid && (
                          <span className="text-sm text-warning-600 flex items-center gap-1 mt-1">
                            <AlertCircle className="h-3 w-3" />
                            Atenção: A data de vencimento do boleto ou da forma de pagamento já passou.
                          </span>
                        )}
                      </label>
                      <label className="flex flex-col gap-1 text-sm">
                        Padrão de parcelamento *
                        <select
                          value={installmentPattern}
                          required
                          onChange={(e) => {
                            setInstallmentPattern(e.target.value as InstallmentPattern);
                            if (e.target.value !== 'custom') setCustomParcelDate('');
                          }}
                          className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                        >
                          <option value="">Selecione...</option>
                          {INSTALLMENT_PATTERNS.map((pattern) => (
                            <option key={pattern.id} value={pattern.id}>
                              {pattern.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                    {installmentPattern === 'custom' && (
                      <div className="grid gap-3 md:grid-cols-2">
                        <label className="flex flex-col gap-1 text-sm">
                          Data do restante *
                          <input
                            type="date"
                            value={customParcelDate}
                            required
                            onChange={(e) => setCustomParcelDate(e.target.value)}
                            className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                          />
                          {customParcelDate && isDateInPast(customParcelDate) && !isAlreadyPaid && (
                            <span className="text-xs text-warning-600 flex items-center gap-1 mt-1">
                              <AlertCircle className="h-3 w-3" />
                              Atenção: A data já passou.
                            </span>
                          )}
                        </label>
                      </div>
                    )}
                  </div>
                )}

                {/* Campos para parcelas sem entrada (PIX/BOLETO/TRANSFER) */}
                {installmentType === 'installments_no_down_payment' && (
                  <div className="space-y-4">
                    <div className="grid gap-3 md:grid-cols-2">
                      <label className="flex flex-col gap-1 text-sm">
                        Data da primeira parcela *
                        <input
                          type="date"
                          value={firstInstallmentDate}
                          required
                          onChange={(e) => setFirstInstallmentDate(e.target.value)}
                          className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                        />
                        {firstInstallmentDate && isDateInPast(firstInstallmentDate) && !isAlreadyPaid && (
                          <span className="text-sm text-warning-600 flex items-center gap-1 mt-1">
                            <AlertCircle className="h-3 w-3" />
                            Atenção: A data de vencimento do boleto ou da forma de pagamento já passou.
                          </span>
                        )}
                      </label>
                      <label className="flex flex-col gap-1 text-sm">
                        Padrão de parcelamento *
                        <select
                          value={installmentPattern}
                          required
                          onChange={(e) => setInstallmentPattern(e.target.value as InstallmentPattern)}
                          className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                        >
                          <option value="">Selecione...</option>
                          {INSTALLMENT_PATTERNS.map((pattern) => (
                            <option key={pattern.id} value={pattern.id}>
                              {pattern.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                  </div>
                )}

                {/* Dica quando parcelas ainda não foram geradas */}
                {installmentType !== 'single' && installments.length === 0 && (
                  <div className="mt-3 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 flex items-start gap-2">
                    <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                    <span>
                      {installmentType === 'down_payment_installments' && (
                        <>Preencha <strong>valor da entrada</strong>, <strong>data da entrada</strong> e <strong>padrão de parcelamento</strong>{installmentPattern === 'custom' ? <> e <strong>data do restante</strong></> : ''} para gerar o resumo das parcelas. Use o padrão <strong>Personalizado</strong> para definir datas livres.</>
                      )}
                      {installmentType === 'installments_no_down_payment' && (
                        <>Preencha <strong>data da primeira parcela</strong> e <strong>padrão de parcelamento</strong> para gerar o resumo das parcelas.</>
                      )}
                      {installmentType === 'installments' && (
                        <>Preencha <strong>número de parcelas</strong> e <strong>data da primeira parcela</strong> para gerar o resumo das parcelas.</>
                      )}
                    </span>
                  </div>
                )}

                {/* Tabela de parcelas */}
                {installments.length > 0 && (
                  <div className="mt-4">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className={clsx(DesignTokens.typography.label, '!text-japhub-text')}>Resumo das Parcelas</h4>
                      {installmentAmountOverrides.size > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setInstallmentAmountOverrides(new Map());
                          }}
                          className="text-sm text-japhub-gray-medium hover:text-japhub-text underline"
                        >
                          Recalcular valores
                        </button>
                      )}
                    </div>
                    <div className="overflow-x-auto border border-zinc-200 rounded-lg">
                      <table className="min-w-full divide-y divide-zinc-200">
                        <thead className="bg-zinc-50">
                          <tr>
                            <th className="px-4 py-2 text-left text-sm font-medium text-zinc-500 uppercase">
                              Parcela
                            </th>
                            <th className="px-4 py-2 text-left text-sm font-medium text-zinc-500 uppercase">
                              Valor
                            </th>
                            <th className="px-4 py-2 text-left text-sm font-medium text-zinc-500 uppercase">
                              Vencimento
                            </th>
                            <th className="px-4 py-2 text-left text-sm font-medium text-zinc-500 uppercase">
                              Tipo
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-zinc-200">
                          {installments.map((inst, idx) => {
                            // Verificar se há erro de ordem (data menor que a anterior)
                            const prevInst = idx > 0 ? installments[idx - 1] : null;
                            const hasOrderError = prevInst && inst.dueDate < prevInst.dueDate;
                            
                            return (
                              <tr key={idx} className={hasOrderError ? 'bg-error-50' : 'hover:bg-zinc-50'}>
                                <td className="px-4 py-2 text-sm text-japhub-text">
                                  {inst.isDownPayment ? 'Entrada' : `${inst.installmentNumber}ª`}
                                </td>
                                <td className="px-4 py-2 text-sm text-japhub-text">
                                  <div className="flex items-center gap-1">
                                    <span className="text-zinc-500 text-sm">R$</span>
                                    <input
                                      type="number"
                                      step="0.01"
                                      min="0"
                                      value={inst.amount}
                                      onChange={(e) => {
                                        const val = parseFloat(e.target.value);
                                        if (!isNaN(val) && val >= 0) {
                                          handleInstallmentAmountChange(inst.installmentNumber, val);
                                        }
                                      }}
                                      className="w-28 rounded-lg border border-zinc-200 px-2 py-1 text-sm text-japhub-text focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                                    />
                                  </div>
                                </td>
                                <td className="px-4 py-2 text-sm">
                                  <div className="flex items-center gap-2">
                                    <input
                                      type="date"
                                      value={inst.dueDate}
                                      onChange={(e) => handleInstallmentDueDateChange(inst.installmentNumber, e.target.value)}
                                      className={`rounded-lg border px-2 py-1 text-sm ${
                                        hasOrderError 
                                          ? 'border-error-500 bg-error-50 text-error-700 focus:border-error-600' 
                                          : isDateInPast(inst.dueDate) && !isAlreadyPaid
                                            ? 'border-warning-300 bg-warning-50 text-warning-700 focus:border-warning-500'
                                            : 'border-zinc-200 text-japhub-text focus:border-japhub-gray-dark'
                                      } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1`}
                                    />
                                    {hasOrderError && (
                                      <span className="text-sm text-error-600 flex items-center gap-1" title="Data de vencimento fora de ordem">
                                        <AlertCircle className="h-3 w-3" />
                                        Ordem inválida
                                      </span>
                                    )}
                                    {!hasOrderError && isDateInPast(inst.dueDate) && !isAlreadyPaid && (
                                      <span className="text-sm text-warning-600 flex items-center gap-1" title="Data de vencimento já passou">
                                        <AlertCircle className="h-3 w-3" />
                                      </span>
                                    )}
                                  </div>
                                </td>
                                <td className={clsx('px-4 py-2', DesignTokens.typography.bodySmall, '!text-zinc-500')}>
                                  {inst.isDownPayment ? 'Entrada' : 'Parcela'}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                        <tfoot className="bg-zinc-50">
                          <tr>
                            <td colSpan={2} className={clsx('px-4 py-2', DesignTokens.typography.label, '!text-japhub-text')}>
                              Total
                            </td>
                            <td className={clsx('px-4 py-2', DesignTokens.typography.label, '!text-japhub-text')}>
                              {new Intl.NumberFormat('pt-BR', {
                                style: 'currency',
                                currency: 'BRL',
                              }).format(installments.reduce((sum, inst) => sum + inst.amount, 0))}
                            </td>
                            <td></td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                    {/* Verificar se há erro de ordem nas datas */}
                    {(() => {
                      for (let i = 1; i < installments.length; i++) {
                        if (installments[i].dueDate < installments[i - 1].dueDate) {
                          return (
                            <div className="mt-2 flex items-start gap-2 p-3 bg-error-50 border border-error-200 rounded-lg">
                              <AlertCircle className="h-5 w-5 text-error-600 shrink-0 mt-0.5" />
                              <p className="text-sm text-error-700">
                                <strong>Atenção:</strong> As datas de vencimento devem estar em ordem crescente. 
                                Corrija as datas destacadas antes de salvar.
                              </p>
                            </div>
                          );
                        }
                      }
                      return null;
                    })()}
                    {Math.abs(installments.reduce((sum, inst) => sum + inst.amount, 0) - (Number(totalAmount) || 0)) > 0.01 && (
                      <div className="mt-2 flex items-start gap-2 p-3 bg-error-50 border border-error-200 rounded-lg">
                        <AlertCircle className="h-5 w-5 text-error-600 shrink-0 mt-0.5" />
                        <p className="text-sm text-error-700">
                          <strong>Atenção:</strong> A soma das parcelas (R$ {installments.reduce((sum, inst) => sum + inst.amount, 0).toFixed(2)}) 
                          não corresponde ao valor total (R$ {Number(totalAmount).toFixed(2)}). 
                          Ajuste os valores antes de salvar.
                        </p>
                      </div>
                    )}
                    {installmentsError && (
                      <div className="mt-2 flex items-start gap-2 p-3 bg-error-50 border border-error-200 rounded-lg">
                        <AlertCircle className="h-5 w-5 text-error-600 shrink-0 mt-0.5" />
                        <p className="text-sm text-error-700">{installmentsError}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
            )}

            {/* Data de vencimento do boleto para BOLETO à vista */}
            {installmentType === 'single' && selectedPaymentMethod === 'BOLETO' && (
              <label className="flex flex-col gap-1 text-sm">
                <span className="flex items-center gap-2">
                  Data de vencimento do boleto *
                  <Tooltip content="Data de vencimento do boleto" />
                </span>
                <input
                  type="date"
                  className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  {...register('dueDate', { required: true })}
                />
                {watch('dueDate') && isDateInPast(watch('dueDate') as string) && !isAlreadyPaid && (
                  <span className="text-sm text-warning-600 flex items-center gap-1 mt-1">
                    <AlertCircle className="h-3 w-3" />
                    Atenção: A data de vencimento do boleto ou da forma de pagamento já passou.
                  </span>
                )}
              </label>
            )}

            {/* Data limite para à vista (não exibir para cartão, boleto, arquivo bancário, encontro de contas e dinheiro) */}
            {installmentType === 'single' && selectedPaymentMethod && !['CARD', 'BOLETO', 'ARQUIVO_BANCARIO', 'ENCONTRO_DE_CONTAS', 'DINHEIRO', 'DINHEIRO_LOGISTICA'].includes(selectedPaymentMethod) && (
              <label className="flex flex-col gap-1 text-sm">
                <span className="flex items-center gap-2">
                  Data limite *
                  <Tooltip content="Data máxima para realizar este pagamento" />
                </span>
                <input
                  type="date"
                  className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  {...register('dueDate', { required: true })}
                />
                {watch('dueDate') && isDateInPast(watch('dueDate') as string) && !isAlreadyPaid && (
                  <span className="text-sm text-warning-600 flex items-center gap-1 mt-1">
                    <AlertCircle className="h-3 w-3" />
                    Atenção: A data de vencimento do boleto ou da forma de pagamento já passou.
                  </span>
                )}
              </label>
            )}

            {/* Data de pagamento para cartão à vista */}
            {installmentType === 'single' && selectedPaymentMethod === 'CARD' && (
              <label className="flex flex-col gap-1 text-sm">
                <span className="flex items-center gap-2">
                  Data de pagamento *
                  <Tooltip content="Data em que o pagamento será realizado" />
                </span>
                <input
                  type="date"
                  className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  {...register('dueDate', { required: true })}
                />
                {watch('dueDate') && isDateInPast(watch('dueDate') as string) && !isAlreadyPaid && (
                  <span className="text-sm text-warning-600 flex items-center gap-1 mt-1">
                    <AlertCircle className="h-3 w-3" />
                    Atenção: A data de vencimento do boleto ou da forma de pagamento já passou.
                  </span>
                )}
              </label>
            )}

            {/* Data de pagamento para dinheiro */}
            {installmentType === 'single' && selectedPaymentMethod === 'DINHEIRO' && (
              <label className="flex flex-col gap-1 text-sm">
                <span className="flex items-center gap-2">
                  Data de pagamento *
                  <Tooltip content="Data em que o pagamento será realizado" />
                </span>
                <input
                  type="date"
                  className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  {...register('dueDate', { required: true })}
                />
                {watch('dueDate') && isDateInPast(watch('dueDate') as string) && !isAlreadyPaid && (
                  <span className="text-sm text-warning-600 flex items-center gap-1 mt-1">
                    <AlertCircle className="h-3 w-3" />
                    Atenção: A data de vencimento do boleto ou da forma de pagamento já passou.
                  </span>
                )}
              </label>
            )}

            {/* Data de pagamento para dinheiro logística */}
            {installmentType === 'single' && selectedPaymentMethod === 'DINHEIRO_LOGISTICA' && (
              <label className="flex flex-col gap-1 text-sm">
                <span className="flex items-center gap-2">
                  Data de pagamento *
                  <Tooltip content="Data em que o pagamento será realizado" />
                </span>
                <input
                  type="date"
                  className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  {...register('dueDate', { required: true })}
                />
                {watch('dueDate') && isDateInPast(watch('dueDate') as string) && !isAlreadyPaid && (
                  <span className="text-sm text-warning-600 flex items-center gap-1 mt-1">
                    <AlertCircle className="h-3 w-3" />
                    Atenção: A data de vencimento do boleto ou da forma de pagamento já passou.
                  </span>
                )}
              </label>
            )}

            <FileUpload
              onFilesUploaded={handleFilesUploaded}
              maxFiles={150}
              maxSizeMB={10}
              label="Anexar documentos (NF, contratos, comprovantes)"
            />
          </div>
        </form>
      </OverlayModal>

      <PaymentRequestDetailsModal
        request={selectedRequestForDetails}
        isOpen={!!selectedRequestForDetails}
        onClose={() => setSelectedRequestForDetails(null)}
      />

      <PaymentRequestHistoryModal
        request={selectedRequestForHistory}
        isOpen={!!selectedRequestForHistory}
        onClose={() => setSelectedRequestForHistory(null)}
      />

      <CancelRequestModal
        request={selectedRequestForCancel}
        isOpen={!!selectedRequestForCancel}
        onClose={() => setSelectedRequestForCancel(null)}
        onCanceled={() => {
          fetchRequests();
          setSelectedRequestForCancel(null);
        }}
      />

      <EditRequestModal
        request={selectedRequestForEdit}
        isOpen={!!selectedRequestForEdit}
        onClose={() => setSelectedRequestForEdit(null)}
        onUpdated={() => {
          fetchRequests();
          setSelectedRequestForEdit(null);
        }}
      />

      <ReportGenerator
        data={requests}
        isOpen={showReportGenerator}
        onClose={() => setShowReportGenerator(false)}
        fetchAllData={fetchAllDataForReport}
      />
    </>
  );
};

