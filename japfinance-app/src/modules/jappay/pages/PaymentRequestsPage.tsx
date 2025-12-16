import { useCallback, useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { PlusCircle, Filter, Table2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { japFinanceApi, costCentersApi, filesApi } from '../../../services/japFinanceApi';
import { Autocomplete } from '../../../components/ui/Autocomplete';
import { PaymentInstallment } from '../../../services/types';
import { useModulePermissions } from '../../../contexts/ModulePermissionContext';
import { FileUpload, UploadedFile } from '../../../components/ui/FileUpload';
import { CurrencyInput } from '../../../components/ui/CurrencyInput';
import {
  CreatePaymentRequestPayload,
  ListPaymentRequestsQuery,
  PaymentRequest,
  PaymentRequestStatus,
  PaymentRequestType,
} from '../../../services/types';
import { Button } from '../../../components/ui/Button';
import { PaymentRequestCard } from '../../../components/requests/PaymentRequestCard';
import { PaymentRequestDetailsModal } from '../../../components/requests/PaymentRequestDetailsModal';
import { CancelRequestModal } from '../../../components/requests/CancelRequestModal';
import { EditRequestModal } from '../../../components/requests/EditRequestModal';
import { OverlayModal } from '../../../components/ui/OverlayModal';
import { EmptyState } from '../../../components/ui/EmptyState';
import { SearchBar } from '../../../components/ui/SearchBar';
import { FilterTab, FilterTabs } from '../../../components/ui/FilterTabs';
import { AdvancedFilters } from '../../../components/filters/AdvancedFilters';

// Interface para centro de custo
interface CostCenter {
  id: string;
  code: string;
  description: string | null;
  budgetTotal: number;
  balances?: Array<{
    budgetYear: number;
    budgetTotal: number;
    budgetCommitted: number;
    budgetSpent: number;
    budgetAvailable: number;
  }>;
}

type StatusFilterKey = 'all' | 'pending' | 'scheduled' | 'paid' | 'rejected';
type TypeFilterKey = 'all' | PaymentRequestType;

const STATUS_FILTERS: Record<StatusFilterKey, { label: string; statuses?: PaymentRequestStatus[] }> = {
  all: { label: 'Todas' },
  pending: {
    label: 'Pendentes',
    statuses: ['SUBMITTED', 'BUDGET_APPROVED', 'BUDGET_WARNING', 'COMPLIANCE_PENDING', 'AWAITING_SCHEDULING'],
  },
  scheduled: {
    label: 'Programadas',
    statuses: ['SCHEDULED'],
  },
  paid: {
    label: 'Pagas',
    statuses: ['PAID', 'CLOSED'],
  },
  rejected: {
    label: 'Reprovadas ou canceladas',
    statuses: ['BUDGET_REJECTED', 'COMPLIANCE_REJECTED', 'CANCELED'],
  },
};

const STATUS_TABS: FilterTab[] = [
  { id: 'all', label: 'Todas' },
  { id: 'pending', label: 'Pendentes', variant: 'info' },
  { id: 'scheduled', label: 'Programadas', variant: 'warning' },
  { id: 'paid', label: 'Pagas', variant: 'success' },
  { id: 'rejected', label: 'Reprovadas', variant: 'danger' },
];

const TYPE_TABS: FilterTab[] = [
  { id: 'all', label: 'Todos' },
  { id: 'INTERNAL', label: 'Internos' },
  { id: 'SUPPLIER', label: 'Fornecedores' },
  { id: 'BILLS', label: 'Contas' },
];

export const PaymentRequestsPage = () => {
  const navigate = useNavigate();
  const { canCreateRequests, canViewAllRequests, canApprove, canExecutePayments } = useModulePermissions();
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilterKey>('pending');
  const [typeFilter, setTypeFilter] = useState<TypeFilterKey>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [costCenters, setCostCenters] = useState<CostCenter[]>([]);
  const [isLoadingCostCenters, setIsLoadingCostCenters] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [departments, setDepartments] = useState<Array<{ id: string; name: string }>>([]);
  const [expenseItems, setExpenseItems] = useState<Array<{ id: string; item: string; code: string; category: string; company: string }>>([]);
  const [expenseUnits, setExpenseUnits] = useState<Array<{ id: string; name: string; code?: string }>>([]);
  const [isLoadingExpenseItems, setIsLoadingExpenseItems] = useState(false);
  const [selectedExpenseItem, setSelectedExpenseItem] = useState<any>(null);
  const [installmentType, setInstallmentType] = useState<'single' | 'installments' | 'down_payment_installments'>('single');
  const [installments, setInstallments] = useState<PaymentInstallment[]>([]);
  const [downPaymentAmount, setDownPaymentAmount] = useState<number>(0);
  const [installmentsCount, setInstallmentsCount] = useState<number>(1);
  const [firstInstallmentDate, setFirstInstallmentDate] = useState<string>('');
  const [selectedRequestForDetails, setSelectedRequestForDetails] = useState<PaymentRequest | null>(null);
  const [selectedRequestForCancel, setSelectedRequestForCancel] = useState<PaymentRequest | null>(null);
  const [selectedRequestForEdit, setSelectedRequestForEdit] = useState<PaymentRequest | null>(null);
  const [advancedFilters, setAdvancedFilters] = useState<Partial<ListPaymentRequestsQuery>>({});
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    getValues,
    setValue,
    formState: { isSubmitting },
  } = useForm<CreatePaymentRequestPayload>({
    defaultValues: {
      requestType: 'INTERNAL',
      expenseType: '',
      costCenter: '',
      amount: 0,
      dueDate: new Date().toISOString().substring(0, 10),
      budgetRequired: true,
      paymentMethod: undefined,
      isUnaccountedExpense: false,
      installments: [],
    },
  });

  const selectedDepartmentId = watch('departmentId');
  const selectedRequestType = watch('requestType');
  const selectedCostCenter = watch('costCenter');
  const totalAmount = watch('amount');
  const isUnaccountedExpense = watch('isUnaccountedExpense');
  const selectedPaymentMethod = watch('paymentMethod');

  // Função para aplicar máscara de CNPJ
  const applyCnpjMask = (value: string): string => {
    // Remove tudo que não é dígito
    const digits = value.replace(/\D/g, '');
    
    // Limita a 14 dígitos
    const limitedDigits = digits.slice(0, 14);
    
    // Aplica a máscara: 00.000.000/0000-00
    if (limitedDigits.length <= 2) {
      return limitedDigits;
    } else if (limitedDigits.length <= 5) {
      return `${limitedDigits.slice(0, 2)}.${limitedDigits.slice(2)}`;
    } else if (limitedDigits.length <= 8) {
      return `${limitedDigits.slice(0, 2)}.${limitedDigits.slice(2, 5)}.${limitedDigits.slice(5)}`;
    } else if (limitedDigits.length <= 12) {
      return `${limitedDigits.slice(0, 2)}.${limitedDigits.slice(2, 5)}.${limitedDigits.slice(5, 8)}/${limitedDigits.slice(8)}`;
    } else {
      return `${limitedDigits.slice(0, 2)}.${limitedDigits.slice(2, 5)}.${limitedDigits.slice(5, 8)}/${limitedDigits.slice(8, 12)}-${limitedDigits.slice(12, 14)}`;
    }
  };

  // Buscar centros de custo
  const fetchCostCenters = useCallback(async (departmentId?: string) => {
    if (!departmentId) {
      setCostCenters([]);
      setIsLoadingCostCenters(false);
      return;
    }

    try {
      setIsLoadingCostCenters(true);
      const data = await costCentersApi.listCostCenters(departmentId);
      setCostCenters(data);
    } catch (error) {
      console.error('Erro ao carregar centros de custo:', error);
      toast.error('Não foi possível carregar os centros de custo.');
    } finally {
      setIsLoadingCostCenters(false);
    }
  }, []);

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

    setValue('costCenter', '');
    setExpenseItems([]);
    setSelectedExpenseItem(null);
    fetchCostCenters(selectedDepartmentId);
  }, [selectedDepartmentId, fetchCostCenters, setValue]);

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
        setDepartments(activeDepartments);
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
    if (!selectedCostCenter) {
      setExpenseItems([]);
      return;
    }

    try {
      setIsLoadingExpenseItems(true);
      const costCenter = costCenters.find((cc) => cc.code === selectedCostCenter);
      if (!costCenter) {
        setExpenseItems([]);
        return;
      }

      const data = await costCentersApi.listExpenseItems({
        costCenterId: costCenter.id,
        search,
        limit: 20,
      });
      setExpenseItems(data);
    } catch (error) {
      console.error('Erro ao carregar itens:', error);
    } finally {
      setIsLoadingExpenseItems(false);
    }
  }, [selectedCostCenter, costCenters]);

  // Carregar itens quando centro de custo mudar
  useEffect(() => {
    if (selectedCostCenter) {
      fetchExpenseItems();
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

  // Zerar e forçar à vista quando a forma de pagamento não for cartão
  useEffect(() => {
    if (selectedPaymentMethod !== 'CARD') {
      setInstallmentType('single');
      setInstallments([]);
      setInstallmentsCount(1);
      setDownPaymentAmount(0);
      setFirstInstallmentDate('');
    }
  }, [selectedPaymentMethod]);

  const fetchRequests = useCallback(async () => {
    try {
      setIsLoading(true);
      const filters = STATUS_FILTERS[statusFilter].statuses;
      const type =
        typeFilter === 'all'
          ? undefined
          : typeFilter;

      const response = await japFinanceApi.listRequests({
        page: 1,
        limit: 20,
        status: filters,
        requestType: type,
        search: searchTerm || undefined,
        ...advancedFilters,
      });

      setRequests(response.data);
    } catch (error) {
      console.error(error);
      toast.error('Não foi possível carregar as solicitações.');
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, typeFilter, searchTerm, advancedFilters]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  // Função para gerar parcelas
  const generateInstallments = useCallback(() => {
    const amount = Number(totalAmount) || 0;
    if (amount <= 0) {
      setInstallments([]);
      return;
    }

    const currentDueDate = watch('dueDate') || new Date().toISOString().substring(0, 10);

    if (installmentType === 'single') {
      // A vista - uma única parcela
      setInstallments([{
        installmentNumber: 1,
        amount: amount,
        dueDate: currentDueDate,
        isDownPayment: false,
      }]);
    } else if (installmentType === 'installments') {
      // Parcelado - parcelas iguais
      if (installmentsCount <= 0 || !firstInstallmentDate) {
        setInstallments([]);
        return;
      }
      const installmentAmount = amount / installmentsCount;
      const installments: PaymentInstallment[] = [];
      const startDate = new Date(firstInstallmentDate);
      
      for (let i = 0; i < installmentsCount; i++) {
        const dueDate = new Date(startDate);
        dueDate.setMonth(dueDate.getMonth() + i);
        installments.push({
          installmentNumber: i + 1,
          amount: i === installmentsCount - 1 ? amount - (installmentAmount * (installmentsCount - 1)) : installmentAmount, // Ajustar última parcela para garantir soma exata
          dueDate: dueDate.toISOString().substring(0, 10),
          isDownPayment: false,
        });
      }
      setInstallments(installments);
    } else if (installmentType === 'down_payment_installments') {
      // Entrada + parcelas
      if (installmentsCount <= 0 || downPaymentAmount <= 0 || !firstInstallmentDate) {
        setInstallments([]);
        return;
      }
      const remainingAmount = amount - downPaymentAmount;
      if (remainingAmount <= 0) {
        setInstallments([]);
        return;
      }
      const installmentAmount = remainingAmount / installmentsCount;
      const installments: PaymentInstallment[] = [];
      
      // Entrada
      installments.push({
        installmentNumber: 1,
        amount: downPaymentAmount,
        dueDate: firstInstallmentDate,
        isDownPayment: true,
      });

      // Parcelas
      const startDate = new Date(firstInstallmentDate);
      for (let i = 1; i <= installmentsCount; i++) {
        const dueDate = new Date(startDate);
        dueDate.setMonth(dueDate.getMonth() + i);
        installments.push({
          installmentNumber: i + 1,
          amount: i === installmentsCount ? remainingAmount - (installmentAmount * (installmentsCount - 1)) : installmentAmount, // Ajustar última parcela
          dueDate: dueDate.toISOString().substring(0, 10),
          isDownPayment: false,
        });
      }
      setInstallments(installments);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [installmentType, totalAmount, installmentsCount, downPaymentAmount, firstInstallmentDate]);

  // Gerar parcelas quando parâmetros mudarem
  useEffect(() => {
    if (installmentType === 'single') {
      generateInstallments();
    } else if (installmentType === 'installments' && installmentsCount > 0 && firstInstallmentDate) {
      generateInstallments();
    } else if (installmentType === 'down_payment_installments' && installmentsCount > 0 && downPaymentAmount > 0 && firstInstallmentDate) {
      generateInstallments();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [installmentType, installmentsCount, downPaymentAmount, firstInstallmentDate, totalAmount]); // generateInstallments removido das dependências para evitar loop

  const onCreateRequest = handleSubmit(async (payload) => {
    try {
      if (installmentType !== 'single' && installments.length === 0) {
        toast.error('Preencha as parcelas antes de enviar ou selecione pagamento à vista.');
        return;
      }
      // Preparar parcelas
      let finalInstallments: PaymentInstallment[] = [];
      if (installmentType === 'single') {
        // A vista - uma parcela única
        finalInstallments = [{
          installmentNumber: 1,
          amount: Number(totalAmount),
          dueDate: payload.dueDate,
          isDownPayment: false,
        }];
      } else {
        // Usar parcelas geradas
        finalInstallments = installments;
      }

      const prepared: CreatePaymentRequestPayload = {
        ...payload,
        amount: Number(payload.amount),
        dueDate: new Date(payload.dueDate).toISOString(),
        supplierCnpj:
          payload.supplierCnpj?.replace(/[^\d]/g, '') ?? undefined,
        documentNumber: payload.documentNumber?.trim() || undefined,
        attachmentIds: uploadedFiles.map((f) => f.id),
        budgetRequired: true, // Sempre requer validação orçamentária
        // Novos campos
        departmentId: payload.departmentId,
        item: payload.item,
        itemId: payload.itemId,
        itemCode: payload.itemCode,
        itemCategory: payload.itemCategory,
        itemCompany: payload.itemCompany,
        expenseUnitId: payload.expenseUnitId,
        paymentMethod: payload.paymentMethod,
        isUnaccountedExpense: payload.isUnaccountedExpense || false,
        installments: finalInstallments,
      };

      await japFinanceApi.createRequest(prepared);
      toast.success('Solicitação criada com sucesso!');
      setShowCreateModal(false);
      reset();
      setUploadedFiles([]);
      setSelectedExpenseItem(null);
      setInstallmentType('single');
      setInstallments([]);
      setDownPaymentAmount(0);
      setInstallmentsCount(1);
      setFirstInstallmentDate('');
      fetchRequests();
    } catch (error: any) {
      console.error('Erro ao criar solicitação:', error);
      
      const errorData = error?.response?.data;
      
      // Se houver erros de validação detalhados (do Zod)
      if (errorData?.errors && Array.isArray(errorData.errors) && errorData.errors.length > 0) {
        // Mostrar todos os erros de validação
        errorData.errors.forEach((err: any, index: number) => {
          const fieldName = err.path ? err.path.split('.').pop() : 'Campo';
          const message = err.message || 'Erro de validação';
          
          // Mostrar primeiro erro imediatamente, outros após um delay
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
        toast.error(errorData.message, {
          duration: 6000
        });
      }
      // Erro genérico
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
    if (statusFilter === 'pending') {
      return 'Nenhuma solicitação aguardando aprovação. Excelente sinal!';
    }
    if (statusFilter === 'paid') {
      return 'Nenhum pagamento recente encontrado para o filtro selecionado.';
    }
    if (statusFilter === 'rejected') {
      return 'Nenhuma reprovação no período. Continue assim!';
    }
    return 'Nenhum resultado para o filtro atual. Ajuste os filtros ou cadastre uma nova solicitação.';
  }, [statusFilter, isLoading]);

  return (
    <div className="space-y-8">
      <section className="space-y-4 rounded-3xl border border-neutral-200 bg-white/85 p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <FilterTabs
            tabs={STATUS_TABS}
            activeTab={statusFilter}
            onChange={(tabId) => setStatusFilter(tabId as StatusFilterKey)}
            className="w-full md:w-auto"
          />
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-2 rounded-xl border border-neutral-200 bg-white px-3 py-1.5 shadow-sm">
              <Filter className="h-4 w-4 text-japhub-gray-medium" />
              <FilterTabs
                tabs={TYPE_TABS}
                activeTab={typeFilter}
                onChange={(tabId) => setTypeFilter(tabId as TypeFilterKey)}
                stretch={false}
                className="border-none bg-transparent p-0 shadow-none"
              />
            </div>
            <SearchBar
              value={searchTerm}
              onChange={setSearchTerm}
              placeholder="Buscar por centro de custo, fornecedor ou documento..."
              className="w-full min-w-[260px]"
            />
            <Button
              variant="secondary"
              size="md"
              onClick={() => navigate('/jappay/requests/table')}
              aria-label="Ver solicitações em formato de tabela"
            >
              <Table2 className="h-4 w-4" />
              <span className="ml-2 hidden sm:inline">Ver em Tabela</span>
            </Button>
            <Button
              variant="secondary"
              size="md"
              onClick={() => setShowAdvancedFilters(true)}
            >
              <Filter className="mr-2 h-4 w-4" />
              Filtros Avançados
            </Button>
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
            {canCreateRequests() && (
              <Button onClick={() => setShowCreateModal(true)}>
                <PlusCircle className="h-4 w-4" />
                Nova solicitação
              </Button>
            )}
          </div>
        </div>
      </section>

      {!canViewAllRequests() && !canApprove() && !canExecutePayments() && (
        <div className="rounded-2xl border border-info-200 bg-info-50 p-4">
          <p className="text-sm text-info-800">
            <strong>Mostrando apenas suas solicitações.</strong> Você só tem acesso às solicitações que você criou.
          </p>
        </div>
      )}

      {requests.length === 0 ? (
        <EmptyState
          title={isLoading ? 'Carregando solicitações...' : 'Nenhum resultado para o filtro atual'}
          description={emptyDescription}
          action={
            !isLoading &&
            canCreateRequests() && (
              <Button onClick={() => setShowCreateModal(true)}>
                <PlusCircle className="h-4 w-4" />
                Registrar solicitação
              </Button>
            )
          }
        />
      ) : (
        <div className="grid gap-6">
          {requests.map((request) => (
            <PaymentRequestCard
              key={request.id}
              request={request}
              onOpenDetails={() => setSelectedRequestForDetails(request)}
              onCancel={() => setSelectedRequestForCancel(request)}
              onEdit={() => setSelectedRequestForEdit(request)}
              hidePrimaryAction={true}
            />
          ))}
        </div>
      )}

      <OverlayModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Nova solicitação de pagamento"
        description="Preencha os dados obrigatórios para iniciar o fluxo de aprovação."
        footer={
          <>
            <Button variant="ghost" onClick={() => setShowCreateModal(false)}>
              Cancelar
            </Button>
            <Button onClick={onCreateRequest} isLoading={isSubmitting}>
              Salvar solicitação
            </Button>
          </>
        }
        size="lg"
      >
        <form className="grid gap-4">
          <div className="grid gap-3 md:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm">
              Departamento *
              <select
                className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200 disabled:bg-neutral-50 disabled:text-neutral-400"
                {...register('departmentId', { required: true })}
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
                <span className="text-xs text-warning-600">
                  Cadastre departamentos no sistema administrativo primeiro
                </span>
              )}
            </label>

            <label className="flex flex-col gap-1 text-sm">
              Tipo de pagamento *
              <select
                className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                {...register('requestType')}
                onChange={(event) => {
                  const newType = event.target.value as PaymentRequestType;
                  const current = getValues();
                  reset({
                    ...current,
                    requestType: newType,
                    supplierName: newType === 'INTERNAL' ? undefined : current.supplierName,
                    supplierCnpj: newType === 'INTERNAL' ? undefined : current.supplierCnpj,
                    budgetRequired: true, // Sempre requer validação orçamentária
                  });
                }}
              >
                <option value="INTERNAL">Pagamento interno</option>
                <option value="SUPPLIER">Fornecedor</option>
                <option value="BILLS">Contas</option>
              </select>
            </label>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm">
              Centro de custo *
              {!selectedDepartmentId ? (
                <div className="rounded-xl border border-info-200 bg-info-50 px-3 py-2 text-sm text-info-700">
                  Selecione um departamento para listar os centros de custo.
                </div>
              ) : isLoadingCostCenters ? (
                <div className="rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm text-japhub-gray-medium">
                  Carregando centros de custo...
                </div>
              ) : costCenters.length === 0 ? (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
                  Nenhum centro de custo disponível para este departamento. Cadastre centros de custo no sistema
                  administrativo.
                </div>
              ) : (
                <select
                  className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                  {...register('costCenter', { required: true })}
                >
                  <option value="">Selecione um centro de custo</option>
                  {costCenters.map((cc) => {
                    const balance = cc.balances?.[0];
                    const available = balance?.budgetAvailable ?? 0;
                    const formattedAvailable = available.toLocaleString('pt-BR', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    });
                    return (
                      <option key={cc.id} value={cc.code}>
                        {cc.code} - {cc.description || 'Sem descrição'} (Disponível: R$ {formattedAvailable})
                      </option>
                    );
                  })}
                </select>
              )}
            </label>

            <label className="flex flex-col gap-1 text-sm">
              Unidade da despesa *
              <select
                className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                {...register('expenseUnitId', { required: true })}
              >
                <option value="">Selecione uma unidade</option>
                {expenseUnits.map((unit) => (
                  <option key={unit.id} value={unit.id}>
                    {unit.name} {unit.code && `(${unit.code})`}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Item com autocomplete */}
          <div className="grid gap-3 md:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm">
              Item *
              <Autocomplete
                options={expenseItems.map((item) => ({
                  ...item,
                  id: item.id,
                  label: `${item.code} - ${item.item} (${item.category})`,
                  value: item.item,
                }))}
                value={watch('item') || ''}
                onChange={(value) => {
                  setValue('item', value);
                  // Buscar item quando texto mudar
                  if (value) {
                    fetchExpenseItems(value);
                  }
                }}
                onSelect={(option) => {
                  if (option) {
                    setSelectedExpenseItem(option);
                    setValue('item', option.item);
                    setValue('itemId', option.id);
                    setValue('itemCode', option.code);
                    setValue('itemCategory', option.category);
                    setValue('itemCompany', option.company);
                  } else {
                    setSelectedExpenseItem(null);
                    setValue('itemId', undefined);
                    setValue('itemCode', undefined);
                    setValue('itemCategory', undefined);
                    setValue('itemCompany', undefined);
                  }
                }}
                placeholder="Digite para buscar ou escreva livremente"
                loading={isLoadingExpenseItems}
                displayValue={(option) => option.item}
              />
            </label>

          </div>

          {/* Campos auto-preenchidos */}
          {(watch('itemCode') || watch('itemCategory') || watch('itemCompany')) && (
            <div className="grid gap-3 md:grid-cols-3">
              <label className="flex flex-col gap-1 text-sm">
                Código
                <input
                  type="text"
                  readOnly
                  value={watch('itemCode') || ''}
                  className="rounded-xl border border-neutral-200 bg-gray-50 px-3 py-2 text-sm text-japhub-black shadow-sm cursor-not-allowed"
                  placeholder="Preenchido automaticamente"
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Categoria
                <input
                  type="text"
                  readOnly
                  value={watch('itemCategory') || ''}
                  className="rounded-xl border border-neutral-200 bg-gray-50 px-3 py-2 text-sm text-japhub-black shadow-sm cursor-not-allowed"
                  placeholder="Preenchido automaticamente"
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Empresa
                <input
                  type="text"
                  readOnly
                  value={watch('itemCompany') || ''}
                  className="rounded-xl border border-neutral-200 bg-gray-50 px-3 py-2 text-sm text-japhub-black shadow-sm cursor-not-allowed"
                  placeholder="Preenchido automaticamente"
                />
              </label>
            </div>
          )}

          <label className="flex flex-col gap-1 text-sm">
            Tipo de despesa *
            <input
              type="text"
              className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
              placeholder="Descrição resumida da despesa"
              {...register('expenseType', { required: true })}
            />
          </label>

          {/* Fornecedor */}
              <label className="flex flex-col gap-1 text-sm">
            Fornecedor *
                <input
                  type="text"
                  className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
              placeholder="Razão social do fornecedor"
              {...register('supplierName', { required: true })}
                />
              </label>

          {(selectedRequestType === 'SUPPLIER' || selectedRequestType === 'BILLS') && (
            <div className="grid gap-3 md:grid-cols-2">
              <label className="flex flex-col gap-1 text-sm">
                CNPJ *
                <input
                  type="text"
                  className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                  placeholder="00.000.000/0000-00"
                  maxLength={18}
                  {...register('supplierCnpj', { 
                    required: selectedRequestType === 'SUPPLIER' || selectedRequestType === 'BILLS',
                    onChange: (e) => {
                      const maskedValue = applyCnpjMask(e.target.value);
                      e.target.value = maskedValue;
                      setValue('supplierCnpj', maskedValue);
                    }
                  })}
                />
              </label>

              <label className="flex flex-col gap-1 text-sm">
                Número do documento {!isUnaccountedExpense && '*'}
                <input
                  type="text"
                  className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                  placeholder="NF, contrato, recibo..."
                  {...register('documentNumber', { 
                    required: !isUnaccountedExpense && (selectedRequestType === 'SUPPLIER' || selectedRequestType === 'BILLS')
                  })}
                  disabled={isUnaccountedExpense}
                />
                {isUnaccountedExpense && (
                  <p className="text-xs text-gray-500 mt-1">Não obrigatório para despesa não contabilizada</p>
                )}
              </label>
            </div>
          )}

          {/* Despesa não contabilizada */}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="isUnaccountedExpense"
              {...register('isUnaccountedExpense')}
              className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
            />
            <label htmlFor="isUnaccountedExpense" className="text-sm text-gray-900">
              Despesa não contabilizada
            </label>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm">
              Valor (R$) *
              <CurrencyInput
                value={watch('amount')}
                onChange={(value) => {
                  const current = getValues();
                  reset({
                    ...current,
                    amount: value ?? 0,
                  });
                  generateInstallments();
                }}
                className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                placeholder="0,00"
                required
                min={0}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Forma de pagamento *
              <select
                className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                {...register('paymentMethod', { required: true })}
              >
                <option value="">Selecione a forma de pagamento</option>
                <option value="PIX">PIX</option>
                <option value="BOLETO">BOLETO</option>
                <option value="CARD">CARTÃO</option>
                <option value="TED">TED</option>
              </select>
            </label>
          </div>

          <label className="flex flex-col gap-1 text-sm">
            Descrição detalhada *
            <textarea
              rows={4}
              className="rounded-2xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
              placeholder="Detalhe itens, contratos associados ou observações importantes para o fluxo."
              {...register('description', { required: true })}
            />
          </label>

          {/* Seção de Parcelas */}
          <div className="border-t border-gray-200 pt-4">
            <h3 className="text-sm font-medium text-gray-900 mb-4">Forma de Pagamento e Parcelas</h3>
            
            {selectedPaymentMethod === 'CARD' ? (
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
                      className="h-4 w-4 text-primary-600 focus:ring-primary-500"
                    />
                    <span className="text-sm text-gray-900">À vista</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="installmentType"
                      value="installments"
                      checked={installmentType === 'installments'}
                      onChange={(e) => setInstallmentType(e.target.value as any)}
                      className="h-4 w-4 text-primary-600 focus:ring-primary-500"
                    />
                    <span className="text-sm text-gray-900">Parcelado</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="installmentType"
                      value="down_payment_installments"
                      checked={installmentType === 'down_payment_installments'}
                      onChange={(e) => setInstallmentType(e.target.value as any)}
                      className="h-4 w-4 text-primary-600 focus:ring-primary-500"
                    />
                    <span className="text-sm text-gray-900">Entrada + Parcela(s)</span>
                  </label>
                </div>

                {/* Campos para parcelado */}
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
                        className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-sm">
                      Data da primeira parcela *
                      <input
                        type="date"
                        value={firstInstallmentDate}
                        required
                        onChange={(e) => setFirstInstallmentDate(e.target.value)}
                        min={new Date().toISOString().substring(0, 10)}
                        className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                      />
                    </label>
                  </div>
                )}

                {/* Campos para entrada + parcelas */}
                {installmentType === 'down_payment_installments' && (
                  <div className="grid gap-3 md:grid-cols-3">
                    <label className="flex flex-col gap-1 text-sm">
                      Valor da entrada *
                      <CurrencyInput
                        value={downPaymentAmount}
                        onChange={(value) => {
                          setDownPaymentAmount(value || 0);
                        }}
                        className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                        placeholder="0,00"
                        min={0}
                        required
                      />
                    </label>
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
                        className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-sm">
                      Data da entrada *
                      <input
                        type="date"
                        value={firstInstallmentDate}
                        required
                        onChange={(e) => setFirstInstallmentDate(e.target.value)}
                        min={new Date().toISOString().substring(0, 10)}
                        className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                      />
                    </label>
                  </div>
                )}

                {/* Tabela de parcelas */}
                {installments.length > 0 && (
                  <div className="mt-4">
                    <h4 className="text-sm font-medium text-gray-900 mb-2">Resumo das Parcelas</h4>
                    <div className="overflow-x-auto border border-gray-200 rounded-lg">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                              Parcela
                            </th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                              Valor
                            </th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                              Vencimento
                            </th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                              Tipo
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {installments.map((inst, idx) => (
                            <tr key={idx} className="hover:bg-gray-50">
                              <td className="px-4 py-2 text-sm text-gray-900">
                                {inst.isDownPayment ? 'Entrada' : `${inst.installmentNumber}ª`}
                              </td>
                              <td className="px-4 py-2 text-sm text-gray-900">
                                {new Intl.NumberFormat('pt-BR', {
                                  style: 'currency',
                                  currency: 'BRL',
                                }).format(inst.amount)}
                              </td>
                              <td className="px-4 py-2 text-sm text-gray-900">
                                {new Date(inst.dueDate).toLocaleDateString('pt-BR')}
                              </td>
                              <td className="px-4 py-2 text-sm text-gray-500">
                                {inst.isDownPayment ? 'Entrada' : 'Parcela'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot className="bg-gray-50">
                          <tr>
                            <td colSpan={2} className="px-4 py-2 text-sm font-medium text-gray-900">
                              Total
                            </td>
                            <td className="px-4 py-2 text-sm font-medium text-gray-900">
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
                    {Math.abs(installments.reduce((sum, inst) => sum + inst.amount, 0) - (Number(totalAmount) || 0)) > 0.01 && (
                      <p className="mt-2 text-xs text-red-600">
                        Atenção: A soma das parcelas não corresponde ao valor total. Ajuste os valores.
                      </p>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-sm text-gray-700">
                Para PIX, boleto ou TED o pagamento é à vista.
              </div>
            )}
          </div>

          {/* Data limite para à vista */}
          {installmentType === 'single' && (
            <label className="flex flex-col gap-1 text-sm">
              Data limite *
              <input
                type="date"
                className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                {...register('dueDate', { required: true })}
              />
            </label>
          )}

          <FileUpload
            onFilesUploaded={handleFilesUploaded}
            maxFiles={5}
            maxSizeMB={10}
            label="Anexar documentos (NF, contratos, comprovantes)"
          />
        </form>
      </OverlayModal>

      <PaymentRequestDetailsModal
        request={selectedRequestForDetails}
        isOpen={!!selectedRequestForDetails}
        onClose={() => setSelectedRequestForDetails(null)}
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
    </div>
  );
};

