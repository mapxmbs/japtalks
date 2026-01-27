import { useCallback, useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { CreditCard, Clock4, Receipt, Edit, Check, X, FileSpreadsheet } from 'lucide-react';
import { japFinanceApi } from '../../../services/japFinanceApi';
import { useModulePermissions } from '../../../contexts/ModulePermissionContext';
import { FileUpload, UploadedFile } from '../../../components/ui/FileUpload';
import {
  PaymentMethod,
  PaymentRequest,
  PaymentRequestStatus,
  SchedulePaymentPayload,
  ListPaymentRequestsQuery,
} from '../../../services/types';
import { PaymentRequestCard } from '../../../components/requests/PaymentRequestCard';
import { PaymentRequestCardSkeleton } from '../../../components/requests/PaymentRequestCardSkeleton';
import { OverlayModal } from '../../../components/ui/OverlayModal';
import { Button } from '../../../components/ui/Button';
import { EmptyState } from '../../../components/ui/EmptyState';
import { MetricCard } from '../../../components/ui/MetricCard';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { SearchBar } from '../../../components/ui/SearchBar';
import { FilterTabs, FilterTab } from '../../../components/ui/FilterTabs';
import { CardPagination } from '../../../components/ui/CardPagination';
import { AdvancedFilters } from '../../../components/filters/AdvancedFilters';
import { ReportGenerator } from '../../../components/reports/ReportGenerator';
import { formatCurrencyBRL } from '../../../utils/transformers';
import { CurrencyInput } from '../../../components/ui/CurrencyInput';
import { InstallmentSchedule } from '../../../services/types';
import { PaymentRequestDetailsModal } from '../../../components/requests/PaymentRequestDetailsModal';
import { PaymentRequestHistoryModal } from '../../../components/requests/PaymentRequestHistoryModal';
import { validateAgency, validateAccount } from '../../../utils/validators';
import { AlertCircle } from 'lucide-react';

const SCHEDULING_STATUSES: PaymentRequestStatus[] = ['AWAITING_SCHEDULING', 'SCHEDULED', 'PAID', 'CLOSED'];

type SchedulingTabKey = 'pending' | 'completed';

const METHOD_LABELS: Record<PaymentMethod, string> = {
  PIX: 'PIX',
  BOLETO: 'BOLETO',
  CARD: 'CARTÃO',
  TED: 'TED',
  TRANSFER: 'TRANSFERÊNCIA',
  TEF: 'TEF',
  ENCONTRO_DE_CONTAS: 'ENCONTRO DE CONTAS',
  ARQUIVO_BANCARIO: 'ARQUIVO BANCÁRIO',
  DINHEIRO: 'DINHEIRO',
  DINHEIRO_LOGISTICA: 'DINHEIRO LOGÍSTICA',
  DEBITO_AUTOMATICO: 'DÉBITO AUTOMÁTICO',
};

export const SchedulingPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [allRequests, setAllRequests] = useState<PaymentRequest[]>([]);
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [selectedRequest, setSelectedRequest] = useState<PaymentRequest | null>(null);
  const [selectedRequestForDetails, setSelectedRequestForDetails] = useState<PaymentRequest | null>(null);
  const [selectedRequestForHistory, setSelectedRequestForHistory] = useState<PaymentRequest | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingRequestDetails, setIsLoadingRequestDetails] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [tabFilter, setTabFilter] = useState<SchedulingTabKey>('pending');
  const [isEditingPaymentData, setIsEditingPaymentData] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [sortBy, setSortBy] = useState<string>('dueDate');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [advancedFilters, setAdvancedFilters] = useState<Partial<ListPaymentRequestsQuery>>({});
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [showReportGenerator, setShowReportGenerator] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { isSubmitting, errors },
  } = useForm<SchedulePaymentPayload>({
    defaultValues: {
      paymentMethod: 'PIX',
      scheduledDate: new Date().toISOString().substring(0, 10),
    },
  });


  const method = watch('paymentMethod');

  const fetchRequests = useCallback(async (page: number = 1) => {
    try {
      setIsLoading(true);
      
      // Determinar statuses baseado na aba selecionada para otimizar a query do backend
      let statusFilter: PaymentRequestStatus[] = [];
      if (tabFilter === 'pending') {
        // Para aba "Pendente", buscar apenas AWAITING_SCHEDULING
        statusFilter = ['AWAITING_SCHEDULING'];
      } else {
        // Para aba "Concluído", buscar PAID e CLOSED
        statusFilter = ['PAID', 'CLOSED'];
      }
      
      // Buscar com paginação do backend
      const response = await japFinanceApi.listRequests({
        status: statusFilter,
        page,
        limit: 20,
        search: searchTerm || undefined,
        excludePaymentMethod: 'CARD', // Excluir despesas de cartão (são faturas mensais, não entram no fluxo de pagamento)
        sortBy: sortBy || 'dueDate',
        sortOrder: sortBy ? sortOrder : 'asc',
        dueStart: advancedFilters.dueStart || undefined,
        dueEnd: advancedFilters.dueEnd || undefined,
        createdStart: advancedFilters.createdStart || undefined,
        createdEnd: advancedFilters.createdEnd || undefined,
        ...advancedFilters,
      });
      
      const allData = response.data;
      
      // Filtrar para incluir solicitações com parcelas pendentes que têm schedules ou estão próximas do vencimento
      const filteredData = allData.filter((request) => {
        // Primeiro, verificar se o status da solicitação já corresponde ao filtro da aba
        // Para aba "Pendente", incluir se status é AWAITING_SCHEDULING
        if (tabFilter === 'pending' && request.status === 'AWAITING_SCHEDULING') {
          return true;
        }
        // Para aba "Concluído", incluir se status é PAID ou CLOSED
        if (tabFilter === 'completed' && (request.status === 'PAID' || request.status === 'CLOSED')) {
          return true;
        }
        
        // Se tem parcelas, verificar se há schedules pendentes ou parcelas próximas do vencimento
        // (apenas para aba "Pendente")
        if (tabFilter === 'pending' && request.installments && request.installments.length > 0) {
          const unpaidInstallments = request.installments.filter(i => !i.paidAt);
          if (unpaidInstallments.length > 0) {
            // Verificar se há schedules pendentes para essas parcelas
            const pendingSchedules = request.schedules?.filter(s => 
              (s.status === 'SCHEDULED' || s.status === 'PENDING') &&
              unpaidInstallments.some(inst => inst.id === (s as any).installmentId)
            ) || [];
            
            // Incluir se tem schedule pendente
            if (pendingSchedules.length > 0) {
              return true;
            }
            
            // Verificar se próxima parcela está próxima do vencimento (30 dias)
            const nextInstallment = unpaidInstallments
              .sort((a, b) => {
                const dateA = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
                const dateB = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;
                return dateA - dateB;
              })[0];
            
            if (nextInstallment && nextInstallment.dueDate) {
              const daysUntilDue = Math.ceil(
                (new Date(nextInstallment.dueDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
              );
              // Incluir se está dentro de 30 dias do vencimento
              return daysUntilDue <= 30;
            }
          }
        }
        
        // Para aba "Concluído", verificar se todas as parcelas foram pagas
        if (tabFilter === 'completed' && request.installments && request.installments.length > 0) {
          const allInstallmentsPaid = request.installments.every(i => i.paidAt !== null);
          return allInstallmentsPaid;
        }
        
        return false;
      });
      
      // Filtrar por aba selecionada (filtro adicional para casos especiais de parcelas)
      let filteredByTab: PaymentRequest[] = [];
      if (tabFilter === 'pending') {
        // Mostrar apenas AWAITING_SCHEDULING (aguardando programação)
        // SCHEDULED deve aparecer apenas em "Pendentes de Pagamento"
        filteredByTab = filteredData.filter((item) => 
          item.status === 'AWAITING_SCHEDULING'
        );
      } else {
        // Aba "Concluído": mostrar PAID, CLOSED e solicitações com todas as parcelas pagas
        filteredByTab = filteredData.filter((item) => {
          // Status concluídos
          if (item.status === 'PAID' || item.status === 'CLOSED') {
            return true;
          }
          // Se tem parcelas, verificar se todas foram pagas
          if (item.installments && item.installments.length > 0) {
            const allInstallmentsPaid = item.installments.every(i => i.paidAt !== null);
            return allInstallmentsPaid;
          }
          return false;
        });
      }
      
      setRequests(filteredByTab);
      // Usar o total do backend como aproximação
      setTotal(response.pagination?.total || filteredByTab.length);
      
      // Buscar TODOS os dados para calcular totais das abas (limitar a 200 para performance)
      const allDataForCounts: PaymentRequest[] = [];
      let countPage = 1;
      let hasMoreForCount = true;
      const countLimit = 100;
      
      try {
        while (hasMoreForCount && allDataForCounts.length < 200) {
          const countResponse = await japFinanceApi.listRequests({
            status: SCHEDULING_STATUSES,
            page: countPage,
            limit: countLimit,
            search: searchTerm || undefined,
            dueStart: advancedFilters.dueStart || undefined,
            dueEnd: advancedFilters.dueEnd || undefined,
            createdStart: advancedFilters.createdStart || undefined,
            createdEnd: advancedFilters.createdEnd || undefined,
            excludePaymentMethod: 'CARD',
            ...advancedFilters,
          });
          
          // Aplicar o mesmo filtro para calcular totais
          const filtered = countResponse.data.filter((request) => {
            if (request.installments && request.installments.length > 0) {
              const unpaidInstallments = request.installments.filter(i => !i.paidAt);
              if (unpaidInstallments.length > 0) {
                const pendingSchedules = request.schedules?.filter(s => 
                  (s.status === 'SCHEDULED' || s.status === 'PENDING') &&
                  unpaidInstallments.some(inst => inst.id === (s as any).installmentId)
                ) || [];
                
                if (pendingSchedules.length > 0) {
                  return true;
                }
                
                const nextInstallment = unpaidInstallments
                  .sort((a, b) => {
                    const dateA = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
                    const dateB = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;
                    return dateA - dateB;
                  })[0];
                
                if (nextInstallment && nextInstallment.dueDate) {
                  const daysUntilDue = Math.ceil(
                    (new Date(nextInstallment.dueDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
                  );
                  return daysUntilDue <= 30;
                }
              }
            }
            return SCHEDULING_STATUSES.includes(request.status);
          });
          
          allDataForCounts.push(...filtered);
          
          const totalPages = Math.ceil((countResponse.pagination?.total || 0) / countLimit);
          hasMoreForCount = countPage < totalPages && countResponse.data.length === countLimit;
          countPage++;
        }
      } catch (err) {
        console.warn('Erro ao buscar dados para contadores:', err);
      }
      
      setAllRequests(allDataForCounts);
    } catch (error) {
      console.error(error);
      toast.error('Erro ao carregar solicitações para programação.');
    } finally {
      setIsLoading(false);
    }
  }, [tabFilter, searchTerm, advancedFilters, sortBy, sortOrder]);

  // Função para buscar todos os dados para relatório (ignorando paginação)
  const fetchAllDataForReport = useCallback(async (): Promise<PaymentRequest[]> => {
    const allRequests: PaymentRequest[] = [];
    let currentPageNum = 1;
    let hasMore = true;
    const maxLimit = 100;

    try {
      while (hasMore) {
        const response = await japFinanceApi.listRequests({
          status: SCHEDULING_STATUSES,
          page: currentPageNum,
          limit: maxLimit,
          search: searchTerm || undefined,
          dueStart: advancedFilters.dueStart || undefined,
          dueEnd: advancedFilters.dueEnd || undefined,
          createdStart: advancedFilters.createdStart || undefined,
          createdEnd: advancedFilters.createdEnd || undefined,
          excludePaymentMethod: 'CARD',
          sortBy: sortBy || 'dueDate',
          sortOrder: sortBy ? sortOrder : 'asc',
          ...advancedFilters,
        });

        const allData = response.data;
        
        // Aplicar os mesmos filtros de lógica de negócio
        const filteredData = allData.filter((request) => {
          if (request.installments && request.installments.length > 0) {
            const unpaidInstallments = request.installments.filter(i => !i.paidAt);
            if (unpaidInstallments.length > 0) {
              const pendingSchedules = request.schedules?.filter(s => 
                (s.status === 'SCHEDULED' || s.status === 'PENDING') &&
                unpaidInstallments.some(inst => inst.id === (s as any).installmentId)
              ) || [];
              
              if (pendingSchedules.length > 0) {
                return true;
              }
              
              const nextInstallment = unpaidInstallments
                .sort((a, b) => {
                  const dateA = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
                  const dateB = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;
                  return dateA - dateB;
                })[0];
              
              if (nextInstallment && nextInstallment.dueDate) {
                const daysUntilDue = Math.ceil(
                  (new Date(nextInstallment.dueDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
                );
                return daysUntilDue <= 30;
              }
            }
          }
          return SCHEDULING_STATUSES.includes(request.status);
        });

        // Filtrar por aba selecionada
        let filteredByTab: PaymentRequest[] = [];
        if (tabFilter === 'pending') {
          filteredByTab = filteredData.filter((item) => item.status === 'AWAITING_SCHEDULING');
        } else {
          filteredByTab = filteredData.filter((item) => {
            if (item.status === 'PAID' || item.status === 'CLOSED') {
              return true;
            }
            if (item.installments && item.installments.length > 0) {
              const allInstallmentsPaid = item.installments.every(i => i.paidAt !== null);
              return allInstallmentsPaid;
            }
            return false;
          });
        }

        allRequests.push(...filteredByTab);
        const totalPages = Math.ceil((response.pagination?.total || 0) / maxLimit);
        hasMore = currentPageNum < totalPages && response.data.length === maxLimit;
        currentPageNum++;

        // OTIMIZAÇÃO: Limitar a 500 itens para relatórios (melhor performance)
        if (allRequests.length >= 500) {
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

  // Calcular totais para as abas
  const tabCounts = useMemo(() => {
    // Contar apenas AWAITING_SCHEDULING como pendente
    // SCHEDULED deve aparecer apenas em "Pendentes de Pagamento"
    const pending = allRequests.filter((item) => 
      item.status === 'AWAITING_SCHEDULING'
    ).length;
    // Contar concluídas: PAID, CLOSED e solicitações com todas as parcelas pagas
    const completed = allRequests.filter((item) => {
      if (item.status === 'PAID' || item.status === 'CLOSED') {
        return true;
      }
      // Se tem parcelas, verificar se todas foram pagas
      if (item.installments && item.installments.length > 0) {
        const allInstallmentsPaid = item.installments.every(i => i.paidAt !== null);
        return allInstallmentsPaid;
      }
      return false;
    }).length;
    return { pending, completed };
  }, [allRequests]);

  const schedulingTabsWithCounts: FilterTab[] = useMemo(() => [
    { id: 'pending', label: 'Pendente', variant: 'warning', count: tabCounts.pending },
    { id: 'completed', label: 'Concluído', variant: 'success', count: tabCounts.completed },
  ], [tabCounts]);

  useEffect(() => {
    setCurrentPage(1);
    fetchRequests(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tabFilter, searchTerm, advancedFilters, sortBy, sortOrder]);

  // Abrir modal de detalhes se houver requestId na query string (vindo de notificação)
  useEffect(() => {
    const requestId = searchParams.get('requestId');
    if (requestId && allRequests.length > 0) {
      const request = allRequests.find(r => r.id === requestId);
      if (request) {
        setSelectedRequestForDetails(request);
        // Limpar query param após abrir o modal
        const newSearchParams = new URLSearchParams(searchParams);
        newSearchParams.delete('requestId');
        setSearchParams(newSearchParams, { replace: true });
      }
    }
  }, [searchParams, allRequests, setSearchParams]);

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

  const [installmentSchedules, setInstallmentSchedules] = useState<InstallmentSchedule[]>([]);

  // Funções auxiliares para trabalhar com datas no timezone local
  const formatLocalDate = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const createLocalDate = (dateString: string): Date => {
    const [year, month, day] = dateString.split('-').map(Number);
    return new Date(year, month - 1, day); // month é 0-indexed, cria no timezone local
  };

  // Converte uma data ISO (do backend) para string no formato YYYY-MM-DD no timezone local
  const isoToLocalDateString = (isoString: string | null | undefined): string => {
    if (!isoString) return formatLocalDate(new Date());
    // Se já está no formato YYYY-MM-DD, retorna direto
    if (/^\d{4}-\d{2}-\d{2}$/.test(isoString)) {
      return isoString;
    }
    // Se é uma data ISO completa, converte para local
    const date = new Date(isoString);
    return formatLocalDate(date);
  };

  // Converte uma data no formato YYYY-MM-DD para ISO string (para enviar ao backend)
  const localDateStringToISO = (dateString: string): string => {
    // Se já está no formato YYYY-MM-DD, cria uma data local e converte para ISO
    const localDate = createLocalDate(dateString);
    // Usa UTC para evitar problemas de timezone
    const year = localDate.getFullYear();
    const month = String(localDate.getMonth() + 1).padStart(2, '0');
    const day = String(localDate.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}T00:00:00.000Z`;
  };

  const onOpenSchedule = async (request: PaymentRequest) => {
    try {
      // Buscar dados completos da solicitação para garantir que temos as parcelas
      const fullRequest = await japFinanceApi.getRequest(request.id);
      if (!fullRequest) {
        toast.error('Não foi possível carregar os dados da solicitação.');
        return;
      }
      
      setSelectedRequest(fullRequest);
      setIsEditingPaymentData(false); // Resetar modo de edição ao abrir
      
      // Se tem parcelas, inicializar com dados das parcelas pendentes
      if (fullRequest.installments && fullRequest.installments.length > 0) {
        const unpaidInstallments = fullRequest.installments.filter(i => !i.paidAt);
        console.log('Parcelas encontradas:', fullRequest.installments.length, 'Pendentes:', unpaidInstallments.length);
        console.log('Detalhes das parcelas:', unpaidInstallments.map(inst => ({
          id: inst.id,
          installmentNumber: inst.installmentNumber,
          amount: inst.amount,
          dueDate: inst.dueDate
        })));
        
        if (unpaidInstallments.length > 0) {
          const schedules = unpaidInstallments.map(inst => {
            if (!inst.id) {
              console.error('⚠️ Parcela sem ID encontrada:', inst);
              return null;
            }
            return {
              installmentId: inst.id,
              scheduledDate: inst.dueDate ? isoToLocalDateString(inst.dueDate) : formatLocalDate(new Date()),
              amount: inst.amount
            };
          }).filter(Boolean) as InstallmentSchedule[];

          if (schedules.length !== unpaidInstallments.length) {
            toast.error('Algumas parcelas não têm ID válido. Por favor, recarregue a página.');
            return;
          }

          console.log('Parcelas preparadas para agendamento:', schedules);
          setInstallmentSchedules(schedules);
        } else {
          console.log('Todas as parcelas já foram pagas');
          setInstallmentSchedules([]);
        }
      } else {
        console.log('Nenhuma parcela encontrada na solicitação');
        setInstallmentSchedules([]);
      }
      
      reset({
        paymentMethod: fullRequest.paymentMethod || 'PIX',
        scheduledDate: new Date().toISOString().substring(0, 10),
        notes: '',
        // Preencher com dados bancários da solicitação
        bankName: fullRequest.bankName || '',
        account: fullRequest.account || '',
        agency: fullRequest.agency || '',
        pixKey: fullRequest.pixKey || '',
        // Nota: beneficiaryName e cardLastDigits não são usados na programação,
        // apenas na criação da solicitação
      });
    } catch (error) {
      console.error(error);
      toast.error('Erro ao carregar dados da solicitação.');
    }
  };


  const onSchedulePayment = handleSubmit(async (payload) => {
    if (!selectedRequest) return;
    try {
      // Se tem parcelas, enviar array de installments
      if (selectedRequest.installments && selectedRequest.installments.length > 0 && installmentSchedules.length > 0) {
        // Validar se todos os installmentIds estão preenchidos
        const invalidInstallments = installmentSchedules.filter(inst => !inst.installmentId || inst.installmentId === '');
        if (invalidInstallments.length > 0) {
          console.error('Parcelas sem ID válido:', invalidInstallments);
          toast.error('Erro: Algumas parcelas não têm ID válido. Por favor, recarregue a página e tente novamente.');
          return;
        }

        // Validar se todas as datas estão preenchidas
        const invalidDates = installmentSchedules.filter(inst => !inst.scheduledDate);
        if (invalidDates.length > 0) {
          toast.error('Erro: Todas as parcelas devem ter uma data programada.');
          return;
        }

        const installmentsPayload = installmentSchedules.map(inst => {
          const scheduledDateISO = localDateStringToISO(inst.scheduledDate);
          console.log('Convertendo data:', {
            original: inst.scheduledDate,
            iso: scheduledDateISO,
            installmentId: inst.installmentId
          });
          return {
            installmentId: inst.installmentId,
            scheduledDate: scheduledDateISO,
            amount: inst.amount
          };
        });

        const fullPayload = {
          ...payload,
          installments: installmentsPayload,
        };

        console.log('Enviando payload para agendamento:', JSON.stringify(fullPayload, null, 2));

        await japFinanceApi.schedulePayment(selectedRequest.id, fullPayload);
      } else {
        // Pagamento único (sem parcelas)
        const singlePayload = {
          ...payload,
          scheduledDate: payload.scheduledDate ? localDateStringToISO(payload.scheduledDate) : undefined,
        };
        console.log('Enviando payload para pagamento único:', JSON.stringify(singlePayload, null, 2));
        await japFinanceApi.schedulePayment(selectedRequest.id, singlePayload);
      }
      toast.success('Pagamento programado com sucesso.');
      setSelectedRequest(null);
      setInstallmentSchedules([]);
      fetchRequests();
    } catch (error: any) {
      console.error('Erro completo ao programar pagamento:', error);
      console.error('Response data:', error.response?.data);
      
      // Melhorar tratamento de erros para mostrar detalhes da validação
      if (error.response?.data?.errors) {
        const errorMessages = error.response.data.errors.map((e: any) => {
          const path = e.path ? `${e.path}: ` : '';
          return `${path}${e.message}`;
        }).join('\n');
        console.error('Erros de validação:', errorMessages);
        toast.error(`Erro de validação:\n${errorMessages}`, { duration: 5000 });
      } else if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      } else {
        toast.error('Não foi possível programar o pagamento.');
      }
    }
  });


  const summary = useMemo(() => {
    // Usar allRequests para calcular métricas corretas (todos os dados, não apenas a página/aba atual)
    const awaiting = allRequests.filter((item) => item.status === 'AWAITING_SCHEDULING').length;
    const scheduled = allRequests.filter((item) => item.status === 'SCHEDULED').length;
    const paid = allRequests.filter((item) => item.status === 'PAID' || item.status === 'CLOSED').length;
    const totalScheduledValue = allRequests
      .filter((item) => item.status !== 'AWAITING_SCHEDULING')
      .reduce((acc, curr) => acc + curr.grossAmount, 0);
    return { awaiting, scheduled, paid, totalScheduledValue };
  }, [allRequests]);

  return (
    <div className="space-y-8">
      {/* Abas de filtro */}
      <section className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex-1">
          <SearchBar
            placeholder="Buscar por ID, fornecedor, CNPJ, item, beneficiário..."
            value={searchTerm}
            onChange={setSearchTerm}
          />
        </div>
        <div className="w-full md:w-auto">
          <FilterTabs
            tabs={schedulingTabsWithCounts}
            activeTab={tabFilter}
            onChange={(id) => setTabFilter(id as SchedulingTabKey)}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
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
      </section>

      {/* Filtros de data estão no AdvancedFilters */}

      <section className="grid gap-6 md:grid-cols-3">
        <MetricCard
          title="Aguardando programação"
          value={`${summary.awaiting}`}
          caption="Solicitações prontas para definir forma de pagamento e data."
          icon={<Clock4 className="h-8 w-8" />}
        />
        <MetricCard
          title="Pagamentos programados"
          value={`${summary.scheduled}`}
          caption="Pagamentos com data definida aguardando execução."
          icon={<CreditCard className="h-8 w-8" />}
        />
        <MetricCard
          title="Valor programado"
          value={formatCurrencyBRL(summary.totalScheduledValue)}
          caption="Somatório de pagamentos já em fila."
          icon={<Receipt className="h-8 w-8" />}
        />
      </section>

      {isLoading && requests.length === 0 ? (
        <PaymentRequestCardSkeleton count={5} />
      ) : requests.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="Nenhum pagamento pendente"
          description="Todos os pagamentos foram executados ou não há solicitações aprovadas."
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
          <div className={`grid gap-6 ${isLoading ? 'opacity-50 pointer-events-none' : ''}`}>
            {requests.map((request) => (
              <PaymentRequestCard
                key={request.id}
                request={request}
                onSchedule={() => onOpenSchedule(request)}
                onOpenDetails={() => setSelectedRequestForDetails(request)}
                onViewHistory={() => setSelectedRequestForHistory(request)}
                viewContext="scheduling"
              />
            ))}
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
        onClose={() => {
          setSelectedRequest(null);
          setInstallmentSchedules([]);
          setIsEditingPaymentData(false);
        }}
        title="Programar pagamento"
        description="Defina a forma de pagamento, dados bancários e data de execução."
        footer={
          <>
            <Button variant="ghost" onClick={() => {
              setSelectedRequest(null);
              setInstallmentSchedules([]);
            }}>
              Cancelar
            </Button>
            <Button onClick={onSchedulePayment} isLoading={isSubmitting || isLoadingRequestDetails}>
              Programar
            </Button>
          </>
        }
        size="lg"
      >
        {isLoadingRequestDetails ? (
          <div className="flex items-center justify-center py-8">
            <p className="text-sm text-gray-500">Carregando dados da solicitação...</p>
          </div>
        ) : selectedRequest && (
          <form className="space-y-4 text-sm">
            <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
              <p className="text-japhub-gray-medium">
                Valor solicitado:{' '}
                <span className="font-semibold text-japhub-black">{formatCurrencyBRL(selectedRequest.grossAmount)}</span>
              </p>
              <p className="text-japhub-gray-medium">
                Solicitante: <span className="font-semibold text-japhub-black">{selectedRequest.requester?.name ?? '—'}</span>
              </p>
              {selectedRequest.dueDate && (
                <p className="text-japhub-gray-medium mt-2">
                  <span className="font-semibold text-warning-600">Data limite (vencimento): </span>
                  <span className="font-semibold text-japhub-black">
                    {new Date(selectedRequest.dueDate).toLocaleDateString('pt-BR', {
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric'
                    })}
                  </span>
                </p>
              )}
            </div>

            {/* Seção de Forma de Pagamento */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-japhub-black">
                  Forma de pagamento
                </label>
                {!isEditingPaymentData && (
                  <button
                    type="button"
                    onClick={() => setIsEditingPaymentData(true)}
                    className="flex items-center gap-1.5 text-xs text-info-600 hover:text-info-700 transition-colors"
                    title="Editar dados de pagamento"
                  >
                    <Edit className="h-3.5 w-3.5" />
                    <span>Editar</span>
                  </button>
                )}
                {isEditingPaymentData && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsEditingPaymentData(false);
                        // Restaurar valores originais do solicitante
                        reset({
                          paymentMethod: selectedRequest.paymentMethod || 'PIX',
                          bankName: selectedRequest.bankName || '',
                          account: selectedRequest.account || '',
                          agency: selectedRequest.agency || '',
                          pixKey: selectedRequest.pixKey || '',
                          scheduledDate: watch('scheduledDate'),
                          notes: watch('notes'),
                        });
                      }}
                      className="flex items-center gap-1.5 text-xs text-neutral-600 hover:text-neutral-700 transition-colors"
                      title="Cancelar edição"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>Cancelar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsEditingPaymentData(false)}
                      className="flex items-center gap-1.5 text-xs text-success-600 hover:text-success-700 transition-colors"
                      title="Confirmar alterações"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Confirmar</span>
                    </button>
                  </div>
                )}
              </div>
              
              {!isEditingPaymentData ? (
                <div className="rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm text-japhub-black">
                  <span className="font-medium">{METHOD_LABELS[selectedRequest.paymentMethod || watch('paymentMethod') || 'PIX']}</span>
                  {(selectedRequest.paymentMethod || watch('paymentMethod')) && 
                   (selectedRequest.paymentMethod || watch('paymentMethod')) !== 'CARD' && (
                    <div className="mt-2 space-y-1 text-xs text-neutral-600">
                      {(selectedRequest.bankName || watch('bankName')) && (
                        <p>Banco: <span className="font-medium text-japhub-black">{selectedRequest.bankName || watch('bankName') || '—'}</span></p>
                      )}
                      {(selectedRequest.agency || watch('agency')) && (
                        <p>Agência: <span className="font-medium text-japhub-black">{selectedRequest.agency || watch('agency') || '—'}</span></p>
                      )}
                      {(selectedRequest.account || watch('account')) && (
                        <p>Conta: <span className="font-medium text-japhub-black">{selectedRequest.account || watch('account') || '—'}</span></p>
                      )}
                      {(selectedRequest.pixKey || watch('pixKey')) && (
                        <p>Chave PIX: <span className="font-medium text-japhub-black">{selectedRequest.pixKey || watch('pixKey') || '—'}</span></p>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <select
                  className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                  {...register('paymentMethod')}
                >
                  {Object.entries(METHOD_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Dados Bancários - Só mostrar se estiver editando */}
            {isEditingPaymentData && (
              <div className="grid gap-3 md:grid-cols-2">
                <label className="flex flex-col gap-1 text-sm">
                  Instituição / Banco
                  <input
                    type="text"
                    className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                    {...register('bankName')}
                  />
                </label>
              </div>
            )}
            
            {/* Data programada sempre visível se não houver parcelas */}
            {(!selectedRequest.installments || selectedRequest.installments.length === 0) && (
              <label className="flex flex-col gap-1 text-sm">
                <div className="flex items-center justify-between">
                  <span>Data programada</span>
                  {selectedRequest.dueDate && selectedRequest.paymentMethod !== 'ENCONTRO_DE_CONTAS' && (
                    <span className="text-xs text-neutral-500">
                      {(selectedRequest.paymentMethod === 'PIX' || selectedRequest.paymentMethod === 'ARQUIVO_BANCARIO') ? 'Prazo' : 'Vence'} em: {new Date(selectedRequest.dueDate).toLocaleDateString('pt-BR', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric'
                      })}
                    </span>
                  )}
                </div>
                <input
                  type="date"
                  className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                  {...register('scheduledDate', { required: !selectedRequest.installments || selectedRequest.installments.length === 0 })}
                />
              </label>
            )}

            {/* Tabela de parcelas se houver */}
            {selectedRequest.installments && selectedRequest.installments.length > 0 && installmentSchedules.length > 0 && (
              <div className="space-y-3">
                <h4 className="text-sm font-semibold text-gray-900">Parcelas a programar</h4>
                <div className="overflow-x-auto border border-gray-200 rounded-lg">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Parcela</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Valor</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Vencimento Original</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Data de Pagamento</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {installmentSchedules.map((instSchedule, index) => {
                        const installment = selectedRequest.installments?.find(i => i.id === instSchedule.installmentId);
                        if (!installment) return null;
                        
                        return (
                          <tr key={instSchedule.installmentId} className="hover:bg-gray-50">
                            <td className="px-4 py-2 text-sm text-gray-900">
                              {installment.isDownPayment ? 'Entrada' : `${installment.installmentNumber}ª`}
                            </td>
                            <td className="px-4 py-2 text-sm">
                              <CurrencyInput
                                value={instSchedule.amount || installment.amount}
                                onChange={(value) => {
                                  const updated = [...installmentSchedules];
                                  updated[index].amount = value || installment.amount;
                                  setInstallmentSchedules(updated);
                                }}
                                className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                                min={0}
                              />
                            </td>
                            <td className="px-4 py-2 text-sm text-gray-500">
                              {installment.dueDate ? (() => {
                                const dateStr = isoToLocalDateString(installment.dueDate);
                                const date = createLocalDate(dateStr);
                                return date.toLocaleDateString('pt-BR');
                              })() : '—'}
                            </td>
                            <td className="px-4 py-2 text-sm">
                              <input
                                type="date"
                                value={instSchedule.scheduledDate}
                                onChange={(e) => {
                                  const updated = [...installmentSchedules];
                                  updated[index].scheduledDate = e.target.value;
                                  setInstallmentSchedules(updated);
                                }}
                                className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                                required
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Campos de dados bancários - Só mostrar quando estiver editando */}
            {isEditingPaymentData && (
              <>
                {method === 'TRANSFER' && (
                  <div className="grid gap-3 md:grid-cols-3">
                    <label className="flex flex-col gap-1 text-sm">
                      Agência *
                      <input
                        type="text"
                        className={`rounded-xl border ${errors.agency ? 'border-error-500 bg-error-50' : 'border-neutral-200 bg-white'} px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200`}
                        placeholder="0000"
                        {...register('agency', {
                          required: 'Agência é obrigatória',
                          validate: (value) => {
                            if (!value) return true; // required já trata isso
                            if (!validateAgency(value)) {
                              return 'Agência inválida. Use o formato 0000 ou 0000-0';
                            }
                            return true;
                          }
                        })}
                      />
                      {errors.agency && (
                        <span className="text-xs text-error-500 flex items-center gap-1 mt-1">
                          <AlertCircle className="h-3 w-3" />
                          {errors.agency.message as string}
                        </span>
                      )}
                    </label>
                    <label className="flex flex-col gap-1 text-sm">
                      Conta *
                      <input
                        type="text"
                        className={`rounded-xl border ${errors.account ? 'border-error-500 bg-error-50' : 'border-neutral-200 bg-white'} px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200`}
                        placeholder="00000-0"
                        {...register('account', {
                          required: 'Conta é obrigatória',
                          validate: (value) => {
                            if (!value) return true; // required já trata isso
                            if (!validateAccount(value)) {
                              return 'Conta inválida. Use o formato 00000-0 ou 00000/0';
                            }
                            return true;
                          }
                        })}
                      />
                      {errors.account && (
                        <span className="text-xs text-error-500 flex items-center gap-1 mt-1">
                          <AlertCircle className="h-3 w-3" />
                          {errors.account.message as string}
                        </span>
                      )}
                    </label>
                    <label className="flex flex-col gap-1 text-sm">
                      Observações
                      <input
                        type="text"
                        className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                        {...register('notes')}
                      />
                    </label>
                  </div>
                )}

                {method === 'PIX' && (
                  <label className="flex flex-col gap-1 text-sm">
                    Chave PIX
                    <input
                      type="text"
                      className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                      {...register('pixKey')}
                    />
                  </label>
                )}
              </>
            )}
            
            {/* Campo de observações sempre visível */}
            {!isEditingPaymentData && (
              <label className="flex flex-col gap-1 text-sm">
                Observações
                <input
                  type="text"
                  className="rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-japhub-black shadow-sm focus:border-info-400 focus:outline-none focus:ring-2 focus:ring-info-200"
                  {...register('notes')}
                  placeholder="Adicione observações sobre o pagamento..."
                />
              </label>
            )}
          </form>
        )}
      </OverlayModal>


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
    </div>
  );
};


