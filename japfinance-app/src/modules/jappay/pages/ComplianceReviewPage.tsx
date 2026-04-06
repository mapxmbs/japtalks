import { useCallback, useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ShieldCheck, FileCheck2, AlertTriangle, FileSpreadsheet, Calendar, Pencil, Check, X, Filter } from 'lucide-react';
import clsx from 'clsx';
import { PageToolbar, DesignTokens } from '@japhub/shared';
import { japFinanceApi } from '../../../services/japFinanceApi';
import { formatDateLocal } from '../../../utils/transformers';
import {
  ComplianceReviewPayload,
  PaymentComplianceStatus,
  PaymentRequest,
  PaymentRequestStatus,
  ListPaymentRequestsQuery,
} from '../../../services/types';
import { PaymentRequestCard } from '../../../components/requests/PaymentRequestCard';
import { LoadingView } from '../../../components/ui/LoadingView';
import { PaymentRequestDetailsModal } from '../../../components/requests/PaymentRequestDetailsModal';
import { OverlayModal } from '../../../components/ui/OverlayModal';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { MetricCard } from '../../../components/ui/MetricCard';
import type { FilterTab } from '../../../components/ui/FilterTabs';
import { CardPagination } from '../../../components/ui/CardPagination';
import { AdvancedFilters } from '../../../components/filters/AdvancedFilters';
import { ReportGenerator } from '../../../components/reports/ReportGenerator';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { complianceInput, complianceLabel, compliancePanel, compliancePanelMuted } from '../complianceUi';
import {
  jappayMetricGrid3,
  jappayMetricCardClass,
  jappayToolbarIconClass,
  JappayListLoadingBanner,
  jappayCardStack,
  jappayListBlock,
} from '../jappayUi';
import { JappayPageScaffold } from '../JappayPageScaffold';

const TARGET_STATUSES: PaymentRequestStatus[] = [
  'COMPLIANCE_PENDING',
  'COMPLIANCE_REJECTED',
  'AWAITING_SCHEDULING',
  'SCHEDULED',
  'PAID',
  'CLOSED',
];

type ComplianceTabKey = 'pending' | 'completed';

/** Na aba Concluído: lista completa ou só reprovadas em compliance (métrica “checklist crítico”) */
type CompletedListFocus = 'all' | 'rejected';

export const ComplianceReviewPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [summaryData, setSummaryData] = useState<{
    total: number;
    totalAmount: number;
    countsByStatus: Array<{ status: string; count: number; amount: number }>;
  } | null>(null);
  const [selectedRequest, setSelectedRequest] = useState<PaymentRequest | null>(null);
  const [expandedCards, setExpandedCards] = useState<Set<string>>(new Set());
  const [selectedRequestForDetails, setSelectedRequestForDetails] = useState<PaymentRequest | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [tabFilter, setTabFilter] = useState<ComplianceTabKey>('pending');
  const [completedListFocus, setCompletedListFocus] = useState<CompletedListFocus>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [sortBy, setSortBy] = useState<string>('dueDate');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [searchTerm, setSearchTerm] = useState('');
  const [advancedFilters, setAdvancedFilters] = useState<Partial<ListPaymentRequestsQuery>>({});
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [showReportGenerator, setShowReportGenerator] = useState(false);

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
      
      // Determinar status baseado na aba (e filtro “só reprovadas” na aba Concluído)
      let statusFilter: PaymentRequestStatus[] | undefined;
      if (tabFilter === 'pending') {
        statusFilter = ['COMPLIANCE_PENDING'];
      } else if (completedListFocus === 'rejected') {
        statusFilter = ['COMPLIANCE_REJECTED'];
      } else {
        statusFilter = ['COMPLIANCE_REJECTED', 'AWAITING_SCHEDULING', 'SCHEDULED', 'PAID', 'CLOSED'];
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
      
      setRequests(response.data || []);
      setTotal(response.pagination?.total || 0);
      
      // Usar os dados do summary para as métricas (já foi buscado em paralelo)
      setSummaryData(summary);
    } catch (error) {
      console.error(error);
      toast.error('Erro ao carregar solicitações para revisão de compliance.');
    } finally {
      setIsLoading(false);
    }
  }, [tabFilter, completedListFocus, sortBy, sortOrder, searchTerm, advancedFilters]);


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
    } else if (completedListFocus === 'rejected') {
      statusFilter = ['COMPLIANCE_REJECTED'];
    } else {
      statusFilter = ['COMPLIANCE_REJECTED', 'AWAITING_SCHEDULING', 'SCHEDULED', 'PAID', 'CLOSED'];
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

        allRequests.push(...(response.data || []));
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
  }, [tabFilter, completedListFocus, searchTerm, advancedFilters, sortBy, sortOrder]);

  // Deep link: ?tab=pending|completed&focus=rejected
  useEffect(() => {
    const tab = searchParams.get('tab');
    const focus = searchParams.get('focus');
    if (tab === 'pending') {
      setTabFilter('pending');
      setCompletedListFocus('all');
    } else if (tab === 'completed') {
      setTabFilter('completed');
      setCompletedListFocus(focus === 'rejected' ? 'rejected' : 'all');
    }
  }, [searchParams]);

  useEffect(() => {
    setCurrentPage(1);
    fetchRequests(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tabFilter, completedListFocus, sortBy, sortOrder, searchTerm, advancedFilters]);

  const applyToolbarTab = useCallback(
    (id: ComplianceTabKey) => {
      setTabFilter(id);
      setCompletedListFocus('all');
      const next = new URLSearchParams(searchParams);
      next.set('tab', id);
      next.delete('focus');
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  const goMetricPending = useCallback(() => {
    applyToolbarTab('pending');
  }, [applyToolbarTab]);

  const goMetricScheduling = useCallback(() => {
    navigate('/jappay/scheduling?tab=pending');
  }, [navigate]);

  const goMetricRejected = useCallback(() => {
    setTabFilter('completed');
    setCompletedListFocus('rejected');
    const next = new URLSearchParams(searchParams);
    next.set('tab', 'completed');
    next.set('focus', 'rejected');
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);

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
    <>
      <JappayPageScaffold
        toolbar={
          <PageToolbar
            filters={complianceTabsWithCounts.map((t) => ({ id: t.id, label: t.label }))}
            activeFilter={tabFilter}
            onFilterChange={(id) => applyToolbarTab(id as ComplianceTabKey)}
            onSearchChange={setSearchTerm}
            searchValue={searchTerm}
            searchPlaceholder="Buscar por ID, fornecedor, CNPJ, documento, item..."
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
        metrics={
          <section className={jappayMetricGrid3}>
            <MetricCard
              layout="compact"
              className={jappayMetricCardClass}
              title="Revisões pendentes"
              value={`${summary.pending}`}
              caption="Aguardando checklist."
              icon={ShieldCheck}
              onActivate={goMetricPending}
            />
            <MetricCard
              layout="compact"
              className={jappayMetricCardClass}
              title="Aguardando programação"
              value={`${summary.awaitingSchedule}`}
              caption="Abre programação de pagamento."
              icon={FileCheck2}
              onActivate={goMetricScheduling}
            />
            <MetricCard
              layout="compact"
              className={jappayMetricCardClass}
              title="Checklist crítico"
              value={`${summary.rejected}`}
              caption="Só reprovadas em compliance."
              icon={AlertTriangle}
              onActivate={goMetricRejected}
            />
          </section>
        }
        afterMetrics={
          tabFilter === 'completed' && completedListFocus === 'rejected' ? (
            <p className={clsx(DesignTokens.typography.bodySmall, 'text-japhub-gray-medium')}>
              Mostrando apenas solicitações{' '}
              <span className="font-medium text-japhub-gray-dark">reprovadas em compliance</span>. Use a aba{' '}
              <span className="font-medium">Concluído</span> sem este filtro para ver todo o pós-compliance.
            </p>
          ) : undefined
        }
      >
        {isLoading && requests.length === 0 ? (
          <LoadingView inline />
        ) : requests.length === 0 ? (
          <EmptyState
            icon={ShieldCheck}
            title={
              tabFilter === 'pending'
                ? 'Nenhuma revisão pendente'
                : completedListFocus === 'rejected'
                  ? 'Nenhuma reprovação em compliance'
                  : 'Nada na aba Concluído'
            }
            description={
              tabFilter === 'pending'
                ? 'Todas as solicitações foram revisadas ou não há itens nesta aba.'
                : completedListFocus === 'rejected'
                  ? 'Não há solicitações com status reprovado em compliance no momento.'
                  : 'Não há registros com os filtros atuais na aba Concluído.'
            }
          />
        ) : (
          <div className={jappayListBlock}>
            {isLoading && requests.length > 0 && <JappayListLoadingBanner />}
            <div
              className={clsx(
                jappayCardStack,
                isLoading && requests.length > 0 && 'pointer-events-none opacity-50'
              )}
            >
              {sortedRequests.map((request) => {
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
                    onCompliance={openComplianceModal}
                    onOpenDetails={() => setSelectedRequestForDetails(request)}
                    viewContext="compliance"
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
        isOpen={!!selectedRequest}
        onClose={() => setSelectedRequest(null)}
        title="Checklist de compliance"
        description="Valide documentos e políticas antes de liberar para programação de pagamento."
        size="lg"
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
          <form className="space-y-5">
            <div className={compliancePanel}>
              <p
                className={clsx(
                  DesignTokens.typography.bodySmall,
                  'mb-3 font-semibold text-japhub-gray-dark'
                )}
              >
                Dados da solicitação
              </p>
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <div className="min-w-0">
                  <dt className={clsx(DesignTokens.typography.bodySmall, 'text-japhub-gray-medium')}>
                    {selectedRequest.cpf && !selectedRequest.supplierCnpj ? 'CPF' : 'CNPJ'}
                  </dt>
                  <dd className="mt-0.5 font-medium text-japhub-gray-dark">
                    {selectedRequest.supplierCnpj ?? selectedRequest.cpf ?? 'Não informado'}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className={clsx(DesignTokens.typography.bodySmall, 'text-japhub-gray-medium')}>
                    Tipo de despesa
                  </dt>
                  <dd className="mt-0.5 font-medium text-japhub-gray-dark">
                    {selectedRequest.expenseType || selectedRequest.itemCategory || '—'}
                  </dd>
                </div>
              </dl>
            </div>

            <div className={compliancePanelMuted}>
              <div className="mb-3 flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white shadow-sm ring-1 ring-japhub-gray-medium/20">
                  <Calendar className="h-4 w-4 text-japhub-gray-dark" strokeWidth={2} />
                </span>
                <div>
                  <p className={clsx(complianceLabel)}>Data de vencimento</p>
                  <p className={clsx(DesignTokens.typography.bodySmall, 'text-japhub-gray-medium')}>
                    Ajuste antes de registrar o compliance, se necessário.
                  </p>
                </div>
              </div>

              {(!selectedRequest.installments || selectedRequest.installments.length <= 1) && (
                <div className="flex flex-wrap items-center gap-2">
                  {isEditingDueDate ? (
                    <div className="flex flex-1 flex-wrap items-center gap-2">
                      <input
                        type="date"
                        value={editedDueDate}
                        onChange={(e) => setEditedDueDate(e.target.value)}
                        className={clsx(complianceInput, 'min-w-[10rem] flex-1')}
                      />
                      <Button
                        type="button"
                        variant="success"
                        size="sm"
                        className="!min-h-9 !px-3"
                        onClick={() => setIsEditingDueDate(false)}
                        title="Confirmar data"
                      >
                        <Check className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="!min-h-9 !px-3 text-error-600 hover:bg-error-50"
                        onClick={() => {
                          setEditedDueDate(extractDateString(selectedRequest.dueDate));
                          setIsEditingDueDate(false);
                        }}
                        title="Descartar alteração"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <div className="flex flex-1 flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-japhub-gray-dark">
                        {formatDateLocal(editedDueDate || selectedRequest.dueDate)}
                      </span>
                      {editedDueDate !== extractDateString(selectedRequest.dueDate) && (
                        <span className="rounded-full border border-warning-200 bg-warning-50 px-2 py-0.5 text-sm font-medium text-warning-800">
                          Alterada (era {formatDateLocal(selectedRequest.dueDate)})
                        </span>
                      )}
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        className="!min-h-9 !px-3 sm:ml-auto"
                        onClick={() => setIsEditingDueDate(true)}
                        title="Alterar data de vencimento"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  )}
                </div>
              )}

              {selectedRequest.installments && selectedRequest.installments.length > 1 && (
                <div className="space-y-2">
                  <p className={clsx(DesignTokens.typography.bodySmall, 'font-medium text-japhub-gray-dark')}>
                    Parcelas ({selectedRequest.installments.length})
                  </p>
                  {selectedRequest.installments.map((inst) => {
                    const instKey = inst.id || `inst-${inst.installmentNumber}`;
                    const currentDate = installmentDueDates.get(instKey) || extractDateString(inst.dueDate);
                    const originalDate = extractDateString(inst.dueDate);
                    const isEditing = editingInstallmentId === instKey;
                    const isPaid = !!inst.paidAt;

                    return (
                      <div
                        key={instKey}
                        className={clsx(
                          'flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2',
                          isPaid
                            ? 'border-success-200/80 bg-success-50/35'
                            : 'border-japhub-gray-medium/25 bg-white'
                        )}
                      >
                        <span className="min-w-[4.5rem] text-sm font-semibold text-japhub-gray-medium">
                          {inst.installmentNumber}ª parcela
                        </span>
                        {isPaid ? (
                          <span className="text-sm font-medium text-success-700">
                            Paga em {formatDateLocal(inst.paidAt!)} — Venc.:{' '}
                            {formatDateLocal(inst.dueDate)}
                          </span>
                        ) : isEditing ? (
                          <div className="flex flex-1 flex-wrap items-center gap-2">
                            <input
                              type="date"
                              value={currentDate}
                              onChange={(e) => {
                                const newMap = new Map(installmentDueDates);
                                newMap.set(instKey, e.target.value);
                                setInstallmentDueDates(newMap);
                              }}
                              className={clsx(complianceInput, '!py-1.5 text-sm')}
                            />
                            <Button
                              type="button"
                              variant="success"
                              size="sm"
                              className="!min-h-8 !px-2.5"
                              onClick={() => setEditingInstallmentId(null)}
                              title="Confirmar"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="!min-h-8 !px-2.5 text-error-600 hover:bg-error-50"
                              onClick={() => {
                                const newMap = new Map(installmentDueDates);
                                newMap.set(instKey, originalDate);
                                setInstallmentDueDates(newMap);
                                setEditingInstallmentId(null);
                              }}
                              title="Cancelar"
                            >
                              <X className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        ) : (
                          <div className="flex flex-1 flex-wrap items-center gap-2">
                            <span className="text-sm font-medium text-japhub-gray-dark">
                              {formatDateLocal(currentDate)}
                            </span>
                            {currentDate !== originalDate && (
                              <span className="rounded-full border border-warning-200 bg-warning-50 px-1.5 py-0.5 text-sm font-medium text-warning-800">
                                Alterada (era {formatDateLocal(originalDate)})
                              </span>
                            )}
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              className="!min-h-8 !px-2.5 sm:ml-auto"
                              onClick={() => setEditingInstallmentId(instKey)}
                              title="Alterar vencimento desta parcela"
                            >
                              <Pencil className="h-3 w-3" />
                            </Button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className={compliancePanel}>
              <div className="grid gap-4 md:grid-cols-2 md:items-end">
                <label className="flex flex-col gap-1.5">
                  <span className={complianceLabel}>Resultado da revisão</span>
                  <select className={complianceInput} {...register('status')}>
                    <option value="APPROVED">Aprovado</option>
                    <option value="REJECTED">Reprovado</option>
                    <option value="PENDING">Pendente</option>
                  </select>
                </label>
                <div className="flex flex-col gap-1.5">
                  <span className={complianceLabel}>Pré-visualização</span>
                  <div className="flex min-h-[42px] items-center rounded-xl border border-japhub-gray-medium/25 bg-japhub-gray-light/60 px-3 py-2">
                    <StatusBadge
                      kind="compliance"
                      value={selectedStatus as PaymentComplianceStatus}
                      size="md"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className={compliancePanel}>
              <p className={clsx(complianceLabel, 'mb-3')}>Checklist</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {[
                  { field: 'invoiceValid', label: 'Nota fiscal válida' },
                  { field: 'cnpjValid', label: 'CNPJ ativo e regular' },
                  { field: 'contractAttached', label: 'Contrato / pedido anexado' },
                  { field: 'documentsComplete', label: 'Documentação completa' },
                  { field: 'policyCompliant', label: 'Aderência às políticas internas' },
                  { field: 'bankDataVerified', label: 'Dados bancários conferidos' },
                ].map((item) => {
                  const isCnpjField = item.field === 'cnpjValid';
                  const hasCnpj =
                    selectedRequest?.supplierCnpj && selectedRequest.supplierCnpj.trim().length > 0;
                  const shouldDisableCnpjField = isCnpjField && !hasCnpj;

                  return (
                    <label
                      key={item.field}
                      className={clsx(
                        'flex cursor-pointer items-start gap-3 rounded-lg border border-japhub-gray-medium/20 bg-japhub-gray-light/50 px-3 py-2.5 transition-colors hover:border-japhub-gray-medium/35 hover:bg-japhub-gray-light',
                        shouldDisableCnpjField && 'cursor-not-allowed opacity-55'
                      )}
                    >
                      <input
                        type="checkbox"
                        className="mt-0.5 h-4 w-4 rounded border-japhub-gray-medium text-japhub-gray-dark focus:ring-japhub-gray-dark/20 disabled:cursor-not-allowed"
                        {...register(item.field as keyof ComplianceReviewPayload)}
                        disabled={shouldDisableCnpjField}
                      />
                      <div className="min-w-0 flex-1">
                        <span className="text-sm font-medium text-japhub-gray-dark">{item.label}</span>
                        {shouldDisableCnpjField && (
                          <p className={clsx(DesignTokens.typography.bodySmall, 'mt-0.5 text-japhub-gray-medium')}>
                            Não se aplica (CNPJ não informado)
                          </p>
                        )}
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className={complianceLabel}>Observações</span>
              <textarea
                rows={4}
                className={clsx(complianceInput, 'min-h-[6rem] resize-y rounded-2xl')}
                placeholder="Orientações, pendências ou motivos da reprovação."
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
    </>
  );
};


