import { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ListPaymentRequestsQuery, PaymentRequestStatus, PaymentRequestType, PaymentMethod } from '../services/types';

export interface UnifiedFilters extends Partial<ListPaymentRequestsQuery> {
  // Filtros rápidos
  statusFilter?: 'all' | 'pending' | 'completed' | 'rejected';
  requestTypeFilter?: 'all' | PaymentRequestType;
  paymentMethodFilter?: 'all' | PaymentMethod;
  requesterId?: string;
  
  // Filtros contextuais (podem variar por módulo)
  complianceStatus?: 'pending' | 'approved' | 'rejected';
  schedulingStatus?: 'pending' | 'scheduled' | 'paid';
}

interface UseUnifiedFiltersOptions {
  moduleKey?: string; // Chave para persistência no localStorage (ex: 'payment-requests', 'compliance')
  syncWithUrl?: boolean; // Sincronizar filtros com query params da URL
  defaultFilters?: Partial<UnifiedFilters>;
}

export const useUnifiedFilters = (options: UseUnifiedFiltersOptions = {}) => {
  const { moduleKey = 'default', syncWithUrl = true, defaultFilters = {} } = options;
  const [searchParams, setSearchParams] = useSearchParams();
  
  // Estado local dos filtros
  const [filters, setFilters] = useState<UnifiedFilters>(() => {
    // Tentar carregar do localStorage primeiro
    if (moduleKey) {
      try {
        const saved = localStorage.getItem(`jappay-filters-${moduleKey}`);
        if (saved) {
          const parsed = JSON.parse(saved);
          return { ...defaultFilters, ...parsed };
        }
      } catch (error) {
        console.warn('Erro ao carregar filtros do localStorage:', error);
      }
    }
    
    // Tentar carregar da URL
    if (syncWithUrl) {
      const urlFilters = parseFiltersFromUrl(searchParams);
      if (Object.keys(urlFilters).length > 0) {
        return { ...defaultFilters, ...urlFilters };
      }
    }
    
    return defaultFilters;
  });

  // Salvar filtros no localStorage
  useEffect(() => {
    if (moduleKey) {
      try {
        localStorage.setItem(`jappay-filters-${moduleKey}`, JSON.stringify(filters));
      } catch (error) {
        console.warn('Erro ao salvar filtros no localStorage:', error);
      }
    }
  }, [filters, moduleKey]);

  // Sincronizar com URL
  useEffect(() => {
    if (syncWithUrl) {
      const urlParams = new URLSearchParams(searchParams);
      updateUrlFromFilters(filters, urlParams);
      setSearchParams(urlParams, { replace: true });
    }
  }, [filters, syncWithUrl, setSearchParams]);

  // Converter filtros para formato da API
  const apiFilters = useMemo(() => {
    const api: Partial<ListPaymentRequestsQuery> = {};
    
    // Status
    if (filters.statusFilter && filters.statusFilter !== 'all') {
      api.status = getStatusesFromFilter(filters.statusFilter);
    } else if (filters.status) {
      api.status = filters.status;
    }
    
    // Tipo de solicitação
    if (filters.requestTypeFilter && filters.requestTypeFilter !== 'all') {
      api.requestType = filters.requestTypeFilter;
    } else if (filters.requestType) {
      api.requestType = filters.requestType;
    }
    
    // Método de pagamento
    if (filters.paymentMethodFilter && filters.paymentMethodFilter !== 'all') {
      api.paymentMethod = filters.paymentMethodFilter;
    } else if (filters.paymentMethod) {
      api.paymentMethod = filters.paymentMethod;
    }
    
    // Outros filtros
    if (filters.search) api.search = filters.search;
    if (filters.costCenter) api.costCenter = filters.costCenter;
    if (filters.supplierName) api.supplierName = filters.supplierName;
    if (filters.dueStart) api.dueStart = filters.dueStart;
    if (filters.dueEnd) api.dueEnd = filters.dueEnd;
    if (filters.createdStart) api.createdStart = filters.createdStart;
    if (filters.createdEnd) api.createdEnd = filters.createdEnd;
    if (filters.paidStart) api.paidStart = filters.paidStart;
    if (filters.paidEnd) api.paidEnd = filters.paidEnd;
    if (filters.amountMin !== undefined) api.amountMin = filters.amountMin;
    if (filters.amountMax !== undefined) api.amountMax = filters.amountMax;
    if (filters.sortBy) api.sortBy = filters.sortBy;
    if (filters.sortOrder) api.sortOrder = filters.sortOrder;
    if (filters.excludePaymentMethod) api.excludePaymentMethod = filters.excludePaymentMethod;
    
    return api;
  }, [filters]);

  // Atualizar filtros
  const updateFilters = useCallback((newFilters: Partial<UnifiedFilters>) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
  }, []);

  // Limpar todos os filtros
  const clearFilters = useCallback(() => {
    setFilters(defaultFilters);
    if (moduleKey) {
      localStorage.removeItem(`jappay-filters-${moduleKey}`);
    }
  }, [defaultFilters, moduleKey]);

  // Limpar filtros específicos
  const clearFilter = useCallback((key: keyof UnifiedFilters) => {
    setFilters(prev => {
      const updated = { ...prev };
      delete updated[key];
      return updated;
    });
  }, []);

  // Verificar se há filtros ativos
  const hasActiveFilters = useMemo(() => {
    const defaultKeys = Object.keys(defaultFilters);
    return Object.keys(filters).some(key => {
      if (defaultKeys.includes(key)) {
        return filters[key as keyof UnifiedFilters] !== defaultFilters[key as keyof UnifiedFilters];
      }
      return filters[key as keyof UnifiedFilters] !== undefined && 
             filters[key as keyof UnifiedFilters] !== '' &&
             filters[key as keyof UnifiedFilters] !== 'all';
    });
  }, [filters, defaultFilters]);

  // Contar filtros ativos
  const activeFiltersCount = useMemo(() => {
    return Object.keys(filters).filter(key => {
      const value = filters[key as keyof UnifiedFilters];
      return value !== undefined && 
             value !== '' && 
             value !== 'all' &&
             !(Array.isArray(value) && value.length === 0);
    }).length;
  }, [filters]);

  return {
    filters,
    apiFilters,
    updateFilters,
    clearFilters,
    clearFilter,
    hasActiveFilters,
    activeFiltersCount,
  };
};

// Funções auxiliares

function getStatusesFromFilter(filter: 'pending' | 'completed' | 'rejected'): PaymentRequestStatus[] {
  switch (filter) {
    case 'pending':
      return ['SUBMITTED', 'BUDGET_APPROVED', 'BUDGET_WARNING', 'COMPLIANCE_PENDING', 'AWAITING_SCHEDULING', 'SCHEDULED'];
    case 'completed':
      return ['PAID', 'CLOSED'];
    case 'rejected':
      return ['BUDGET_REJECTED', 'COMPLIANCE_REJECTED', 'CANCELED'];
    default:
      return [];
  }
}

function parseFiltersFromUrl(searchParams: URLSearchParams): Partial<UnifiedFilters> {
  const filters: Partial<UnifiedFilters> = {};
  
  // Status
  const status = searchParams.get('status');
  if (status) {
    if (status === 'pending' || status === 'completed' || status === 'rejected') {
      filters.statusFilter = status;
    }
  }
  
  // Tipo
  const requestType = searchParams.get('requestType');
  if (requestType && ['INTERNAL', 'SUPPLIER', 'BILLS'].includes(requestType)) {
    filters.requestTypeFilter = requestType as PaymentRequestType;
  }
  
  // Método de pagamento
  const paymentMethod = searchParams.get('paymentMethod');
  if (paymentMethod && ['PIX', 'BOLETO', 'CARD', 'TED', 'TRANSFER', 'TEF', 'ENCONTRO_DE_CONTAS', 'ARQUIVO_BANCARIO'].includes(paymentMethod)) {
    filters.paymentMethodFilter = paymentMethod as PaymentMethod;
  }
  
  // Busca
  const search = searchParams.get('search');
  if (search) filters.search = search;
  
  // Centro de custo
  const costCenter = searchParams.get('costCenter');
  if (costCenter) filters.costCenter = costCenter;
  
  // Fornecedor
  const supplierName = searchParams.get('supplierName');
  if (supplierName) filters.supplierName = supplierName;
  
  // Datas
  const dueStart = searchParams.get('dueStart');
  if (dueStart) filters.dueStart = dueStart;
  
  const dueEnd = searchParams.get('dueEnd');
  if (dueEnd) filters.dueEnd = dueEnd;
  
  const createdStart = searchParams.get('createdStart');
  if (createdStart) filters.createdStart = createdStart;
  
  const createdEnd = searchParams.get('createdEnd');
  if (createdEnd) filters.createdEnd = createdEnd;
  
  const paidStart = searchParams.get('paidStart');
  if (paidStart) filters.paidStart = paidStart;
  
  const paidEnd = searchParams.get('paidEnd');
  if (paidEnd) filters.paidEnd = paidEnd;
  
  // Valores
  const amountMin = searchParams.get('amountMin');
  if (amountMin) filters.amountMin = parseFloat(amountMin);
  
  const amountMax = searchParams.get('amountMax');
  if (amountMax) filters.amountMax = parseFloat(amountMax);
  
  return filters;
}

function updateUrlFromFilters(filters: UnifiedFilters, urlParams: URLSearchParams) {
  // Limpar parâmetros relacionados a filtros
  const filterKeys = [
    'status', 'requestType', 'paymentMethod', 'search', 'costCenter', 'supplierName',
    'dueStart', 'dueEnd', 'createdStart', 'createdEnd', 'paidStart', 'paidEnd', 'amountMin', 'amountMax'
  ];
  filterKeys.forEach(key => urlParams.delete(key));
  
  // Adicionar filtros ativos
  if (filters.statusFilter && filters.statusFilter !== 'all') {
    urlParams.set('status', filters.statusFilter);
  }
  
  if (filters.requestTypeFilter && filters.requestTypeFilter !== 'all') {
    urlParams.set('requestType', filters.requestTypeFilter);
  }
  
  if (filters.paymentMethodFilter && filters.paymentMethodFilter !== 'all') {
    urlParams.set('paymentMethod', filters.paymentMethodFilter);
  }
  
  if (filters.search) urlParams.set('search', filters.search);
  if (filters.costCenter) urlParams.set('costCenter', filters.costCenter);
  if (filters.supplierName) urlParams.set('supplierName', filters.supplierName);
  if (filters.dueStart) urlParams.set('dueStart', filters.dueStart);
  if (filters.dueEnd) urlParams.set('dueEnd', filters.dueEnd);
  if (filters.createdStart) urlParams.set('createdStart', filters.createdStart);
  if (filters.createdEnd) urlParams.set('createdEnd', filters.createdEnd);
  if (filters.paidStart) urlParams.set('paidStart', filters.paidStart);
  if (filters.paidEnd) urlParams.set('paidEnd', filters.paidEnd);
  if (filters.amountMin !== undefined) urlParams.set('amountMin', filters.amountMin.toString());
  if (filters.amountMax !== undefined) urlParams.set('amountMax', filters.amountMax.toString());
}
