import { useCallback, useEffect, useMemo, useState, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { PlusCircle, Filter, FileText } from 'lucide-react';
import toast from 'react-hot-toast';
import { japFinanceApi } from '../services/japFinanceApi';
import {
  CreatePaymentRequestPayload,
  PaymentRequest,
  PaymentRequestStatus,
  PaymentRequestType,
} from '../services/types';
import { Button } from '../components/ui/Button';
import { PaymentRequestCard } from '../components/requests/PaymentRequestCard';
import { OverlayModal } from '../components/ui/OverlayModal';
import { EmptyState } from '../components/ui/EmptyState';
import { SearchBar } from '../components/ui/SearchBar';
import { FilterTab, FilterTabs } from '../components/ui/FilterTabs';
import { CardPagination } from '../components/ui/CardPagination';
import { REQUEST_LIMITS } from '../utils/constants';
import { isRequestRejected, isRequestPending, isRequestCompleted } from '../utils/status';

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
];

export const PaymentRequestsPage = () => {
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [allRequestsForSorting, setAllRequestsForSorting] = useState<PaymentRequest[]>([]); // Todas as solicitações quando filtro = "Todas"
  const [statusFilter, setStatusFilter] = useState<StatusFilterKey>('all');
  const [typeFilter, setTypeFilter] = useState<TypeFilterKey>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [showCreateModal, setShowCreateModal] = useState(false);
  
  // Ref para cancelar requisições pendentes
  const abortControllerRef = useRef<AbortController | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    getValues,
    formState: { isSubmitting },
  } = useForm<CreatePaymentRequestPayload>({
    defaultValues: {
      requestType: 'INTERNAL',
      expenseType: '',
      costCenter: '',
      amount: 0,
      dueDate: new Date().toISOString().substring(0, 10),
      budgetRequired: true,
    },
  });

  const selectedRequestType = watch('requestType');
  const [hasSupplier, setHasSupplier] = useState(false);

  // Debounce do searchTerm para evitar requisições excessivas
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, REQUEST_LIMITS.SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  const fetchRequests = useCallback(async (page: number = 1) => {
    // Cancelar requisição anterior
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // Criar novo AbortController
    abortControllerRef.current = new AbortController();

    try {
      setIsLoading(true);

      const filters = STATUS_FILTERS[statusFilter].statuses;
      const type = typeFilter === 'all' ? undefined : typeFilter;

      // Quando o filtro for "Todas", carregar todas as solicitações de uma vez para ordenação global
      if (statusFilter === 'all') {
        // Carregar todas as páginas (backend tem limite máximo de 100 por página)
        const allRequests: PaymentRequest[] = [];
        let currentPageNum = 1;
        let hasMore = true;
        const maxLimit = 100; // Limite máximo do backend

        while (hasMore && !abortControllerRef.current.signal.aborted) {
          const response = await japFinanceApi.listRequests(
            {
              page: currentPageNum,
              limit: maxLimit,
              status: filters,
              requestType: type,
              search: debouncedSearchTerm || undefined,
            },
            abortControllerRef.current.signal
          );

          if (abortControllerRef.current.signal.aborted) {
            break;
          }

          allRequests.push(...response.data);
          const totalPages = Math.ceil((response.pagination?.total || 0) / maxLimit);
          hasMore = currentPageNum < totalPages && response.data.length === maxLimit;
          currentPageNum++;

          // Limitar a 1000 itens no total para evitar sobrecarga
          if (allRequests.length >= 1000) {
            hasMore = false;
          }
        }

        if (!abortControllerRef.current.signal.aborted) {
          setAllRequestsForSorting(allRequests);
          setTotal(allRequests.length);
          setCurrentPage(1); // Resetar para página 1 quando carregar todas
        }
      } else {
        // Para filtros específicos, usar paginação normal do backend
        const response = await japFinanceApi.listRequests(
          {
            page,
            limit: REQUEST_LIMITS.LIST_PAGE_SIZE,
            status: filters,
            requestType: type,
            search: debouncedSearchTerm || undefined,
          },
          abortControllerRef.current.signal
        );

        if (!abortControllerRef.current.signal.aborted) {
          setRequests(response.data);
          setAllRequestsForSorting([]); // Limpar quando não for "Todas"
          setTotal(response.pagination?.total || 0);
          setCurrentPage(page);
        }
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
  }, [statusFilter, typeFilter, debouncedSearchTerm]);

  // Carregar primeira página quando filtros mudarem
  useEffect(() => {
    setCurrentPage(1);
    setAllRequestsForSorting([]); // Limpar quando mudar filtros
    fetchRequests(1);
  }, [statusFilter, typeFilter, debouncedSearchTerm]);

  // Cleanup ao desmontar
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const onCreateRequest = handleSubmit(async (payload) => {
    try {
      const prepared: CreatePaymentRequestPayload = {
        ...payload,
        amount: Number(payload.amount),
        dueDate: payload.dueDate ? new Date(payload.dueDate).toISOString() : undefined,
        supplierName: hasSupplier ? (payload.supplierName?.trim() || undefined) : undefined,
        supplierCnpj: hasSupplier
          ? (payload.supplierCnpj?.replace(/[^\d]/g, '') || undefined)
          : undefined,
        documentNumber: hasSupplier ? (payload.documentNumber?.trim() || undefined) : undefined,
      };

      await japFinanceApi.createRequest(prepared);
      toast.success('Solicitação criada com sucesso!');
      setShowCreateModal(false);
      reset();
      setHasSupplier(false);
      // Recarregar primeira página
      setCurrentPage(1);
      fetchRequests(1);
    } catch (error: any) {
      console.error(error);
      toast.error(error?.response?.data?.message ?? 'Não foi possível criar a solicitação.');
    }
  });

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

  // Função auxiliar para obter prioridade de ordenação
  const getStatusPriority = useCallback((request: PaymentRequest): number => {
    // Prioridade 1: Reprovadas (exceto canceladas - aparecem primeiro)
    if (request.status === 'BUDGET_REJECTED' || request.status === 'COMPLIANCE_REJECTED') {
      return 1;
    }
    
    // Prioridade 2: Pendentes
    if (isRequestPending(request)) {
      return 2;
    }
    
    // Prioridade 3: Concluídas
    if (isRequestCompleted(request)) {
      return 3;
    }
    
    // Prioridade 4: Canceladas (menor prioridade - aparecem por último)
    if (request.status === 'CANCELED') {
      return 4;
    }
    
    // Fallback: outros status (ex: COMPLIANCE_APPROVED, SCHEDULED) = prioridade 2 (pendentes)
    return 2;
  }, []);

  // Ordenar solicitações apenas quando o filtro for "Todas" (all)
  // Quando há filtro específico, manter a ordem do backend
  const sortedRequests = useMemo(() => {
    // Aplicar ordenação customizada apenas quando o filtro for "Todas"
    if (statusFilter !== 'all') {
      return requests; // Manter ordem do backend quando há filtro específico
    }

    // Ordenar todas as solicitações carregadas
    const sorted = [...allRequestsForSorting].sort((a, b) => {
      // Primeiro: ordenar por prioridade de status (reprovadas > pendentes > concluídas)
      const priorityA = getStatusPriority(a);
      const priorityB = getStatusPriority(b);
      
      if (priorityA !== priorityB) {
        return priorityA - priorityB; // Menor número = maior prioridade (aparece primeiro)
      }

      // Dentro da mesma categoria, ordenar por data (mais recente primeiro)
      const dateA = new Date(a.createdAt).getTime();
      const dateB = new Date(b.createdAt).getTime();
      return dateB - dateA;
    });

    // Aplicar paginação no frontend
    const startIndex = (currentPage - 1) * REQUEST_LIMITS.LIST_PAGE_SIZE;
    const endIndex = startIndex + REQUEST_LIMITS.LIST_PAGE_SIZE;
    return sorted.slice(startIndex, endIndex);
  }, [allRequestsForSorting, requests, statusFilter, currentPage, getStatusPriority]);

  return (
    <div className="space-y-6 md:space-y-8">
      <section className="rounded-xl border border-zinc-200 bg-white p-4 sm:p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <FilterTabs
            tabs={STATUS_TABS}
            activeTab={statusFilter}
            onChange={(tabId) => setStatusFilter(tabId as StatusFilterKey)}
            className="w-full md:w-auto"
          />
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-japhub-gray-light px-3 py-2">
              <Filter className="h-4 w-4 text-japhub-gray-medium" strokeWidth={2} />
              <FilterTabs
                tabs={TYPE_TABS}
                activeTab={typeFilter}
                onChange={(tabId) => setTypeFilter(tabId as TypeFilterKey)}
                stretch={false}
                className="border-0 bg-transparent p-0 shadow-none"
              />
            </div>
            <SearchBar
              value={searchTerm}
              onChange={setSearchTerm}
              placeholder="Buscar por centro de custo, fornecedor ou documento..."
              className="w-full min-w-[260px]"
            />
            <Button onClick={() => setShowCreateModal(true)} size="md">
              <PlusCircle className="h-4 w-4" strokeWidth={2} />
              Nova solicitação
            </Button>
          </div>
        </div>
      </section>

      {(statusFilter === 'all' ? allRequestsForSorting.length === 0 : requests.length === 0) && !isLoading ? (
        <EmptyState
          icon={FileText}
          title="Nenhum resultado para o filtro atual"
          description={emptyDescription}
          action={{
            label: 'Registrar solicitação',
            onClick: () => setShowCreateModal(true)
          }}
        />
      ) : (
        <>
          <div className="grid gap-6">
            {sortedRequests.map((request) => (
              <PaymentRequestCard 
                key={request.id}
                request={request} 
                onOpenDetails={() => toast('Histórico em breve.')} 
              />
            ))}
          </div>
          
          {/* Paginação tradicional */}
          {total > 0 && (
            <CardPagination
              page={currentPage}
              limit={REQUEST_LIMITS.LIST_PAGE_SIZE}
              total={total}
              onPageChange={(newPage) => {
                setCurrentPage(newPage);
                // Se não for filtro "Todas", buscar nova página do backend
                if (statusFilter !== 'all') {
                  fetchRequests(newPage);
                }
                // Se for "Todas", apenas atualizar página (dados já estão carregados e ordenados)
              }}
            />
          )}
        </>
      )}

      <OverlayModal
        isOpen={showCreateModal}
        onClose={() => {
          setShowCreateModal(false);
          reset();
          setHasSupplier(false);
        }}
        title="Nova solicitação de pagamento"
        description="Preencha os dados obrigatórios para iniciar o fluxo de aprovação."
        footer={
          <>
            <Button variant="ghost" onClick={() => {
              setShowCreateModal(false);
              reset();
              setHasSupplier(false);
            }}>
              Cancelar
            </Button>
            <Button onClick={onCreateRequest} isLoading={isSubmitting}>
              Salvar solicitação
            </Button>
          </>
        }
        size="lg"
      >
        <form className="space-y-8">
          {/* Seção 1: Tipo e Identificação */}
          <section className="space-y-4">
            <div className="border-b border-zinc-200 pb-2">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-japhub-gray-medium">Tipo e Identificação</h3>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="flex flex-col gap-2">
                <span className="text-sm font-medium text-japhub-text">Tipo de pagamento</span>
                <select
                  className="rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm text-japhub-text shadow-sm transition-colors focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  {...register('requestType')}
                  onChange={(event) => {
                    const newType = event.target.value as PaymentRequestType;
                    const current = getValues();
                    reset({
                      ...current,
                      requestType: newType,
                      supplierName: newType === 'INTERNAL' ? undefined : current.supplierName,
                      supplierCnpj: newType === 'INTERNAL' ? undefined : current.supplierCnpj,
                      budgetRequired: newType === 'INTERNAL' ? true : false,
                    });
                    // Resetar checkbox se mudar para INTERNAL
                    if (newType === 'INTERNAL') {
                      setHasSupplier(false);
                    }
                  }}
                >
                  <option value="INTERNAL">Pagamento interno</option>
                  <option value="SUPPLIER">Fornecedor</option>
                  <option value="BILLS">Contas</option>
                </select>
              </label>

              <label className="flex flex-col gap-2">
                <span className="text-sm font-medium text-japhub-text">
                  Centro de custo <span className="text-error-600">*</span>
                </span>
                <input
                  type="text"
                  className="rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm text-japhub-text shadow-sm transition-colors focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  placeholder="Ex.: TI-001"
                  {...register('costCenter', { required: true })}
                />
              </label>
            </div>
          </section>

          {/* Seção 2: Dados do Fornecedor (Condicional) */}
          {(selectedRequestType === 'SUPPLIER' || selectedRequestType === 'BILLS') && (
            <section className="space-y-4">
              <div className="border-b border-zinc-200 pb-2 flex items-center justify-between">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-japhub-gray-medium">Dados do Fornecedor</h3>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="hasSupplier"
                    checked={hasSupplier}
                    onChange={(e) => {
                      setHasSupplier(e.target.checked);
                      if (!e.target.checked) {
                        reset({
                          ...getValues(),
                          supplierName: undefined,
                          supplierCnpj: undefined,
                        });
                      }
                    }}
                    className="h-4 w-4 rounded border-zinc-300 text-japhub-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  />
                  <label htmlFor="hasSupplier" className="text-sm font-medium text-japhub-text cursor-pointer">
                    Tem fornecedor
                  </label>
                </div>
              </div>
              {hasSupplier && (
                <div className="grid gap-4 md:grid-cols-2">
                  <label className="flex flex-col gap-2">
                    <span className="text-sm font-medium text-japhub-text">
                      Fornecedor
                    </span>
                    <input
                      type="text"
                      className="rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm text-japhub-text shadow-sm transition-colors focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                      placeholder="Razão social do fornecedor"
                      {...register('supplierName')}
                    />
                  </label>

                  <label className="flex flex-col gap-2">
                    <span className="text-sm font-medium text-japhub-text">
                      CNPJ
                    </span>
                    <input
                      type="text"
                      className="rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm text-japhub-text shadow-sm transition-colors focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                      placeholder="00.000.000/0000-00"
                      {...register('supplierCnpj')}
                    />
                  </label>
                </div>
              )}
            </section>
          )}

          {/* Seção 3: Valores e Prazos */}
          <section className="space-y-4">
            <div className="border-b border-zinc-200 pb-2">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-japhub-gray-medium">Valores e Prazos</h3>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="flex flex-col gap-2">
                <span className="text-sm font-medium text-japhub-text">
                  Valor (R$) <span className="text-error-600">*</span>
                </span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm text-japhub-text shadow-sm transition-colors focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  placeholder="0,00"
                  {...register('amount', { required: true, valueAsNumber: true })}
                />
              </label>
              <label className="flex flex-col gap-2">
                <span className="text-sm font-medium text-japhub-text">
                  Data limite <span className="text-error-600">*</span>
                </span>
                <input
                  type="date"
                  className="rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm text-japhub-text shadow-sm transition-colors focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  {...register('dueDate', { required: true })}
                />
              </label>
            </div>
          </section>

          {/* Seção 4: Documentação e Configurações */}
          <section className="space-y-4">
            <div className="border-b border-zinc-200 pb-2">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-japhub-gray-medium">Documentação e Configurações</h3>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="flex flex-col gap-2">
                <span className="text-sm font-medium text-japhub-text">Número do documento</span>
                <input
                  type="text"
                  className="rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm text-japhub-text shadow-sm transition-colors focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  placeholder="NF, contrato, recibo..."
                  {...register('documentNumber')}
                />
              </label>
              <label className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 shadow-sm">
                <input 
                  type="checkbox" 
                  className="h-4 w-4 rounded border-zinc-300 text-japhub-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1" 
                  {...register('budgetRequired')} 
                />
                <span className="text-sm font-medium text-japhub-text">Requer validação orçamentária</span>
              </label>
            </div>
          </section>

          {/* Seção 5: Descrição Detalhada */}
          <section className="space-y-4">
            <div className="border-b border-zinc-200 pb-2">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-japhub-gray-medium">Descrição Detalhada</h3>
            </div>
            <label className="flex flex-col gap-2">
              <span className="text-sm font-medium text-japhub-text">Observações e detalhes</span>
              <textarea
                rows={4}
                className="rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm text-japhub-text shadow-sm transition-colors focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 resize-none"
                placeholder="Detalhe itens, contratos associados ou observações importantes para o fluxo."
                {...register('description')}
              />
            </label>
          </section>
        </form>
      </OverlayModal>
    </div>
  );
};

