import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard, FileText, Search, Eye, ChevronDown, ChevronUp, Calendar, Clock, Check } from 'lucide-react';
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
  const [selectedRequestForDetails, setSelectedRequestForDetails] = useState<PaymentRequest | null>(null);
  const [selectedRequestForHistory, setSelectedRequestForHistory] = useState<PaymentRequest | null>(null);
  const [advancedFilters, setAdvancedFilters] = useState<Partial<ListPaymentRequestsQuery>>({});
  const [markingInvoiceAsPaid, setMarkingInvoiceAsPaid] = useState<string | null>(null);
  const [invoiceToMarkAsPaid, setInvoiceToMarkAsPaid] = useState<{ dueDate: string; expenses: PaymentRequest[]; cardId?: string; cardLastDigits?: string } | null>(null);
  const [paymentDate, setPaymentDate] = useState<string>('');

  const fetchRequests = useCallback(async () => {
    try {
      setIsLoading(true);
      const filters = STATUS_FILTERS[statusFilter].statuses;

      const response = await japFinanceApi.listRequests({
        page: 1,
        limit: 50,
        status: filters,
        search: searchTerm || undefined,
        // Filtrar apenas despesas de cartão
        paymentMethod: 'CARD',
        ...advancedFilters,
      });

      setRequests(response.data);
    } catch (error) {
      console.error(error);
      toast.error('Não foi possível carregar as despesas de cartão.');
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, searchTerm, advancedFilters]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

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
  const [sortBy, setSortBy] = useState<'date' | 'value' | 'supplier'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Função helper para calcular data de vencimento da fatura baseado na data da transação
  const calculateCardInvoiceDueDate = (transactionDate: Date): Date => {
    const invoiceDueDate = new Date(transactionDate.getFullYear(), transactionDate.getMonth() + 2, 0);
    invoiceDueDate.setHours(23, 59, 59, 999);
    return invoiceDueDate;
  };

  // Agrupar despesas por cartão + mês da fatura
  // Para despesas parceladas, cada parcela pode pertencer a uma fatura diferente
  const groupedByCardAndDate = useMemo(() => {
    const groups: Record<string, { request: PaymentRequest; installments?: any[] }[]> = {};
    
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
          
          const groupKey = `${cardIdentifier}|${monthYear}`;
          
          if (!groups[groupKey]) {
            groups[groupKey] = [];
          }
          
          // Verificar se a despesa já está no grupo
          const existingEntry = groups[groupKey].find(entry => entry.request.id === request.id);
          if (existingEntry) {
            // Adicionar parcela à lista de parcelas do grupo
            if (!existingEntry.installments) {
              existingEntry.installments = [];
            }
            existingEntry.installments.push(installment);
          } else {
            // Adicionar nova entrada com apenas esta parcela
            groups[groupKey].push({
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
        
        const groupKey = `${cardIdentifier}|${monthYear}`;
        
        if (!groups[groupKey]) {
          groups[groupKey] = [];
        }
        groups[groupKey].push({
          request,
          installments: undefined // Sem parcelas
        });
      }
    });

    // Ordenar despesas dentro de cada grupo
    Object.keys(groups).forEach((date) => {
      groups[date].sort((a, b) => {
        const requestA = a.request;
        const requestB = b.request;
        if (sortBy === 'date') {
          const dateA = new Date(requestA.createdAt).getTime();
          const dateB = new Date(requestB.createdAt).getTime();
          return sortOrder === 'asc' ? dateA - dateB : dateB - dateA;
        } else if (sortBy === 'value') {
          // Para despesas com parcelas, somar apenas as parcelas do grupo
          const valueA = a.installments 
            ? a.installments.reduce((sum, inst) => sum + (inst.amount || 0), 0)
            : (requestA.amount || requestA.grossAmount);
          const valueB = b.installments 
            ? b.installments.reduce((sum, inst) => sum + (inst.amount || 0), 0)
            : (requestB.amount || requestB.grossAmount);
          return sortOrder === 'asc' ? valueA - valueB : valueB - valueA;
        } else {
          const supplierA = (requestA.supplierName || '').toLowerCase();
          const supplierB = (requestB.supplierName || '').toLowerCase();
          return sortOrder === 'asc' 
            ? supplierA.localeCompare(supplierB)
            : supplierB.localeCompare(supplierA);
        }
      });
    });

    // Ordenar grupos por cartão (últimos 4 dígitos) e depois por data (mais recente primeiro)
    const sortedGroups = Object.entries(groups).sort(([keyA], [keyB]) => {
      const partsA = keyA.split('|');
      const partsB = keyB.split('|');
      const cardDigitsA = partsA[0]; // cardLastDigits
      const cardDigitsB = partsB[0];
      const dateA = partsA[2]; // invoiceDueDate
      const dateB = partsB[2];
      
      // Primeiro ordenar por cartão (últimos 4 dígitos)
      if (cardDigitsA !== cardDigitsB) {
        return cardDigitsA.localeCompare(cardDigitsB);
      }
      
      // Depois ordenar por data
      if (dateA === 'Sem data') return 1;
      if (dateB === 'Sem data') return -1;
      return new Date(dateB).getTime() - new Date(dateA).getTime();
    });

    return sortedGroups;
  }, [requests, sortBy, sortOrder]);

  // Expandir todos os grupos por padrão
  useEffect(() => {
    if (groupedByCardAndDate.length > 0 && expandedGroups.size === 0) {
      setExpandedGroups(new Set(groupedByCardAndDate.map(([key]) => key)));
    }
  }, [groupedByCardAndDate]);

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

  // Obter informações do grupo a partir da chave
  const parseGroupKey = (key: string) => {
    const parts = key.split('|');
    const cardLastDigits = parts[0] || 'Sem cartão';
    const monthYear = parts[1] || null;
    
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
    const invoiceDueDate = firstExpense.cardInvoiceDueDate || firstExpense.dueDate;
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
    <div className="space-y-8">
      <section className="space-y-4 rounded-3xl border border-neutral-200 bg-white/85 p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-japhub-black">Despesas de Cartão</h1>
            <p className="text-sm text-japhub-gray-medium mt-1">
              Gerencie todas as compras registradas no cartão. Estas despesas não contabilizam em contas a pagar.
            </p>
          </div>
          <FilterTabs
            tabs={STATUS_TABS}
            activeTab={statusFilter}
            onChange={(tabId) => setStatusFilter(tabId as StatusFilterKey)}
            className="w-full md:w-auto"
          />
        </div>

        <SearchBar
          value={searchTerm}
          onChange={setSearchTerm}
          placeholder="Buscar por centro de custo, fornecedor ou descrição..."
          className="w-full"
        />
      </section>

      {!canViewAllRequests() && (
        <div className="rounded-2xl border border-info-200 bg-info-50 p-4">
          <p className="text-sm text-info-800">
            <strong>Mostrando apenas suas despesas de cartão.</strong> Você só tem acesso às despesas que você criou.
          </p>
        </div>
      )}

      {/* Métricas */}
      <section className="grid gap-6 md:grid-cols-4">
        <MetricCard
          title="Total de Despesas"
          value={`${summary.total}`}
          caption="Despesas de cartão registradas"
          icon={<CreditCard className="h-8 w-8" />}
        />
        <MetricCard
          title="Pendentes"
          value={`${summary.pending}`}
          caption="Aguardando aprovação ou processamento"
          icon={<FileText className="h-8 w-8" />}
        />
        <MetricCard
          title="Valor Total"
          value={formatCurrencyBRL(summary.totalValue)}
          caption="Soma de todas as despesas"
          icon={<CreditCard className="h-8 w-8" />}
        />
        <MetricCard
          title="Valor Pago"
          value={formatCurrencyBRL(summary.paidValue)}
          caption="Despesas já processadas"
          icon={<CreditCard className="h-8 w-8" />}
        />
      </section>

      {/* Controles de ordenação */}
      {requests.length > 0 && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-neutral-200 bg-white/85 p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-japhub-gray-medium">Ordenar por:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'date' | 'value' | 'supplier')}
              className="rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-sm text-japhub-black focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
            >
              <option value="date">Data</option>
              <option value="value">Valor</option>
              <option value="supplier">Fornecedor</option>
            </select>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
              className="text-japhub-gray-medium"
            >
              {sortOrder === 'asc' ? '↑ Crescente' : '↓ Decrescente'}
            </Button>
          </div>
          <div className="text-sm text-japhub-gray-medium">
            {groupedByCardAndDate.length} {groupedByCardAndDate.length === 1 ? 'fatura' : 'faturas'}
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
        <div className="space-y-6">
          {groupedByCardAndDate.map(([groupKey, expenses]) => {
            const { cardLastDigits, monthYear, dateString } = parseGroupKey(groupKey);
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
              <div key={groupKey} className="space-y-3">
                {/* Cabeçalho do grupo */}
                <button
                  onClick={() => toggleGroup(groupKey)}
                  className={clsx(
                    'w-full flex items-center justify-between rounded-xl border-2 p-4 shadow-sm transition-all hover:shadow-md',
                    statusColors[dateStatus]
                  )}
                >
                  <div className="flex items-center gap-4 flex-1 text-left">
                    <div className={clsx(
                      'rounded-lg p-2',
                      dateStatus === 'paid' ? 'bg-success-100 text-success-700' :
                      dateStatus === 'past' ? 'bg-error-100 text-error-700' :
                      dateStatus === 'current' ? 'bg-warning-100 text-warning-700' :
                      dateStatus === 'upcoming' ? 'bg-info-100 text-info-700' :
                      'bg-neutral-100 text-neutral-700'
                    )}>
                      <Calendar className="h-5 w-5" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="text-lg font-semibold text-japhub-black">
                          {cardLastDigits && cardLastDigits !== 'Sem cartão' 
                            ? `Cartão ****${cardLastDigits} - ` 
                            : ''}{formattedDate}
                        </h3>
                        <span className={clsx(
                          'text-xs font-semibold px-2 py-0.5 rounded-full flex items-center gap-1',
                          dateStatus === 'paid' ? 'bg-success-200 text-success-800' :
                          dateStatus === 'past' ? 'bg-error-200 text-error-800' :
                          dateStatus === 'current' ? 'bg-warning-200 text-warning-800' :
                          dateStatus === 'upcoming' ? 'bg-info-200 text-info-800' :
                          'bg-neutral-200 text-neutral-800'
                        )}>
                          {dateStatus === 'paid' && <Check className="h-3 w-3" />}
                          {statusLabels[dateStatus]}
                        </span>
                      </div>
                      <p className="text-sm text-japhub-gray-medium">
                        {expenses.length} {expenses.length === 1 ? 'despesa' : 'despesas'} • Total: <span className="font-semibold text-japhub-black">{formatCurrencyBRL(groupTotal)}</span>
                        {isInvoicePaid && mostRecentPaidDate && (
                          <span className="ml-2 text-success-700 font-medium">
                            • Paga em {mostRecentPaidDate.toLocaleDateString('pt-BR')}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {isInvoicePaid ? (
                      <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-success-100 text-success-700">
                        <Check className="h-4 w-4" />
                        <span className="text-sm font-medium">Fatura Paga</span>
                      </div>
                    ) : hasUnpaidExpenses ? (
                      <Button
                        variant="success"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          // dateString agora é o monthYear (formato YYYY-MM)
                          handleMarkInvoiceAsPaid(dateString, expenses);
                        }}
                        disabled={markingInvoiceAsPaid === dateString}
                        isLoading={markingInvoiceAsPaid === dateString}
                        title="Marcar fatura como paga"
                      >
                        <Check className="h-4 w-4 mr-1" />
                        Marcar como paga
                      </Button>
                    ) : null}
                    {isExpanded ? (
                      <ChevronUp className="h-5 w-5 text-japhub-gray-medium" />
                    ) : (
                      <ChevronDown className="h-5 w-5 text-japhub-gray-medium" />
                    )}
                  </div>
                </button>

                {/* Tabela de despesas */}
                {isExpanded && (
                  <div className="overflow-x-auto rounded-xl border border-neutral-200 bg-white shadow-sm">
                    <table className="w-full">
                      <thead className="bg-japhub-gray-light border-b border-neutral-200">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-japhub-gray-medium">
                            Data
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-japhub-gray-medium">
                            Descrição/Item
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-japhub-gray-medium">
                            Cartão
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-japhub-gray-medium">
                            Fornecedor
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-japhub-gray-medium">
                            Centro de Custo
                          </th>
                          <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-japhub-gray-medium">
                            Valor
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-japhub-gray-medium">
                            Status
                          </th>
                          <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-japhub-gray-medium">
                            Ações
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-200">
                        {expenses.map((entry) => {
                          const request = entry.request;
                          const installmentsForInvoice = entry.installments || [];
                          const displayAmount = installmentsForInvoice.length > 0
                            ? installmentsForInvoice.reduce((sum, inst) => sum + (inst.amount || 0), 0)
                            : (request.amount || request.grossAmount || 0);
                          
                          return (
                          <tr
                            key={request.id}
                            className="hover:bg-japhub-gray-light/50 transition-colors"
                          >
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-japhub-black">
                              {formatShortDate(request.createdAt)}
                            </td>
                            <td className="px-4 py-3 text-sm text-japhub-black">
                              <div className="max-w-xs">
                                <p className="font-medium truncate">
                                  {request.expenseType || request.itemCategory || request.item || 'Sem descrição'}
                                </p>
                                {request.description && (
                                  <p className="text-xs text-japhub-gray-medium truncate mt-1">
                                    {request.description}
                                  </p>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-japhub-black">
                              <div className="flex items-center gap-2">
                                <CreditCard className="h-4 w-4 text-japhub-gray-medium" />
                                <span className="font-mono text-xs">
                                  {formatCardNumber(request.cardLastDigits)}
                                </span>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-sm text-japhub-black">
                              {request.supplierName || '-'}
                            </td>
                            <td className="px-4 py-3 text-sm text-japhub-black">
                              {request.costCenter}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm font-semibold text-right text-japhub-black">
                              {formatCurrencyBRL(displayAmount)}
                              {installmentsForInvoice.length > 0 && (
                                <span className="text-xs text-japhub-gray-medium ml-1">
                                  ({installmentsForInvoice.length} parcela{installmentsForInvoice.length > 1 ? 's' : ''})
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <StatusBadge value={request.status} />
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-center">
                              <div className="flex items-center justify-center gap-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setSelectedRequestForDetails(request)}
                                  className="text-info-600 hover:text-info-700"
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
                                    className="text-japhub-gray-medium hover:text-japhub-black"
                                    aria-label="Ver histórico"
                                    title="Ver histórico"
                                  >
                                    <Clock className="h-4 w-4" />
                                  </Button>
                                )}
                              </div>
                            </td>
                          </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>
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

