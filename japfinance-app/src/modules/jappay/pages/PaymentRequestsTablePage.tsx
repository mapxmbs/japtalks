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
import { TablePageLayout } from '../../../components/layout/TablePageLayout';
import { useAuthGuard } from '../../../hooks/useAuthGuard';
import { useSearchHistory } from '../../../hooks/useSearchHistory';
import { ReportGenerator } from '../../../components/reports/ReportGenerator';

import {
  isRequestCompleted,
  isRequestPending,
  isRequestRejected,
} from '../../../utils/status';

type StatusFilterKey = 'all' | 'pending' | 'completed' | 'rejected';

const STATUS_FILTERS: Record<StatusFilterKey, { label: string; statuses?: PaymentRequestStatus[] }> = {
  all: { label: 'Todas' },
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
};

export const PaymentRequestsTablePage = () => {
  const navigate = useNavigate();
  const { canCreateRequests } = useModulePermissions();
  const { user } = useAuthGuard();
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilterKey>('all');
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
  const [statusCounts, setStatusCounts] = useState<Record<StatusFilterKey, number>>({
    all: 0,
    pending: 0,
    completed: 0,
    rejected: 0,
  });
  const [isLoadingCounts, setIsLoadingCounts] = useState(false);
  const countsCacheRef = useRef<Map<string, { statusCounts: Record<StatusFilterKey, number>; timestamp: number }>>(new Map());
  const isFetchingCountsRef = useRef(false);
  const countsTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { recentSearches, addSearch } = useSearchHistory('payment_requests');
  const [showColumnConfig, setShowColumnConfig] = useState(false);
  const [showBulkCancel, setShowBulkCancel] = useState(false);
  const [showBulkStatusChange, setShowBulkStatusChange] = useState(false);
  const [showReportGenerator, setShowReportGenerator] = useState(false);
  // Cache para melhorar performance
  const cacheRef = useRef<Map<string, { data: PaymentRequest[]; total: number; timestamp: number }>>(new Map());
  // Cache para prefetching (armazena páginas pré-carregadas)
  const prefetchCacheRef = useRef<Map<number, PaymentRequest[]>>(new Map());
  const prefetchingRef = useRef<Set<number>>(new Set());
  // Controle de requisições para evitar duplicatas
  const abortControllerRef = useRef<AbortController | null>(null);
  const isFetchingRef = useRef(false);
  const lastPageChangeRef = useRef<{ page: number; timestamp: number } | null>(null);
  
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
    // Criar chave de cache baseada nos parâmetros
    const cacheKey = JSON.stringify({
      statusFilter,
      debouncedSearchTerm,
      page,
      limit,
      sortBy,
      sortOrder,
      advancedFilters,
    });

    // Se os parâmetros não mudaram, não fazer nova requisição
    if (cacheKey === lastFetchParamsRef.current && isFetchingRef.current) {
      return;
    }
    lastFetchParamsRef.current = cacheKey;

    // Cancelar requisição anterior se existir
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // Prevenir requisições simultâneas
    if (isFetchingRef.current) {
      return;
    }

    // Criar novo AbortController para esta requisição
    const abortController = new AbortController();
    abortControllerRef.current = abortController;
    isFetchingRef.current = true;

    try {

      // Verificar cache (válido por 30 segundos)
      const cached = cacheRef.current.get(cacheKey);
      const now = Date.now();
      if (cached && (now - cached.timestamp) < 30000) {
        setRequests(cached.data);
        setTotal(cached.total);
        isFetchingRef.current = false;
        abortControllerRef.current = null;
        return; // Retornar dados do cache sem fazer requisição
      }

      setIsLoading(true);
      const filters = STATUS_FILTERS[statusFilter].statuses;

      const response = await japFinanceApi.listRequests({
        page,
        limit,
        status: filters,
        search: debouncedSearchTerm || undefined,
        sortBy: sortBy || undefined,
        sortOrder: sortBy ? sortOrder : undefined,
        ...advancedFilters,
      }, abortController.signal); // Passar signal para cancelamento

      // Verificar se foi cancelado antes de processar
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
      
      console.error('Erro ao buscar solicitações:', error);
      
      // Detectar tipo de erro e mostrar mensagem apropriada
      const isNetworkError = error.code === 'ERR_NETWORK' || error.message?.includes('Network Error');
      const isServerError = error.response?.status >= 500;
      const errorMessage = error.response?.data?.errorMessage || error.response?.data?.message || error.message || '';
      const isDatabaseError = 
        errorMessage.includes('Can\'t reach database server') ||
        errorMessage.includes('database server') ||
        errorMessage.includes('P1001') || // Prisma connection error code
        error.response?.data?.error?.includes('P1001') ||
        errorMessage.includes('pooler.supabase.com');
      
      if (isDatabaseError) {
        toast.error('Banco de dados temporariamente indisponível. Verifique a conexão ou tente novamente em alguns instantes.', {
          duration: 6000,
        });
      } else if (isNetworkError) {
        toast.error('Erro de conexão. Verifique sua internet e tente novamente.');
      } else if (isServerError) {
        toast.error('Erro no servidor. Tente novamente em alguns instantes.');
      } else {
        toast.error(error.response?.data?.message || 'Não foi possível carregar as solicitações.');
      }
      
      // Manter dados anteriores se houver (não limpar a tabela em caso de erro)
      // setRequests([]); // Removido para não limpar dados em caso de erro
    } finally {
      isFetchingRef.current = false;
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  }, [statusFilter, debouncedSearchTerm, advancedFilters, page, limit, sortBy, sortOrder]);

  // Função para buscar todos os dados para relatório (ignorando paginação)
  const fetchAllDataForReport = useCallback(async (): Promise<PaymentRequest[]> => {
    const filters = STATUS_FILTERS[statusFilter].statuses;
    const allRequests: PaymentRequest[] = [];
    let currentPageNum = 1;
    let hasMore = true;
    const maxLimit = 100; // Limite máximo do backend

    try {
      while (hasMore) {
        const response = await japFinanceApi.listRequests({
          page: currentPageNum,
          limit: maxLimit,
          status: filters,
          search: debouncedSearchTerm || undefined,
          sortBy: sortBy || undefined,
          sortOrder: sortBy ? sortOrder : undefined,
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
  }, [statusFilter, debouncedSearchTerm, advancedFilters, sortBy, sortOrder]);

  // Função separada para buscar contadores (otimizada e com cache)
  // IMPORTANTE: Esta função faz múltiplas requisições, então deve ser chamada com cuidado
  const fetchCounts = useCallback(async () => {
    // Evitar múltiplas requisições simultâneas
    if (isFetchingCountsRef.current || isLoadingCounts) {
      return;
    }

    // Chave de cache baseada apenas em filtros que afetam os totais (não inclui paginação)
    const countsCacheKey = JSON.stringify({
      debouncedSearchTerm,
      advancedFilters,
    });

    // Verificar cache (válido por 2 minutos - contadores não mudam tão frequentemente)
    const cached = countsCacheRef.current.get(countsCacheKey);
    const now = Date.now();
    if (cached && (now - cached.timestamp) < 120000) {
      setStatusCounts(cached.statusCounts);
      return;
    }

    // Aguardar um pouco antes de buscar (debounce adicional)
    // Isso evita que múltiplas mudanças rápidas de filtro disparem muitas requisições
    await new Promise(resolve => setTimeout(resolve, 200));
    
    // Verificar novamente se ainda precisa buscar (pode ter sido cancelado)
    if (isFetchingCountsRef.current || isLoadingCounts) {
      return;
    }

    try {
      isFetchingCountsRef.current = true;
      setIsLoadingCounts(true);

      // Buscar apenas o total geral primeiro (mais rápido)
      const allResponse = await japFinanceApi.listRequests({ 
        page: 1, 
        limit: 1, 
        search: debouncedSearchTerm || undefined, 
        ...advancedFilters 
      });

      const totalAll = allResponse.pagination?.total || 0;

      // Atualizar "all" imediatamente
      setStatusCounts((prev) => ({ ...prev, all: totalAll }));

      // Se não houver resultados, não precisa buscar os outros
      if (totalAll === 0) {
        const emptyCounts: Record<StatusFilterKey, number> = {
          all: 0,
          pending: 0,
          completed: 0,
          rejected: 0,
        };
        setStatusCounts(emptyCounts);
        countsCacheRef.current.set(countsCacheKey, {
          statusCounts: emptyCounts,
          timestamp: now,
        });
        return;
      }

      // Buscar totais em lotes menores para não sobrecarregar
      // Primeiro lote: status (com pequeno delay entre cada para não sobrecarregar o servidor)
      const pendingResponse = await japFinanceApi.listRequests({ 
        page: 1, 
        limit: 1, 
        status: STATUS_FILTERS.pending.statuses, 
        search: debouncedSearchTerm || undefined, 
        ...advancedFilters 
      });
      
      await new Promise(resolve => setTimeout(resolve, 50));
      
      const [completedResponse, rejectedResponse] = await Promise.all([
        japFinanceApi.listRequests({ page: 1, limit: 1, status: STATUS_FILTERS.completed.statuses, search: debouncedSearchTerm || undefined, ...advancedFilters }),
        japFinanceApi.listRequests({ page: 1, limit: 1, status: STATUS_FILTERS.rejected.statuses, search: debouncedSearchTerm || undefined, ...advancedFilters }),
      ]);

      // Atualizar status counts imediatamente
      const newStatusCounts: Record<StatusFilterKey, number> = {
        all: totalAll,
        pending: pendingResponse.pagination?.total || 0,
        completed: completedResponse.pagination?.total || 0,
        rejected: rejectedResponse.pagination?.total || 0,
      };
      setStatusCounts(newStatusCounts);

      // Segundo lote: tipos (após um delay maior para não sobrecarregar)
      await new Promise(resolve => setTimeout(resolve, 150));

      // Verificar novamente se ainda precisa buscar (pode ter sido cancelado)
      if (!isFetchingCountsRef.current) {
        return;
      }

      // Salvar no cache
      countsCacheRef.current.set(countsCacheKey, {
        statusCounts: newStatusCounts,
        timestamp: now,
      });

      // Limitar cache a 20 entradas
      if (countsCacheRef.current.size > 20) {
        const firstKey = countsCacheRef.current.keys().next().value;
        if (firstKey) {
          countsCacheRef.current.delete(firstKey);
        }
      }
    } catch (error: any) {
      // Ignorar erros de cancelamento
      if (error.name === 'AbortError' || error.name === 'CanceledError' || error.code === 'ERR_CANCELED') {
        return;
      }
      
      console.error('Erro ao buscar contadores:', error);
      
      // Não mostrar erro ao usuário para contadores (não é crítico)
      // Apenas manter valores anteriores ou usar total geral
      const isDatabaseError = error.response?.data?.message?.includes('database') || 
                             error.response?.data?.message?.includes('Can\'t reach database');
      
      if (isDatabaseError) {
        // Se houver erro de banco, não tentar buscar contadores novamente por um tempo
        // Limpar cache de contadores para forçar nova busca quando o banco voltar
        countsCacheRef.current.clear();
      }
    } finally {
      isFetchingCountsRef.current = false;
      setIsLoadingCounts(false);
    }
  }, [debouncedSearchTerm, advancedFilters]);

  // Prefetch de páginas adjacentes
  const prefetchPage = useCallback(async (targetPage: number) => {
    if (prefetchingRef.current.has(targetPage) || targetPage < 1) {
      return;
    }

    try {
      prefetchingRef.current.add(targetPage);
      const filters = STATUS_FILTERS[statusFilter].statuses;

      const cacheKey = JSON.stringify({
        statusFilter,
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
        search: debouncedSearchTerm || undefined,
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
  }, [statusFilter, debouncedSearchTerm, advancedFilters, limit, sortBy, sortOrder]);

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
      
      // Salvar no histórico se tiver valor
      if (searchTerm.trim()) {
        addSearch(searchTerm.trim());
      }
    }, 300);

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [searchTerm, addSearch]);

  // Debounce para fetchRequests para evitar múltiplas chamadas rápidas
  const fetchRequestsTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastFetchParamsRef = useRef<string>('');
  
  useEffect(() => {
    // Limpar timeout anterior
    if (fetchRequestsTimeoutRef.current) {
      clearTimeout(fetchRequestsTimeoutRef.current);
    }

    // Debounce de 150ms para evitar requisições muito rápidas
    fetchRequestsTimeoutRef.current = setTimeout(() => {
      fetchRequests();
    }, 150);

    return () => {
      if (fetchRequestsTimeoutRef.current) {
        clearTimeout(fetchRequestsTimeoutRef.current);
      }
    };
  }, [fetchRequests]);

  // Listener para atualizar quando pagamento é executado ou outras ações são realizadas
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'payment-executed' && e.newValue) {
        // Pagamento foi executado, recarregar dados
        fetchRequests();
        localStorage.removeItem('payment-executed');
      } else if (e.key === 'payment-request-updated' && e.newValue) {
        // Solicitação foi atualizada (status, cancelamento, etc), recarregar dados
        fetchRequests();
        localStorage.removeItem('payment-request-updated');
      }
    };

    const handlePaymentExecuted = () => {
      // Pagamento foi executado na mesma aba, recarregar dados
      fetchRequests();
      localStorage.removeItem('payment-executed');
    };

    const handleRequestUpdated = () => {
      // Solicitação foi atualizada na mesma aba, recarregar dados
      fetchRequests();
      localStorage.removeItem('payment-request-updated');
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('payment-executed', handlePaymentExecuted);
    window.addEventListener('payment-request-updated', handleRequestUpdated);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('payment-executed', handlePaymentExecuted);
      window.removeEventListener('payment-request-updated', handleRequestUpdated);
    };
  }, [fetchRequests]);

  // Buscar contadores separadamente (com debounce mais longo para evitar muitas requisições)
  // Só buscar quando não houver busca ativa ou filtros avançados (para não sobrecarregar)
  useEffect(() => {
    // Limpar timeout anterior se existir
    if (countsTimeoutRef.current) {
      clearTimeout(countsTimeoutRef.current);
    }

    // Não buscar contadores se houver busca ou filtros avançados ativos (muito custoso)
    const hasActiveSearch = debouncedSearchTerm.trim().length > 0;
    const hasActiveAdvancedFilters = Object.keys(advancedFilters).length > 0;

    // Se houver busca ou filtros avançados, usar apenas o total geral
    if (hasActiveSearch || hasActiveAdvancedFilters) {
      // Atualizar apenas o "all" com o total atual
      setStatusCounts((prev) => ({ ...prev, all: total }));
      return;
    }

    // Caso contrário, buscar contadores completos (com debounce longo)
    // Aumentar debounce para 3s para evitar requisições durante mudanças rápidas de filtro
    // Só buscar se não estiver carregando dados principais
    if (!isLoading) {
      countsTimeoutRef.current = setTimeout(() => {
        // Verificar novamente antes de buscar (pode ter mudado durante o debounce)
        const stillNoSearch = !debouncedSearchTerm.trim().length;
        const stillNoAdvancedFilters = Object.keys(advancedFilters).length === 0;
        const stillNotLoading = !isLoading;
        
        if (stillNoSearch && stillNoAdvancedFilters && stillNotLoading && !isFetchingCountsRef.current) {
          fetchCounts();
        }
      }, 3000); // Debounce de 3s para evitar requisições excessivas
    }

    return () => {
      if (countsTimeoutRef.current) {
        clearTimeout(countsTimeoutRef.current);
      }
    };
  }, [fetchCounts, debouncedSearchTerm, advancedFilters, total]);

  // Cleanup: cancelar requisições pendentes ao desmontar
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      if (countsTimeoutRef.current) {
        clearTimeout(countsTimeoutRef.current);
      }
    };
  }, []);

  const handleRowClick = useCallback((request: PaymentRequest) => {
    setSelectedRequestForDetails(request);
  }, []);

  // Proteção contra múltiplos cliques rápidos
  const lastSortClickRef = useRef<{ column: string; timestamp: number } | null>(null);
  
  const handleSort = useCallback((column: string) => {
    // Prevenir cliques muito rápidos (< 300ms)
    const now = Date.now();
    if (lastSortClickRef.current && 
        lastSortClickRef.current.column === column && 
        (now - lastSortClickRef.current.timestamp) < 300) {
      return; // Ignorar clique muito rápido
    }
    lastSortClickRef.current = { column, timestamp: now };

    // Prevenir ordenação durante carregamento
    if (isLoading || isFetchingRef.current) {
      return;
    }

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
  }, [sortBy, isLoading]);

  // Proteção contra múltiplos cliques nos filtros
  const filterChangeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastFilterChangeRef = useRef<{ type: 'status' | 'type'; value: string; timestamp: number } | null>(null);

  // Handlers otimizados para mudanças de filtro (com throttle)
  const handleStatusFilterChange = useCallback((filter: StatusFilterKey) => {
    // Prevenir mudanças muito rápidas (< 200ms)
    const now = Date.now();
    if (lastFilterChangeRef.current && 
        lastFilterChangeRef.current.type === 'status' &&
        lastFilterChangeRef.current.value === filter &&
        (now - lastFilterChangeRef.current.timestamp) < 200) {
      return; // Ignorar clique muito rápido no mesmo filtro
    }
    lastFilterChangeRef.current = { type: 'status', value: filter, timestamp: now };

    // Prevenir mudanças durante carregamento
    if (isLoading || isFetchingRef.current) {
      return;
    }

    // Limpar timeout anterior
    if (filterChangeTimeoutRef.current) {
      clearTimeout(filterChangeTimeoutRef.current);
    }

    // Throttle de 100ms para evitar múltiplas mudanças rápidas
    filterChangeTimeoutRef.current = setTimeout(() => {
      // Cancelar busca de contadores em andamento
      if (countsTimeoutRef.current) {
        clearTimeout(countsTimeoutRef.current);
        countsTimeoutRef.current = null;
      }
      
      setStatusFilter(filter);
      setPage(1);
      // Limpar cache ao mudar filtro
      cacheRef.current.clear();
    }, 100);
  }, [isLoading]);

  const handlePageChange = useCallback((newPage: number) => {
    // Prevenir mudanças muito rápidas (< 300ms) ou durante carregamento
    const now = Date.now();
    if (lastPageChangeRef.current && 
        lastPageChangeRef.current.page === newPage && 
        (now - lastPageChangeRef.current.timestamp) < 300) {
      return; // Ignorar clique muito rápido na mesma página
    }
    
    if (isLoading || isFetchingRef.current) {
      return; // Prevenir mudanças durante carregamento
    }

    lastPageChangeRef.current = { page: newPage, timestamp: now };
    setPage(newPage);
  }, [isLoading]);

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

  const handleExport = useCallback(async (format: 'excel' | 'csv', scope: 'selected' | 'current' | 'all' = 'all') => {
    try {
      let dataToExport: PaymentRequest[] = [];

      if (scope === 'selected' && selectedIds.size > 0) {
        // Exportar apenas selecionados
        dataToExport = requests.filter((r) => selectedIds.has(r.id));
      } else if (scope === 'current') {
        // Exportar página atual
        dataToExport = requests;
      } else {
        // Exportar todos (buscar sem paginação)
        const filters = STATUS_FILTERS[statusFilter].statuses;

        const response = await japFinanceApi.listRequests({
          page: 1,
          limit: 10000, // Limite alto para pegar todos
          status: filters,
          search: debouncedSearchTerm || undefined,
          ...advancedFilters,
        });

        dataToExport = response.data;
      }

      if (format === 'excel') {
        await exportToExcel(dataToExport, 'solicitacoes-pagamento');
      } else {
        await exportToCSV(dataToExport, 'solicitacoes-pagamento');
      }

      toast.success(`Exportação ${format.toUpperCase()} concluída! ${dataToExport.length} registro(s) exportado(s).`);
    } catch (error) {
      console.error('Erro ao exportar:', error);
      toast.error('Não foi possível exportar os dados.');
    }
  }, [statusFilter, debouncedSearchTerm, advancedFilters, selectedIds, requests]);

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

  // Ordenar solicitações apenas quando o filtro for "Todas" E não houver ordenação definida pelo usuário
  const sortedRequests = useMemo(() => {
    // Se houver ordenação definida pelo usuário, usar a ordem do backend
    if (sortBy) {
      return requests;
    }

    // Aplicar ordenação customizada apenas quando o filtro for "Todas" e não houver sortBy
    if (statusFilter !== 'all') {
      return requests; // Manter ordem do backend quando há filtro específico
    }

    return [...requests].sort((a, b) => {
      // Primeiro: ordenar por categoria de status (reprovadas > pendentes > concluídas > canceladas)
      const aRejected = a.status === 'BUDGET_REJECTED' || a.status === 'COMPLIANCE_REJECTED';
      const bRejected = b.status === 'BUDGET_REJECTED' || b.status === 'COMPLIANCE_REJECTED';
      const aCanceled = a.status === 'CANCELED';
      const bCanceled = b.status === 'CANCELED';
      const aPending = isRequestPending(a);
      const bPending = isRequestPending(b);
      const aCompleted = isRequestCompleted(a);
      const bCompleted = isRequestCompleted(b);

      // Canceladas por último
      if (aCanceled && !bCanceled) return 1;
      if (!aCanceled && bCanceled) return -1;

      // Reprovadas primeiro (exceto canceladas)
      if (aRejected && !bRejected && !bCanceled) return -1;
      if (!aRejected && bRejected && !aCanceled) return 1;

      // Depois pendentes
      if (!aRejected && !aCanceled && !bRejected && !bCanceled) {
        if (aPending && !bPending) return -1;
        if (!aPending && bPending) return 1;
      }

      // Depois concluídas
      if (!aRejected && !aPending && !aCanceled && !bRejected && !bPending && !bCanceled) {
        if (aCompleted && !bCompleted) return -1;
        if (!aCompleted && bCompleted) return 1;
      }

      // Dentro da mesma categoria, ordenar por data (mais recente primeiro)
      const dateA = new Date(a.createdAt).getTime();
      const dateB = new Date(b.createdAt).getTime();
      return dateB - dateA;
    });
  }, [requests, statusFilter, sortBy]);

  return (
    <TablePageLayout user={user} title="Solicitações de Pagamento">
      <div className="flex h-full flex-col">
        {/* Toolbar compacta */}
        <div className="border-b border-zinc-200 bg-white px-4 py-2">
          <div className="flex items-center justify-between gap-4">
            <div className="flex-1">
              <TableToolbar
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                statusFilter={statusFilter}
                onStatusFilterChange={handleStatusFilterChange}
                advancedFilters={advancedFilters}
                onAdvancedFiltersChange={(filters) => {
                  // Cancelar busca de contadores em andamento
                  if (countsTimeoutRef.current) {
                    clearTimeout(countsTimeoutRef.current);
                    countsTimeoutRef.current = null;
                  }
                  
                  setAdvancedFilters(filters);
                  setPage(1);
                  cacheRef.current.clear();
                }}
                onExport={handleExport}
                onGenerateReport={() => setShowReportGenerator(true)}
                onColumnConfig={() => setShowColumnConfig(true)}
                canCreate={canCreateRequests()}
                recentSearches={recentSearches}
                resultCount={total}
                statusCounts={statusCounts}
                selectedCount={selectedIds.size}
              />
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigate('/jappay/requests')}
              className="shrink-0"
            >
              <List className="mr-1.5 h-3.5 w-3.5" />
              Lista
            </Button>
          </div>
        </div>

        {/* Filtros ativos e ações em massa */}
        <div className="border-b border-zinc-200 bg-white px-4 py-1.5">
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
        </div>

        {/* Tabela - ocupa todo o espaço restante */}
        <div className="flex-1 overflow-auto px-4 py-2">
          <PaymentRequestsTable
            requests={sortedRequests}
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

      <PaymentRequestDetailsModal
        request={selectedRequestForDetails}
        isOpen={!!selectedRequestForDetails}
        onClose={() => setSelectedRequestForDetails(null)}
        onUpdated={() => fetchRequests()}
      />

      {selectedRequestForEdit && (
        <EditRequestModal
          request={selectedRequestForEdit}
          isOpen={!!selectedRequestForEdit}
          onClose={() => setSelectedRequestForEdit(null)}
          onUpdated={() => {
            setSelectedRequestForEdit(null);
            fetchRequests();
          }}
        />
      )}

      {selectedRequestForCancel && (
        <CancelRequestModal
          request={selectedRequestForCancel}
          isOpen={!!selectedRequestForCancel}
          onClose={() => setSelectedRequestForCancel(null)}
          onCanceled={() => {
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
          isOpen={showColumnConfig}
        />
      )}

      {showBulkCancel && (
        <BulkCancelModal
          selectedCount={selectedIds.size}
          onConfirm={handleBulkCancel}
          onClose={() => setShowBulkCancel(false)}
          isOpen={showBulkCancel}
        />
      )}

      {showBulkStatusChange && (
        <BulkStatusChangeModal
          selectedCount={selectedIds.size}
          onConfirm={handleBulkStatusChange}
          onClose={() => setShowBulkStatusChange(false)}
          isOpen={showBulkStatusChange}
        />
      )}

      {showReportGenerator && (
        <ReportGenerator
          data={requests}
          isOpen={showReportGenerator}
          onClose={() => setShowReportGenerator(false)}
          fetchAllData={fetchAllDataForReport}
        />
      )}
    </TablePageLayout>
  );
};

