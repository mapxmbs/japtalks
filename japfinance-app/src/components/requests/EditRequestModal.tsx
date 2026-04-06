import { useEffect, useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { AlertTriangle, File as FileIcon, Trash2, Loader2, Building2, FileText } from 'lucide-react';
import { OverlayModal } from '../ui/OverlayModal';
import { Button } from '../ui/Button';
import { FileUpload, UploadedFile } from '../ui/FileUpload';
import { CurrencyInput } from '../ui/CurrencyInput';
import { Autocomplete } from '../ui/Autocomplete';
import toast from 'react-hot-toast';
import { japFinanceApi, costCentersApi, filesApi } from '../../services/japFinanceApi';
import { PaymentRequest, UpdatePaymentRequestPayload, PaymentRequestType } from '../../services/types';
import { getDueDateLabel } from '../../utils/transformers';
import { getUser } from '@japhub/shared';
import { debounce, validateCPF, applyCpfMask, validateCNPJ } from '../../utils/validators';
import { ISSGuidesList, ISSGuideItem, ISSType } from './ISSGuidesList';

interface CostCenter {
  id: string;
  code: string;
  description: string | null;
  budgetTotal: number;
  metadata?: {
    skipCompliance?: boolean;
    hideExpenseUnit?: boolean;
    itemsAreSuppliers?: boolean;
    requiresCompanyOnly?: boolean;
  } | null;
  balances?: Array<{
    budgetYear: number;
    budgetTotal: number;
    budgetCommitted: number;
    budgetSpent: number;
    budgetAvailable: number;
  }>;
}

interface EditRequestModalProps {
  request: PaymentRequest | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdated: () => void;
}

export const EditRequestModal = ({ request, isOpen, onClose, onUpdated }: EditRequestModalProps) => {
  const [costCenters, setCostCenters] = useState<CostCenter[]>([]);
  const [isLoadingCostCenters, setIsLoadingCostCenters] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [existingAttachments, setExistingAttachments] = useState<Array<{ id: string; filename: string; originalName: string; mimeType: string; size: number }>>([]);
  const [removingFileId, setRemovingFileId] = useState<string | null>(null);
  const [departments, setDepartments] = useState<Array<{ id: string; name: string }>>([]);
  const [expenseUnits, setExpenseUnits] = useState<Array<{ id: string; name: string; code?: string }>>([]);
  const [expenseItems, setExpenseItems] = useState<Array<{ id: string; item: string; code: string; category: string; company: string }>>([]);
  const [isLoadingExpenseItems, setIsLoadingExpenseItems] = useState(false);
  const [selectedExpenseItem, setSelectedExpenseItem] = useState<any>(null);
  
  // Estado para guias de ISS
  const [issGuias, setIssGuias] = useState<ISSGuideItem[]>([]);
  const [selectedISSType, setSelectedISSType] = useState<ISSType | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    getValues,
    setValue,
    formState: { errors },
  } = useForm<UpdatePaymentRequestPayload>({
    defaultValues: {
      costCenter: request?.costCenter || '',
      amount: request?.amount ?? request?.grossAmount ?? 0,
      dueDate: request?.dueDate ? new Date(request.dueDate).toISOString().substring(0, 10) : '',
      supplierName: request?.supplierName || '',
      supplierCnpj: request?.supplierCnpj || '',
      documentNumber: request?.documentNumber || '',
      physicalPersonName: request?.physicalPersonName || '',
      cpf: request?.cpf || '',
      description: request?.description || '',
      budgetRequired: request?.budgetRequired ?? true,
      departmentId: request?.departmentId || '',
      item: request?.item || '',
      itemId: request?.itemId || '',
      itemCode: request?.itemCode || '',
      itemCategory: request?.itemCategory || '',
      itemCompany: request?.itemCompany || '',
      expenseUnitId: request?.expenseUnitId || '',
      paymentMethod: request?.paymentMethod || undefined,
      isUnaccountedExpense: request?.isUnaccountedExpense || false,
      // Campos bancários
      bankName: request?.bankName || '',
      agency: request?.agency || '',
      account: request?.account || '',
      pixKey: request?.pixKey || '',
      beneficiaryName: request?.beneficiaryName || '',
    },
  });

  const selectedRequestType = request?.requestType;
  const selectedCostCenter = watch('costCenter');
  const selectedDepartmentId = watch('departmentId');

  // Verificar se é "Compras e gastos 2025"
  const isComprasGastos2025 = request?.expenseType === 'Compras e gastos 2025';

  // Detectar se é item de ISS (inclui ISS genérico)
  // Usa \bISS\b para evitar falso positivo com palavras como "COMISSAO"
  const watchedItem = watch('item');
  const isISSItem = useMemo(() => {
    const normalized = watchedItem?.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') || '';
    return /\bISS\b/.test(normalized);
  }, [watchedItem]);

  // Verificar se é ISS genérico (sem Próprio/Retido no nome)
  const isISSGeneric = useMemo(() => {
    if (!isISSItem) return false;
    const normalized = watchedItem?.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') || '';
    return !normalized.includes('PROPRIO') && !normalized.includes('RETIDO');
  }, [isISSItem, watchedItem]);

  const isPhysicalPersonItem = useMemo(() => {
    const normalized = watchedItem?.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') || '';
    const isRPA = normalized.includes('RPA');
    const isPensao = normalized.includes('PENSAO');
    return isRPA || isPensao;
  }, [watchedItem]);

  const issType: ISSType | null = useMemo(() => {
    if (!isISSItem) return null;
    const normalized = watchedItem?.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') || '';
    if (/\bISS\b/.test(normalized) && normalized.includes('PROPRIO')) return 'ISS_PROPRIO';
    if (/\bISS\b/.test(normalized) && normalized.includes('RETIDO')) return 'ISS_RETIDO';
    // ISS genérico: usar tipo selecionado ou default ISS_PROPRIO
    if (isISSGeneric) return selectedISSType || 'ISS_PROPRIO';
    return null;
  }, [isISSItem, isISSGeneric, watchedItem, selectedISSType]);

  // Função para aplicar máscara de CNPJ
  const applyCnpjMask = (value: string): string => {
    // Remove tudo que não é dígito
    const digits = value.replace(/\D/g, '');
    
    // Limita a 14 dígitos
    const limitedDigits = digits.slice(0, 14);
    
    // Aplica a máscara: 00.000.000/0000-00
    if (limitedDigits.length <= 2) {
      return limitedDigits;
    } else if (limitedDigits.length <= 5) {
      return `${limitedDigits.slice(0, 2)}.${limitedDigits.slice(2)}`;
    } else if (limitedDigits.length <= 8) {
      return `${limitedDigits.slice(0, 2)}.${limitedDigits.slice(2, 5)}.${limitedDigits.slice(5)}`;
    } else if (limitedDigits.length <= 12) {
      return `${limitedDigits.slice(0, 2)}.${limitedDigits.slice(2, 5)}.${limitedDigits.slice(5, 8)}/${limitedDigits.slice(8)}`;
    } else {
      return `${limitedDigits.slice(0, 2)}.${limitedDigits.slice(2, 5)}.${limitedDigits.slice(5, 8)}/${limitedDigits.slice(8, 12)}-${limitedDigits.slice(12, 14)}`;
    }
  };

  useEffect(() => {
    if (isOpen && request) {
      // Formatar CNPJ se existir
      const formattedCnpj = request.supplierCnpj ? applyCnpjMask(request.supplierCnpj) : '';
      // Formatar CPF se existir
      const formattedCpf = request.cpf ? applyCpfMask(request.cpf) : '';
      
      // Se for "Compras e gastos 2025", usar o ID especial
      const departmentId = isComprasGastos2025 ? 'COMPRAS_GASTOS_2025' : (request.departmentId || '');
      
      reset({
        costCenter: request.costCenter || '',
        amount: request.amount ?? request.grossAmount ?? 0,
        dueDate: request.dueDate ? new Date(request.dueDate).toISOString().substring(0, 10) : '',
        supplierName: request.supplierName || '',
        supplierCnpj: formattedCnpj,
        documentNumber: request.documentNumber || '',
        physicalPersonName: request.physicalPersonName || '',
        cpf: formattedCpf,
        description: (() => {
        // Para ISS, a descrição armazenada contém o bloco completo de guias.
        // Extraímos apenas a seção "Observações" (se existir) para o campo de texto,
        // evitando que o bloco de guias seja duplicado na próxima vez que o usuário salvar.
        const rawDesc = request.description || '';
        const itemNormCheck = (request.item || '').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        if (/\bISS\b/.test(itemNormCheck)) {
          const obsMatch = rawDesc.match(/Observa[çc][oõ]es:\n([\s\S]+)$/);
          return obsMatch ? obsMatch[1].trim() : '';
        }
        return rawDesc;
      })(),
        budgetRequired: request.budgetRequired ?? true,
        departmentId: departmentId,
        item: request.item || '',
        itemId: request.itemId || '',
        itemCode: request.itemCode || '',
        itemCategory: request.itemCategory || '',
        itemCompany: request.itemCompany || '',
        expenseUnitId: request.expenseUnitId || '',
        paymentMethod: request.paymentMethod || undefined,
        isUnaccountedExpense: request.isUnaccountedExpense || false,
        // Campos bancários
        bankName: request.bankName || '',
        agency: request.agency || '',
        account: request.account || '',
        pixKey: request.pixKey || '',
        beneficiaryName: request.beneficiaryName || '',
      });
      
      // Carregar anexos existentes no estado uploadedFiles e existingAttachments
      if (request.attachments && request.attachments.length > 0) {
        const existingFiles: UploadedFile[] = request.attachments.map((attachment) => ({
          id: attachment.id,
          filename: attachment.filename,
          originalName: attachment.originalName,
          mimeType: attachment.mimeType,
          size: attachment.size,
        }));
        setUploadedFiles(existingFiles);
        setExistingAttachments(existingFiles);
      } else {
        setUploadedFiles([]);
        setExistingAttachments([]);
      }
      
      // Parse de guias ISS da descrição existente
      // Usa \bISS\b para evitar falso positivo com palavras como "COMISSAO"
      const itemNorm = request.item?.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') || '';
      const isISS = /\bISS\b/.test(itemNorm);
      
      // Detectar tipo ISS da descrição (para ISS genérico)
      if (isISS && request.description) {
        const descNorm = request.description.toLowerCase();
        if (descNorm.includes('iss próprio') || descNorm.includes('iss proprio')) {
          setSelectedISSType('ISS_PROPRIO');
        } else if (descNorm.includes('iss retido')) {
          setSelectedISSType('ISS_RETIDO');
        }
      }
      
      if (isISS && request.description) {
        const MESES_MAP: Record<string, number> = { 'Jan': 1, 'Fev': 2, 'Mar': 3, 'Abr': 4, 'Mai': 5, 'Jun': 6, 'Jul': 7, 'Ago': 8, 'Set': 9, 'Out': 10, 'Nov': 11, 'Dez': 12 };
        const guiaPattern = /(\d+)\.\s*(?:\(?(PF|PJ)\)?\.?\s*)?Comp:\s*(\w+)\/(\d{4})\s*\|\s*Valor:\s*R\$\s*([\d.,]+)\s*\|\s*Venc:\s*(\d{2})\/(\d{2})\/(\d{4})(?:\s*\|\s*Unidade:\s*([^\n|]+))?(?:\s*\|\s*Linha:\s*([^\n]+))?/g;
        const parsedGuias: ISSGuideItem[] = [];
        let match;
        
        while ((match = guiaPattern.exec(request.description)) !== null) {
          const valorStr = match[5].replace(/\./g, '').replace(',', '.');
          const dia = match[6];
          const mes = match[7];
          const ano = match[8];
          // Converter data DD/MM/YYYY para YYYY-MM-DD
          const vencimentoISO = `${ano}-${mes}-${dia}`;
          // Resolver expenseUnitId pelo nome da unidade (match[9])
          const unidadeNome = match[9]?.trim();
          let expenseUnitId: string | undefined;
          if (unidadeNome) {
            const foundUnit = expenseUnits.find(u => u.name === unidadeNome);
            expenseUnitId = foundUnit?.id || unidadeNome; // Se não achar pelo nome, pode ser o ID diretamente
          }
          
          parsedGuias.push({
            id: `guia-edit-${Date.now()}-${match[1]}`,
            competenciaMes: MESES_MAP[match[3]] || 1,
            competenciaAno: parseInt(match[4], 10),
            valor: parseFloat(valorStr),
            vencimento: vencimentoISO,
            linhaDigitavel: match[10]?.trim().replace('...', '') || '',
            pessoaTipo: match[2] as 'PF' | 'PJ' | undefined,
            expenseUnitId,
            anexos: [], // Anexos existentes já estão no uploadedFiles
          });
        }
        
        setIssGuias(parsedGuias);
      } else {
        setIssGuias([]);
      }
    } else if (!isOpen) {
      // Limpar estados quando o modal fechar
      setExpenseItems([]);
      setCostCenters([]);
      setIssGuias([]);
    }
  }, [isOpen, request, reset, isComprasGastos2025]);

  // Re-resolver expenseUnitId das guias ISS quando as unidades de despesa carregarem
  // (o parse inicial pode ter armazenado o nome como fallback se as unidades ainda não estavam disponíveis)
  useEffect(() => {
    if (expenseUnits.length > 0 && issGuias.length > 0) {
      let hasChanges = false;
      const updated = issGuias.map(g => {
        if (g.expenseUnitId && !expenseUnits.find(u => u.id === g.expenseUnitId)) {
          // O expenseUnitId pode ser o nome da unidade (fallback do parse), resolver para o ID real
          const foundUnit = expenseUnits.find(u => u.name === g.expenseUnitId);
          if (foundUnit) {
            hasChanges = true;
            return { ...g, expenseUnitId: foundUnit.id };
          }
        }
        return g;
      });
      if (hasChanges) {
        setIssGuias(updated);
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expenseUnits]);

  // Buscar departamentos
  useEffect(() => {
    const fetchDepartments = async () => {
      try {
        const response = await costCentersApi.listDepartments();
        // Adicionar opção "Compras e gastos 2025" se for esse caso
        const departmentsList = Array.isArray(response) 
          ? response.filter((d: any) => d && d.isActive !== false && d.id && d.name)
          : [];
        
        if (isComprasGastos2025) {
          const departmentsWithExpenseType = [
            ...departmentsList.map((d: any) => ({
              id: d.id,
              name: d.name,
            })),
            {
              id: 'COMPRAS_GASTOS_2025',
              name: 'Compras e gastos 2025',
            },
          ];
          setDepartments(departmentsWithExpenseType);
        } else {
          setDepartments(departmentsList.map((d: any) => ({
            id: d.id,
            name: d.name,
          })));
        }
      } catch (error) {
        console.error('Erro ao carregar departamentos:', error);
      }
    };

    if (isOpen) {
      fetchDepartments();
    }
  }, [isOpen, isComprasGastos2025]);

  // Buscar unidades de despesa
  useEffect(() => {
    const fetchExpenseUnits = async () => {
      try {
        const response = await costCentersApi.listExpenseUnits();
        setExpenseUnits(response);
      } catch (error) {
        console.error('Erro ao carregar unidades de despesa:', error);
      }
    };

    if (isOpen) {
      fetchExpenseUnits();
    }
  }, [isOpen]);

  // Função para buscar itens de despesa
  const fetchExpenseItems = async (search: string = '') => {
    // Se não houver centro de custo selecionado, limpar itens
    if (!selectedCostCenter) {
      setExpenseItems([]);
      return;
    }

    // Se os centros de custo ainda não foram carregados, aguardar
    if (costCenters.length === 0 && !isComprasGastos2025 && !isLoadingCostCenters) {
      // Se não está carregando e não há centros, pode ser que o departamento não tenha centros
      // Nesse caso, limpar itens
      setExpenseItems([]);
      return;
    }

    // Se ainda está carregando centros de custo, aguardar
    if (isLoadingCostCenters) {
      return;
    }

    try {
      setIsLoadingExpenseItems(true);
      // Encontrar o ID do centro de custo baseado no código selecionado
      const costCenter = costCenters.find((cc) => cc.code === selectedCostCenter);
      if (!costCenter) {
        setExpenseItems([]);
        return;
      }

      const response = await costCentersApi.listExpenseItems({
        costCenterId: costCenter.id,
        search,
        limit: 20,
        activeOnly: true, // Apenas itens da última planilha importada
      });
      setExpenseItems(response);
    } catch (error) {
      console.error('Erro ao carregar itens:', error);
      setExpenseItems([]);
    } finally {
      setIsLoadingExpenseItems(false);
    }
  };

  // Buscar itens quando centro de custo mudar ou modal abrir
  useEffect(() => {
    if (isOpen && selectedCostCenter) {
      fetchExpenseItems('');
    } else if (isOpen && !selectedCostCenter) {
      // Se não houver centro de custo, limpar itens
      setExpenseItems([]);
    }
  }, [isOpen, selectedCostCenter, costCenters, isComprasGastos2025, isLoadingCostCenters]);

  // Debounced search para expense items
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const debouncedFetchExpenseItems = useMemo(
    () => debounce((search: string) => {
      // Busca sempre - se vazio, retorna todos os itens
      fetchExpenseItems(search);
    }, 300),
    [selectedCostCenter, costCenters.length, isComprasGastos2025, isLoadingCostCenters]
  );

  useEffect(() => {
    const fetchCostCenters = async () => {
      try {
        setIsLoadingCostCenters(true);
        // Se for "Compras e gastos 2025", não buscar centros de custo
        if (isComprasGastos2025) {
          setCostCenters([]);
          setIsLoadingCostCenters(false);
          return;
        }
        
        // Usar o departamento selecionado no formulário ou o do request
        const departmentId = selectedDepartmentId || request?.departmentId || undefined;
        const centers = await costCentersApi.listCostCenters(departmentId);
        setCostCenters(centers);
        
        // Se o centro de custo atual não estiver na lista (departamento mudou), limpar seleção
        if (selectedCostCenter && centers.length > 0) {
          const currentCostCenterExists = centers.some((cc) => cc.code === selectedCostCenter);
          if (!currentCostCenterExists) {
            setValue('costCenter', '');
          }
        }
      } catch (error) {
        console.error('Erro ao carregar centros de custo:', error);
        toast.error('Erro ao carregar centros de custo');
      } finally {
        setIsLoadingCostCenters(false);
      }
    };

    if (isOpen) {
      fetchCostCenters();
    }
  }, [isOpen, selectedDepartmentId, request?.departmentId, isComprasGastos2025, selectedCostCenter, setValue]);

  // Verificar se o usuário é administrador
  const user = getUser();
  const isAdmin = user?.role === 'admin';

  // Verificar se há schedule ativo (SCHEDULED ou PAID)
  const hasActiveSchedule = request?.schedules?.some(
    (schedule) => schedule.status === 'SCHEDULED' || schedule.status === 'PAID'
  ) ?? false;

  // Verificar se compliance está aprovado
  const isComplianceApproved = request?.complianceReviews?.[0]?.status === 'APPROVED';

  // Administradores podem editar em todas as etapas (exceto CANCELED)
  // Usuários normais têm as restrições originais
  const canEdit = request && (
    isAdmin 
      ? request.status !== 'CANCELED' // Admins podem editar tudo exceto CANCELED
      : (
          request.status !== 'PAID' && 
          request.status !== 'CLOSED' && 
          request.status !== 'CANCELED' &&
          // Não permitir editar se compliance aprovado E schedule ativo
          !(isComplianceApproved && hasActiveSchedule)
        )
  );

  const onSubmit = handleSubmit(async (payload) => {
    if (!request || !canEdit) {
      toast.error('Não é possível editar esta solicitação');
      return;
    }

    setIsSubmitting(true);
    try {
      // Se for "Compras e gastos 2025", não enviar departmentId e costCenter
      const isComprasGastos2025Payload = payload.departmentId === 'COMPRAS_GASTOS_2025';
      
      // Função auxiliar para remover campos vazios/undefined
      const cleanValue = (value: any): any => {
        if (value === '' || value === null) return undefined;
        return value;
      };
      
      // Verificar se é ISS com guias para recalcular valores
      const isISSWithGuias = isISSItem && issGuias.length > 0;
      
      // Validar guias ISS
      if (isISSItem) {
        if (issGuias.length === 0) {
          toast.error('Adicione pelo menos uma guia de ISS');
          setIsSubmitting(false);
          return;
        }
        for (let i = 0; i < issGuias.length; i++) {
          if (issGuias[i].valor <= 0) {
            toast.error(`Guia ${i + 1}: informe o valor`);
            setIsSubmitting(false);
            return;
          }
          if (!issGuias[i].vencimento) {
            toast.error(`Guia ${i + 1}: informe o vencimento`);
            setIsSubmitting(false);
            return;
          }
        }
      }
      
      // Calcular valores de ISS
      const MESES_LABELS_EDIT = ['', 'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
      let issAmount: number | undefined;
      let issDueDate: string | undefined;
      let issDescription: string | undefined;
      let issAnexosIds: string[] = [];
      let issInstallments: Array<{ installmentNumber: number; amount: number; dueDate: string; isDownPayment: boolean }> | undefined;
      
      if (isISSWithGuias) {
        issAmount = issGuias.reduce((sum, g) => sum + g.valor, 0);
        
        // Primeiro vencimento das guias
        issDueDate = issGuias.reduce((min, g) => (!min || g.vencimento < min) ? g.vencimento : min, '');
        if (issDueDate) {
          issDueDate = new Date(issDueDate + 'T12:00:00').toISOString();
        }
        
        // Reconstruir descrição — ordenar por vencimento para coincidir com a numeração das parcelas no banco
        const tipoISSLabel = issType === 'ISS_PROPRIO' ? 'ISS Próprio' : 'ISS Retido';
        const issGuiasSorted = [...issGuias].sort((a, b) => a.vencimento.localeCompare(b.vencimento));
        const guiasDetalhes = issGuiasSorted.map((g, i) => {
          const mesLabel = MESES_LABELS_EDIT[g.competenciaMes] || 'N/D';
          const venc = g.vencimento ? new Date(g.vencimento + 'T12:00:00').toLocaleDateString('pt-BR') : 'N/D';
          const pessoaTipoLabel = issType === 'ISS_PROPRIO' && g.pessoaTipo ? (g.pessoaTipo === 'PF' ? ' (PF)' : ' (PJ)') : '';
          const unidadeLabel = g.expenseUnitId ? ` | Unidade: ${expenseUnits.find(u => u.id === g.expenseUnitId)?.name || g.expenseUnitId}` : '';
          return `${i + 1}.${pessoaTipoLabel} Comp: ${mesLabel}/${g.competenciaAno} | Valor: R$ ${g.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} | Venc: ${venc}${unidadeLabel}`;
        }).join('\n');
        
        // Pegar observações do campo descrição do form (pode ter sido editado)
        const userDescription = payload.description || '';
        issDescription = `${tipoISSLabel}\n\nGuias (${issGuias.length}) - Cada guia é uma parcela com vencimento próprio:\n${guiasDetalhes}${userDescription ? `\n\nObservações:\n${userDescription}` : ''}`;
        
        // Parcelas: usa a mesma lista já ordenada por vencimento (issGuiasSorted)
        issInstallments = issGuiasSorted.map((guia, index) => ({
          installmentNumber: index + 1,
          amount: guia.valor,
          dueDate: new Date(guia.vencimento + 'T12:00:00').toISOString(),
          isDownPayment: false,
        }));
        
        // Anexos: combinar uploadedFiles + anexos das guias
        issAnexosIds = [...uploadedFiles.map((f) => f.id)];
        issGuias.forEach(g => {
          g.anexos.forEach(a => {
            if (!issAnexosIds.includes(a.id)) {
              issAnexosIds.push(a.id);
            }
          });
        });
      }
      
      const prepared: UpdatePaymentRequestPayload = {
        amount: isISSWithGuias ? issAmount : (payload.amount ? Number(payload.amount) : undefined),
        dueDate: isISSWithGuias ? issDueDate : (payload.dueDate ? new Date(payload.dueDate).toISOString() : undefined),
        supplierCnpj: (isISSItem || isPhysicalPersonItem) ? undefined : (payload.supplierCnpj ? payload.supplierCnpj.replace(/[^\d]/g, '') : undefined),
        supplierName: (isISSItem || isPhysicalPersonItem) ? undefined : cleanValue(payload.supplierName),
        documentNumber: (isISSItem || isPhysicalPersonItem) ? undefined : cleanValue(payload.documentNumber?.trim()),
        physicalPersonName: isPhysicalPersonItem ? cleanValue((payload as any).physicalPersonName) : undefined,
        cpf: isPhysicalPersonItem ? ((payload as any).cpf ? (payload as any).cpf.replace(/[^\d]/g, '') : undefined) : undefined,
        description: isISSWithGuias ? issDescription : cleanValue(payload.description),
        attachmentIds: isISSWithGuias ? issAnexosIds : uploadedFiles.map((f) => f.id),
        budgetRequired: true, // Sempre requer validação orçamentária
        // Novos campos - apenas incluir se tiver valor
        departmentId: isComprasGastos2025Payload ? undefined : cleanValue(payload.departmentId),
        item: cleanValue(payload.item),
        itemId: cleanValue(payload.itemId),
        itemCode: cleanValue(payload.itemCode),
        itemCategory: cleanValue(payload.itemCategory),
        itemCompany: cleanValue(payload.itemCompany),
        expenseUnitId: isISSItem ? undefined : cleanValue(payload.expenseUnitId),
        paymentMethod: cleanValue(payload.paymentMethod),
        isUnaccountedExpense: payload.isUnaccountedExpense ?? undefined,
        // Campos bancários
        bankName: cleanValue(payload.bankName),
        agency: cleanValue(payload.agency),
        account: cleanValue(payload.account),
        pixKey: cleanValue(payload.pixKey),
        beneficiaryName: cleanValue(payload.beneficiaryName),
        // Parcelas ISS
        ...(issInstallments ? { installments: issInstallments } : {}),
      };
      
      // Não incluir costCenter quando for "Compras e gastos 2025"
      if (!isComprasGastos2025Payload && payload.costCenter) {
        prepared.costCenter = payload.costCenter;
      }
      
      // Remover campos undefined do objeto final
      Object.keys(prepared).forEach(key => {
        if (prepared[key as keyof UpdatePaymentRequestPayload] === undefined) {
          delete prepared[key as keyof UpdatePaymentRequestPayload];
        }
      });

      await japFinanceApi.updateRequest(request.id, prepared);
      toast.success('Solicitação atualizada com sucesso!');
      
      // Disparar evento para atualizar outras páginas
      localStorage.setItem('payment-request-updated', Date.now().toString());
      window.dispatchEvent(new Event('payment-request-updated'));
      
      onUpdated();
      onClose();
    } catch (error: any) {
      console.error(error);
      toast.error(error?.response?.data?.message ?? 'Não foi possível atualizar a solicitação.');
    } finally {
      setIsSubmitting(false);
    }
  });

  const handleFilesUploaded = (files: UploadedFile[]) => {
    setUploadedFiles(files);
  };

  const handleRemoveAttachment = async (fileId: string, fileName: string) => {
    const confirmed = window.confirm(
      `Tem certeza que deseja excluir o anexo "${fileName}"?\nEsta ação não pode ser desfeita.`
    );
    if (!confirmed) return;

    setRemovingFileId(fileId);
    try {
      await filesApi.deleteFile(fileId);
      setExistingAttachments((prev) => prev.filter((a) => a.id !== fileId));
      setUploadedFiles((prev) => prev.filter((f) => f.id !== fileId));
      toast.success('Anexo excluído com sucesso');
    } catch (error: any) {
      console.error('Erro ao excluir anexo:', error);
      toast.error('Erro ao excluir o anexo. Tente novamente.');
    } finally {
      setRemovingFileId(null);
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  };

  if (!request) return null;

  return (
    <OverlayModal
      isOpen={isOpen}
      onClose={onClose}
      title="Editar Solicitação"
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button onClick={onSubmit} disabled={!canEdit || isSubmitting} isLoading={isSubmitting}>
            Salvar alterações
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {!canEdit && (
          <div className="rounded-xl border border-error-200 bg-error-50 p-4 flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-error-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-error-900">Não é possível editar esta solicitação</p>
              <p className="text-sm text-error-700 mt-1">
                {request.status === 'CANCELED'
                  ? 'Solicitações canceladas não podem ser editadas.'
                  : isComplianceApproved && hasActiveSchedule
                  ? 'Solicitações com compliance aprovado e pagamento programado não podem ser editadas por usuários normais. Apenas administradores podem editar em todas as etapas.'
                  : request.status === 'PAID' || request.status === 'CLOSED'
                  ? `Solicitações com status ${request.status} não podem ser editadas por usuários normais. Apenas administradores podem editar em todas as etapas.`
                  : 'Não é possível editar esta solicitação.'}
              </p>
            </div>
          </div>
        )}

        {canEdit && (
          <form className="grid gap-4" onSubmit={onSubmit}>
            {/* Seção: Departamento e Unidade */}
            <div className="grid gap-3 md:grid-cols-2">
              <label className="flex flex-col gap-1 text-sm">
                <span>Departamento {isAdmin && <span className="text-sm text-info-600">(Admin pode editar)</span>}</span>
                <select
                  className="rounded-xl border border-japhub-gray-light bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/20 focus-visible:ring-offset-1 disabled:bg-japhub-gray-light disabled:text-japhub-gray-medium"
                  {...register('departmentId')}
                  disabled={!canEdit}
                >
                  <option value="">Selecione um departamento</option>
                  {departments.map((department) => (
                    <option key={department.id} value={department.id}>
                      {department.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1 text-sm">
                <span>Unidade da despesa</span>
                <select
                  className="rounded-xl border border-japhub-gray-light bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/20 focus-visible:ring-offset-1"
                  {...register('expenseUnitId')}
                >
                  <option value="">Selecione uma unidade</option>
                  {expenseUnits.map((unit) => (
                    <option key={unit.id} value={unit.id}>
                      {unit.name} {unit.code && `(${unit.code})`}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {/* Seção: Item */}
            <div className="grid gap-3">
              <label className="flex flex-col gap-1 text-sm">
                <span>Item</span>
                {selectedCostCenter ? (
                  <Autocomplete
                    options={expenseItems.map((item) => ({
                      ...item,
                      id: item.id,
                      label: `${item.code} - ${item.item} (${item.category})`,
                      value: item.item,
                    }))}
                    value={watch('item') || ''}
                    onChange={(value) => {
                      setValue('item', value, { shouldValidate: true });
                      // Buscar item com debounce (sempre, mesmo vazio para mostrar todos)
                      if (selectedCostCenter) {
                        debouncedFetchExpenseItems(value);
                      }
                    }}
                    onFocus={() => {
                      if (selectedCostCenter && expenseItems.length === 0) {
                        fetchExpenseItems(''); // Buscar todos os itens ao focar
                      }
                    }}
                    onSelect={(option) => {
                      if (option) {
                        setSelectedExpenseItem(option);
                        setValue('item', option.item, { shouldValidate: true });
                        setValue('itemId', option.id);
                        setValue('itemCode', option.code);
                        setValue('itemCategory', option.category);
                        
                        // Verificar metadata do centro de custo
                        if (selectedCostCenter) {
                          const costCenter = costCenters.find((cc) => cc.code === selectedCostCenter);
                          
                          // Não preencher empresa automaticamente - usuário deve selecionar entre JAPURA e MSM
                          setValue('itemCompany', ''); // Limpar para permitir seleção manual
                          
                          // Se itemsAreSuppliers estiver marcado, preencher fornecedor automaticamente
                          if (costCenter?.metadata?.itemsAreSuppliers) {
                            setValue('supplierName', option.item, { shouldValidate: true });
                          }
                        } else {
                          // Se não tem centro de custo selecionado, não preencher empresa automaticamente
                          setValue('itemCompany', '');
                        }
                      } else {
                        setSelectedExpenseItem(null);
                        setValue('item', '', { shouldValidate: true });
                        setValue('itemId', undefined);
                        setValue('itemCode', undefined);
                        setValue('itemCategory', undefined);
                        setValue('itemCompany', undefined);
                        
                        // Limpar fornecedor se estava preenchido automaticamente
                        if (selectedCostCenter) {
                          const costCenter = costCenters.find((cc) => cc.code === selectedCostCenter);
                          if (costCenter?.metadata?.itemsAreSuppliers) {
                            setValue('supplierName', '');
                          }
                        }
                      }
                    }}
                    placeholder="Digite para buscar ou escreva livremente"
                    loading={isLoadingExpenseItems}
                    displayValue={(option) => option.item}
                  />
                ) : (
                  <input
                    type="text"
                    className="rounded-xl border border-japhub-gray-light bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/20 focus-visible:ring-offset-1"
                    placeholder="Selecione um centro de custo primeiro"
                    {...register('item')}
                    disabled
                  />
                )}
              </label>
            </div>

            <div className="grid gap-3">
              <label className="flex flex-col gap-1 text-sm">
                <span>Centro de custo {!isComprasGastos2025 && '*'} {isAdmin && <span className="text-sm text-info-600">(Admin pode editar)</span>}</span>
                {isComprasGastos2025 ? (
                  <div className="rounded-xl border border-info-200 bg-info-50 px-3 py-2 text-sm text-info-700">
                    Centro de custo não é necessário para "Compras e gastos 2025".
                  </div>
                ) : isLoadingCostCenters ? (
                  <div className="rounded-xl border border-japhub-gray-light bg-japhub-gray-light px-3 py-2 text-sm text-japhub-gray-medium">
                    Carregando centros de custo...
                  </div>
                ) : (
                  <select
                    className="rounded-xl border border-japhub-gray-light bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/20 focus-visible:ring-offset-1 disabled:bg-japhub-gray-light disabled:text-japhub-gray-medium"
                    {...register('costCenter', { required: !isComprasGastos2025 })}
                    disabled={!canEdit}
                  >
                    <option value="">Selecione um centro de custo</option>
                    {costCenters.map((cc) => (
                      <option key={cc.id} value={cc.code}>
                        {cc.code} - {cc.description || 'Sem descrição'}
                      </option>
                    ))}
                  </select>
                )}
              </label>
            </div>

            {(() => {
              const itemNormalized = watch('item')?.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') || '';
              const isEmprestimoColaboradores = itemNormalized.includes('EMPRESTIMO') && itemNormalized.includes('COLABORADORES');
              const isRPA = itemNormalized.includes('RPA');
              const isPensao = itemNormalized.includes('PENSAO');
              const isPhysicalPersonItem = isRPA || isPensao;
              
              // Para ISS: não mostrar campos de fornecedor/CNPJ
              if (isISSItem) {
                return null;
              }
              
              // Para EMPRÉSTIMO COLABORADORES: não mostrar campos de fornecedor/CNPJ
              if (isEmprestimoColaboradores) {
                return null;
              }
              
              // Detectar se é PF geral (não é RPA/PENSÃO, mas tem physicalPersonName sem supplierName)
              const currentPhysicalPersonName = watch('physicalPersonName' as any);
              const currentSupplierName = watch('supplierName');
              const isGeneralPF = !isPhysicalPersonItem && !!currentPhysicalPersonName && !currentSupplierName;

              // Para itens de pessoa física (RPA, PENSÃO ALIMENTÍCIA) ou PF geral: mostrar campos de pessoa física e CPF
              if (isPhysicalPersonItem || isGeneralPF) {
                return (
                  <div className="grid gap-3 md:grid-cols-2">
                    <label className="flex flex-col gap-1 text-sm">
                      <span>Nome da pessoa física</span>
                      <input
                        type="text"
                        className="rounded-xl border border-japhub-gray-light bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/20 focus-visible:ring-offset-1"
                        placeholder="Nome completo"
                        {...register('physicalPersonName' as any)}
                      />
                    </label>

                    <label className="flex flex-col gap-1 text-sm">
                      <span>CPF</span>
                      <input
                        type="text"
                        className="rounded-xl border border-japhub-gray-light bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/20 focus-visible:ring-offset-1"
                        placeholder="000.000.000-00"
                        maxLength={14}
                        {...register('cpf' as any, { 
                          onChange: (e) => {
                            const maskedValue = applyCpfMask(e.target.value);
                            e.target.value = maskedValue;
                            setValue('cpf' as any, maskedValue);
                          }
                        })}
                      />
                    </label>
                  </div>
                );
              }
              
              // Para outros itens: mostrar campos normalmente
              if (selectedRequestType === 'SUPPLIER' || selectedRequestType === 'BILLS') {
                return (
                  <div className="grid gap-3 md:grid-cols-2">
                    <label className="flex flex-col gap-1 text-sm">
                      <span>
                        {selectedRequestType === 'SUPPLIER' ? 'Fornecedor' : 'Empresa'}
                      </span>
                      <input
                        type="text"
                        className="rounded-xl border border-japhub-gray-light bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/20 focus-visible:ring-offset-1"
                        placeholder={selectedRequestType === 'SUPPLIER' ? 'Razão social do fornecedor' : 'Razão social da empresa'}
                        {...register('supplierName')}
                      />
                    </label>

                    <label className="flex flex-col gap-1 text-sm">
                      <span>CNPJ</span>
                      <input
                        type="text"
                        className="rounded-xl border border-japhub-gray-light bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/20 focus-visible:ring-offset-1"
                        placeholder="00.000.000/0000-00"
                        maxLength={18}
                        {...register('supplierCnpj', { 
                          onChange: (e) => {
                            const maskedValue = applyCnpjMask(e.target.value);
                            e.target.value = maskedValue;
                            setValue('supplierCnpj', maskedValue);
                          }
                        })}
                      />
                    </label>
                  </div>
                );
              }
              
              return null;
            })()}

            {/* Seção de Guias ISS - aparece quando item é ISS */}
            {isISSItem && issType && (
              <div className="space-y-2">
                {/* Seletor de tipo ISS - aparece quando item é ISS genérico */}
                {isISSGeneric && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-japhub-gray-dark">Tipo de ISS</label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedISSType('ISS_PROPRIO');
                          if (selectedISSType && selectedISSType !== 'ISS_PROPRIO') setIssGuias([]);
                        }}
                        className={`flex-1 py-2.5 px-3 rounded-lg border-2 text-sm font-medium transition-all ${
                          (!selectedISSType || selectedISSType === 'ISS_PROPRIO')
                            ? 'border-amber-500 bg-amber-50 text-amber-800'
                            : 'border-japhub-gray-light bg-white text-japhub-gray-medium hover:border-japhub-gray-medium/40'
                        }`}
                      >
                        <span className="flex flex-col items-center gap-1">
                          <Building2 className="h-5 w-5 text-japhub-gray-medium" aria-hidden />
                          <span>ISS Próprio</span>
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedISSType('ISS_RETIDO');
                          if (selectedISSType && selectedISSType !== 'ISS_RETIDO') setIssGuias([]);
                        }}
                        className={`flex-1 py-2.5 px-3 rounded-lg border-2 text-sm font-medium transition-all ${
                          selectedISSType === 'ISS_RETIDO'
                            ? 'border-orange-500 bg-orange-50 text-orange-800'
                            : 'border-japhub-gray-light bg-white text-japhub-gray-medium hover:border-japhub-gray-medium/40'
                        }`}
                      >
                        <span className="flex flex-col items-center gap-1">
                          <FileText className="h-5 w-5 text-japhub-gray-medium" aria-hidden />
                          <span>ISS Retido</span>
                        </span>
                      </button>
                    </div>
                  </div>
                )}
                <ISSGuidesList
                  issType={issType}
                  guias={issGuias}
                  onChange={setIssGuias}
                  expenseUnits={expenseUnits}
                />
                {issGuias.length > 0 && (
                  <div className="rounded-lg border border-info-200 bg-info-50 p-3 text-sm text-info-700">
                    O valor total e o vencimento serão calculados automaticamente a partir das guias.
                  </div>
                )}
              </div>
            )}

            {/* Valor, Vencimento, Documento - ocultar valor e vencimento quando for ISS com guias */}
            {isISSItem && issGuias.length > 0 ? (
              <div className="grid gap-3">
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
                  <p className="text-sm font-semibold text-amber-900">
                    Total: R$ {issGuias.reduce((sum, g) => sum + g.valor, 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                  <p className="text-sm text-amber-700 mt-0.5">
                    {issGuias.length} {issGuias.length === 1 ? 'guia' : 'guias'} — valor e vencimento calculados automaticamente
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid gap-3 md:grid-cols-3">
                <label className="flex flex-col gap-1 text-sm">
                  Valor (R$) *
                  <CurrencyInput
                    value={watch('amount')}
                    onChange={(value) => {
                      const current = getValues();
                      reset({
                        ...current,
                        amount: value ?? 0,
                      });
                    }}
                    className="rounded-xl border border-japhub-gray-light bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/20 focus-visible:ring-offset-1"
                    placeholder="0,00"
                    required
                    min={0}
                  />
                </label>
                <label className="flex flex-col gap-1 text-sm">
                  {getDueDateLabel(watch('paymentMethod') || null)} *
                  <input
                    type="date"
                    className="rounded-xl border border-japhub-gray-light bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/20 focus-visible:ring-offset-1"
                    {...register('dueDate', { required: true })}
                  />
                </label>
                <label className="flex flex-col gap-1 text-sm">
                  Número do documento
                  <input
                    type="text"
                    className="rounded-xl border border-japhub-gray-light bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/20 focus-visible:ring-offset-1"
                    placeholder="NF, contrato, recibo..."
                    {...register('documentNumber')}
                  />
                </label>
              </div>
            )}

            {/* Forma de pagamento */}
            <div className="grid gap-3">
              <label className="flex flex-col gap-1 text-sm">
                <span>Forma de pagamento</span>
                <select
                  className="rounded-xl border border-japhub-gray-light bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/20 focus-visible:ring-offset-1"
                  {...register('paymentMethod')}
                >
                  <option value="">Selecione a forma de pagamento</option>
                  <option value="PIX">PIX</option>
                  <option value="BOLETO">BOLETO</option>
                  <option value="CARD">CARTÃO</option>
                  <option value="TRANSFER">TRANSFERÊNCIA</option>
                  <option value="ENCONTRO_DE_CONTAS">ENCONTRO DE CONTAS</option>
                  <option value="ARQUIVO_BANCARIO">ARQUIVO BANCÁRIO</option>
                  <option value="DINHEIRO">DINHEIRO</option>
                  <option value="DINHEIRO_LOGISTICA">DINHEIRO LOGÍSTICA</option>
                </select>
              </label>
            </div>

            {/* Dados Bancários - aparecem quando forma de pagamento é PIX ou TRANSFERÊNCIA */}
            {(watch('paymentMethod') === 'PIX' || watch('paymentMethod') === 'TRANSFER') && (
              <div className="rounded-xl border border-japhub-gray-light bg-japhub-gray-light p-4 space-y-3">
                <h4 className="text-sm font-semibold text-japhub-text">Dados Bancários</h4>
                
                <div className="grid gap-3 md:grid-cols-2">
                  <label className="flex flex-col gap-1 text-sm">
                    <span>Nome do Beneficiário</span>
                    <input
                      type="text"
                      className="rounded-xl border border-japhub-gray-light bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/20 focus-visible:ring-offset-1"
                      placeholder="Nome de quem vai receber"
                      {...register('beneficiaryName')}
                    />
                  </label>

                  <label className="flex flex-col gap-1 text-sm">
                    <span>Banco</span>
                    <input
                      type="text"
                      className="rounded-xl border border-japhub-gray-light bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/20 focus-visible:ring-offset-1"
                      placeholder="Ex: Bradesco, Itaú, Nubank..."
                      {...register('bankName')}
                    />
                  </label>
                </div>

                {watch('paymentMethod') === 'TRANSFER' && (
                  <div className="grid gap-3 md:grid-cols-2">
                    <label className="flex flex-col gap-1 text-sm">
                      <span>Agência</span>
                      <input
                        type="text"
                        className="rounded-xl border border-japhub-gray-light bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/20 focus-visible:ring-offset-1"
                        placeholder="Número da agência"
                        {...register('agency')}
                      />
                    </label>

                    <label className="flex flex-col gap-1 text-sm">
                      <span>Conta</span>
                      <input
                        type="text"
                        className="rounded-xl border border-japhub-gray-light bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/20 focus-visible:ring-offset-1"
                        placeholder="Número da conta com dígito"
                        {...register('account')}
                      />
                    </label>
                  </div>
                )}

                {watch('paymentMethod') === 'PIX' && (
                  <label className="flex flex-col gap-1 text-sm">
                    <span>Chave PIX</span>
                    <input
                      type="text"
                      className="rounded-xl border border-japhub-gray-light bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/20 focus-visible:ring-offset-1"
                      placeholder="CPF, CNPJ, e-mail, telefone ou chave aleatória"
                      {...register('pixKey')}
                    />
                  </label>
                )}
              </div>
            )}

            <label className="flex flex-col gap-1 text-sm">
              Descrição detalhada
              <textarea
                rows={4}
                className="rounded-2xl border border-japhub-gray-light bg-white px-3 py-2 text-sm text-japhub-text shadow-sm focus:border-info-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/20 focus-visible:ring-offset-1"
                placeholder="Detalhe itens, contratos associados ou observações importantes para o fluxo."
                {...register('description')}
              />
            </label>

            <FileUpload
              onFilesUploaded={handleFilesUploaded}
              maxFiles={5}
              maxSizeMB={10}
              label="Adicionar novos anexos (opcional)"
            />

            {existingAttachments.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium text-japhub-text">
                  Anexos existentes ({existingAttachments.length})
                </p>
                <div className="space-y-2">
                  {existingAttachments.map((attachment) => (
                    <div
                      key={attachment.id}
                      className="flex items-center justify-between rounded-xl border border-japhub-gray-light bg-japhub-gray-light p-3"
                    >
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <FileIcon className="h-5 w-5 text-japhub-gray-medium shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-japhub-text truncate">
                            {attachment.originalName}
                          </p>
                          <p className="text-sm text-japhub-gray-medium">
                            {formatFileSize(attachment.size)}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveAttachment(attachment.id, attachment.originalName)}
                        disabled={removingFileId === attachment.id || isSubmitting}
                        className="ml-2 p-1.5 rounded-lg text-danger-500 hover:bg-danger-50 hover:text-danger-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        title="Excluir anexo"
                      >
                        {removingFileId === attachment.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </form>
        )}
      </div>
    </OverlayModal>
  );
};

