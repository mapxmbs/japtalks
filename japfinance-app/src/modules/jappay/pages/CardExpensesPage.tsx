import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard, FileText, Search, Eye, ChevronDown, ChevronUp, Calendar, Clock, Check, Package, FileSpreadsheet } from 'lucide-react';
import toast from 'react-hot-toast';
import { japFinanceApi } from '../../../services/japFinanceApi';
import { useModulePermissions } from '../../../contexts/ModulePermissionContext';
import {
  ListPaymentRequestsQuery,
  PaymentRequest,
  PaymentRequestStatus,
} from '../../../services/types';
import { PaymentRequestCard } from '../../../components/requests/PaymentRequestCard';
import { PaymentRequestDetailsModal } from '../../../components/requests/PaymentRequestDetailsModal';
import { PaymentRequestHistoryModal } from '../../../components/requests/PaymentRequestHistoryModal';
import { EmptyState } from '../../../components/ui/EmptyState';
import { SearchBar } from '../../../components/ui/SearchBar';
import { FilterTab, FilterTabs } from '../../../components/ui/FilterTabs';
import { CardPagination } from '../../../components/ui/CardPagination';
import { AdvancedFilters } from '../../../components/filters/AdvancedFilters';
import { QuickDateFilter } from '../../../components/filters/QuickDateFilter';
import { ReportGenerator } from '../../../components/reports/ReportGenerator';
import { formatCurrencyBRL } from '../../../utils/transformers';
import { MetricCard } from '../../../components/ui/MetricCard';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { Button } from '../../../components/ui/Button';
import { OverlayModal } from '../../../components/ui/OverlayModal';
import clsx from 'clsx';

type StatusFilterKey = 'all' | 'pending' | 'paid' | 'rejected';

const STATUS_FILTERS: Record<StatusFilterKey, { label: string; statuses?: PaymentRequestStatus[] }> = {
  all: { label: 'Todas' },
  pending: {
    label: 'Pendentes',
    statuses: ['SUBMITTED', 'BUDGET_APPROVED', 'BUDGET_WARNING', 'COMPLIANCE_PENDING', 'AWAITING_SCHEDULING'],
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
  { id: 'paid', label: 'Pagas', variant: 'success' },
  { id: 'rejected', label: 'Reprovadas', variant: 'danger' },
];

export const CardExpensesPage = () => {
  const navigate = useNavigate();
  const { canViewAllRequests } = useModulePermissions();
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilterKey>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [sortBy, setSortBy] = useState<string>('dueDate');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [selectedRequestForDetails, setSelectedRequestForDetails] = useState<PaymentRequest | null>(null);
  const [selectedRequestForHistory, setSelectedRequestForHistory] = useState<PaymentRequest | null>(null);
  const [advancedFilters, setAdvancedFilters] = useState<Partial<ListPaymentRequestsQuery>>({});
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [showReportGenerator, setShowReportGenerator] = useState(false);
  const [markingInvoiceAsPaid, setMarkingInvoiceAsPaid] = useState<string | null>(null);
  const [invoiceToMarkAsPaid, setInvoiceToMarkAsPaid] = useState<{ dueDate: string; expenses: PaymentRequest[]; cardId?: string; cardLastDigits?: string } | null>(null);
  const [paymentDate, setPaymentDate] = useState<string>('');

  const fetchRequests = useCallback(async (page: number = 1) => {
    try {
      setIsLoading(true);
      const filters = STATUS_FILTERS[statusFilter].statuses;

      const response = await japFinanceApi.listRequests({
        page,
        limit: 20,
        status: filters,
        search: searchTerm || undefined,
        // Filtrar apenas despesas de cartão
        paymentMethod: 'CARD',
        sortBy: sortBy || 'dueDate',
        sortOrder: sortBy ? sortOrder : 'asc',
        ...advancedFilters,
      });

      setRequests(response.data);
      setTotal(response.pagination?.total || response.data.length);
    } catch (error) {
      console.error(error);
      toast.error('Não foi possível carregar as despesas de cartão.');
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, searchTerm, advancedFilters, sortBy, sortOrder]);

  // Função para buscar todos os dados para relatório (ignorando paginação)
  const fetchAllDataForReport = useCallback(async (): Promise<PaymentRequest[]> => {
    const filters = STATUS_FILTERS[statusFilter].statuses;
    const allRequests: PaymentRequest[] = [];
    let currentPageNum = 1;
    let hasMore = true;
    const maxLimit = 100;

    try {
      while (hasMore) {
        const response = await japFinanceApi.listRequests({
          status: filters,
          page: currentPageNum,
          limit: maxLimit,
          search: searchTerm || undefined,
          paymentMethod: 'CARD',
          sortBy: sortBy || 'dueDate',
          sortOrder: sortBy ? sortOrder : 'asc',
          ...advancedFilters,
        });

        allRequests.push(...response.data);
        const totalPages = Math.ceil((response.pagination?.total || 0) / maxLimit);
        hasMore = currentPageNum < totalPages && response.data.length === maxLimit;
        currentPageNum++;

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
  }, [statusFilter, searchTerm, advancedFilters, sortBy, sortOrder]);

  useEffect(() => {
    setCurrentPage(1);
    fetchRequests(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, searchTerm, advancedFilters, sortBy, sortOrder]);

  const summary = useMemo(() => {
    const total = requests.length;
    const pending = requests.filter((r) => 
      ['SUBMITTED', 'BUDGET_APPROVED', 'BUDGET_WARNING', 'COMPLIANCE_PENDING', 'AWAITING_SCHEDULING'].includes(r.status)
    ).length;
    const paid = requests.filter((r) => ['PAID', 'CLOSED'].includes(r.status)).length;
    const totalValue = requests.reduce((sum, r) => sum + r.grossAmount, 0);
    const paidValue = requests
      .filter((r) => ['PAID', 'CLOSED'].includes(r.status))
      .reduce((sum, r) => sum + r.grossAmount, 0);

    return { total, pending, paid, totalValue, paidValue };
  }, [requests]);

  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [localSortBy, setLocalSortBy] = useState<'date' | 'value' | 'supplier'>('date');
  const [localSortOrder, setLocalSortOrder] = useState<'asc' | 'desc'>('desc');

  // Função helper para calcular data de vencimento da fatura baseado na data da transação
  const calculateCardInvoiceDueDate = (transactionDate: Date): Date => {
    const invoiceDueDate = new Date(transactionDate.getFullYear(), transactionDate.getMonth() + 2, 0);
    invoiceDueDate.setHours(23, 59, 59, 999);
    return invoiceDueDate;
  };

  // Agrupar despesas primeiro por mês/ano da fatura, depois por cartão
  // Estrutura: { monthYear: { cardIdentifier: expenses[] } }
  const groupedByDateAndCard = useMemo(() => {
    const groupsByMonth: Record<string, Record<string, { request: PaymentRequest; installments?: any[] }[]>> = {};
    
    requests.forEach((request) => {
      // Identificar o cartão: usar cardLastDigits como identificador principal
      const cardIdentifier = request.cardLastDigits || 'Sem cartão';
      
      // Se a despesa tem parcelas, agrupar cada parcela na sua fatura correspondente
      if (request.installments && request.installments.length > 0) {
        request.installments.forEach((installment) => {
          // Calcular fatura baseado na data da parcela
          const installmentDate = new Date(installment.dueDate);
          if (isNaN(installmentDate.getTime())) return;
          
          const invoiceDueDate = calculateCardInvoiceDueDate(installmentDate);
          const year = invoiceDueDate.getFullYear();
          const month = invoiceDueDate.getMonth() + 1;
          const monthYear = `${year}-${String(month).padStart(2, '0')}`;
          
          // Inicializar estrutura se necessário
          if (!groupsByMonth[monthYear]) {
            groupsByMonth[monthYear] = {};
          }
          if (!groupsByMonth[monthYear][cardIdentifier]) {
            groupsByMonth[monthYear][cardIdentifier] = [];
          }
          
          // Verificar se a despesa já está no grupo
          const existingEntry = groupsByMonth[monthYear][cardIdentifier].find(entry => entry.request.id === request.id);
          if (existingEntry) {
            // Adicionar parcela à lista de parcelas do grupo
            if (!existingEntry.installments) {
              existingEntry.installments = [];
            }
            existingEntry.installments.push(installment);
          } else {
            // Adicionar nova entrada com apenas esta parcela
            groupsByMonth[monthYear][cardIdentifier].push({
              request,
              installments: [installment]
            });
          }
        });
      } else {
        // Despesa sem parcelas: usar lógica antiga
        let dateForGrouping: Date;
        if (request.cardInvoiceDueDate) {
          dateForGrouping = new Date(request.cardInvoiceDueDate);
          if (isNaN(dateForGrouping.getTime())) {
            if (request.dueDate) {
              const transactionDate = new Date(request.dueDate);
              if (!isNaN(transactionDate.getTime())) {
                dateForGrouping = calculateCardInvoiceDueDate(transactionDate);
              } else {
                dateForGrouping = new Date();
              }
            } else {
              dateForGrouping = new Date();
            }
          }
        } else if (request.dueDate) {
          const transactionDate = new Date(request.dueDate);
          if (!isNaN(transactionDate.getTime())) {
            dateForGrouping = calculateCardInvoiceDueDate(transactionDate);
          } else {
            dateForGrouping = new Date();
          }
        } else {
          dateForGrouping = new Date();
        }
        
        if (isNaN(dateForGrouping.getTime())) {
          dateForGrouping = new Date();
        }
        
        const year = dateForGrouping.getFullYear();
        const month = dateForGrouping.getMonth() + 1;
        const monthYear = `${year}-${String(month).padStart(2, '0')}`;
        
        // Inicializar estrutura se necessário
        if (!groupsByMonth[monthYear]) {
          groupsByMonth[monthYear] = {};
        }
        if (!groupsByMonth[monthYear][cardIdentifier]) {
          groupsByMonth[monthYear][cardIdentifier] = [];
        }
        
        groupsByMonth[monthYear][cardIdentifier].push({
          request,
          installments: undefined // Sem parcelas
        });
      }
    });

    // Ordenar despesas dentro de cada grupo de cartão
    Object.keys(groupsByMonth).forEach((monthYear) => {
      Object.keys(groupsByMonth[monthYear]).forEach((cardIdentifier) => {
        groupsByMonth[monthYear][cardIdentifier].sort((a, b) => {
          const requestA = a.request;
          const requestB = b.request;
          if (localSortBy === 'date') {
            const dateA = new Date(requestA.createdAt).getTime();
            const dateB = new Date(requestB.createdAt).getTime();
            return localSortOrder === 'asc' ? dateA - dateB : dateB - dateA;
          } else if (localSortBy === 'value') {
            // Para despesas com parcelas, somar apenas as parcelas do grupo
            const valueA = a.installments 
              ? a.installments.reduce((sum, inst) => sum + (inst.amount || 0), 0)
              : (requestA.amount || requestA.grossAmount);
            const valueB = b.installments 
              ? b.installments.reduce((sum, inst) => sum + (inst.amount || 0), 0)
              : (requestB.amount || requestB.grossAmount);
            return localSortOrder === 'asc' ? valueA - valueB : valueB - valueA;
          } else {
            const supplierA = (requestA.supplierName || '').toLowerCase();
            const supplierB = (requestB.supplierName || '').toLowerCase();
            return localSortOrder === 'asc' 
              ? supplierA.localeCompare(supplierB)
              : supplierB.localeCompare(supplierA);
          }
        });
      });
    });

    // Converter para estrutura plana: [monthYear, cardIdentifier, expenses][]
    // Ordenar primeiro por mês (mais recente primeiro), depois por cartão
    const sortedGroups: Array<[string, string, { request: PaymentRequest; installments?: any[] }[]]> = [];
    
    // Ordenar meses (mais recente primeiro)
    const sortedMonths = Object.keys(groupsByMonth).sort((a, b) => {
      if (a === 'Sem data') return 1;
      if (b === 'Sem data') return -1;
      return new Date(b).getTime() - new Date(a).getTime();
    });
    
    sortedMonths.forEach((monthYear) => {
      // Ordenar cartões dentro de cada mês
      const sortedCards = Object.keys(groupsByMonth[monthYear]).sort();
      sortedCards.forEach((cardIdentifier) => {
        sortedGroups.push([monthYear, cardIdentifier, groupsByMonth[monthYear][cardIdentifier]]);
      });
    });

    return sortedGroups;
  }, [requests, localSortBy, localSortOrder]);

  // Expandir todos os grupos por padrão
  useEffect(() => {
    if (groupedByDateAndCard.length > 0 && expandedGroups.size === 0) {
      setExpandedGroups(new Set(groupedByDateAndCard.map(([monthYear, cardIdentifier]) => `${monthYear}|${cardIdentifier}`)));
    }
  }, [groupedByDateAndCard]);

  const toggleGroup = (key: string) => {
    setExpandedGroups((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(key)) {
        newSet.delete(key);
      } else {
        newSet.add(key);
      }
      return newSet;
    });
  };

  const isGroupExpanded = (key: string) => expandedGroups.has(key);

  // Obter informações do grupo a partir da chave (agora formato: monthYear|cardIdentifier)
  const parseGroupKey = (monthYear: string, cardIdentifier: string) => {
    const cardLastDigits = cardIdentifier || 'Sem cartão';
    
    // Garantir que monthYear está no formato correto
    let dateString = 'Sem data';
    if (monthYear && /^\d{4}-\d{2}$/.test(monthYear)) {
      dateString = monthYear;
    } else if (monthYear) {
      // Tentar extrair mês/ano de outros formatos
      const match = monthYear.match(/(\d{4})[-\/](\d{1,2})/);
      if (match) {
        const year = match[1];
        const month = match[2].padStart(2, '0');
        dateString = `${year}-${month}`;
      } else {
        dateString = 'Sem data';
      }
    }
    
    return { 
      cardLastDigits, 
      monthYear: dateString !== 'Sem data' ? dateString : null,
      dateString
    };
  };

  // Helper para extrair requests do formato agrupado
  const getRequestsFromGroup = (expenses: { request: PaymentRequest; installments?: any[] }[]): PaymentRequest[] => {
    return expenses.map(e => e.request);
  };

  // Helper para calcular valor total considerando parcelas
  const getTotalAmount = (expenses: { request: PaymentRequest; installments?: any[] }[]): number => {
    return expenses.reduce((sum, entry) => {
      if (entry.installments && entry.installments.length > 0) {
        // Somar apenas parcelas não pagas do grupo
        return sum + entry.installments
          .filter(inst => !inst.paidAt)
          .reduce((instSum, inst) => instSum + (inst.amount || 0), 0);
      }
      return sum + (entry.request.amount || entry.request.grossAmount || 0);
    }, 0);
  };

  // Verificar status da fatura usando cardInvoiceStatus se disponível
  const getInvoiceStatus = (expenses: { request: PaymentRequest; installments?: any[] }[]): 'PENDING' | 'PAID' | 'OVERDUE' => {
    const requests = getRequestsFromGroup(expenses);
    // Se todas as despesas têm o mesmo status de fatura, usar ele
    const statuses = requests.map(e => e.cardInvoiceStatus).filter(Boolean);
    if (statuses.length > 0 && statuses.every(s => s === statuses[0])) {
      return statuses[0] as 'PENDING' | 'PAID' | 'OVERDUE';
    }
    
    // Se todas estão pagas, retornar PAID
    const allPaid = requests.every(e => e.status === 'PAID' || e.status === 'CLOSED');
    if (allPaid) return 'PAID';
    
    // Verificar se está vencida baseado na data
    const firstExpense = expenses[0];
    if (!firstExpense) return 'PENDING';
    
    const request = firstExpense.request;
    const invoiceDueDate = request.cardInvoiceDueDate || request.dueDate;
    if (invoiceDueDate) {
      const dueDate = new Date(invoiceDueDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      dueDate.setHours(0, 0, 0, 0);
      
      if (dueDate < today) return 'OVERDUE';
    }
    
    return 'PENDING';
  };

  // Verificar status da fatura para exibição visual
  // Usa invoiceStatus se fornecido, senão calcula baseado na data
  const getDateStatus = (dateString: string, invoiceStatus?: 'PENDING' | 'PAID' | 'OVERDUE'): 'current' | 'upcoming' | 'past' | 'no-date' | 'paid' => {
    if (invoiceStatus === 'PAID') return 'paid';
    if (dateString === 'Sem data') return 'no-date';
    if (invoiceStatus === 'OVERDUE') return 'past';
    
    // Se for formato YYYY-MM, calcular baseado no último dia do mês
    let date: Date;
    if (/^\d{4}-\d{2}$/.test(dateString)) {
      const [year, month] = dateString.split('-').map(Number);
      date = new Date(year, month, 0); // Último dia do mês
    } else {
      date = new Date(dateString);
    }
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    date.setHours(0, 0, 0, 0);
    
    const diffTime = date.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    // Para despesas de cartão, não usar "vencida", apenas "passada", "atual" ou "futura"
    if (diffDays < 0) return 'past'; // Fatura passada (não "vencida")
    if (diffDays <= 7) return 'current'; // Fatura atual/próxima
    return 'upcoming'; // Fatura futura
  };

  const formatDate = (dateString: string | null | undefined): string => {
    if (!dateString || dateString === 'Sem data' || dateString === 'null' || dateString === 'undefined') {
      return 'Sem data';
    }
    
    // Se for formato YYYY-MM (mês/ano), formatar como mês/ano
    if (/^\d{4}-\d{2}$/.test(dateString)) {
      const [year, month] = dateString.split('-').map(Number);
      if (isNaN(year) || isNaN(month) || month < 1 || month > 12) {
        return 'Data inválida';
      }
      const date = new Date(year, month - 1, 1); // Mês é 0-indexed, então month - 1
      if (isNaN(date.getTime())) {
        return 'Data inválida';
      }
      return date.toLocaleDateString('pt-BR', { 
        year: 'numeric', 
        month: 'long'
      }).replace(/^\w/, (c) => c.toUpperCase());
    }
    
    // Caso contrário, formatar como data completa
    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
      // Tentar extrair mês/ano de outros formatos
      const dateMatch = dateString.match(/(\d{4})[-\/](\d{1,2})/);
      if (dateMatch) {
        const year = parseInt(dateMatch[1]);
        const month = parseInt(dateMatch[2]);
        if (!isNaN(year) && !isNaN(month) && month >= 1 && month <= 12) {
          const newDate = new Date(year, month - 1, 1);
          return newDate.toLocaleDateString('pt-BR', { 
            year: 'numeric', 
            month: 'long'
          }).replace(/^\w/, (c) => c.toUpperCase());
        }
      }
      return 'Data inválida';
    }
    return date.toLocaleDateString('pt-BR', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    }).replace(/^\w/, (c) => c.toUpperCase());
  };

  const formatShortDate = (dateString: string): string => {
    if (dateString === 'Sem data') return 'Sem data';
    const date = new Date(dateString);
    return date.toLocaleDateString('pt-BR');
  };

  const formatCardNumber = (lastDigits?: string | null): string => {
    if (!lastDigits) return '-';
    return `**** **** **** ${lastDigits}`;
  };

  const handleMarkInvoiceAsPaid = (monthYear: string, expenses: { request: PaymentRequest; installments?: any[] }[]) => {
    const requests = getRequestsFromGroup(expenses);
    const unpaidExpenses = requests.filter(e => e.status !== 'PAID' && e.status !== 'CLOSED');
    if (unpaidExpenses.length === 0) return;
    
    // Definir data padrão como hoje
    const today = new Date();
    const todayString = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    setPaymentDate(todayString);
    
    // Usar o monthYear diretamente (formato "YYYY-MM") ao invés de calcular data
    // Isso evita problemas de timezone
    // Usar apenas cardLastDigits (não precisamos mais de cardId)
    const cardLastDigits = requests[0]?.cardLastDigits || undefined;
    setInvoiceToMarkAsPaid({ dueDate: monthYear, expenses: requests, cardId: undefined, cardLastDigits });
  };

  const handleConfirmMarkAsPaid = async () => {
    if (!invoiceToMarkAsPaid || !paymentDate) {
      toast.error('Por favor, selecione uma data de pagamento.');
      return;
    }

    const { dueDate, expenses } = invoiceToMarkAsPaid;
    const unpaidExpenses = expenses.filter(e => e.status !== 'PAID' && e.status !== 'CLOSED');

    try {
      // Garantir que dueDate está no formato YYYY-MM
      // Se for uma data ISO, extrair apenas o mês/ano
      let monthYear = dueDate;
      if (dueDate.includes('T') || dueDate.includes('Z')) {
        // É uma data ISO, extrair YYYY-MM
        const date = new Date(dueDate);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        monthYear = `${year}-${month}`;
      } else if (!/^\d{4}-\d{2}$/.test(dueDate)) {
        // Se não for YYYY-MM, tentar converter
        const date = new Date(dueDate);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        monthYear = `${year}-${month}`;
      }

      setMarkingInvoiceAsPaid(monthYear);
      const cardLastDigits = invoiceToMarkAsPaid.cardLastDigits;
      // Usar o monthYear no formato YYYY-MM
      await japFinanceApi.markCardInvoiceAsPaid(monthYear, paymentDate, undefined, cardLastDigits);
      toast.success(`Fatura de cartão marcada como paga com sucesso! ${unpaidExpenses.length} despesa(s) atualizada(s).`);
      setInvoiceToMarkAsPaid(null);
      setPaymentDate('');
      fetchRequests();
    } catch (error: any) {
      console.error(error);
      toast.error(error?.response?.data?.message || 'Não foi possível marcar a fatura como paga.');
    } finally {
      setMarkingInvoiceAsPaid(null);
    }
  };

  const emptyDescription = useMemo(() => {
    if (isLoading) return 'Buscando despesas de cartão...';
    if (statusFilter === 'pending') {
      return 'Nenhuma despesa de cartão pendente.';
    }
    if (statusFilter === 'paid') {
      return 'Nenhuma despesa de cartão paga encontrada.';
    }
    return 'Nenhuma despesa de cartão encontrada para o filtro atual.';
  }, [statusFilter, isLoading]);

  return (
    <div className="space-y-6">
      {/* Header Principal */}
      <div className="flex flex-col gap-4">
        <div>
          <h1 className="text-3xl font-bold text-japhub-black">Despesas de Cartão</h1>
          <p className="text-sm text-japhub-gray-medium mt-1.5">
            Gerencie todas as compras registradas no cartão. Estas despesas não contabilizam em contas a pagar.
          </p>
        </div>

        {/* Filtros de Status */}
        <FilterTabs
          tabs={STATUS_TABS}
          activeTab={statusFilter}
          onChange={(tabId) => setStatusFilter(tabId as StatusFilterKey)}
          className="w-full"
        />
      </div>

      {/* Aviso de Permissão */}
      {!canViewAllRequests() && (
        <div className="rounded-xl border border-info-200 bg-info-50 p-4">
          <p className="text-sm text-info-800">
            <strong>Mostrando apenas suas despesas de cartão.</strong> Você só tem acesso às despesas que você criou.
          </p>
        </div>
      )}

      {/* Métricas Resumidas */}
      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Total de Despesas"
          value={`${summary.total}`}
          caption="Despesas registradas"
          icon={<CreditCard className="h-6 w-6" />}
        />
        <MetricCard
          title="Pendentes"
          value={`${summary.pending}`}
          caption="Aguardando processamento"
          icon={<FileText className="h-6 w-6" />}
        />
        <MetricCard
          title="Valor Total"
          value={formatCurrencyBRL(summary.totalValue)}
          caption="Soma de todas as despesas"
          icon={<CreditCard className="h-6 w-6" />}
        />
        <MetricCard
          title="Valor Pago"
          value={formatCurrencyBRL(summary.paidValue)}
          caption="Despesas processadas"
          icon={<CreditCard className="h-6 w-6" />}
        />
      </section>

      {/* Barra de Busca e Controles */}
      {requests.length > 0 && (
        <section className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
          <div className="flex-1 w-full sm:max-w-md">
            <SearchBar
              value={searchTerm}
              onChange={setSearchTerm}
              placeholder="Buscar por centro de custo, fornecedor ou descrição..."
              className="w-full"
            />
          </div>
          
          <QuickDateFilter
            onDateRangeChange={(start, end) => {
              setAdvancedFilters(prev => ({
                ...prev,
                dueStart: start,
                dueEnd: end,
              }));
            }}
            startDate={advancedFilters.dueStart}
            endDate={advancedFilters.dueEnd}
            label="Vencimento"
            className="shrink-0"
          />
          
          <div className="flex items-center gap-3 flex-wrap">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowAdvancedFilters(true)}
            >
              Filtros
            </Button>
            <Button
              variant="info"
              size="sm"
              onClick={() => setShowReportGenerator(true)}
              title="Gerar relatório"
            >
              <FileSpreadsheet className="h-4 w-4" />
              <span className="ml-2 hidden sm:inline">Relatório</span>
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
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-japhub-gray-medium whitespace-nowrap">Ordenar:</span>
              <select
                value={localSortBy}
                onChange={(e) => setLocalSortBy(e.target.value as 'date' | 'value' | 'supplier')}
                className="rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-sm text-japhub-black focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
              >
                <option value="date">Data</option>
                <option value="value">Valor</option>
                <option value="supplier">Fornecedor</option>
              </select>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setLocalSortOrder(localSortOrder === 'asc' ? 'desc' : 'asc')}
              className="text-japhub-gray-medium whitespace-nowrap"
            >
              {localSortOrder === 'asc' ? '↑ Crescente' : '↓ Decrescente'}
            </Button>
            <div className="text-sm text-japhub-gray-medium whitespace-nowrap">
              {(() => {
                // Contar meses únicos
                const uniqueMonths = new Set(groupedByDateAndCard.map(([monthYear]) => monthYear));
                const totalFaturas = groupedByDateAndCard.length;
                return `${totalFaturas} ${totalFaturas === 1 ? 'fatura' : 'faturas'} em ${uniqueMonths.size} ${uniqueMonths.size === 1 ? 'mês' : 'meses'}`;
              })()}
            </div>
          </div>
        </section>
      )}

      {requests.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title={isLoading ? 'Carregando despesas...' : 'Nenhuma despesa de cartão encontrada'}
          description={emptyDescription}
        />
      ) : (
        <>
          <div className="space-y-8">
            {/* Agrupar por mês primeiro */}
            {(() => {
            // Agrupar por mês
            const byMonth: Record<string, Array<[string, string, { request: PaymentRequest; installments?: any[] }[]]>> = {};
            groupedByDateAndCard.forEach(([monthYear, cardIdentifier, expenses]) => {
              if (!byMonth[monthYear]) {
                byMonth[monthYear] = [];
              }
              byMonth[monthYear].push([monthYear, cardIdentifier, expenses]);
            });

            // Ordenar meses (mais recente primeiro)
            const sortedMonths = Object.keys(byMonth).sort((a, b) => {
              if (a === 'Sem data') return 1;
              if (b === 'Sem data') return -1;
              return new Date(b).getTime() - new Date(a).getTime();
            });

            return sortedMonths.map((monthYear) => {
              const monthExpenses = byMonth[monthYear];
              const formattedMonth = formatDate(monthYear);
              
              return (
                <div key={monthYear} className="space-y-5 mb-8">
                  {/* Header do Mês */}
                  <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-sm border-b-2 border-neutral-300 pt-4 pb-4 mb-5 px-4">
                    <h2 className="text-xl font-bold text-japhub-black flex items-center gap-2.5 mb-2">
                      <Calendar className="h-5 w-5 text-info-600" />
                      {formattedMonth}
                    </h2>
                    <p className="text-sm text-japhub-gray-medium">
                      {monthExpenses.length} {monthExpenses.length === 1 ? 'cartão' : 'cartões'} • {monthExpenses.reduce((sum, [, , expenses]) => sum + expenses.length, 0)} {monthExpenses.reduce((sum, [, , expenses]) => sum + expenses.length, 0) === 1 ? 'despesa' : 'despesas'}
                    </p>
                  </div>

                  {/* Cards de Fatura por Cartão */}
                  <div className="space-y-4 pl-5 border-l-2 border-neutral-200 ml-2">
                    {monthExpenses.map(([monthYearItem, cardIdentifier, expenses]) => {
                      const { cardLastDigits, monthYear: monthYearParsed, dateString } = parseGroupKey(monthYearItem, cardIdentifier);
                      const groupKey = `${monthYearItem}|${cardIdentifier}`;
                      const groupTotal = getTotalAmount(expenses);
                      const formattedDate = formatDate(dateString);
                      const invoiceStatus = getInvoiceStatus(expenses);
                      const dateStatus = getDateStatus(dateString, invoiceStatus);
                      const isExpanded = isGroupExpanded(groupKey);
                      const requests = getRequestsFromGroup(expenses);
                      const unpaidExpenses = requests.filter(e => e.status !== 'PAID' && e.status !== 'CLOSED');
                      const hasUnpaidExpenses = unpaidExpenses.length > 0;
                      const isInvoicePaid = invoiceStatus === 'PAID';
                      
                      // Encontrar a data de pagamento mais recente
                      const paidExpenses = requests.filter(e => e.status === 'PAID' || e.status === 'CLOSED');
                      const paidDates = paidExpenses
                        .map(e => {
                          // Tentar encontrar a data de execução do schedule mais recente
                          const paidSchedule = e.schedules?.find(s => s.status === 'PAID');
                          return paidSchedule?.executedDate || null;
                        })
                        .filter(Boolean)
                        .sort()
                        .reverse();
                      const mostRecentPaidDate = paidDates[0] ? new Date(paidDates[0]) : null;
                      
                      const statusColors = {
                        paid: 'border-success-300 bg-success-50',
                        past: 'border-error-300 bg-error-50',
                        current: 'border-warning-300 bg-warning-50',
                        upcoming: 'border-info-200 bg-info-50/50',
                        'no-date': 'border-neutral-300 bg-neutral-50',
                      };

                      const statusLabels = {
                        paid: 'Fatura Paga',
                        past: 'Fatura Vencida',
                        current: 'Fatura Atual',
                        upcoming: 'Fatura Futura',
                        'no-date': 'Sem data',
                      };
                      
                      return (
                        <div key={groupKey} className="mb-4">
                          {/* Card de Fatura - Redesenhado */}
                          <div className={clsx(
                            'rounded-2xl border-2 shadow-lg transition-all hover:shadow-xl',
                            statusColors[dateStatus]
                          )}>
                            {/* Header da Fatura */}
                            <div className="p-5">
                              <div className="flex items-start justify-between gap-4">
                                {/* Informações Principais */}
                                <div className="flex items-start gap-4 flex-1">
                                  {/* Ícone de Status */}
                                  <div className={clsx(
                                    'rounded-xl p-3 flex-shrink-0',
                                    dateStatus === 'paid' ? 'bg-success-100 text-success-700' :
                                    dateStatus === 'past' ? 'bg-error-100 text-error-700' :
                                    dateStatus === 'current' ? 'bg-warning-100 text-warning-700' :
                                    dateStatus === 'upcoming' ? 'bg-info-100 text-info-700' :
                                    'bg-neutral-100 text-neutral-700'
                                  )}>
                                    <Calendar className="h-6 w-6" />
                                  </div>

                                  {/* Informações da Fatura */}
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-3 mb-2 flex-wrap">
                                      <h3 className="text-xl font-bold text-japhub-black">
                                        {cardLastDigits && cardLastDigits !== 'Sem cartão' 
                                          ? `Cartão ****${cardLastDigits}` 
                                          : 'Cartão não identificado'}
                                      </h3>
                                      <span className={clsx(
                                        'text-sm font-semibold px-3 py-1 rounded-full flex items-center gap-1.5',
                                        dateStatus === 'paid' ? 'bg-success-200 text-success-800' :
                                        dateStatus === 'past' ? 'bg-error-200 text-error-800' :
                                        dateStatus === 'current' ? 'bg-warning-200 text-warning-800' :
                                        dateStatus === 'upcoming' ? 'bg-info-200 text-info-800' :
                                        'bg-neutral-200 text-neutral-800'
                                      )}>
                                        {dateStatus === 'paid' && <Check className="h-3.5 w-3.5" />}
                                        {statusLabels[dateStatus]}
                                      </span>
                                    </div>
                                    
                                    <div className="flex items-center gap-4 flex-wrap">
                                      <div className="flex items-center gap-2">
                                        <span className="text-sm text-japhub-gray-medium">Vencimento:</span>
                                        <span className="text-sm font-semibold text-japhub-black">{formattedDate}</span>
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <span className="text-sm text-japhub-gray-medium">Despesas:</span>
                                        <span className="text-sm font-semibold text-japhub-black">{expenses.length}</span>
                                      </div>
                                      {isInvoicePaid && mostRecentPaidDate && (
                                        <div className="flex items-center gap-2">
                                          <span className="text-sm text-success-700 font-medium">
                                            Paga em {mostRecentPaidDate.toLocaleDateString('pt-BR')}
                                          </span>
                                        </div>
                                      )}
                                    </div>
                                  </div>

                                  {/* Valor Total - Destaque */}
                                  <div className="text-right flex-shrink-0">
                                    <div className="text-xs text-japhub-gray-medium mb-1">Total da Fatura</div>
                                    <div className="text-2xl font-bold text-japhub-black">
                                      {formatCurrencyBRL(groupTotal)}
                                    </div>
                                  </div>
                                </div>

                                {/* Ações */}
                                <div className="flex items-center gap-3 flex-shrink-0">
                                  {isInvoicePaid ? (
                                    <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-success-100 text-success-700">
                                      <Check className="h-4 w-4" />
                                      <span className="text-sm font-semibold">Paga</span>
                                    </div>
                                  ) : hasUnpaidExpenses ? (
                                    <Button
                                      variant="success"
                                      size="md"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleMarkInvoiceAsPaid(dateString, expenses);
                                      }}
                                      disabled={markingInvoiceAsPaid === dateString}
                                      isLoading={markingInvoiceAsPaid === dateString}
                                      title="Marcar fatura como paga"
                                    >
                                      <Check className="h-4 w-4 mr-2" />
                                      Marcar como Paga
                                    </Button>
                                  ) : null}
                                  
                                  <button
                                    onClick={() => toggleGroup(groupKey)}
                                    className="p-2 rounded-lg hover:bg-white/50 transition-colors"
                                    aria-label={isExpanded ? 'Recolher' : 'Expandir'}
                                  >
                                    {isExpanded ? (
                                      <ChevronUp className="h-5 w-5 text-japhub-gray-medium" />
                                    ) : (
                                      <ChevronDown className="h-5 w-5 text-japhub-gray-medium" />
                                    )}
                                  </button>
                                </div>
                              </div>
                            </div>

                            {/* Lista de Despesas - Cards ao invés de Tabela */}
                            {isExpanded && (
                              <div className="border-t border-neutral-200 bg-neutral-50/50">
                                <div className="p-5">
                                  <div className="flex items-center justify-between mb-4">
                                    <h4 className="text-sm font-semibold text-japhub-gray-medium uppercase tracking-wide">
                                      Despesas da Fatura
                                    </h4>
                                    <span className="text-xs font-medium text-japhub-gray-medium bg-white px-2 py-1 rounded-full">
                                      {expenses.length} {expenses.length === 1 ? 'despesa' : 'despesas'}
                                    </span>
                                  </div>
                                  <div className="grid gap-3">
                                    {expenses.map((entry) => {
                                      const request = entry.request;
                                      const installmentsForInvoice = entry.installments || [];
                                      const displayAmount = installmentsForInvoice.length > 0
                                        ? installmentsForInvoice.reduce((sum, inst) => sum + (inst.amount || 0), 0)
                                        : (request.amount || request.grossAmount || 0);
                                      
                                      return (
                                        <div
                                          key={request.id}
                                          className="bg-white rounded-xl border border-neutral-200 p-5 hover:shadow-md transition-all hover:border-info-300"
                                        >
                                          <div className="flex items-start justify-between gap-4">
                                            {/* Informações Principais */}
                                            <div className="flex-1 min-w-0">
                                              <div className="flex items-start gap-3 mb-2">
                                                <div className="flex-shrink-0 mt-0.5">
                                                  <StatusBadge value={request.status} />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                  <h5 className="font-semibold text-japhub-black mb-1">
                                                    {request.expenseType || request.itemCategory || request.item || 'Sem descrição'}
                                                  </h5>
                                                  {request.description && (
                                                    <p className="text-sm text-japhub-gray-medium line-clamp-2">
                                                      {request.description}
                                                    </p>
                                                  )}
                                                </div>
                                              </div>

                                              {/* Metadados */}
                                              <div className="flex flex-wrap items-center gap-4 mt-3 text-sm">
                                                <div className="flex items-center gap-1.5">
                                                  <Calendar className="h-3.5 w-3.5 text-japhub-gray-medium" />
                                                  <span className="text-japhub-gray-medium">{formatShortDate(request.createdAt)}</span>
                                                </div>
                                                {request.supplierName && (
                                                  <div className="flex items-center gap-1.5">
                                                    <span className="text-japhub-gray-medium">Fornecedor:</span>
                                                    <span className="font-medium text-japhub-black">{request.supplierName}</span>
                                                  </div>
                                                )}
                                                {request.costCenter && (
                                                  <div className="flex items-center gap-1.5">
                                                    <span className="text-japhub-gray-medium">Centro:</span>
                                                    <span className="font-medium text-japhub-black">{request.costCenter}</span>
                                                  </div>
                                                )}
                                                {installmentsForInvoice.length > 0 && (
                                                  <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-info-100 text-info-700">
                                                    <Package className="h-3.5 w-3.5" />
                                                    <span className="text-xs font-medium">
                                                      {installmentsForInvoice.length} parcela{installmentsForInvoice.length > 1 ? 's' : ''} nesta fatura
                                                    </span>
                                                  </div>
                                                )}
                                              </div>
                                            </div>

                                            {/* Valor e Ações */}
                                            <div className="flex items-start gap-4 flex-shrink-0">
                                              <div className="text-right">
                                                <div className="text-xs text-japhub-gray-medium mb-1">Valor</div>
                                                <div className="text-lg font-bold text-japhub-black">
                                                  {formatCurrencyBRL(displayAmount)}
                                                </div>
                                              </div>
                                              <div className="flex items-center gap-1">
                                                <Button
                                                  variant="ghost"
                                                  size="sm"
                                                  onClick={() => setSelectedRequestForDetails(request)}
                                                  className="text-info-600 hover:text-info-700 hover:bg-info-50"
                                                  aria-label="Ver detalhes"
                                                  title="Ver detalhes"
                                                >
                                                  <Eye className="h-4 w-4" />
                                                </Button>
                                                {request.statusHistory && request.statusHistory.length > 0 && (
                                                  <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => setSelectedRequestForHistory(request)}
                                                    className="text-japhub-gray-medium hover:text-japhub-black hover:bg-neutral-100"
                                                    aria-label="Ver histórico"
                                                    title="Ver histórico"
                                                  >
                                                    <Clock className="h-4 w-4" />
                                                  </Button>
                                                )}
                                              </div>
                                            </div>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            });
          })()}
          </div>
          
          {/* Paginação */}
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
        </>
      )}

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

      <ReportGenerator
        data={requests}
        isOpen={showReportGenerator}
        onClose={() => setShowReportGenerator(false)}
        defaultReportType="listagem"
        fetchAllData={fetchAllDataForReport}
      />

      {/* Modal para definir data de pagamento */}
      <OverlayModal
        isOpen={!!invoiceToMarkAsPaid}
        onClose={() => {
          setInvoiceToMarkAsPaid(null);
          setPaymentDate('');
        }}
        title="Marcar Fatura como Paga"
        size="md"
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => {
                setInvoiceToMarkAsPaid(null);
                setPaymentDate('');
              }}
              disabled={markingInvoiceAsPaid === invoiceToMarkAsPaid?.dueDate}
            >
              Cancelar
            </Button>
            <Button
              variant="success"
              onClick={handleConfirmMarkAsPaid}
              disabled={!paymentDate || markingInvoiceAsPaid === invoiceToMarkAsPaid?.dueDate}
              isLoading={markingInvoiceAsPaid === invoiceToMarkAsPaid?.dueDate}
            >
              Confirmar Pagamento
            </Button>
          </>
        }
      >
        {invoiceToMarkAsPaid && (
          <div className="space-y-6">
            <div className="rounded-xl border border-info-200 bg-info-50 p-4">
              <h4 className="font-semibold text-japhub-black mb-2">Informações da Fatura</h4>
              <div className="space-y-1 text-sm text-japhub-gray-medium">
                <p>
                  <span className="font-medium">Data de vencimento:</span>{' '}
                  {formatDate(invoiceToMarkAsPaid.dueDate)}
                </p>
                <p>
                  <span className="font-medium">Despesas:</span>{' '}
                  {invoiceToMarkAsPaid.expenses.filter(e => e.status !== 'PAID' && e.status !== 'CLOSED').length}
                </p>
                <p>
                  <span className="font-medium">Valor total:</span>{' '}
                  <span className="font-semibold text-japhub-black">
                    {formatCurrencyBRL(
                      invoiceToMarkAsPaid.expenses
                        .filter(e => e.status !== 'PAID' && e.status !== 'CLOSED')
                        .reduce((sum, e) => sum + (e.amount || e.grossAmount), 0)
                    )}
                  </span>
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="paymentDate" className="block text-sm font-medium text-japhub-black">
                Data de Pagamento <span className="text-error-600">*</span>
              </label>
              <input
                id="paymentDate"
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                max={new Date().toISOString().split('T')[0]}
                className="w-full rounded-lg border border-neutral-200 bg-white px-4 py-2.5 text-sm text-japhub-black focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                required
              />
              <p className="text-xs text-japhub-gray-medium">
                Selecione a data em que a fatura foi efetivamente paga.
              </p>
            </div>

            <div className="rounded-xl border border-warning-200 bg-warning-50 p-4">
              <p className="text-sm text-warning-800">
                <strong>Atenção:</strong> Ao confirmar, o valor total da fatura será movido de{' '}
                <strong>comprometido</strong> para <strong>gasto</strong> no orçamento.
              </p>
            </div>
          </div>
        )}
      </OverlayModal>
    </div>
  );
};

