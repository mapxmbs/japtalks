import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CreditCard,
  FileText,
  Eye,
  ChevronDown,
  ChevronUp,
  Calendar,
  Clock,
  Check,
  Package,
  FileSpreadsheet,
  Filter,
  Banknote,
  CheckCircle2,
} from 'lucide-react';
import { PageToolbar, DesignTokens } from '@japhub/shared';
import toast from 'react-hot-toast';
import { japFinanceApi } from '../../../services/japFinanceApi';
import { useModulePermissions } from '../../../contexts/ModulePermissionContext';
import {
  ListPaymentRequestsQuery,
  PaymentRequest,
  PaymentRequestStatus,
} from '../../../services/types';
import { PaymentRequestCard } from '../../../components/requests/PaymentRequestCard';
import { LoadingView } from '../../../components/ui/LoadingView';
import { PaymentRequestDetailsModal } from '../../../components/requests/PaymentRequestDetailsModal';
import { PaymentRequestHistoryModal } from '../../../components/requests/PaymentRequestHistoryModal';
import { EmptyState } from '../../../components/ui/EmptyState';
import type { FilterTab } from '../../../components/ui/FilterTabs';
import { CardPagination } from '../../../components/ui/CardPagination';
import { AdvancedFilters } from '../../../components/filters/AdvancedFilters';
import { ReportGenerator } from '../../../components/reports/ReportGenerator';
import { formatCurrencyBRL } from '../../../utils/transformers';
import { MetricCard } from '../../../components/ui/MetricCard';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { getDisplayStatus } from '../../../utils/status';
import { Button } from '../../../components/ui/Button';
import { OverlayModal } from '../../../components/ui/OverlayModal';
import clsx from 'clsx';
import {
  jappayMetricGrid4,
  jappayToolbarIconClass,
  jappayNotice,
  jappaySurfaceCardHeader,
  jappayMetricCardClass,
  jappayCardStack,
  jappayPayListGroupRoot,
  jappayCardExpenseMonthBody,
  jappayCardExpenseInvoiceStack,
  jappayCardExpenseInvoiceShell,
  jappayCardExpenseInvoiceHeader,
  jappayCardExpenseListArea,
  jappayCardExpenseSectionLabel,
  jappayCardExpenseRowStack,
  jappayCardExpenseRow,
  jappayIconTile,
  jappayListBlock,
} from '../jappayUi';
import { JappayPageScaffold } from '../JappayPageScaffold';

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
  { id: 'pending', label: 'Pendentes' },
  { id: 'paid', label: 'Pagas' },
  { id: 'rejected', label: 'Reprovadas' },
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
  const [expandedMonths, setExpandedMonths] = useState<Set<string>>(new Set());
  const hasInitialExpandedMonth = useRef(false);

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

  // Ao carregar dados pela primeira vez, expandir o primeiro mês (só uma vez, para não reabrir ao usuário recolher)
  useEffect(() => {
    if (groupedByDateAndCard.length > 0 && !hasInitialExpandedMonth.current) {
      hasInitialExpandedMonth.current = true;
      const firstMonth = groupedByDateAndCard[0][0];
      setExpandedMonths((prev) => new Set(prev).add(firstMonth));
    }
  }, [groupedByDateAndCard]);

  const toggleMonth = (monthYear: string) => {
    setExpandedMonths((prev) => {
      const next = new Set(prev);
      if (next.has(monthYear)) next.delete(monthYear);
      else next.add(monthYear);
      return next;
    });
  };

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
    <>
      <JappayPageScaffold
        toolbar={
          <PageToolbar
            filters={STATUS_TABS.map((t) => ({ id: t.id, label: t.label }))}
            activeFilter={statusFilter}
            onFilterChange={(id) => setStatusFilter(id as StatusFilterKey)}
            onSearchChange={setSearchTerm}
            searchValue={searchTerm}
            searchPlaceholder="Buscar por centro de custo, fornecedor ou descrição..."
            rightActions={
              <div className="flex items-center gap-1">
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
                  <span className="hidden sm:inline">Relatório</span>
                </button>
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
          !canViewAllRequests() ? (
            <div className={jappayNotice}>
              <p className={clsx(DesignTokens.typography.body, 'text-japhub-gray-dark')}>
                <strong>Mostrando apenas suas despesas de cartão.</strong> Você só tem acesso às despesas que você criou.
              </p>
            </div>
          ) : undefined
        }
        metrics={
          <section className={jappayMetricGrid4}>
            <MetricCard
              layout="compact"
              className={jappayMetricCardClass}
              title="Total de Despesas"
              value={`${summary.total}`}
              caption="Despesas registradas"
              icon={CreditCard}
            />
            <MetricCard
              layout="compact"
              className={jappayMetricCardClass}
              title="Pendentes"
              value={`${summary.pending}`}
              caption="Aguardando processamento"
              icon={FileText}
            />
            <MetricCard
              layout="compact"
              className={jappayMetricCardClass}
              title="Valor Total"
              value={formatCurrencyBRL(summary.totalValue)}
              caption="Soma de todas as despesas"
              icon={Banknote}
            />
            <MetricCard
              layout="compact"
              className={jappayMetricCardClass}
              title="Valor Pago"
              value={formatCurrencyBRL(summary.paidValue)}
              caption="Despesas processadas"
              icon={CheckCircle2}
            />
          </section>
        }
      >
        {isLoading && requests.length === 0 ? (
          <LoadingView inline />
        ) : requests.length === 0 ? (
          <EmptyState
            icon={CreditCard}
            title="Nenhuma despesa de cartão encontrada"
            description={emptyDescription}
          />
        ) : (
          <div className={jappayListBlock}>
          <div className={jappayCardStack}>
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
              const isMonthExpanded = expandedMonths.has(monthYear);
              const totalDespesas = monthExpenses.reduce((sum, [, , expenses]) => sum + expenses.length, 0);
              
              return (
                <div key={monthYear} className={jappayPayListGroupRoot}>
                  {/* Header do Mês — mesma densidade visual dos cartões de solicitação */}
                  <button
                    type="button"
                    onClick={() => toggleMonth(monthYear)}
                    className={clsx(
                      jappaySurfaceCardHeader,
                      'flex w-full items-center justify-between gap-2 rounded-none px-3 py-2.5 text-left transition-colors hover:bg-japhub-gray-light/50 sm:px-3 sm:py-3',
                    )}
                    aria-expanded={isMonthExpanded}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className={jappayIconTile}>
                        <Calendar className="h-4 w-4" strokeWidth={2} />
                      </span>
                      <div className="min-w-0">
                        <h2 className="font-sans text-sm font-semibold leading-snug text-japhub-gray-dark">
                          {formattedMonth}
                        </h2>
                        <p className={clsx(DesignTokens.typography.bodySmall, 'mt-0.5 text-japhub-gray-medium')}>
                          {monthExpenses.length} {monthExpenses.length === 1 ? 'cartão' : 'cartões'} · {totalDespesas}{' '}
                          {totalDespesas === 1 ? 'despesa' : 'despesas'}
                        </p>
                      </div>
                    </div>
                    <span className="flex-shrink-0 text-japhub-gray-medium/70">
                      {isMonthExpanded ? (
                        <ChevronUp className="h-4 w-4" strokeWidth={2} />
                      ) : (
                        <ChevronDown className="h-4 w-4" strokeWidth={2} />
                      )}
                    </span>
                  </button>

                  {isMonthExpanded && (
                    <div className={jappayCardExpenseMonthBody}>
                      <div className={jappayCardExpenseInvoiceStack}>
                    {monthExpenses.map(([monthYearItem, cardIdentifier, expenses]) => {
                      const { cardLastDigits, dateString } = parseGroupKey(monthYearItem, cardIdentifier);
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

                      const statusLabels = {
                        paid: 'Fatura Paga',
                        past: 'Fatura Vencida',
                        current: 'Fatura Atual',
                        upcoming: 'Fatura Futura',
                        'no-date': 'Sem data',
                      };
                      
                      return (
                        <div key={groupKey} className={jappayCardExpenseInvoiceShell}>
                          <div className={jappayCardExpenseInvoiceHeader}>
                            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                              <div className="flex min-w-0 flex-1 gap-3">
                                <span className={jappayIconTile}>
                                  <CreditCard className="h-4 w-4" strokeWidth={2} />
                                </span>
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <h3 className="text-sm font-semibold text-japhub-gray-dark">
                                      {cardLastDigits && cardLastDigits !== 'Sem cartão'
                                        ? `Cartão ****${cardLastDigits}`
                                        : 'Cartão não identificado'}
                                    </h3>
                                    <span className="inline-flex items-center gap-1 rounded-full bg-japhub-gray-light px-2.5 py-0.5 text-sm font-semibold text-japhub-gray-dark ring-1 ring-japhub-gray-medium/15">
                                      {dateStatus === 'paid' && <Check className="h-3 w-3" strokeWidth={2} />}
                                      {statusLabels[dateStatus]}
                                    </span>
                                  </div>
                                  <ul className="mt-2 flex list-none flex-wrap gap-x-4 gap-y-1 p-0">
                                    <li className={clsx(DesignTokens.typography.bodySmall, 'text-japhub-gray-medium')}>
                                      <span className="text-japhub-gray-medium">Vencimento </span>
                                      <span className="font-medium text-japhub-gray-dark">{formattedDate}</span>
                                    </li>
                                    <li className={clsx(DesignTokens.typography.bodySmall, 'text-japhub-gray-medium')}>
                                      <span className="text-japhub-gray-medium">Itens </span>
                                      <span className="font-medium text-japhub-gray-dark">{expenses.length}</span>
                                    </li>
                                    {isInvoicePaid && mostRecentPaidDate && (
                                      <li className={clsx(DesignTokens.typography.bodySmall, 'font-medium text-japhub-gray-dark')}>
                                        Paga em {mostRecentPaidDate.toLocaleDateString('pt-BR')}
                                      </li>
                                    )}
                                  </ul>
                                </div>
                              </div>

                              <div className="flex shrink-0 flex-row items-center justify-between gap-3 sm:flex-col sm:items-end">
                                <div className="text-left sm:text-right">
                                  <p className="text-sm text-japhub-gray-medium">Total da fatura</p>
                                  <p className="font-sans text-base font-semibold tabular-nums text-japhub-gray-dark">
                                    {formatCurrencyBRL(groupTotal)}
                                  </p>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  {isInvoicePaid ? (
                                    <span className="inline-flex items-center gap-1.5 rounded-xl bg-japhub-gray-light px-3 py-2 text-sm font-semibold text-japhub-gray-dark ring-1 ring-japhub-gray-medium/12">
                                      <Check className="h-4 w-4" strokeWidth={2} />
                                      Paga
                                    </span>
                                  ) : hasUnpaidExpenses ? (
                                    <Button
                                      variant="primary"
                                      size="sm"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleMarkInvoiceAsPaid(dateString, expenses);
                                      }}
                                      disabled={markingInvoiceAsPaid === dateString}
                                      isLoading={markingInvoiceAsPaid === dateString}
                                      title="Marcar fatura como paga"
                                    >
                                      <Check className="mr-1.5 h-4 w-4" strokeWidth={2} />
                                      Marcar paga
                                    </Button>
                                  ) : null}
                                  <button
                                    type="button"
                                    onClick={() => toggleGroup(groupKey)}
                                    className="rounded-xl p-2 text-japhub-gray-medium transition-colors hover:bg-japhub-gray-light/80"
                                    aria-label={isExpanded ? 'Recolher despesas' : 'Expandir despesas'}
                                  >
                                    {isExpanded ? <ChevronUp className="h-4 w-4" strokeWidth={2} /> : <ChevronDown className="h-4 w-4" strokeWidth={2} />}
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>

                            {isExpanded && (
                              <div className={jappayCardExpenseListArea}>
                                <div className="mb-3 flex items-center justify-between gap-2">
                                  <h4 className={jappayCardExpenseSectionLabel}>Despesas da fatura</h4>
                                  <span className="rounded-full bg-white px-2.5 py-0.5 text-sm font-medium text-japhub-gray-medium ring-1 ring-japhub-gray-medium/12">
                                    {expenses.length} {expenses.length === 1 ? 'despesa' : 'despesas'}
                                  </span>
                                </div>
                                <div className={jappayCardExpenseRowStack}>
                                    {expenses.map((entry) => {
                                      const request = entry.request;
                                      const installmentsForInvoice = entry.installments || [];
                                      const displayAmount = installmentsForInvoice.length > 0
                                        ? installmentsForInvoice.reduce((sum, inst) => sum + (inst.amount || 0), 0)
                                        : (request.amount || request.grossAmount || 0);
                                      
                                      return (
                                        <div key={request.id} className={jappayCardExpenseRow}>
                                          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                                            <div className="flex min-w-0 flex-1 gap-3">
                                              <div className="shrink-0 pt-0.5">
                                                <StatusBadge value={getDisplayStatus(request)} />
                                              </div>
                                              <div className="min-w-0 flex-1">
                                                <h5 className="text-sm font-semibold leading-snug text-japhub-gray-dark">
                                                  {request.expenseType || request.itemCategory || request.item || 'Sem descrição'}
                                                </h5>
                                                {request.description && (
                                                  <p className={clsx(DesignTokens.typography.bodySmall, 'mt-1 line-clamp-2 text-japhub-gray-medium')}>
                                                    {request.description}
                                                  </p>
                                                )}
                                                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1.5">
                                                  <span className={clsx(DesignTokens.typography.bodySmall, 'inline-flex items-center gap-1 text-japhub-gray-medium')}>
                                                    <Calendar className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                                                    {formatShortDate(request.createdAt)}
                                                  </span>
                                                  {(request.supplierName || request.physicalPersonName) && (
                                                    <span className={clsx(DesignTokens.typography.bodySmall, 'text-japhub-gray-medium')}>
                                                      <span className="text-japhub-gray-medium">{request.physicalPersonName && !request.supplierName ? 'Pessoa Física ' : 'Fornecedor '}</span>
                                                      <span className="font-medium text-japhub-gray-dark">{request.supplierName || request.physicalPersonName}</span>
                                                    </span>
                                                  )}
                                                  {request.costCenter && (
                                                    <span className={clsx(DesignTokens.typography.bodySmall, 'text-japhub-gray-medium')}>
                                                      <span className="text-japhub-gray-medium">Centro </span>
                                                      <span className="font-medium text-japhub-gray-dark">{request.costCenter}</span>
                                                    </span>
                                                  )}
                                                  {installmentsForInvoice.length > 0 && (
                                                    <span className="inline-flex items-center gap-1 rounded-md bg-japhub-gray-light px-2 py-0.5 text-sm font-medium text-japhub-gray-dark ring-1 ring-japhub-gray-medium/12">
                                                      <Package className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                                                      {installmentsForInvoice.length} parcela{installmentsForInvoice.length > 1 ? 's' : ''}
                                                    </span>
                                                  )}
                                                </div>
                                              </div>
                                            </div>

                                            <div className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end sm:justify-start">
                                              <div className="text-left sm:text-right">
                                                <p className="text-sm text-japhub-gray-medium">Valor</p>
                                                <p className="font-sans text-base font-bold tabular-nums text-japhub-gray-dark">
                                                  {formatCurrencyBRL(displayAmount)}
                                                </p>
                                              </div>
                                              <div className="flex items-center gap-0.5">
                                                <Button
                                                  variant="ghost"
                                                  size="sm"
                                                  onClick={() => setSelectedRequestForDetails(request)}
                                                  className="text-japhub-gray-dark hover:bg-japhub-gray-light"
                                                  aria-label="Ver detalhes"
                                                  title="Ver detalhes"
                                                >
                                                  <Eye className="h-4 w-4" strokeWidth={2} />
                                                </Button>
                                                {request.statusHistory && request.statusHistory.length > 0 && (
                                                  <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => setSelectedRequestForHistory(request)}
                                                    className="text-japhub-gray-medium hover:bg-japhub-gray-light hover:text-japhub-gray-dark"
                                                    aria-label="Ver histórico"
                                                    title="Ver histórico"
                                                  >
                                                    <Clock className="h-4 w-4" strokeWidth={2} />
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
                            )}
                        </div>
                      );
                    })}
                      </div>
                    </div>
                  )}
                </div>
              );
            });
          })()}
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
              variant="primary"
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
            <div className="rounded-xl border border-japhub-gray-medium/20 bg-japhub-gray-light/90 p-4">
              <h4 className="mb-2 font-sans text-sm font-semibold text-japhub-gray-dark">Informações da fatura</h4>
              <div className={clsx('space-y-1.5', DesignTokens.typography.bodySmall, 'text-japhub-gray-medium')}>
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
                  <span className="font-semibold text-japhub-text">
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
              <label htmlFor="paymentDate" className="block text-sm font-medium text-japhub-text">
                Data de Pagamento <span className="text-error-600">*</span>
              </label>
              <input
                id="paymentDate"
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="w-full rounded-lg border border-zinc-200 bg-white px-4 py-2.5 text-sm text-japhub-text focus:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                required
              />
              <p className={clsx(DesignTokens.typography.bodySmall, '!text-sm', '!text-japhub-gray-medium')}>
                Selecione a data em que a fatura foi efetivamente paga.
              </p>
            </div>

            <div className="rounded-xl border border-zinc-200 bg-japhub-gray-light p-4">
              <p className={clsx(DesignTokens.typography.body, '!text-japhub-text')}>
                <strong>Atenção:</strong> Ao confirmar, o valor total da fatura será movido de{' '}
                <strong>comprometido</strong> para <strong>gasto</strong> no orçamento.
              </p>
            </div>
          </div>
        )}
      </OverlayModal>
    </>
  );
};

