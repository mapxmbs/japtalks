import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Filter, CheckCircle2, Receipt, FileText, Upload, CheckSquare2, Square, Download, FileSpreadsheet, Loader2 } from 'lucide-react';
import { japFinanceApi, filesApi } from '../../../services/japFinanceApi';
import { PaymentRequest, PaymentRequestStatus, PaymentSchedule, ListPaymentRequestsQuery } from '../../../services/types';
import { PaymentRequestCard } from '../../../components/requests/PaymentRequestCard';
import { OverlayModal } from '../../../components/ui/OverlayModal';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { MetricCard } from '../../../components/ui/MetricCard';
import { SearchBar } from '../../../components/ui/SearchBar';
import { FilterTabs, FilterTab } from '../../../components/ui/FilterTabs';
import { CardPagination } from '../../../components/ui/CardPagination';
import { AdvancedFilters } from '../../../components/filters/AdvancedFilters';
import { QuickDateFilter } from '../../../components/filters/QuickDateFilter';
import { ReportGenerator } from '../../../components/reports/ReportGenerator';
import { formatCurrencyBRL, formatDateLocal } from '../../../utils/transformers';
import { PaymentRequestDetailsModal } from '../../../components/requests/PaymentRequestDetailsModal';
import { PaymentRequestHistoryModal } from '../../../components/requests/PaymentRequestHistoryModal';
import { FileAttachment } from '../../../services/types';
import { generatePaymentReportData, exportPaymentReport } from '../../../utils/paymentReportExport';

import { isRequestCompleted } from '../../../utils/status';

const ACCOUNTS_PAID_STATUSES: PaymentRequestStatus[] = ['PAID', 'CLOSED', 'SCHEDULED'];

type AccountsPaidFilterKey = 'all' | 'completed' | 'in_progress';

const ACCOUNTS_PAID_TABS: FilterTab[] = [
  { id: 'all', label: 'Todas' },
  { id: 'completed', label: 'Concluídas', variant: 'success' },
  { id: 'in_progress', label: 'Em Andamento', variant: 'info' },
];

export const AccountsPaidPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [selectedRequestForDetails, setSelectedRequestForDetails] = useState<PaymentRequest | null>(null);
  const [selectedRequestForHistory, setSelectedRequestForHistory] = useState<PaymentRequest | null>(null);
  const [selectedRequestForReceipt, setSelectedRequestForReceipt] = useState<PaymentRequest | null>(null);
  const [selectedSchedule, setSelectedSchedule] = useState<PaymentSchedule | null>(null);
  const [receiptFiles, setReceiptFiles] = useState<File[]>([]);
  // Estado para armazenar arquivos por parcela (installmentId -> File[])
  const [receiptFilesByInstallment, setReceiptFilesByInstallment] = useState<Record<string, File[]>>({});
  const [existingReceipts, setExistingReceipts] = useState<FileAttachment[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isLoadingReceipts, setIsLoadingReceipts] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<AccountsPaidFilterKey>('all');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [paidStart, setPaidStart] = useState<string>('');
  const [paidEnd, setPaidEnd] = useState<string>('');
  const [createdStart, setCreatedStart] = useState<string>('');
  const [createdEnd, setCreatedEnd] = useState<string>('');
  const [updatingInvoiceLaunched, setUpdatingInvoiceLaunched] = useState<string | null>(null);
  const [downloadingFileId, setDownloadingFileId] = useState<string | null>(null);
  const [showExportModal, setShowExportModal] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [sortBy, setSortBy] = useState<string>('dueDate');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [advancedFilters, setAdvancedFilters] = useState<Partial<ListPaymentRequestsQuery>>({});
  const [showReportGenerator, setShowReportGenerator] = useState(false);

  const handleDownloadReceipt = async (fileId: string, filename: string) => {
    try {
      setDownloadingFileId(fileId);
      const blob = await filesApi.downloadFile(fileId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('Arquivo baixado com sucesso');
    } catch (error: any) {
      console.error('Erro ao baixar arquivo:', error);
      let errorMessage = error?.response?.data?.message || error?.message || 'Erro desconhecido';
      
      // Melhorar mensagem de erro para arquivo não encontrado
      if (errorMessage.includes('Arquivo físico não encontrado') || errorMessage.includes('Arquivo não encontrado')) {
        errorMessage = 'O arquivo não foi encontrado no servidor. Ele pode ter sido removido ou não foi salvo corretamente. Entre em contato com o suporte.';
      }
      
      toast.error(`Erro ao baixar arquivo: ${errorMessage}`, {
        duration: 6000,
      });
    } finally {
      setDownloadingFileId(null);
    }
  };

  const handleToggleInvoiceLaunched = async (requestId: string, currentValue: boolean) => {
    try {
      setUpdatingInvoiceLaunched(requestId);
      const newValue = !currentValue;
      
      // Atualizar estado local imediatamente para feedback visual
      if (selectedRequestForReceipt && selectedRequestForReceipt.id === requestId) {
        setSelectedRequestForReceipt({
          ...selectedRequestForReceipt,
          invoiceLaunched: newValue
        });
      }
      
      await japFinanceApi.updateRequest(requestId, {
        invoiceLaunched: newValue
      });
      toast.success('Status da NF lançada atualizado com sucesso.');
      fetchRequests(currentPage);
    } catch (error) {
      console.error(error);
      toast.error('Erro ao atualizar status da NF lançada.');
      
      // Reverter estado local em caso de erro
      if (selectedRequestForReceipt && selectedRequestForReceipt.id === requestId) {
        setSelectedRequestForReceipt({
          ...selectedRequestForReceipt,
          invoiceLaunched: currentValue
        });
      }
    } finally {
      setUpdatingInvoiceLaunched(null);
    }
  };

  const fetchRequests = useCallback(async (page: number = 1) => {
    try {
      setIsLoading(true);
      
      // Determinar statuses baseado no filtro selecionado para otimizar a query do backend
      let backendStatusFilter: PaymentRequestStatus[] = [];
      if (statusFilter === 'completed') {
        // Para aba "Concluídas", buscar apenas PAID e CLOSED
        backendStatusFilter = ['PAID', 'CLOSED'];
      } else if (statusFilter === 'in_progress') {
        // Para aba "Em Andamento", buscar SCHEDULED (que tem parcelas pagas mas não todas)
        backendStatusFilter = ['SCHEDULED'];
      } else {
        // Para "Todas", buscar todos os status
        backendStatusFilter = ACCOUNTS_PAID_STATUSES;
      }
      
      // Buscar com paginação do backend
      const response = await japFinanceApi.listRequests({
        status: backendStatusFilter,
        page,
        limit: 20,
        search: searchTerm || undefined,
        createdStart: createdStart || advancedFilters.createdStart || undefined,
        createdEnd: createdEnd || advancedFilters.createdEnd || undefined,
        dueStart: paidStart || advancedFilters.dueStart || undefined,
        dueEnd: paidEnd || advancedFilters.dueEnd || undefined,
        excludePaymentMethod: 'CARD', // Excluir despesas de cartão (são faturas mensais, não entram no fluxo de pagamento)
        sortBy: sortBy || 'dueDate',
        sortOrder: sortBy ? sortOrder : 'asc',
        ...advancedFilters,
      });
      
      // Filtrar no frontend para garantir que "Em Andamento" só mostre o que tem pagamentos
      const filteredData = response.data.filter(req => {
        const hasInstallments = req.installments && req.installments.length > 0;
        const hasPaidInstallments = hasInstallments && req.installments!.some(i => i.paidAt !== null);
        
        // Se for SCHEDULED, deve ter pelo menos uma parcela paga para aparecer aqui
        if (req.status === 'SCHEDULED') {
          return hasPaidInstallments;
        }
        
        return true;
      });

      setRequests(filteredData);
      setTotal(response.pagination?.total || filteredData.length);
    } catch (error) {
      console.error(error);
      toast.error('Erro ao carregar contas pagas.');
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, searchTerm, createdStart, createdEnd, paidStart, paidEnd, advancedFilters, sortBy, sortOrder]);

  // Função para buscar todos os dados para relatório (ignorando paginação)
  const fetchAllDataForReport = useCallback(async (): Promise<PaymentRequest[]> => {
    const allRequests: PaymentRequest[] = [];
    let currentPageNum = 1;
    let hasMore = true;
    const maxLimit = 100;

    try {
      while (hasMore) {
        const response = await japFinanceApi.listRequests({
          status: ACCOUNTS_PAID_STATUSES,
          page: currentPageNum,
          limit: maxLimit,
          search: searchTerm || undefined,
          createdStart: createdStart || advancedFilters.createdStart || undefined,
          createdEnd: createdEnd || advancedFilters.createdEnd || undefined,
          dueStart: paidStart || advancedFilters.dueStart || undefined,
          dueEnd: paidEnd || advancedFilters.dueEnd || undefined,
          excludePaymentMethod: 'CARD',
          sortBy: sortBy || 'dueDate',
          sortOrder: sortBy ? sortOrder : 'asc',
          ...advancedFilters,
        });

        // Aplicar os mesmos filtros de lógica de negócio
        const filteredData = response.data.filter(req => {
          const hasInstallments = req.installments && req.installments.length > 0;
          const hasPaidInstallments = hasInstallments && req.installments!.some(i => i.paidAt !== null);
          
          if (req.status === 'SCHEDULED') {
            return hasPaidInstallments;
          }
          
          return true;
        });

        // Filtrar por statusFilter se necessário
        let finalData = filteredData;
        if (statusFilter === 'completed') {
          finalData = filteredData.filter(req => isRequestCompleted(req));
        } else if (statusFilter === 'in_progress') {
          finalData = filteredData.filter(req => {
            const hasInstallments = req.installments && req.installments.length > 0;
            const hasPaidInstallments = hasInstallments && req.installments!.some(i => i.paidAt !== null);
            const hasUnpaidInstallments = hasInstallments && req.installments!.some(i => i.paidAt === null);
            return hasPaidInstallments && hasUnpaidInstallments;
          });
        }

        allRequests.push(...finalData);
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
  }, [statusFilter, searchTerm, createdStart, createdEnd, paidStart, paidEnd, advancedFilters, sortBy, sortOrder]);
>>>>>>> feature/jappay-encontro-de-contas

  useEffect(() => {
    setCurrentPage(1);
    fetchRequests(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, searchTerm, createdStart, createdEnd, paidStart, paidEnd, advancedFilters, sortBy, sortOrder]);

  // Abrir modal de detalhes se houver requestId na query string (vindo de notificação)
  useEffect(() => {
    const requestId = searchParams.get('requestId');
    if (requestId && requests.length > 0) {
      const request = requests.find(r => r.id === requestId);
      if (request) {
        setSelectedRequestForDetails(request);
        // Limpar query param após abrir o modal
        const newSearchParams = new URLSearchParams(searchParams);
        newSearchParams.delete('requestId');
        setSearchParams(newSearchParams, { replace: true });
      }
    }
  }, [searchParams, requests, setSearchParams]);

  // Listener para atualizar quando pagamento é executado ou outras ações são realizadas
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'payment-executed' && e.newValue) {
        // Pagamento foi executado, recarregar dados
        fetchRequests(currentPage);
        localStorage.removeItem('payment-executed');
      } else if (e.key === 'payment-request-updated' && e.newValue) {
        // Solicitação foi atualizada (status, cancelamento, etc), recarregar dados
        fetchRequests(currentPage);
        localStorage.removeItem('payment-request-updated');
      }
    };

    const handlePaymentExecuted = () => {
      // Pagamento foi executado na mesma aba, recarregar dados
      fetchRequests(currentPage);
      localStorage.removeItem('payment-executed');
    };

    const handleRequestUpdated = () => {
      // Solicitação foi atualizada na mesma aba, recarregar dados
      fetchRequests(currentPage);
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

  const displayRequests = useMemo(() => {
    if (statusFilter === 'all') return requests;

    return requests.filter(req => {
      if (statusFilter === 'completed') {
        return isRequestCompleted(req);
      }
      if (statusFilter === 'in_progress') {
        const hasInstallments = req.installments && req.installments.length > 0;
        return hasInstallments && !isRequestCompleted(req);
      }
      return true;
    });
  }, [requests, statusFilter]);

  const loadReceipts = useCallback(async (request: PaymentRequest) => {
    try {
      setIsLoadingReceipts(true);
      
      // Se tem parcelas, carregar comprovantes por parcela
      if (request.installments && request.installments.length > 0) {
        const receipts: FileAttachment[] = [];
        
        // Buscar todos os schedules da solicitação
        const allSchedules = request.schedules || [];
        
        // Para cada parcela paga, buscar comprovantes do schedule associado
        const paidInstallments = request.installments.filter(i => i.paidAt);
        
        for (const installment of paidInstallments) {
          if (!installment.id) continue;
          
          // Encontrar schedule associado a esta parcela
          const schedule = allSchedules.find(s => (s as any).installmentId === installment.id);
          
          if (schedule?.id) {
            try {
              const scheduleFiles = await filesApi.getFilesByPaymentSchedule(schedule.id);
              // Adicionar informação da parcela aos arquivos
              const filesWithInstallment = (scheduleFiles || []).map((file: any) => ({
                ...file,
                installmentId: installment.id,
                installmentNumber: installment.installmentNumber,
                isDownPayment: installment.isDownPayment,
              }));
              receipts.push(...filesWithInstallment);
            } catch (error) {
              console.error(`Erro ao carregar comprovantes da parcela ${installment.installmentNumber}:`, error);
            }
          }
        }
        
        setExistingReceipts(receipts);
      } else {
        // Sem parcelas - comportamento antigo
        let schedule: PaymentSchedule | undefined;
        if (request.schedules && request.schedules.length > 0) {
          schedule = request.schedules.find((s) => s.status === 'PAID') || 
                     request.schedules[0];
        } else {
          // Buscar detalhes completos
          const full = await japFinanceApi.getRequest(request.id);
          schedule = full.schedules?.find((s: PaymentSchedule) => s.status === 'PAID') ||
                     (full.schedules && full.schedules.length > 0 ? full.schedules[0] : undefined);
        }

        setSelectedSchedule(schedule || null);

        // Carregar comprovantes existentes
        const receipts: FileAttachment[] = [];
        
        // Comprovantes do schedule
        if (schedule?.id) {
          try {
            const scheduleFiles = await filesApi.getFilesByPaymentSchedule(schedule.id);
            receipts.push(...(scheduleFiles || []));
          } catch (error) {
            console.error('Erro ao carregar comprovantes do schedule:', error);
          }
        }

        // Comprovantes da solicitação
        try {
          const requestFiles = await filesApi.getFilesByPaymentRequest(request.id);
          // Filtrar apenas arquivos que não são do schedule
          const requestOnlyFiles = (requestFiles || []).filter(
            (file: any) => !file.paymentScheduleId || file.paymentScheduleId === schedule?.id
          );
          receipts.push(...requestOnlyFiles);
        } catch (error) {
          console.error('Erro ao carregar comprovantes da solicitação:', error);
        }

        setExistingReceipts(receipts);
      }
    } catch (error) {
      console.error(error);
      toast.error('Erro ao carregar comprovantes.');
    } finally {
      setIsLoadingReceipts(false);
    }
  }, []);

  const openReceiptUpload = async (request: PaymentRequest) => {
    try {
      // Buscar dados completos da solicitação para garantir que temos as parcelas
      const fullRequest = await japFinanceApi.getRequest(request.id);
      if (!fullRequest) {
        toast.error('Não foi possível carregar os dados da solicitação.');
        return;
      }
      
      setSelectedRequestForReceipt(fullRequest);
      setReceiptFiles([]);
      setReceiptFilesByInstallment({});
      await loadReceipts(fullRequest);
    } catch (error) {
      console.error(error);
      toast.error('Erro ao carregar dados da solicitação.');
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      setReceiptFiles((prev) => [...prev, ...newFiles]);
    }
  };

  const handleFileSelectForInstallment = (installmentId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      setReceiptFilesByInstallment((prev) => ({
        ...prev,
        [installmentId]: [...(prev[installmentId] || []), ...newFiles],
      }));
    }
  };

  const removeFile = (index: number) => {
    setReceiptFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const removeFileFromInstallment = (installmentId: string, index: number) => {
    setReceiptFilesByInstallment((prev) => ({
      ...prev,
      [installmentId]: (prev[installmentId] || []).filter((_, i) => i !== index),
    }));
  };

  const handleUploadReceipts = async () => {
    if (!selectedRequestForReceipt) return;

    const hasInstallments = selectedRequestForReceipt.installments && selectedRequestForReceipt.installments.length > 0;
    const paidInstallments = hasInstallments 
      ? selectedRequestForReceipt.installments!.filter(i => i.paidAt !== null)
      : [];

    // Verificar se há arquivos para upload
    const hasFilesForSingle = receiptFiles.length > 0;
    const hasFilesForInstallments = Object.values(receiptFilesByInstallment).some(files => files.length > 0);
    
    if (!hasFilesForSingle && !hasFilesForInstallments) {
      toast.error('Selecione pelo menos um arquivo para upload.');
      return;
    }

    try {
      setIsUploading(true);

      const uploadPromises: Promise<any>[] = [];

      // Se for pagamento parcelado, fazer upload por parcela
      if (hasInstallments && paidInstallments.length > 0) {
        // Buscar schedules associados às parcelas
        const schedulesByInstallmentId = new Map<string, PaymentSchedule>();
        if (selectedRequestForReceipt.schedules) {
          selectedRequestForReceipt.schedules.forEach(schedule => {
            if ((schedule as any).installmentId) {
              schedulesByInstallmentId.set((schedule as any).installmentId, schedule);
            }
          });
        }

        // Upload de arquivos por parcela
        for (const installment of paidInstallments) {
          if (!installment.id) continue;
          const files = receiptFilesByInstallment[installment.id] || [];
          let schedule = schedulesByInstallmentId.get(installment.id);
          
          // Se não tem schedule mas a parcela está paga, criar um schedule automaticamente
          if (!schedule && installment.paidAt) {
            try {
              // Criar schedule para esta parcela usando o formato de installments
              const scheduleResult = await japFinanceApi.schedulePayment(selectedRequestForReceipt.id, {
                paymentMethod: selectedRequestForReceipt.paymentMethod || 'PIX',
                notes: `Schedule criado automaticamente para comprovante da parcela ${installment.installmentNumber || ''}`,
                bankName: selectedRequestForReceipt.bankName || undefined,
                account: selectedRequestForReceipt.account || undefined,
                agency: selectedRequestForReceipt.agency || undefined,
                pixKey: selectedRequestForReceipt.pixKey || undefined,
                installments: [{
                  installmentId: installment.id,
                  scheduledDate: installment.paidAt ? new Date(installment.paidAt).toISOString() : new Date().toISOString(),
                  amount: installment.amount,
                }],
              });
              
              // Encontrar o schedule criado para esta parcela
              const createdSchedule = scheduleResult.schedules?.find((s: any) => s.installmentId === installment.id);
              
              if (createdSchedule) {
                // Executar o pagamento do schedule automaticamente
                await japFinanceApi.executePayment(createdSchedule.id, {
                  executedDate: installment.paidAt ? new Date(installment.paidAt).toISOString() : undefined,
                  status: 'PAID',
                  notes: `Pagamento executado automaticamente ao inserir comprovante`,
                });
                
                schedule = createdSchedule;
              } else {
                console.error('Schedule criado mas não encontrado no resultado');
                toast.error(`Erro ao criar programação para a parcela. Tente novamente.`);
                continue;
              }
            } catch (error) {
              console.error(`Erro ao criar schedule para parcela ${installment.installmentNumber}:`, error);
              toast.error(`Erro ao criar programação para a parcela. Tente novamente.`);
              continue;
            }
          }
          
          // Fazer upload dos arquivos
          for (const file of files) {
            uploadPromises.push(
              filesApi.upload(file, {
                paymentRequestId: selectedRequestForReceipt.id,
                paymentScheduleId: schedule?.id,
              })
            );
          }
        }
      } else {
        // Pagamento único - upload normal
        let schedule = selectedSchedule;
        if (!schedule && selectedRequestForReceipt.schedules && selectedRequestForReceipt.schedules.length > 0) {
          schedule = selectedRequestForReceipt.schedules.find((s) => s.status === 'PAID') ||
                     selectedRequestForReceipt.schedules[0];
        }

        receiptFiles.forEach((file: File) => {
          uploadPromises.push(
            filesApi.upload(file, {
              paymentRequestId: selectedRequestForReceipt.id,
              paymentScheduleId: schedule?.id,
            })
          );
        });
      }

      await Promise.all(uploadPromises);

      toast.success('Comprovantes inseridos com sucesso.');
      setSelectedRequestForReceipt(null);
      setSelectedSchedule(null);
      setReceiptFiles([]);
      setReceiptFilesByInstallment({});
      setExistingReceipts([]);
      fetchRequests(currentPage);
    } catch (error) {
      console.error(error);
      toast.error('Não foi possível inserir os comprovantes.');
    } finally {
      setIsUploading(false);
    }
  };

  const tabCounts = useMemo(() => {
    return {
      all: requests.length,
      completed: requests.filter(isRequestCompleted).length,
      in_progress: requests.filter(req => {
        const hasInstallments = req.installments && req.installments.length > 0;
        return hasInstallments && !isRequestCompleted(req);
      }).length,
    };
  }, [requests]);

  const tabsWithCounts = useMemo(() => 
    ACCOUNTS_PAID_TABS.map(tab => ({
      ...tab,
      count: tabCounts[tab.id as keyof typeof tabCounts]
    })), [tabCounts]);

  const summary = useMemo(() => {
    const fullyPaid = tabCounts.completed;
    const partiallyPaid = tabCounts.in_progress;
    
    // Valor total pago (apenas o que já saiu do caixa, não o bruto da solicitação)
    const totalPaidValue = requests.reduce((acc, req) => {
      if (req.installments && req.installments.length > 0) {
        const paidInstallmentsSum = req.installments
          .filter(i => i.paidAt !== null)
          .reduce((sum, inst) => sum + inst.amount, 0);
        return acc + paidInstallmentsSum;
      }
      return req.status === 'PAID' || req.status === 'CLOSED' ? acc + (req.amount || req.grossAmount) : acc;
    }, 0);

    return { fullyPaid, partiallyPaid, totalPaidValue };
  }, [requests, tabCounts]);

  const handleExportReport = async (format: 'excel' | 'pdf' | 'csv') => {
    try {
      setIsExporting(true);
      
      // Determinar período para o relatório
      // Se não há filtro de data, usar data atual
      const today = new Date().toISOString().split('T')[0];
      const reportStart = paidStart || today;
      const reportEnd = paidEnd || today;
      
      // Gerar dados do relatório
      const reportData = generatePaymentReportData(requests, reportStart, reportEnd);
      
      // Exportar
      exportPaymentReport(reportData, format);
      
      toast.success('Relatório gerado com sucesso!');
      setShowExportModal(false);
    } catch (error: any) {
      console.error('Erro ao exportar relatório:', error);
      toast.error(error?.message || 'Erro ao gerar relatório. Verifique se há pagamentos no período selecionado.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Cabeçalho Padronizado */}
      <section className="space-y-4 rounded-lg border border-neutral-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-japhub-black">Pagamentos Realizados</h1>
            <p className="text-sm text-japhub-gray-medium">Visualize pagamentos concluídos e insira comprovantes.</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <FilterTabs
            tabs={tabsWithCounts}
            activeTab={statusFilter}
            onChange={(id) => setStatusFilter(id as AccountsPaidFilterKey)}
            className="flex-1 min-w-[200px]"
          />
          <SearchBar
            value={searchTerm}
            onChange={setSearchTerm}
            placeholder="Buscar por fornecedor ou descrição..."
            className="flex-1 min-w-[200px]"
          />
          <QuickDateFilter
            onDateRangeChange={(start, end) => {
              setPaidStart(start || '');
              setPaidEnd(end || '');
              setAdvancedFilters(prev => ({
                ...prev,
                dueStart: start,
                dueEnd: end,
              }));
            }}
            startDate={paidStart || advancedFilters.dueStart}
            endDate={paidEnd || advancedFilters.dueEnd}
            label="Vencimento"
            className="shrink-0"
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={showAdvancedFilters ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
            >
              <Filter className="h-4 w-4 mr-2" />
              Filtros
            </Button>
            <Button
              variant="info"
              size="sm"
              onClick={() => setShowReportGenerator(true)}
              title="Gerar relatório completo"
            >
              <FileSpreadsheet className="h-4 w-4" />
              <span className="ml-2 hidden sm:inline">Relatório</span>
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setShowExportModal(true)}
            >
              <Download className="h-4 w-4 mr-2" />
              Baixar Relatório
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

        {/* Filtros de Data Compactos/Retráteis */}
        {showAdvancedFilters && (
          <div className="grid gap-4 md:grid-cols-4 pt-4 border-t border-neutral-100 animate-in fade-in slide-in-from-top-2">
            <label className="flex flex-col gap-1 text-xs font-medium text-japhub-gray-medium">
              Pagamento Inicial
              <input
                type="date"
                value={paidStart}
                onChange={(e) => setPaidStart(e.target.value)}
                className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium text-japhub-gray-medium">
              Pagamento Final
              <input
                type="date"
                value={paidEnd}
                onChange={(e) => setPaidEnd(e.target.value)}
                min={paidStart || undefined}
                className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium text-japhub-gray-medium">
              Criação Inicial
              <input
                type="date"
                value={createdStart}
                onChange={(e) => setCreatedStart(e.target.value)}
                className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium text-japhub-gray-medium">
              Criação Final
              <input
                type="date"
                value={createdEnd}
                onChange={(e) => setCreatedEnd(e.target.value)}
                min={createdStart || undefined}
                className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
              />
            </label>
          </div>
        )}
      </section>

      {/* Métricas */}
      <section className="grid gap-6 md:grid-cols-3">
        <MetricCard
          title="Totalmente pagas"
          value={`${summary.fullyPaid}`}
          caption="Pagamentos 100% concluídos."
          icon={<CheckCircle2 className="h-8 w-8" />}
        />
        <MetricCard
          title="Em andamento"
          value={`${summary.partiallyPaid}`}
          caption="Parcelamentos com pagamentos parciais."
          icon={<Receipt className="h-8 w-8" />}
        />
        <MetricCard
          title="Valor total pago"
          value={formatCurrencyBRL(summary.totalPaidValue)}
          caption="Total efetivamente pago (saída de caixa)."
          icon={<FileText className="h-8 w-8" />}
        />
      </section>

      {/* Lista de solicitações */}
      {displayRequests.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title={isLoading ? 'Carregando contas pagas...' : 'Nenhuma conta paga encontrada'}
          description={
            isLoading
              ? 'Buscando solicitações pagas ou fechadas.'
              : 'Não há contas pagas no momento.'
          }
        />
      ) : (
        <>
          <div className="space-y-4">
            {displayRequests.map((request) => {
            // Encontrar schedule pago para mostrar data
            const paidSchedule = request.schedules?.find((s) => s.status === 'PAID');
            const hasInstallments = request.installments && request.installments.length > 0;
            const paidInstallments = hasInstallments 
              ? request.installments!.filter(i => i.paidAt !== null) 
              : [];
            
            return (
              <div key={request.id} className="relative">
                <PaymentRequestCard
                  request={request}
                  onSchedule={() => openReceiptUpload(request)}
                  onExecute={() => openReceiptUpload(request)}
                  onOpenDetails={() => setSelectedRequestForDetails(request)}
                  onViewHistory={() => setSelectedRequestForHistory(request)}
                  hidePrimaryAction={false}
                  primaryActionLabel="Inserir Comprovantes"
                  viewContext="paid"
                />
                
                {/* Indicador de progresso de parcelas */}
                {hasInstallments && !isRequestCompleted(request) && (
                  <div className="absolute top-4 right-20 flex items-center gap-2">
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-info-100 text-info-700 border border-info-200">
                      {paidInstallments.length} de {request.installments!.length} parcelas pagas
                    </span>
                  </div>
                )}

                {paidSchedule && (
                  <div className="absolute top-4 right-4 text-xs text-japhub-gray-medium">
                    Pago em: {formatDateLocal(paidSchedule.executedDate || paidSchedule.scheduledDate)}
                  </div>
                )}
              </div>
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

      {/* Modal para inserir comprovantes */}
      <OverlayModal
        isOpen={!!selectedRequestForReceipt}
        onClose={() => {
          setSelectedRequestForReceipt(null);
          setSelectedSchedule(null);
          setReceiptFiles([]);
          setReceiptFilesByInstallment({});
          setExistingReceipts([]);
        }}
        title="Inserir Comprovantes"
      >
        {selectedRequestForReceipt && (
          <div className="space-y-6">
            <div className="space-y-4">
              <div>
                <p className="text-sm font-medium text-japhub-black mb-1">Solicitação</p>
                <p className="text-sm text-japhub-gray-medium">
                  {selectedRequestForReceipt.expenseType || selectedRequestForReceipt.itemCategory || 'Solicitação'}
                </p>
                <p className="text-xs text-japhub-gray-medium">
                  {formatCurrencyBRL(selectedRequestForReceipt.amount || 0)} • {selectedRequestForReceipt.costCenter}
                </p>
              </div>

              {selectedSchedule && (
                <div>
                  <p className="text-sm font-medium text-japhub-black mb-1">Informações do Pagamento</p>
                  <p className="text-sm text-japhub-gray-medium">
                    Data de pagamento: {selectedSchedule.executedDate 
                      ? formatDateLocal(selectedSchedule.executedDate)
                      : selectedSchedule.scheduledDate 
                      ? formatDateLocal(selectedSchedule.scheduledDate)
                      : 'N/A'}
                  </p>
                  <p className="text-sm text-japhub-gray-medium">
                    Método: {selectedSchedule.paymentMethod}
                  </p>
                </div>
              )}

              {/* Seção NF Lançada */}
              <div className="border border-neutral-200 rounded-lg p-4 bg-gradient-to-r from-neutral-50 to-white">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${selectedRequestForReceipt.invoiceLaunched ? 'bg-success-100' : 'bg-neutral-100'}`}>
                      {selectedRequestForReceipt.invoiceLaunched ? (
                        <CheckSquare2 className={`h-5 w-5 ${selectedRequestForReceipt.invoiceLaunched ? 'text-success-600' : 'text-neutral-400'}`} />
                      ) : (
                        <Square className="h-5 w-5 text-neutral-400" />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-japhub-black">Nota Fiscal Lançada</p>
                      <p className="text-xs text-japhub-gray-medium">
                        {selectedRequestForReceipt.invoiceLaunched 
                          ? 'NF já foi lançada no sistema contábil' 
                          : 'Marque quando a NF for lançada no sistema contábil'}
                      </p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedRequestForReceipt.invoiceLaunched || false}
                      onChange={() => handleToggleInvoiceLaunched(selectedRequestForReceipt.id, selectedRequestForReceipt.invoiceLaunched || false)}
                      disabled={updatingInvoiceLaunched === selectedRequestForReceipt.id}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-neutral-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-success-500 disabled:opacity-50 disabled:cursor-not-allowed"></div>
                    {updatingInvoiceLaunched === selectedRequestForReceipt.id && (
                      <span className="ml-3 text-xs text-japhub-gray-medium">Atualizando...</span>
                    )}
                  </label>
                </div>
              </div>

              {/* Comprovantes existentes */}
              {isLoadingReceipts ? (
                <div className="text-sm text-japhub-gray-medium">Carregando comprovantes...</div>
              ) : existingReceipts.length > 0 ? (
                <div>
                  <p className="text-sm font-medium text-japhub-black mb-2">Comprovantes existentes</p>
                  {(() => {
                    const hasInstallments = selectedRequestForReceipt.installments && selectedRequestForReceipt.installments.length > 0;
                    
                    if (hasInstallments) {
                      // Agrupar comprovantes por parcela
                      const receiptsByInstallment = new Map<string, FileAttachment[]>();
                      
                      existingReceipts.forEach((receipt: any) => {
                        const installmentId = receipt.installmentId || 'other';
                        if (!receiptsByInstallment.has(installmentId)) {
                          receiptsByInstallment.set(installmentId, []);
                        }
                        receiptsByInstallment.get(installmentId)!.push(receipt);
                      });
                      
                      return (
                        <div className="space-y-4">
                          {Array.from(receiptsByInstallment.entries()).map(([installmentId, receipts]) => {
                            const firstReceipt = receipts[0] as any;
                            const installmentNumber = firstReceipt.installmentNumber || 0;
                            const isDownPayment = firstReceipt.isDownPayment || false;
                            const installmentLabel = isDownPayment ? 'Entrada' : `${installmentNumber}ª parcela`;
                            
                            return (
                              <div key={installmentId} className="border border-neutral-200 rounded-lg p-3 space-y-2">
                                <p className="text-xs font-medium text-japhub-gray-medium mb-2">
                                  {installmentLabel}
                                </p>
                                <div className="space-y-2">
                                  {receipts.map((receipt) => (
                                    <div
                                      key={receipt.id}
                                      className="flex items-center justify-between p-2 border border-neutral-200 rounded-lg bg-neutral-50"
                                    >
                                      <div className="flex items-center gap-2">
                                        <FileText className="h-4 w-4 text-japhub-gray-medium" />
                                        <span className="text-sm text-japhub-black">{receipt.originalName || receipt.filename}</span>
                                      </div>
                                      <button
                                        onClick={() => handleDownloadReceipt(receipt.id, receipt.originalName || receipt.filename || 'comprovante')}
                                        disabled={downloadingFileId === receipt.id}
                                        className="text-xs text-info-600 hover:text-info-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                      >
                                        {downloadingFileId === receipt.id ? 'Baixando...' : 'Baixar'}
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    } else {
                      // Sem parcelas - exibição simples
                      return (
                        <div className="space-y-2">
                          {existingReceipts.map((receipt) => (
                            <div
                              key={receipt.id}
                              className="flex items-center justify-between p-2 border border-neutral-200 rounded-lg"
                            >
                              <div className="flex items-center gap-2">
                                <FileText className="h-4 w-4 text-japhub-gray-medium" />
                                <span className="text-sm text-japhub-black">{receipt.originalName || receipt.filename}</span>
                              </div>
                              <button
                                onClick={() => handleDownloadReceipt(receipt.id, receipt.originalName || receipt.filename || 'comprovante')}
                                disabled={downloadingFileId === receipt.id}
                                className="text-xs text-info-600 hover:text-info-700 disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                {downloadingFileId === receipt.id ? 'Baixando...' : 'Baixar'}
                              </button>
                            </div>
                          ))}
                        </div>
                      );
                    }
                  })()}
                </div>
              ) : (
                <div className="text-sm text-japhub-gray-medium">Nenhum comprovante encontrado.</div>
              )}

              {/* Upload de novos comprovantes */}
              <div>
                <label className="block text-sm font-medium text-japhub-black mb-2">
                  Adicionar comprovantes
                </label>
                <div className="space-y-4">
                  {(() => {
                    const hasInstallments = selectedRequestForReceipt.installments && selectedRequestForReceipt.installments.length > 0;
                    // Verificar parcelas pagas: paidAt não é null, undefined ou string vazia
                    const paidInstallments = hasInstallments 
                      ? selectedRequestForReceipt.installments!.filter(i => i.paidAt != null && i.paidAt !== '')
                      : [];

                    console.log('[AccountsPaidPage] Debug upload:', {
                      hasInstallments,
                      totalInstallments: selectedRequestForReceipt.installments?.length || 0,
                      allInstallments: selectedRequestForReceipt.installments?.map(i => ({
                        id: i.id,
                        installmentNumber: i.installmentNumber,
                        paidAt: i.paidAt,
                        paidAtType: typeof i.paidAt,
                        isDownPayment: i.isDownPayment,
                      })),
                      paidInstallmentsCount: paidInstallments.length,
                      paidInstallments: paidInstallments.map(i => ({
                        id: i.id,
                        installmentNumber: i.installmentNumber,
                        paidAt: i.paidAt,
                      })),
                    });

                    // Se for pagamento parcelado e houver parcelas pagas, mostrar upload por parcela
                    if (hasInstallments && paidInstallments.length > 0) {
                      return (
                        <div className="space-y-4">
                          {paidInstallments.map((installment) => {
                            if (!installment.id) return null;
                            const files = receiptFilesByInstallment[installment.id] || [];
                            const installmentNumber = installment.installmentNumber || 0;
                            const isDownPayment = installment.isDownPayment || false;
                            const installmentLabel = isDownPayment ? 'Entrada' : `${installmentNumber}ª`;
                            const dueDate = installment.dueDate 
                              ? formatDateLocal(installment.dueDate)
                              : 'N/A';
                            
                            return (
                              <div key={installment.id} className="border border-neutral-200 rounded-lg p-4 space-y-2">
                                <div className="flex items-center justify-between mb-2">
                                  <div>
                                    <p className="text-sm font-medium text-japhub-black">
                                      {installmentLabel}
                                    </p>
                                    <p className="text-xs text-japhub-gray-medium">
                                      {formatCurrencyBRL(installment.amount)} • Vencimento: {dueDate}
                                    </p>
                                  </div>
                                </div>
                                <div className="rounded-xl border-2 border-dashed border-neutral-300 bg-white p-3">
                                  <input
                                    type="file"
                                    multiple
                                    accept="image/*,.pdf"
                                    onChange={(e) => handleFileSelectForInstallment(installment.id!, e)}
                                    className="w-full text-sm text-japhub-black file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-info-50 file:text-info-700 hover:file:bg-info-100"
                                  />
                                  <p className="text-xs text-japhub-gray-medium mt-2">
                                    Formatos aceitos: imagens e PDF.
                                  </p>
                                </div>
                                {files.length > 0 && (
                                  <div className="space-y-2 mt-2">
                                    {files.map((file: File, index: number) => (
                                      <div
                                        key={index}
                                        className="flex items-center justify-between p-2 border border-neutral-200 rounded-lg bg-neutral-50"
                                      >
                                        <div className="flex items-center gap-2">
                                          <FileText className="h-4 w-4 text-japhub-gray-medium" />
                                          <span className="text-sm text-japhub-black">{file.name}</span>
                                          <span className="text-xs text-japhub-gray-medium">
                                            ({(file.size / 1024 / 1024).toFixed(2)} MB)
                                          </span>
                                        </div>
                                        <button
                                          type="button"
                                          onClick={() => removeFileFromInstallment(installment.id!, index)}
                                          className="text-xs text-error-600 hover:text-error-700"
                                        >
                                          Remover
                                        </button>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      );
                    } else {
                      // Pagamento único - campo de upload simples
                      return (
                        <div className="space-y-3">
                          <div className="rounded-xl border-2 border-dashed border-neutral-300 bg-white p-4">
                            <input
                              type="file"
                              multiple
                              accept="image/*,.pdf"
                              onChange={handleFileSelect}
                              className="w-full text-sm text-japhub-black file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-info-50 file:text-info-700 hover:file:bg-info-100"
                            />
                            <p className="text-xs text-japhub-gray-medium mt-2">
                              Máximo 10 arquivos. Formatos aceitos: imagens e PDF.
                            </p>
                          </div>
                          
                          {receiptFiles.length > 0 && (
                            <div className="space-y-2">
                              {receiptFiles.map((file, index) => (
                                <div
                                  key={index}
                                  className="flex items-center justify-between p-2 border border-neutral-200 rounded-lg"
                                >
                                  <div className="flex items-center gap-2">
                                    <FileText className="h-4 w-4 text-japhub-gray-medium" />
                                    <span className="text-sm text-japhub-black">{file.name}</span>
                                    <span className="text-xs text-japhub-gray-medium">
                                      ({(file.size / 1024 / 1024).toFixed(2)} MB)
                                    </span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => removeFile(index)}
                                    className="text-xs text-error-600 hover:text-error-700"
                                  >
                                    Remover
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    }
                  })()}
                </div>
              </div>
            </div>

            <div className="flex gap-3 justify-end">
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setSelectedRequestForReceipt(null);
                  setSelectedSchedule(null);
                  setReceiptFiles([]);
                  setExistingReceipts([]);
                }}
              >
                Cancelar
              </Button>
              <Button
                onClick={handleUploadReceipts}
                disabled={isUploading || (receiptFiles.length === 0 && Object.values(receiptFilesByInstallment).every(files => files.length === 0))}
              >
                {isUploading ? (
                  <>
                    <Upload className="mr-2 h-4 w-4 animate-spin" />
                    Enviando...
                  </>
                ) : (
                  <>
                    <Upload className="mr-2 h-4 w-4" />
                    Inserir Comprovantes
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </OverlayModal>

      {/* Modal de detalhes */}
      <PaymentRequestDetailsModal
        request={selectedRequestForDetails}
        isOpen={!!selectedRequestForDetails}
        onClose={() => setSelectedRequestForDetails(null)}
      />

      {/* Modal de histórico */}
      {selectedRequestForHistory && (
        <PaymentRequestHistoryModal
          request={selectedRequestForHistory}
          isOpen={!!selectedRequestForHistory}
          onClose={() => setSelectedRequestForHistory(null)}
        />
      )}

      <ReportGenerator
        data={displayRequests}
        isOpen={showReportGenerator}
        onClose={() => setShowReportGenerator(false)}
        defaultReportType="listagem"
        fetchAllData={fetchAllDataForReport}
      />

      {/* Modal de Exportação */}
      <OverlayModal
        isOpen={showExportModal}
        onClose={() => !isExporting && setShowExportModal(false)}
        title="Baixar Relatório de Pagamentos"
      >
        <div className="space-y-6">
          <div className="text-sm text-japhub-gray-medium">
            <p className="mb-2">
              Selecione o formato desejado para exportar o relatório de pagamentos realizados.
            </p>
            {paidStart || paidEnd ? (
              <p className="text-xs">
                Período: {paidStart ? formatDateLocal(paidStart) : 'Início'} 
                {paidEnd && paidStart !== paidEnd ? ` a ${formatDateLocal(paidEnd)}` : ''}
              </p>
            ) : (
              <p className="text-xs">
                Período: Hoje ({formatDateLocal(new Date().toISOString())})
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3">
            <button
              onClick={() => handleExportReport('excel')}
              disabled={isExporting}
              className="flex items-center gap-3 p-4 rounded-lg border-2 border-info-200 bg-info-50 hover:bg-info-100 hover:border-info-300 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <FileSpreadsheet className="h-6 w-6 text-green-600" />
              <div className="flex-1 text-left">
                <div className="font-semibold text-japhub-black">Excel (.xlsx)</div>
                <div className="text-xs text-japhub-gray-medium">Planilha com formatação e estilos</div>
              </div>
              {isExporting && <Loader2 className="h-5 w-5 animate-spin text-info-600" />}
            </button>

            <button
              onClick={() => handleExportReport('pdf')}
              disabled={isExporting}
              className="flex items-center gap-3 p-4 rounded-lg border-2 border-neutral-200 bg-white hover:bg-neutral-50 hover:border-neutral-300 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <FileText className="h-6 w-6 text-red-600" />
              <div className="flex-1 text-left">
                <div className="font-semibold text-japhub-black">PDF (.pdf)</div>
                <div className="text-xs text-japhub-gray-medium">Documento portátil formatado</div>
              </div>
              {isExporting && <Loader2 className="h-5 w-5 animate-spin text-info-600" />}
            </button>

            <button
              onClick={() => handleExportReport('csv')}
              disabled={isExporting}
              className="flex items-center gap-3 p-4 rounded-lg border-2 border-neutral-200 bg-white hover:bg-neutral-50 hover:border-neutral-300 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <FileText className="h-6 w-6 text-blue-600" />
              <div className="flex-1 text-left">
                <div className="font-semibold text-japhub-black">CSV (.csv)</div>
                <div className="text-xs text-japhub-gray-medium">Valores separados por vírgula</div>
              </div>
              {isExporting && <Loader2 className="h-5 w-5 animate-spin text-info-600" />}
            </button>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-neutral-200">
            <Button
              variant="secondary"
              onClick={() => setShowExportModal(false)}
              disabled={isExporting}
            >
              Cancelar
            </Button>
          </div>
        </div>
      </OverlayModal>
    </div>
  );
};

