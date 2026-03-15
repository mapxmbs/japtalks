import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ShieldCheck, FileCheck2, AlertTriangle, FileSpreadsheet, Calendar, Pencil, Check, X } from 'lucide-react';
import { japFinanceApi } from '../../../services/japFinanceApi';
import { formatDateLocal } from '../../../utils/transformers';
import { useModulePermissions } from '../../../contexts/ModulePermissionContext';
import {
  ComplianceReviewPayload,
  PaymentComplianceStatus,
  PaymentRequest,
  PaymentRequestStatus,
  ListPaymentRequestsQuery,
} from '../../../services/types';
import { PaymentRequestCard } from '../../../components/requests/PaymentRequestCard';
import { CollapsibleRequestCard } from '../../../components/requests/CollapsibleRequestCard';
import { PaymentRequestDetailsModal } from '../../../components/requests/PaymentRequestDetailsModal';
import { OverlayModal } from '../../../components/ui/OverlayModal';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { MetricCard } from '../../../components/ui/MetricCard';
import { FilterTabs, FilterTab } from '../../../components/ui/FilterTabs';
import { CardPagination } from '../../../components/ui/CardPagination';
import { SearchBar } from '../../../components/ui/SearchBar';
import { AdvancedFilters } from '../../../components/filters/AdvancedFilters';
import { ReportGenerator } from '../../../components/reports/ReportGenerator';
import { getComplianceStatusStyle } from '../../../utils/status';

const TARGET_STATUSES: PaymentRequestStatus[] = [
  'COMPLIANCE_PENDING',
  'COMPLIANCE_REJECTED',
  'AWAITING_SCHEDULING',
  'SCHEDULED',
  'PAID',
  'CLOSED',
];

type ComplianceTabKey = 'pending' | 'completed';

export const ComplianceReviewPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [summaryData, setSummaryData] = useState<{
    total: number;
    totalAmount: number;
    countsByStatus: Array<{ status: string; count: number; amount: number }>;
  } | null>(null);
  const [selectedRequest, setSelectedRequest] = useState<PaymentRequest | null>(null);
  const [selectedRequestForDetails, setSelectedRequestForDetails] = useState<PaymentRequest | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [tabFilter, setTabFilter] = useState<ComplianceTabKey>('pending');
  const [currentPage, setCurrentPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [sortBy, setSortBy] = useState<string>('dueDate');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [searchTerm, setSearchTerm] = useState('');
  const [advancedFilters, setAdvancedFilters] = useState<Partial<ListPaymentRequestsQuery>>({});
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [showReportGenerator, setShowReportGenerator] = useState(false);
  const [expandedCards, setExpandedCards] = useState<Set<string>>(new Set());
  const hasInitialExpandedCard = useRef(false);

  // Estados para edição de data de vencimento no modal de compliance
  const [isEditingDueDate, setIsEditingDueDate] = useState(false);
  const [editedDueDate, setEditedDueDate] = useState<string>('');
  const [installmentDueDates, setInstallmentDueDates] = useState<Map<string, string>>(new Map());
  const [editingInstallmentId, setEditingInstallmentId] = useState<string | null>(null);
  const [isUpdatingDueDate, setIsUpdatingDueDate] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { isSubmitting },
  } = useForm<ComplianceReviewPayload>({
    defaultValues: {
      status: 'APPROVED',
      invoiceValid: true,
      cnpjValid: true,
      contractAttached: true,
      documentsComplete: true,
      policyCompliant: true,
      bankDataVerified: true,
    },
  });

  const selectedStatus = watch('status');

  const fetchRequests = useCallback(async (page: number = 1) => {
    try {
      setIsLoading(true);
      
      // Determinar status baseado na aba
      let statusFilter: PaymentRequestStatus[] | undefined;
      if (tabFilter === 'pending') {
        statusFilter = ['COMPLIANCE_PENDING'];
      } else {
        // Para "completed", buscar todos os status que podem ter compliance reviews
        statusFilter = TARGET_STATUSES;
      }
      
      // Buscar lista paginada e resumo em paralelo (otimização)
      const [response, summary] = await Promise.all([
        japFinanceApi.listRequests({
          status: statusFilter,
          page,
          limit: 20,
          sortBy: sortBy || 'dueDate',
          sortOrder: sortBy ? sortOrder : 'asc',
          search: searchTerm || undefined,
          ...advancedFilters,
        }),
        // Buscar resumo para totais/abas
        japFinanceApi.getRequestsSummary({
          status: TARGET_STATUSES,
          search: searchTerm || undefined,
          ...advancedFilters,
        })
      ]);
      
      const data = response.data;
      
      // Log temporário para depuração
      console.log('🔍 Compliance - Solicitações buscadas:', {
        total: data.length,
        statuses: data.map(r => ({ id: r.id, status: r.status })),
        targetStatuses: TARGET_STATUSES
      });
      
      // Para "completed", filtrar apenas solicitações que têm compliance reviews
      if (tabFilter === 'completed') {
        const completed = data.filter((item) => {
          const hasComplianceReview = item.complianceReviews && item.complianceReviews.length > 0;
          const isCompletedStatus = 
            item.status === 'COMPLIANCE_REJECTED' || 
            item.status === 'AWAITING_SCHEDULING' ||
            item.status === 'SCHEDULED' ||
            item.status === 'PAID' ||
            item.status === 'CLOSED';
          
          return hasComplianceReview && isCompletedStatus;
        });
        console.log('✅ Compliance - Concluídas:', completed.length, completed.map(r => ({ 
          id: r.id, 
          status: r.status, 
          hasReview: !!(r.complianceReviews && r.complianceReviews.length > 0)
        })));
        setRequests(completed);
        // Para completed, o total pode ser menor que o total do backend
        // Vamos usar o total filtrado como aproximação
        setTotal(completed.length);
      } else {
        setRequests(data);
        setTotal(response.pagination?.total || data.length);
      }
      
      // Usar os dados do summary para as métricas (já foi buscado em paralelo)
      setSummaryData(summary);
    } catch (error) {
      console.error(error);
      toast.error('Erro ao carregar solicitações para revisão de compliance.');
    } finally {
      setIsLoading(false);
    }
  }, [tabFilter, sortBy, sortOrder, searchTerm, advancedFilters]);

  useEffect(() => {
    if (requests.length > 0 && !hasInitialExpandedCard.current) {
      hasInitialExpandedCard.current = true;
      setExpandedCards((prev) => new Set(prev).add(requests[0].id));
    }
  }, [requests.length]);

  // Calcular totais para as abas usando o summary da API
  const tabCounts = useMemo(() => {
    if (!summaryData?.countsByStatus) {
      return { pending: 0, completed: 0 };
    }
    
    // Contar por status do summary da API
    const pendingCount = summaryData.countsByStatus.find(s => s.status === 'COMPLIANCE_PENDING')?.count || 0;
    
    // Para completed, somar todos os outros status que indicam que compliance foi processado
    const rejectedCount = summaryData.countsByStatus.find(s => s.status === 'COMPLIANCE_REJECTED')?.count || 0;
    const awaitingSchedulingCount = summaryData.countsByStatus.find(s => s.status === 'AWAITING_SCHEDULING')?.count || 0;
    const scheduledCount = summaryData.countsByStatus.find(s => s.status === 'SCHEDULED')?.count || 0;
    const paidCount = summaryData.countsByStatus.find(s => s.status === 'PAID')?.count || 0;
    const closedCount = summaryData.countsByStatus.find(s => s.status === 'CLOSED')?.count || 0;
    
    return { 
      pending: pendingCount,
      completed: rejectedCount + awaitingSchedulingCount + scheduledCount + paidCount + closedCount
    };
  }, [summaryData]);

  const complianceTabsWithCounts: FilterTab[] = useMemo(() => [
    { id: 'pending', label: 'Pendente', variant: 'warning', count: tabCounts.pending },
    { id: 'completed', label: 'Concluído', variant: 'success', count: tabCounts.completed },
  ], [tabCounts]);

  // Usar requests diretamente (já ordenados pelo backend)
  const sortedRequests = requests;

  // Função para buscar todos os dados para relatório (ignorando paginação)
  const fetchAllDataForReport = useCallback(async (): Promise<PaymentRequest[]> => {
    let statusFilter: PaymentRequestStatus[] | undefined;
    if (tabFilter === 'pending') {
      statusFilter = ['COMPLIANCE_PENDING'];
    } else {
      statusFilter = TARGET_STATUSES;
    }

    const allRequests: PaymentRequest[] = [];
    let currentPageNum = 1;
    let hasMore = true;
    const maxLimit = 100;

    try {
      while (hasMore) {
        const response = await japFinanceApi.listRequests({
          status: statusFilter,
          page: currentPageNum,
          limit: maxLimit,
          search: searchTerm || undefined,
          sortBy: sortBy || 'dueDate',
          sortOrder: sortBy ? sortOrder : 'asc',
          ...advancedFilters,
        });

        let data = response.data;

        // Para "completed", filtrar apenas solicitações que têm compliance reviews
        if (tabFilter === 'completed') {
          data = data.filter((item) => {
            const hasComplianceReview = item.complianceReviews && item.complianceReviews.length > 0;
            const isCompletedStatus = 
              item.status === 'COMPLIANCE_REJECTED' || 
              item.status === 'AWAITING_SCHEDULING' ||
              item.status === 'SCHEDULED' ||
              item.status === 'PAID' ||
              item.status === 'CLOSED';
            
            return hasComplianceReview && isCompletedStatus;
          });
        }

        allRequests.push(...data);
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
  }, [tabFilter, searchTerm, advancedFilters, sortBy, sortOrder]);

  useEffect(() => {
    setCurrentPage(1);
    fetchRequests(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tabFilter, sortBy, sortOrder, searchTerm, advancedFilters]);

  // Função helper para extrair data YYYY-MM-DD de uma string ISO
  const extractDateString = (isoDate: string | null | undefined): string => {
    if (!isoDate) return '';
    // Se já está no formato YYYY-MM-DD, retornar direto
    if (/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
    // Extrair apenas a parte da data (ignorar timezone)
    return isoDate.substring(0, 10);
  };

  const openComplianceModal = (request: PaymentRequest) => {
    const lastReview = request.complianceReviews?.[0];
    const hasCnpj = request.supplierCnpj && request.supplierCnpj.trim().length > 0;
    
    setSelectedRequest(request);
    reset({
      status: lastReview?.status ?? 'APPROVED',
      notes: lastReview?.notes ?? '',
      invoiceValid: lastReview?.invoiceValid ?? true,
      // Se não houver CNPJ, definir como false (não aplicável)
      cnpjValid: hasCnpj ? (lastReview?.cnpjValid ?? true) : false,
      contractAttached: lastReview?.contractAttached ?? true,
      documentsComplete: lastReview?.documentsComplete ?? true,
      policyCompliant: lastReview?.policyCompliant ?? true,
      bankDataVerified: lastReview?.bankDataVerified ?? true,
    });

    // Inicializar estados de data de vencimento
    setEditedDueDate(extractDateString(request.dueDate));
    setIsEditingDueDate(false);
    setEditingInstallmentId(null);
    
    // Inicializar datas das parcelas
    if (request.installments && request.installments.length > 0) {
      const dates = new Map<string, string>();
      request.installments.forEach(inst => {
        const key = inst.id || `inst-${inst.installmentNumber}`;
        dates.set(key, extractDateString(inst.dueDate));
      });
      setInstallmentDueDates(dates);
    } else {
      setInstallmentDueDates(new Map());
    }
  };

  // Abrir modal de compliance se houver requestId na query string (vindo de notificação)
  useEffect(() => {
    const requestId = searchParams.get('requestId');
    if (requestId && requests.length > 0) {
      const request = requests.find(r => r.id === requestId);
      if (request) {
        openComplianceModal(request);
        // Limpar query param após abrir o modal
        const newSearchParams = new URLSearchParams(searchParams);
        newSearchParams.delete('requestId');
        setSearchParams(newSearchParams, { replace: true });
      }
    }
  }, [searchParams, requests, setSearchParams]);

  const onSubmitCompliance = handleSubmit(async (payload) => {
    if (!selectedRequest) return;
    try {
      setIsUpdatingDueDate(true);

      // 1. Verificar se a data de vencimento principal foi alterada
      const originalDueDate = extractDateString(selectedRequest.dueDate);
      const hasMainDueDateChanged = editedDueDate && editedDueDate !== originalDueDate;

      // 2. Verificar se alguma parcela teve a data alterada
      const installmentChanges: Array<{ installmentId: string; newDate: string }> = [];
      if (selectedRequest.installments && selectedRequest.installments.length > 0) {
        selectedRequest.installments.forEach(inst => {
          if (inst.paidAt) return; // Não alterar parcelas já pagas
          const instKey = inst.id || `inst-${inst.installmentNumber}`;
          const newDate = installmentDueDates.get(instKey);
          const originalInstDate = extractDateString(inst.dueDate);
          if (newDate && newDate !== originalInstDate && inst.id) {
            installmentChanges.push({ installmentId: inst.id, newDate });
          }
        });
      }

      // 3. Atualizar data de vencimento principal se alterada (e não tem parcelas)
      if (hasMainDueDateChanged && (!selectedRequest.installments || selectedRequest.installments.length <= 1)) {
        try {
          await japFinanceApi.updateRequest(selectedRequest.id, { 
            dueDate: editedDueDate + 'T12:00:00.000Z'
          });
          toast.success('Data de vencimento atualizada.');
        } catch (err) {
          console.error('Erro ao atualizar data de vencimento:', err);
          toast.error('Erro ao atualizar data de vencimento.');
        }
      }

      // 4. Atualizar datas das parcelas se alteradas
      if (installmentChanges.length > 0) {
        const updatePromises = installmentChanges.map(change =>
          japFinanceApi.updateInstallment(change.installmentId, {
            dueDate: change.newDate + 'T12:00:00.000Z'
          }).catch(err => {
            console.error(`Erro ao atualizar parcela ${change.installmentId}:`, err);
            return null;
          })
        );
        
        const results = await Promise.all(updatePromises);
        const successCount = results.filter(r => r !== null).length;
        if (successCount > 0) {
          toast.success(`${successCount} parcela(s) atualizada(s).`);
        }
        if (successCount < installmentChanges.length) {
          toast.error(`${installmentChanges.length - successCount} parcela(s) não puderam ser atualizadas.`);
        }
      }

      // 5. Registrar revisão de compliance
      const compliancePayload = {
        ...payload,
        invoiceValid: payload.invoiceValid ?? false,
        cnpjValid: payload.cnpjValid ?? false,
        contractAttached: payload.contractAttached ?? false,
        documentsComplete: payload.documentsComplete ?? false,
        policyCompliant: payload.policyCompliant ?? false,
        bankDataVerified: payload.bankDataVerified ?? false,
      };
      
      await japFinanceApi.recordCompliance(selectedRequest.id, compliancePayload);
      toast.success('Revisão de compliance registrada.');
      setSelectedRequest(null);
      fetchRequests(currentPage);
    } catch (error) {
      console.error(error);
      toast.error('Não foi possível registrar a revisão de compliance.');
    } finally {
      setIsUpdatingDueDate(false);
    }
  });

  const summary = useMemo(() => {
    // Usar summaryData da API para calcular métricas corretas
    if (!summaryData?.countsByStatus) {
      return { total: 0, pending: 0, awaitingSchedule: 0, rejected: 0 };
    }
    
    // Buscar contagens por status
    const pendingCount = summaryData.countsByStatus.find(s => s.status === 'COMPLIANCE_PENDING')?.count || 0;
    const awaitingScheduleCount = summaryData.countsByStatus.find(s => s.status === 'AWAITING_SCHEDULING')?.count || 0;
    const rejectedCount = summaryData.countsByStatus.find(s => s.status === 'COMPLIANCE_REJECTED')?.count || 0;
    
    return { 
      total: summaryData.total,
      pending: pendingCount,
      awaitingSchedule: awaitingScheduleCount,
      rejected: rejectedCount
    };
  }, [summaryData]);

  return (
    <div className="space-y-6">
      <section className="space-y-4 rounded-xl border border-gray-200 bg-white shadow-md p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-4">
          <FilterTabs
            tabs={complianceTabsWithCounts}
            activeTab={tabFilter}
            onChange={(id) => setTabFilter(id as ComplianceTabKey)}
            className="flex-1 min-w-[200px]"
          />
          <SearchBar
            value={searchTerm}
            onChange={setSearchTerm}
            placeholder="Buscar por ID, fornecedor, CNPJ, documento, item..."
            className="flex-1 min-w-[200px]"
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowAdvancedFilters(true)}
            >
              Filtros
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setShowReportGenerator(true)}
              title="Gerar relatório"
            >
              <FileSpreadsheet className="h-4 w-4" />
              <span className="ml-2 hidden sm:inline">Relatório</span>
            </Button>
          </div>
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
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <MetricCard
          title="Revisões pendentes"
          value={`${summary.pending}`}
          caption="Solicitações aguardando checklist de compliance."
          icon={<ShieldCheck className="h-8 w-8" />}
        />
        <MetricCard
          title="Aguardando programação"
          value={`${summary.awaitingSchedule}`}
          caption="Solicitações aprovadas em compliance aguardando etapa de pagamento."
          icon={<FileCheck2 className="h-8 w-8" />}
        />
        <MetricCard
          title="Checklist crítico"
          value={`${summary.rejected}`}
          caption="Solicitações com não conformidades ou pendências severas."
          icon={<AlertTriangle className="h-8 w-8" />}
        />
      </section>

  {requests.length === 0 ? (
    <EmptyState
      icon={ShieldCheck}
      title={isLoading ? 'Carregando' : 'Nenhuma revisão pendente'}
      description={
        isLoading
          ? 'Buscando solicitações aguardando compliance.'
          : 'Todas as solicitações estão revisadas. Excelente governança!'
      }
    />
  ) : (
    <>
      {/* Loading indicator quando troca de página */}
      {isLoading && requests.length > 0 && (
        <div className="flex items-center justify-center py-3 text-sm text-gray-500 bg-gray-50 rounded-lg border border-gray-200">
          <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-japhub-primary" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          Carregando...
        </div>
      )}
      <div className={`space-y-4 ${isLoading ? 'opacity-50 pointer-events-none' : ''}`}>
        {sortedRequests.map((request) => {
          const isExpanded = expandedCards.has(request.id);
          return (
            <CollapsibleRequestCard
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
            >
              <PaymentRequestCard
                request={request}
                onCompliance={openComplianceModal}
                onOpenDetails={() => setSelectedRequestForDetails(request)}
                viewContext="compliance"
              />
            </CollapsibleRequestCard>
          );
        })}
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

      <OverlayModal
        isOpen={!!selectedRequest}
        onClose={() => setSelectedRequest(null)}
        title="Checklist de compliance"
        description="Realize a validação manual dos documentos e políticas antes de avançar para pagamento."
        footer={
          <>
            <Button variant="ghost" onClick={() => setSelectedRequest(null)}>
              Cancelar
            </Button>
            <Button onClick={onSubmitCompliance} isLoading={isSubmitting || isUpdatingDueDate}>
              Registrar compliance
            </Button>
          </>
        }
      >
        {selectedRequest && (
          <form className="space-y-4">
            <div className="rounded-xl border border-gray-200 bg-japhub-gray-light p-4 text-sm">
              <p className="text-japhub-gray-medium">
                CNPJ: <span className="font-semibold text-japhub-text">{selectedRequest.supplierCnpj ?? 'Não informado'}</span>
              </p>
              <p className="text-japhub-gray-medium">
                Tipo de Despesa: <span className="font-semibold text-japhub-text">{selectedRequest.expenseType || selectedRequest.itemCategory || '—'}</span>
              </p>
            </div>

            {/* Seção de Data de Vencimento - Editável pelo analista de compliance */}
            <div className="rounded-xl border border-gray-200 bg-japhub-gray-light p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-japhub-text">
                <Calendar className="h-4 w-4" />
                Data de Vencimento
              </div>
              
              {/* Data de vencimento principal da solicitação */}
              {(!selectedRequest.installments || selectedRequest.installments.length <= 1) && (
                <div className="flex items-center gap-2">
                  {isEditingDueDate ? (
                    <div className="flex items-center gap-2 flex-1">
                      <input
                        type="date"
                        value={editedDueDate}
                        onChange={(e) => setEditedDueDate(e.target.value)}
                        className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-japhub-gray-dark focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 flex-1"
                      />
                      <button
                        type="button"
                        onClick={() => setIsEditingDueDate(false)}
                        className="p-1.5 rounded-lg bg-green-100 text-green-700 hover:bg-green-200 transition-colors"
                        title="Confirmar"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditedDueDate(extractDateString(selectedRequest.dueDate));
                          setIsEditingDueDate(false);
                        }}
                        className="p-1.5 rounded-lg bg-red-100 text-red-700 hover:bg-red-200 transition-colors"
                        title="Cancelar"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 flex-1">
                      <span className="text-sm text-japhub-text font-medium">
                        {formatDateLocal(editedDueDate || selectedRequest.dueDate)}
                      </span>
                      {editedDueDate !== extractDateString(selectedRequest.dueDate) && (
                        <span className="text-xs text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full font-medium">
                          Alterada (era {formatDateLocal(selectedRequest.dueDate)})
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => setIsEditingDueDate(true)}
                        className="p-1.5 rounded-lg bg-blue-100 text-blue-700 hover:bg-blue-200 transition-colors ml-auto"
                        title="Alterar data de vencimento"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Datas de vencimento das parcelas */}
              {selectedRequest.installments && selectedRequest.installments.length > 1 && (
                <div className="space-y-2">
                  <p className="text-xs text-japhub-text font-medium">
                    Parcelas ({selectedRequest.installments.length})
                  </p>
                  {selectedRequest.installments.map((inst) => {
                    const instKey = inst.id || `inst-${inst.installmentNumber}`;
                    const currentDate = installmentDueDates.get(instKey) || extractDateString(inst.dueDate);
                    const originalDate = extractDateString(inst.dueDate);
                    const isEditing = editingInstallmentId === instKey;
                    const isPaid = !!inst.paidAt;

                    return (
                      <div key={instKey} className={`flex items-center gap-2 rounded-lg border ${isPaid ? 'border-green-200 bg-green-50/50' : 'border-gray-200 bg-white'} px-3 py-2`}>
                        <span className="text-xs font-semibold text-neutral-500 min-w-[60px]">
                          {inst.installmentNumber}ª parcela
                        </span>
                        {isPaid ? (
                          <span className="text-xs text-green-600 font-medium">
                            Paga em {formatDateLocal(inst.paidAt!)} — Venc: {formatDateLocal(inst.dueDate)}
                          </span>
                        ) : isEditing ? (
                          <div className="flex items-center gap-2 flex-1">
                            <input
                              type="date"
                              value={currentDate}
                              onChange={(e) => {
                                const newMap = new Map(installmentDueDates);
                                newMap.set(instKey, e.target.value);
                                setInstallmentDueDates(newMap);
                              }}
                              className="rounded-xl border border-blue-300 bg-white px-3 py-1 text-xs text-japhub-text shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200 flex-1"
                            />
                            <button
                              type="button"
                              onClick={() => setEditingInstallmentId(null)}
                              className="p-1 rounded-lg bg-green-100 text-green-700 hover:bg-green-200 transition-colors"
                              title="Confirmar"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const newMap = new Map(installmentDueDates);
                                newMap.set(instKey, originalDate);
                                setInstallmentDueDates(newMap);
                                setEditingInstallmentId(null);
                              }}
                              className="p-1 rounded-lg bg-red-100 text-red-700 hover:bg-red-200 transition-colors"
                              title="Cancelar"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 flex-1">
                            <span className="text-xs text-japhub-text font-medium">
                              {formatDateLocal(currentDate)}
                            </span>
                            {currentDate !== originalDate && (
                              <span className="text-[10px] text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded-full font-medium">
                                Alterada (era {formatDateLocal(originalDate)})
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => setEditingInstallmentId(instKey)}
                              className="p-1 rounded-lg bg-blue-100 text-blue-700 hover:bg-blue-200 transition-colors ml-auto"
                              title="Alterar vencimento desta parcela"
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <label className="flex flex-col gap-1 text-sm">
                Resultado
                <select
                  className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                  {...register('status')}
                >
                  <option value="APPROVED">Aprovado</option>
                  <option value="REJECTED">Reprovado</option>
                  <option value="PENDING">Pendente</option>
                </select>
              </label>
              <div className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-japhub-gray-medium">
                {getComplianceStatusStyle(selectedStatus as PaymentComplianceStatus).label}
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {[
                { field: 'invoiceValid', label: 'Nota fiscal válida' },
                { field: 'cnpjValid', label: 'CNPJ ativo e regular' },
                { field: 'contractAttached', label: 'Contrato / pedido anexado' },
                { field: 'documentsComplete', label: 'Documentação completa' },
                { field: 'policyCompliant', label: 'Aderência às políticas internas' },
                { field: 'bankDataVerified', label: 'Dados bancários conferidos' },
              ].map((item) => {
                // Verificar se é o campo CNPJ e se não há CNPJ informado
                const isCnpjField = item.field === 'cnpjValid';
                const hasCnpj = selectedRequest?.supplierCnpj && selectedRequest.supplierCnpj.trim().length > 0;
                const shouldDisableCnpjField = isCnpjField && !hasCnpj;

                return (
                  <label 
                    key={item.field} 
                    className={`flex items-center gap-2 text-sm ${shouldDisableCnpjField ? 'opacity-60' : ''}`}
                  >
                    <input 
                      type="checkbox" 
                      className="h-4 w-4 rounded border-japhub-gray-medium disabled:cursor-not-allowed disabled:opacity-50" 
                      {...register(item.field as keyof ComplianceReviewPayload)}
                      disabled={shouldDisableCnpjField}
                    />
                    <div className="flex flex-col">
                      <span>{item.label}</span>
                      {shouldDisableCnpjField && (
                        <span className="text-xs text-neutral-500 italic">
                          Não se aplica (CNPJ não informado)
                        </span>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>

            <label className="flex flex-col gap-1 text-sm">
              Observações
              <textarea
                rows={4}
                className="rounded-2xl border border-gray-200 bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                placeholder="Inclua orientações, pendências ou motivos da reprovação."
                {...register('notes')}
              />
            </label>
          </form>
        )}
      </OverlayModal>

      {/* Modal de detalhes */}
      <PaymentRequestDetailsModal
        request={selectedRequestForDetails}
        isOpen={!!selectedRequestForDetails}
        onClose={() => setSelectedRequestForDetails(null)}
      />

      <ReportGenerator
        data={requests}
        isOpen={showReportGenerator}
        onClose={() => setShowReportGenerator(false)}
        fetchAllData={fetchAllDataForReport}
      />
    </div>
  );
};


