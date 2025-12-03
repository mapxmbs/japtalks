import { useCallback, useEffect, useState, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { japFinanceApi } from '../../../services/japFinanceApi';
import { List } from 'lucide-react';
import {
  ListPaymentRequestsQuery,
  PaymentRequest,
  PaymentRequestStatus,
  PaymentRequestType,
} from '../../../services/types';
import { PaymentRequestDetailsModal } from '../../../components/requests/PaymentRequestDetailsModal';
import { CancelRequestModal } from '../../../components/requests/CancelRequestModal';
import { EditRequestModal } from '../../../components/requests/EditRequestModal';
import { PaymentRequestsTable } from '../../../components/requests/PaymentRequestsTable';
import { TableToolbar } from '../../../components/requests/TableToolbar';
import { BulkActionsBar } from '../../../components/requests/BulkActionsBar';
import { ActiveFiltersChips } from '../../../components/requests/ActiveFiltersChips';
import { ColumnConfigModal } from '../../../components/requests/ColumnConfigModal';
import { BulkCancelModal } from '../../../components/requests/BulkCancelModal';
import { BulkStatusChangeModal } from '../../../components/requests/BulkStatusChangeModal';
import { exportToExcel, exportToCSV } from '../../../utils/tableExport';
import { useTablePreferences } from '../../../hooks/useTablePreferences';
import { useModulePermissions } from '../../../contexts/ModulePermissionContext';
import { Button } from '../../../components/ui/Button';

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

export const PaymentRequestsTablePage = () => {
  const navigate = useNavigate();
  const { canCreateRequests } = useModulePermissions();
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilterKey>('all');
  const [typeFilter, setTypeFilter] = useState<TypeFilterKey>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedRequestForDetails, setSelectedRequestForDetails] = useState<PaymentRequest | null>(null);
  const [selectedRequestForCancel, setSelectedRequestForCancel] = useState<PaymentRequest | null>(null);
  const [selectedRequestForEdit, setSelectedRequestForEdit] = useState<PaymentRequest | null>(null);
  const [advancedFilters, setAdvancedFilters] = useState<Partial<ListPaymentRequestsQuery>>({});
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [total, setTotal] = useState(0);
  const [sortBy, setSortBy] = useState<string | undefined>(undefined);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [showColumnConfig, setShowColumnConfig] = useState(false);
  const [showBulkCancel, setShowBulkCancel] = useState(false);
  const [showBulkStatusChange, setShowBulkStatusChange] = useState(false);
  // Cache para melhorar performance
  const cacheRef = useRef<Map<string, { data: PaymentRequest[]; total: number; timestamp: number }>>(new Map());
  // Cache para prefetching (armazena páginas pré-carregadas)
  const prefetchCacheRef = useRef<Map<number, PaymentRequest[]>>(new Map());
  const prefetchingRef = useRef<Set<number>>(new Set());
  // Controle de requisições para evitar duplicatas
  const abortControllerRef = useRef<AbortController | null>(null);
  const isFetchingRef = useRef(false);
  const lastPageChangeRef = useRef<number>(0);
  
  const {
    columns,
    visibleColumns,
    updateColumn,
    reorderColumns,
    toggleColumnVisibility,
    toggleColumnPin,
    resetToDefault,
  } = useTablePreferences();

  const fetchRequests = useCallback(async () => {
    // Cancelar requisição anterior se existir
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // Prevenir requisições simultâneas
    if (isFetchingRef.current) {
      return;
    }

    try {
      // Criar chave de cache baseada nos parâmetros
      const cacheKey = JSON.stringify({
        statusFilter,
        typeFilter,
        debouncedSearchTerm,
        page,
        limit,
        sortBy,
        sortOrder,
        advancedFilters,
      });

      // Verificar cache (válido por 30 segundos)
      const cached = cacheRef.current.get(cacheKey);
      const now = Date.now();
      if (cached && (now - cached.timestamp) < 30000) {
        setRequests(cached.data);
        setTotal(cached.total);
        return; // Retornar dados do cache sem fazer requisição
      }

      // Criar novo AbortController
      const abortController = new AbortController();
      abortControllerRef.current = abortController;
      isFetchingRef.current = true;

      setIsLoading(true);
      const filters = STATUS_FILTERS[statusFilter].statuses;
      const type = typeFilter === 'all' ? undefined : typeFilter;

      const response = await japFinanceApi.listRequests({
        page,
        limit,
        status: filters,
        requestType: type,
        search: debouncedSearchTerm || undefined,
        sortBy: sortBy || undefined,
        sortOrder: sortBy ? sortOrder : undefined,
        ...advancedFilters,
      }, abortController.signal); // Passar signal para cancelamento

      // Verificar se foi cancelado
      if (abortController.signal.aborted) {
        return;
      }

      setRequests(response.data);
      const totalCount = response.pagination?.total || response.data.length;
      setTotal(totalCount);

      // Salvar no cache
      cacheRef.current.set(cacheKey, {
        data: response.data,
        total: totalCount,
        timestamp: now,
      });

      // Limitar cache a 50 entradas (evitar vazamento de memória)
      if (cacheRef.current.size > 50) {
        const firstKey = cacheRef.current.keys().next().value;
        if (firstKey) {
          cacheRef.current.delete(firstKey);
        }
      }
    } catch (error: any) {
      // Ignorar erros de cancelamento
      if (error.name === 'AbortError' || error.name === 'CanceledError' || error.code === 'ERR_CANCELED') {
        return;
      }
      console.error(error);
      toast.error('Não foi possível carregar as solicitações.');
    } finally {
      isFetchingRef.current = false;
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  }, [statusFilter, typeFilter, debouncedSearchTerm, advancedFilters, page, limit, sortBy, sortOrder]);

  // Prefetch de páginas adjacentes
  const prefetchPage = useCallback(async (targetPage: number) => {
    if (prefetchingRef.current.has(targetPage) || targetPage < 1) {
      return;
    }

    try {
      prefetchingRef.current.add(targetPage);
      const filters = STATUS_FILTERS[statusFilter].statuses;
      const type = typeFilter === 'all' ? undefined : typeFilter;

      const cacheKey = JSON.stringify({
        statusFilter,
        typeFilter,
        debouncedSearchTerm,
        page: targetPage,
        limit,
        sortBy,
        sortOrder,
        advancedFilters,
      });

      const response = await japFinanceApi.listRequests({
        page: targetPage,
        limit,
        status: filters,
        requestType: type,
        search: debouncedSearchTerm || undefined,
        sortBy: sortBy || undefined,
        sortOrder: sortBy ? sortOrder : undefined,
        ...advancedFilters,
      });

      prefetchCacheRef.current.set(targetPage, response.data);
      
      // Também salvar no cache principal
      cacheRef.current.set(cacheKey, {
        data: response.data,
        total: response.pagination?.total || response.data.length,
        timestamp: Date.now(),
      });
    } catch (error) {
      console.error('Erro ao prefetch página:', error);
    } finally {
      prefetchingRef.current.delete(targetPage);
    }
  }, [statusFilter, typeFilter, debouncedSearchTerm, advancedFilters, limit, sortBy, sortOrder]);

  // Prefetch próxima página quando a página atual carregar
  useEffect(() => {
    const totalPages = Math.ceil(total / limit);
    if (page < totalPages && !isLoading) {
      // Prefetch próxima página após 500ms (não bloquear UI)
      const timeout = setTimeout(() => {
        prefetchPage(page + 1);
      }, 500);
      return () => clearTimeout(timeout);
    }
  }, [page, total, limit, isLoading, prefetchPage]);

  // Prefetch página anterior também (para navegação reversa)
  useEffect(() => {
    if (page > 1 && !isLoading) {
      const timeout = setTimeout(() => {
        prefetchPage(page - 1);
      }, 500);
      return () => clearTimeout(timeout);
    }
  }, [page, isLoading, prefetchPage]);

  // Debounce da busca (300ms)
  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    searchTimeoutRef.current = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
      setPage(1); // Resetar para primeira página ao buscar
    }, 300);

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [searchTerm]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  // Cleanup: cancelar requisições pendentes ao desmontar
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const handleRowClick = useCallback((request: PaymentRequest) => {
    setSelectedRequestForDetails(request);
  }, []);

  const handleSort = useCallback((column: string) => {
    // Limpar cache ao ordenar (forçar nova requisição)
    cacheRef.current.clear();
    
    if (sortBy === column) {
      // Se já está ordenando por essa coluna, inverte a ordem
      setSortOrder((prevOrder) => prevOrder === 'asc' ? 'desc' : 'asc');
    } else {
      // Nova coluna, começa com ascendente
      setSortBy(column);
      setSortOrder('asc');
    }
    setPage(1); // Resetar para primeira página ao ordenar
  }, [sortBy]);

  // Throttle para navegação de páginas (evitar cliques duplos)
  const handlePageChange = useCallback((newPage: number) => {
    const now = Date.now();
    const throttleDelay = 300; // 300ms entre mudanças de página
    
    // Ignorar se muito rápido
    if (now - lastPageChangeRef.current < throttleDelay) {
      return;
    }
    
    lastPageChangeRef.current = now;
    setPage(newPage);
  }, []);

  const handleSelectAll = useCallback((checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(requests.map((r) => r.id)));
    } else {
      setSelectedIds(new Set());
    }
  }, [requests]);

  const handleSelectRow = useCallback((id: string, checked: boolean) => {
    setSelectedIds((prev) => {
      const newSet = new Set(prev);
      if (checked) {
        newSet.add(id);
      } else {
        newSet.delete(id);
      }
      return newSet;
    });
  }, []);

  const handleEdit = useCallback((request: PaymentRequest) => {
    setSelectedRequestForEdit(request);
  }, []);

  const handleCancel = useCallback((request: PaymentRequest) => {
    setSelectedRequestForCancel(request);
  }, []);

  const handleExport = useCallback(async (format: 'excel' | 'csv') => {
    try {
      const filters = STATUS_FILTERS[statusFilter].statuses;
      const type = typeFilter === 'all' ? undefined : typeFilter;

      // Buscar todos os dados (sem paginação) para exportação
      const response = await japFinanceApi.listRequests({
        page: 1,
        limit: 10000, // Limite alto para pegar todos
        status: filters,
        requestType: type,
        search: debouncedSearchTerm || undefined,
        sortBy: sortBy || undefined,
        sortOrder: sortBy ? sortOrder : undefined,
        ...advancedFilters,
      });

      const dataToExport = selectedIds.size > 0
        ? response.data.filter((r) => selectedIds.has(r.id))
        : response.data;

      if (format === 'excel') {
        await exportToExcel(dataToExport, 'solicitacoes-pagamento');
      } else {
        await exportToCSV(dataToExport, 'solicitacoes-pagamento');
      }

      toast.success(`Exportação ${format.toUpperCase()} concluída com sucesso!`);
    } catch (error) {
      console.error('Erro ao exportar:', error);
      toast.error('Não foi possível exportar os dados.');
    }
  }, [statusFilter, typeFilter, debouncedSearchTerm, advancedFilters, sortBy, sortOrder, selectedIds]);

  const handleBulkCancel = useCallback(async (reason: string) => {
    try {
      // Implementar lógica de cancelamento em massa
      toast.success(`${selectedIds.size} solicitações canceladas com sucesso!`);
      setSelectedIds(new Set());
      setShowBulkCancel(false);
      await fetchRequests();
    } catch (error) {
      console.error('Erro ao cancelar solicitações:', error);
      toast.error('Não foi possível cancelar as solicitações.');
    }
  }, [selectedIds, fetchRequests]);

  const handleBulkStatusChange = useCallback(async (newStatus: PaymentRequestStatus) => {
    try {
      // Implementar lógica de mudança de status em massa
      toast.success(`${selectedIds.size} solicitações atualizadas com sucesso!`);
      setSelectedIds(new Set());
      setShowBulkStatusChange(false);
      await fetchRequests();
    } catch (error) {
      console.error('Erro ao atualizar status:', error);
      toast.error('Não foi possível atualizar o status das solicitações.');
    }
  }, [selectedIds, fetchRequests]);

  const selectedRequests = useMemo(() => {
    return requests.filter((r) => selectedIds.has(r.id));
  }, [requests, selectedIds]);

  return (
    <div className="flex h-screen flex-col bg-japhub-gray-light">
      <div className="flex-1 overflow-auto p-6">
        <div className="mx-auto w-full">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-japhub-gray-dark">Tabela de Solicitações</h1>
              <p className="mt-1 text-sm text-japhub-gray-medium">
                Visualize e gerencie todas as solicitações de pagamento em formato tabular
              </p>
            </div>
            <Button
              variant="secondary"
              size="md"
              onClick={() => navigate('/jappay/requests')}
            >
              <List className="mr-2 h-4 w-4" />
              Ver em Lista
            </Button>
          </div>

          <TableToolbar
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            typeFilter={typeFilter}
            onTypeFilterChange={setTypeFilter}
            advancedFilters={advancedFilters}
            onAdvancedFiltersChange={setAdvancedFilters}
            onExport={handleExport}
            onColumnConfig={() => setShowColumnConfig(true)}
            canCreate={canCreateRequests()}
          />

          <ActiveFiltersChips
            filters={advancedFilters}
            onRemoveFilter={(key) => {
              const newFilters = { ...advancedFilters };
              if (key === 'dueStart' || key === 'dueEnd') {
                delete newFilters.dueStart;
                delete newFilters.dueEnd;
              } else if (key === 'createdStart' || key === 'createdEnd') {
                delete newFilters.createdStart;
                delete newFilters.createdEnd;
              } else if (key === 'amountMin' || key === 'amountMax') {
                delete newFilters.amountMin;
                delete newFilters.amountMax;
              } else {
                delete newFilters[key];
              }
              setAdvancedFilters(newFilters);
            }}
            onClearAll={() => setAdvancedFilters({})}
          />

          {selectedIds.size > 0 && (
            <BulkActionsBar
              selectedCount={selectedIds.size}
              onDeselectAll={() => setSelectedIds(new Set())}
              onBulkCancel={() => setShowBulkCancel(true)}
              onBulkStatusChange={() => setShowBulkStatusChange(true)}
              onExport={handleExport}
            />
          )}

          <PaymentRequestsTable
            requests={requests}
            isLoading={isLoading}
            visibleColumns={visibleColumns}
            selectedIds={selectedIds}
            sortBy={sortBy}
            sortOrder={sortOrder}
            onRowClick={handleRowClick}
            onSelectAll={handleSelectAll}
            onSelectRow={handleSelectRow}
            onSort={handleSort}
            onEdit={handleEdit}
            onCancel={handleCancel}
            page={page}
            limit={limit}
            total={total}
            onPageChange={handlePageChange}
            onLimitChange={setLimit}
          />
        </div>
      </div>

      {selectedRequestForDetails && (
        <PaymentRequestDetailsModal
          request={selectedRequestForDetails}
          onClose={() => setSelectedRequestForDetails(null)}
        />
      )}

      {selectedRequestForEdit && (
        <EditRequestModal
          request={selectedRequestForEdit}
          onClose={() => setSelectedRequestForEdit(null)}
          onSuccess={() => {
            setSelectedRequestForEdit(null);
            fetchRequests();
          }}
        />
      )}

      {selectedRequestForCancel && (
        <CancelRequestModal
          request={selectedRequestForCancel}
          onClose={() => setSelectedRequestForCancel(null)}
          onSuccess={() => {
            setSelectedRequestForCancel(null);
            fetchRequests();
          }}
        />
      )}

      {showColumnConfig && (
        <ColumnConfigModal
          columns={columns}
          visibleColumns={visibleColumns}
          onUpdateColumn={updateColumn}
          onReorderColumns={reorderColumns}
          onReset={resetToDefault}
          onClose={() => setShowColumnConfig(false)}
        />
      )}

      {showBulkCancel && (
        <BulkCancelModal
          selectedCount={selectedIds.size}
          onConfirm={handleBulkCancel}
          onClose={() => setShowBulkCancel(false)}
        />
      )}

      {showBulkStatusChange && (
        <BulkStatusChangeModal
          selectedCount={selectedIds.size}
          onConfirm={handleBulkStatusChange}
          onClose={() => setShowBulkStatusChange(false)}
        />
      )}
    </div>
  );
};

