import { Prisma, $Enums } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';
import { adjustToStartOfDay, adjustToEndOfDay } from '../../utils/dateUtils';
import { shouldSkipCompliance, areItemsSuppliers } from '../../types/costCenter';
import { evaluateBudgetScenario } from './budgetEngine';
import { NotificationService } from '../notificationService';
import {
  BudgetEvaluationInput,
  ComplianceReviewInput,
  CreatePaymentRequestInput,
  DashboardFiltersInput,
  ExecutePaymentInput,
  ListPaymentRequestsInput,
  SchedulePaymentInput,
  StatusTransitionInput,
  UpdatePaymentRequestInput
} from '../../validation/japFinanceSchemas';

// Cache de requisições em andamento para evitar processamento duplicado
// Chave: hash dos parâmetros da requisição, Valor: Promise do resultado
const pendingRequestsCache = new Map<string, Promise<any>>();
let draftStatusSupportedCache: boolean | null = null;

const {
  PaymentBudgetStatus,
  PaymentComplianceStatus,
  PaymentRequestStatus,
  PaymentScheduleStatus,
  CardInvoiceStatus
} = $Enums;

type PaymentRequestStatusEnum = $Enums.PaymentRequestStatus;
type PaymentRequestTypeEnum = $Enums.PaymentRequestType;
type PaymentMethodEnum = $Enums.PaymentMethod;

// Include ULTRA leve para listagem (apenas dados essenciais)
// Removido relacionamentos aninhados para evitar queries N+1
const PAYMENT_REQUEST_LIST_INCLUDE = {
  requester: {
    select: {
      id: true,
      name: true,
      email: true,
      // Removido department - não usado na tabela e causa query extra
    }
  },
  // Incluir installments para mostrar parcelas nos cards
  // Não usar select aqui - retornar todos os campos para compatibilidade com mapPaymentRequest
  installments: {
    orderBy: [
      { installmentNumber: 'asc' }
    ]
  },
  // Incluir complianceReviews para filtros na página de Compliance
  complianceReviews: {
    orderBy: { reviewedAt: 'desc' },
    take: 1, // Apenas o mais recente para verificar se tem review
    select: {
      id: true,
      status: true,
      reviewedAt: true,
      invoiceValid: true,
      cnpjValid: true,
      contractAttached: true,
      documentsComplete: true,
      policyCompliant: true,
      bankDataVerified: true,
      notes: true
    }
  },
  // Incluir schedules para mostrar data programada e método de pagamento nos cards
  schedules: {
    orderBy: { createdAt: 'desc' },
    take: 5, // Limitar a 5 schedules mais recentes para não sobrecarregar
    select: {
      id: true,
      paymentMethod: true,
      scheduledDate: true,
      executedDate: true,
      status: true,
      installmentId: true,
    }
  },
  // Incluir items para solicitações em lote
  items: {
    orderBy: { createdAt: 'asc' },
    include: {
      expenseItem: {
        select: {
          id: true,
          item: true,
          code: true,
          category: true,
          company: true
        }
      }
    }
  },
  // Incluir expenseUnit para exibir nos detalhes
  expenseUnit: {
    select: {
      id: true,
      name: true,
      code: true,
      description: true
    }
  },
  // Incluir histórico de status para o modal de histórico
  statusHistory: {
    orderBy: { createdAt: 'desc' },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true
        }
      }
    }
  },
  // costCenterRef removido temporariamente para evitar erros de relação
  // O campo costCenter (string) já contém o código do centro de custo
  // costCenterRef: {
  //   select: {
  //     id: true,
  //     code: true,
  //     description: true,
  //   }
  // },
} satisfies Prisma.PaymentRequestInclude;

// Select seguro para listagem em bancos legados sem coluna payment_requests.cpf.
// Evita SELECT * implícito do Prisma, que quebraria com P2022.
const PAYMENT_REQUEST_LIST_SELECT_SAFE = {
  id: true,
  requesterId: true,
  requestType: true,
  expenseType: true,
  costCenter: true,
  costCenterId: true,
  supplierName: true,
  supplierCnpj: true,
  documentNumber: true,
  physicalPersonName: true,
  grossAmount: true,
  netAmount: true,
  dueDate: true,
  description: true,
  status: true,
  priority: true,
  budgetRequired: true,
  complianceNotes: true,
  cancellationReason: true,
  departmentId: true,
  item: true,
  itemId: true,
  itemCode: true,
  itemCategory: true,
  itemCompany: true,
  expenseUnitId: true,
  paymentMethod: true,
  isUnaccountedExpense: true,
  invoiceLaunched: true,
  isBatchRequest: true,
  isAlreadyPaid: true,
  lastPaidAt: true,
  bankName: true,
  agency: true,
  account: true,
  pixKey: true,
  beneficiaryName: true,
  cardLastDigits: true,
  cardInvoiceDueDate: true,
  cardInvoiceStatus: true,
  createdAt: true,
  updatedAt: true,
  requester: PAYMENT_REQUEST_LIST_INCLUDE.requester,
  installments: PAYMENT_REQUEST_LIST_INCLUDE.installments,
  complianceReviews: PAYMENT_REQUEST_LIST_INCLUDE.complianceReviews,
  schedules: PAYMENT_REQUEST_LIST_INCLUDE.schedules,
  items: PAYMENT_REQUEST_LIST_INCLUDE.items,
  expenseUnit: PAYMENT_REQUEST_LIST_INCLUDE.expenseUnit,
  statusHistory: PAYMENT_REQUEST_LIST_INCLUDE.statusHistory,
} satisfies Prisma.PaymentRequestSelect;

async function isDraftStatusSupported(): Promise<boolean> {
  if (draftStatusSupportedCache !== null) return draftStatusSupportedCache;
  try {
    const rows = await prisma.$queryRaw<Array<{ exists: boolean }>>`
      SELECT EXISTS (
        SELECT 1
        FROM pg_enum e
        JOIN pg_type t ON t.oid = e.enumtypid
        WHERE t.typname = 'PaymentRequestStatus'
          AND e.enumlabel = 'DRAFT'
      ) AS "exists"
    `;
    draftStatusSupportedCache = !!rows?.[0]?.exists;
  } catch {
    // Em dúvida, assume que não suporta DRAFT para evitar erro 22P02.
    draftStatusSupportedCache = false;
  }
  return draftStatusSupportedCache;
}

// Include completo para detalhes (usado quando necessário)
const PAYMENT_REQUEST_INCLUDE = {
  requester: {
    select: {
      id: true,
      name: true,
      email: true,
      // Removido department - causa erro 500 se não existir a relação
      // department: true
    }
  },
  costCenterRef: {
    select: {
      id: true,
      code: true,
      description: true,
      // Removido department e balances - podem causar erro 500
      // balances: {
      //   orderBy: { budgetYear: 'desc' },
      //   take: 1
      // }
    }
  },
  // department removido temporariamente até sector_id ser criado no banco
  // department: {
  //   select: {
  //     id: true,
  //     name: true,
  //     description: true
  //   }
  // },
  expenseItem: {
    select: {
      id: true,
      item: true,
      code: true,
      category: true,
      company: true
    }
  },
  expenseUnit: {
    select: {
      id: true,
      name: true,
      code: true,
      description: true
    }
  },
  installments: {
    orderBy: [
      { installmentNumber: 'asc' }
    ]
  },
  budgetChecks: {
    orderBy: { checkedAt: 'desc' },
    include: {
      checker: {
        select: {
          id: true,
          name: true,
          email: true
        }
      }
    }
  },
  complianceReviews: {
    orderBy: { reviewedAt: 'desc' },
    include: {
      analyst: {
        select: {
          id: true,
          name: true,
          email: true
        }
      }
    }
  },
  schedules: {
    orderBy: { createdAt: 'desc' },
    include: {
      responsible: {
        select: {
          id: true,
          name: true,
          email: true
        }
      },
      attachments: {
        select: {
          id: true,
          filename: true,
          originalName: true,
          path: true,
          mimeType: true,
          size: true,
          createdAt: true
        }
      }
    }
  },
  attachments: {
    select: {
      id: true,
      filename: true,
      originalName: true,
      path: true,
      mimeType: true,
      size: true,
      createdAt: true
    }
  },
  statusHistory: {
    orderBy: { createdAt: 'desc' },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true
        }
      }
    }
  },
  items: {
    orderBy: { createdAt: 'asc' },
    include: {
      expenseItem: {
        select: {
          id: true,
          item: true,
          code: true,
          category: true,
          company: true
        }
      }
    }
  }
} satisfies Prisma.PaymentRequestInclude;

const sanitizeCnpj = (cnpj?: string | null): string | null => {
  if (!cnpj) return null;
  return cnpj.replace(/[^\d]/g, '');
};

const mapPaymentRequest = (request: any) => {
  if (!request) {
    return null;
  }

  try {
    // Converter Decimal do Prisma para Number
    // Prisma Decimal pode ser convertido diretamente com Number()
    const grossAmount = request.grossAmount != null 
      ? Number(request.grossAmount)
      : 0;
    
    // Verificar se invoiceLaunched existe (pode não existir se migration não foi executada)
    const invoiceLaunched = request.hasOwnProperty('invoiceLaunched') 
      ? (request.invoiceLaunched !== undefined && request.invoiceLaunched !== null ? request.invoiceLaunched : false)
      : false;

  return {
    ...request,
      id: request.id,
      requesterId: request.requesterId,
      requestType: request.requestType,
      expenseType: request.expenseType,
      costCenter: request.costCenter,
      supplierName: request.supplierName,
      supplierCnpj: request.supplierCnpj,
      documentNumber: request.documentNumber,
      amount: grossAmount, // Campo principal: amount
      grossAmount: grossAmount, // Manter para compatibilidade
      netAmount: null, // Sempre null agora
      dueDate: request.dueDate ? new Date(request.dueDate).toISOString() : null,
      description: request.description,
      status: request.status,
      priority: request.priority,
      budgetRequired: request.budgetRequired ?? true, // Sempre requer validação orçamentária por padrão
      complianceNotes: request.complianceNotes,
      cancellationReason: request.cancellationReason,
      createdAt: request.createdAt ? new Date(request.createdAt).toISOString() : null,
      updatedAt: request.updatedAt ? new Date(request.updatedAt).toISOString() : null,
      // Novos campos
      departmentId: request.departmentId || null,
      item: request.item || null,
      itemId: request.itemId || null,
      itemCode: request.itemCode || null,
      itemCategory: request.itemCategory || null,
      itemCompany: request.itemCompany || null,
      expenseUnitId: request.expenseUnitId || null,
      paymentMethod: request.paymentMethod || null,
      isUnaccountedExpense: request.isUnaccountedExpense ?? false,
      isUnplannedExpense: request.isUnplannedExpense ?? false,
      unplannedJustification: request.unplannedJustification || null,
      isBatchRequest: request.isBatchRequest ?? false,
      // Campos bancários
      bankName: request.bankName || null,
      agency: request.agency || null,
      account: request.account || null,
      pixKey: request.pixKey || null,
      beneficiaryName: request.beneficiaryName || null,
      cardLastDigits: request.cardLastDigits || null,
      // Campos de fatura de cartão
      cardInvoiceDueDate: request.cardInvoiceDueDate ? new Date(request.cardInvoiceDueDate).toISOString() : null,
      cardInvoiceStatus: request.cardInvoiceStatus || null,
      invoiceLaunched: invoiceLaunched,
      requester: request.requester || null,
      costCenterRef: (request as any).costCenterRef || null, // Pode não estar no include
      department: null, // Temporariamente null
      expenseItem: request.expenseItem || null,
      expenseUnit: request.expenseUnit || null,
      budgetChecks: (request.budgetChecks || []).map((check: any) => ({
      ...check,
        id: check.id,
        status: check.status,
        availableBudget: check.availableBudget != null 
          ? Number(check.availableBudget)
          : 0,
        committedBudget: check.committedBudget != null
          ? Number(check.committedBudget)
          : 0,
        pendingBudget: check.pendingBudget != null
          ? Number(check.pendingBudget)
          : 0,
        requestedAmount: check.requestedAmount != null
          ? Number(check.requestedAmount)
          : 0,
        thresholdExceeded: check.thresholdExceeded ?? false,
        notes: check.notes,
        checkedAt: check.checkedAt ? new Date(check.checkedAt).toISOString() : null,
        checker: check.checker || null
      })),
      complianceReviews: (request.complianceReviews || []).map((review: any) => ({
        ...review,
        id: review.id,
        status: review.status,
        notes: review.notes,
        invoiceValid: review.invoiceValid ?? false,
        cnpjValid: review.cnpjValid ?? false,
        contractAttached: review.contractAttached ?? false,
        documentsComplete: review.documentsComplete ?? false,
        policyCompliant: review.policyCompliant ?? false,
        bankDataVerified: review.bankDataVerified ?? false,
        reviewedAt: review.reviewedAt ? new Date(review.reviewedAt).toISOString() : null,
        analyst: review.analyst || null
      })),
      schedules: (request.schedules || []).map((schedule: any) => ({
      ...schedule,
        id: schedule.id,
        paymentMethod: schedule.paymentMethod,
        bankName: schedule.bankName,
        agency: schedule.agency,
        account: schedule.account,
        pixKey: schedule.pixKey,
        scheduledDate: schedule.scheduledDate ? new Date(schedule.scheduledDate).toISOString() : null,
        executedDate: schedule.executedDate ? new Date(schedule.executedDate).toISOString() : null,
        paidAmount: schedule.paidAmount != null ? Number(schedule.paidAmount) : null,
        status: schedule.status,
        notes: schedule.notes,
        installmentId: schedule.installmentId || null, // ID da parcela vinculada
        createdAt: schedule.createdAt ? new Date(schedule.createdAt).toISOString() : null,
        updatedAt: schedule.updatedAt ? new Date(schedule.updatedAt).toISOString() : null,
        responsible: schedule.responsible || null,
      attachments: schedule.attachments || []
    })),
    installments: (request.installments || []).map((installment: any) => ({
      ...installment,
      id: installment.id,
      installmentNumber: installment.installmentNumber,
      amount: installment.amount != null ? Number(installment.amount) : 0,
      dueDate: installment.dueDate ? new Date(installment.dueDate).toISOString() : null,
      isDownPayment: installment.isDownPayment ?? false,
      paidAt: installment.paidAt ? new Date(installment.paidAt).toISOString() : null,
      paidAmount: installment.paidAmount != null ? Number(installment.paidAmount) : null,
      createdAt: installment.createdAt ? new Date(installment.createdAt).toISOString() : null,
      updatedAt: installment.updatedAt ? new Date(installment.updatedAt).toISOString() : null,
    })),
      attachments: (request.attachments || []).map((attachment: any) => ({
        ...attachment,
        id: attachment.id,
        filename: attachment.filename,
        originalName: attachment.originalName,
        path: attachment.path,
        mimeType: attachment.mimeType,
        size: attachment.size != null 
          ? (typeof attachment.size === 'bigint' 
              ? Number(attachment.size)
              : Number(attachment.size))
          : 0,
        createdAt: attachment.createdAt ? new Date(attachment.createdAt).toISOString() : null
      })),
      statusHistory: (request.statusHistory || []).map((history: any) => ({
        ...history,
        id: history.id,
        fromStatus: history.fromStatus,
        toStatus: history.toStatus,
        notes: history.notes,
        createdAt: history.createdAt ? new Date(history.createdAt).toISOString() : null,
        user: history.user || null
      })),
      items: (request.items || []).map((item: any) => ({
        ...item,
        id: item.id,
        item: item.item,
        itemId: item.itemId || null,
        itemCode: item.itemCode || null,
        itemCategory: item.itemCategory || null,
        amount: item.amount != null ? Number(item.amount) : 0,
        createdAt: item.createdAt ? new Date(item.createdAt).toISOString() : null,
        updatedAt: item.updatedAt ? new Date(item.updatedAt).toISOString() : null,
        expenseItem: item.expenseItem || null
      }))
    };
  } catch (error) {
    logger.error('Erro ao mapear PaymentRequest:', { requestId: request?.id, error });
    throw error;
  }
};

const buildStatusArray = (status?: ListPaymentRequestsInput['status']) => {
  if (!status) return undefined;
  return Array.isArray(status) ? status : [status];
};

const buildTypeArray = (requestType?: ListPaymentRequestsInput['requestType']) => {
  if (!requestType) return undefined;
  return Array.isArray(requestType) ? requestType : [requestType];
};

/**
 * Calcula a data de vencimento da fatura do cartão baseado na data da transação
 * Fórmula: último dia do mês seguinte à transação
 * Exemplo: transação em 15/01 → fatura vence em 28/02
 */
const calculateCardInvoiceDueDate = (transactionDate: Date): Date => {
  const invoiceDueDate = new Date(transactionDate.getFullYear(), transactionDate.getMonth() + 2, 0);
  invoiceDueDate.setHours(23, 59, 59, 999);
  return invoiceDueDate;
};

/**
 * Verifica se uma data de parcela pertence a uma fatura específica
 * @param installmentDueDate Data de vencimento da parcela
 * @param invoiceMonthStart Início do mês da fatura
 * @param invoiceMonthEnd Fim do mês da fatura
 */
const installmentBelongsToInvoice = (
  installmentDueDate: Date,
  invoiceMonthStart: Date,
  invoiceMonthEnd: Date
): boolean => {
  const installmentInvoiceDueDate = calculateCardInvoiceDueDate(installmentDueDate);
  return installmentInvoiceDueDate >= invoiceMonthStart && installmentInvoiceDueDate <= invoiceMonthEnd;
};

/**
 * Normaliza CNPJ removendo formatação (pontos, barras, hífens)
 * @param cnpj CNPJ com ou sem formatação
 * @returns CNPJ apenas com números
 */
const normalizeCnpj = (cnpj: string): string => {
  return cnpj.replace(/[.\-\/]/g, '');
};

/**
 * Verifica se uma string é um UUID válido
 * @param str String para verificar
 * @returns true se for UUID válido
 */
const isUUID = (str: string): boolean => {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return uuidRegex.test(str);
};

/**
 * Verifica se uma string parece ser um CNPJ (apenas números ou com formatação)
 * @param str String para verificar
 * @returns true se parecer ser CNPJ
 */
const looksLikeCnpj = (str: string): boolean => {
  const normalized = normalizeCnpj(str);
  // CNPJ tem 14 dígitos
  return /^\d{14}$/.test(normalized);
};

const buildBaseWhere = (filters: ListPaymentRequestsInput | DashboardFiltersInput): Prisma.PaymentRequestWhereInput => {
  const where: Prisma.PaymentRequestWhereInput = {};

  if ('status' in filters && filters.status) {
    const statuses = buildStatusArray(filters.status as any);
    if (statuses) {
      where.status = { in: statuses as any };
    }
  }

  if ('requestType' in filters && filters.requestType) {
    const types = buildTypeArray(filters.requestType as any);
    if (types) {
      where.requestType = { in: types };
    }
  }

  if ('costCenter' in filters && filters.costCenter) {
    where.costCenter = {
      contains: filters.costCenter,
      mode: 'insensitive'
    };
  }

  if ('supplierName' in filters && filters.supplierName) {
    where.supplierName = {
      contains: filters.supplierName,
      mode: 'insensitive'
    };
  }

  if ('search' in filters && filters.search) {
    const search = filters.search.trim();
    if (search.length === 0) {
      // Ignorar busca vazia
    } else {
      const searchConditions: Prisma.PaymentRequestWhereInput[] = [];
      
      // Busca exata por ID se for UUID
      if (isUUID(search)) {
        searchConditions.push({ id: search });
      }
      
      // Busca por CNPJ (com normalização)
      if (looksLikeCnpj(search)) {
        const normalizedCnpj = normalizeCnpj(search);
        searchConditions.push({
          supplierCnpj: {
            contains: normalizedCnpj,
            mode: 'insensitive'
          }
        });
      }
      
      // Busca de texto completo em múltiplos campos
      // Campos existentes
      searchConditions.push(
        { supplierName: { contains: search, mode: 'insensitive' } },
        { documentNumber: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { costCenter: { contains: search, mode: 'insensitive' } }
      );
      
      // Novos campos adicionados
      searchConditions.push(
        { item: { contains: search, mode: 'insensitive' } },
        { itemCategory: { contains: search, mode: 'insensitive' } },
        { beneficiaryName: { contains: search, mode: 'insensitive' } },
        { physicalPersonName: { contains: search, mode: 'insensitive' } }
      );
      
      // Se não for UUID nem CNPJ, também buscar no supplierCnpj como texto
      if (!isUUID(search) && !looksLikeCnpj(search)) {
        searchConditions.push({
          supplierCnpj: {
            contains: search,
            mode: 'insensitive'
          }
        });
      }
      
      // Aplicar condições OR apenas se houver condições
      if (searchConditions.length > 0) {
        where.OR = searchConditions;
      }
    }
  }

  if ('dueStart' in filters || 'dueEnd' in filters) {
    // Filtrar por data de vencimento: considerar tanto o dueDate da request
    // quanto as datas de vencimento das parcelas (installments)
    const dueDateFilter: Prisma.DateTimeFilter = {};
    const installmentDueDateFilter: Prisma.DateTimeFilter = {};
    
    if ('dueStart' in filters && filters.dueStart) {
      const adjustedStart = adjustToStartOfDay(filters.dueStart);
      if (adjustedStart) {
        dueDateFilter.gte = adjustedStart;
        installmentDueDateFilter.gte = adjustedStart;
      }
    }
    
    if ('dueEnd' in filters && filters.dueEnd) {
      const adjustedEnd = adjustToEndOfDay(filters.dueEnd);
      if (adjustedEnd) {
        dueDateFilter.lte = adjustedEnd;
        installmentDueDateFilter.lte = adjustedEnd;
      }
    }

    // Usar AND para combinar com outros filtros (ex: search).
    // Dentro do AND, usar OR para: dueDate da request OU dueDate de alguma parcela
    const dateCondition: Prisma.PaymentRequestWhereInput = {
      OR: [
        { dueDate: dueDateFilter },
        { installments: { some: { dueDate: installmentDueDateFilter } } }
      ]
    };

    if (where.AND) {
      (where.AND as Prisma.PaymentRequestWhereInput[]).push(dateCondition);
    } else {
      where.AND = [dateCondition];
    }
  }

  // Filtro por data de pagamento (lastPaidAt)
  if ('paidStart' in filters || 'paidEnd' in filters) {
    const paidDateFilter: Prisma.DateTimeNullableFilter = {};
    
    if ('paidStart' in filters && filters.paidStart) {
      const adjustedStart = adjustToStartOfDay(filters.paidStart);
      if (adjustedStart) {
        paidDateFilter.gte = adjustedStart;
      }
    }
    
    if ('paidEnd' in filters && filters.paidEnd) {
      const adjustedEnd = adjustToEndOfDay(filters.paidEnd);
      if (adjustedEnd) {
        paidDateFilter.lte = adjustedEnd;
      }
    }

    if (Object.keys(paidDateFilter).length > 0) {
      const paidCondition: Prisma.PaymentRequestWhereInput = {
        lastPaidAt: paidDateFilter
      };

      if (where.AND) {
        (where.AND as Prisma.PaymentRequestWhereInput[]).push(paidCondition);
      } else {
        where.AND = [paidCondition];
      }
    }
  }

  const createdAtFilter: Prisma.DateTimeFilter = {};
  
  // Usar utilitário de data que evita problemas de timezone (mesma lógica do frontend)
  if ('startDate' in filters && filters.startDate) {
    const adjustedStart = adjustToStartOfDay(filters.startDate);
    if (adjustedStart) {
      createdAtFilter.gte = adjustedStart;
    }
  }

  if ('endDate' in filters && filters.endDate) {
    const adjustedEnd = adjustToEndOfDay(filters.endDate);
    if (adjustedEnd) {
      createdAtFilter.lte = adjustedEnd;
    }
  }

  // Suporte para createdStart/createdEnd (ListPaymentRequestsInput)
  if ('createdStart' in filters && filters.createdStart) {
    const adjustedStart = adjustToStartOfDay(filters.createdStart);
    if (adjustedStart) {
      // Se já existe gte de startDate, usar o menor valor; senão, usar createdStart
      if (createdAtFilter.gte) {
        createdAtFilter.gte = adjustedStart < createdAtFilter.gte ? adjustedStart : createdAtFilter.gte;
      } else {
        createdAtFilter.gte = adjustedStart;
      }
      const logData = {
        original: filters.createdStart,
        adjusted: adjustedStart.toISOString(),
        local: adjustedStart.toLocaleString('pt-BR'),
        utc: adjustedStart.toUTCString()
      };
      logger.info('🔍 Filtro createdStart aplicado', logData);
      console.log('🔍 [FILTRO CREATEDSTART]', JSON.stringify(logData, null, 2));
    }
  }

  if ('createdEnd' in filters && filters.createdEnd) {
    const adjustedEnd = adjustToEndOfDay(filters.createdEnd);
    if (adjustedEnd) {
      // Se já existe lte de endDate, usar o maior valor; senão, usar createdEnd
      if (createdAtFilter.lte) {
        createdAtFilter.lte = adjustedEnd > createdAtFilter.lte ? adjustedEnd : createdAtFilter.lte;
      } else {
        createdAtFilter.lte = adjustedEnd;
      }
      const logData = {
        original: filters.createdEnd,
        adjusted: adjustedEnd.toISOString(),
        local: adjustedEnd.toLocaleString('pt-BR'),
        utc: adjustedEnd.toUTCString()
      };
      logger.info('🔍 Filtro createdEnd aplicado', logData);
      console.log('🔍 [FILTRO CREATEDEND]', JSON.stringify(logData, null, 2));
    }
  }
  
  // Log final do filtro criado
  if (Object.keys(createdAtFilter).length > 0) {
    const gteValue = createdAtFilter.gte;
    const lteValue = createdAtFilter.lte;
    const logData = {
      gte: gteValue ? (gteValue instanceof Date ? gteValue.toISOString() : String(gteValue)) : undefined,
      lte: lteValue ? (lteValue instanceof Date ? lteValue.toISOString() : String(lteValue)) : undefined,
    };
    logger.info('📋 Filtro createdAt final aplicado', logData);
    console.log('📋 [FILTRO FINAL CREATEDAT]', JSON.stringify(logData, null, 2));
  } else {
    console.log('⚠️ [FILTRO CREATEDAT] Nenhum filtro de data foi aplicado!');
  }

  if (Object.keys(createdAtFilter).length > 0) {
    where.createdAt = createdAtFilter;
  }

  // Filtro por valor (amountMin/amountMax)
  if ('amountMin' in filters || 'amountMax' in filters) {
    where.grossAmount = {};
    if ('amountMin' in filters && filters.amountMin !== undefined) {
      where.grossAmount.gte = new Prisma.Decimal(filters.amountMin.toFixed(2));
    }
    if ('amountMax' in filters && filters.amountMax !== undefined) {
      where.grossAmount.lte = new Prisma.Decimal(filters.amountMax.toFixed(2));
    }
  }

  // Filtro por departmentId
  if ('departmentId' in filters && filters.departmentId) {
    where.departmentId = filters.departmentId;
  }

  // Filtro por requesterId
  if ('requesterId' in filters && filters.requesterId) {
    where.requesterId = filters.requesterId;
  }

  // Filtro por paymentMethod
  if ('paymentMethod' in filters && filters.paymentMethod) {
    where.paymentMethod = filters.paymentMethod as PaymentMethodEnum;
  }

  // Excluir paymentMethod específico (usado para excluir despesas de cartão das listagens normais)
  if ('excludePaymentMethod' in filters && filters.excludePaymentMethod) {
    where.paymentMethod = { not: filters.excludePaymentMethod as PaymentMethodEnum };
  }

  // Filtro por invoiceLaunched
  if ('invoiceLaunched' in filters && filters.invoiceLaunched !== undefined) {
    console.log('🔍 [buildBaseWhere] Aplicando filtro invoiceLaunched:', filters.invoiceLaunched);
    (where as any).invoiceLaunched = filters.invoiceLaunched;
  }

  // Filtro por isUnplannedExpense
  if ('isUnplannedExpense' in filters && (filters as any).isUnplannedExpense !== undefined) {
    (where as any).isUnplannedExpense = (filters as any).isUnplannedExpense;
  }

  return where;
};

const linkAttachments = async (attachmentIds: string[] | undefined, paymentRequestId: string, tx?: any) => {
  if (!attachmentIds?.length) return;
  const prismaClient = tx || prisma;
  await prismaClient.file.updateMany({
    where: {
      id: { in: attachmentIds }
    },
    data: {
      paymentRequestId
    }
  });
};

const linkScheduleAttachments = async (attachmentIds: string[] | undefined, scheduleId: string, tx?: any) => {
  if (!attachmentIds?.length) return;
  const prismaClient = tx || prisma;
  await prismaClient.file.updateMany({
    where: {
      id: { in: attachmentIds }
    },
    data: {
      paymentScheduleId: scheduleId
    }
  });
};

export class JAPFinanceService {
  static async listPaymentRequests(
    filters: ListPaymentRequestsInput,
    userId?: string,
    canViewAllRequests?: boolean,
    excludeCardExpenses: boolean = true, // Por padrão, excluir despesas de cartão das listagens normais
    canViewAllCostCenters?: boolean,
    moduleName?: 'japfinance' | 'jappay'
  ) {
    // Criar chave única para esta requisição (deduplicação)
    const requestKey = JSON.stringify({
      filters: {
        ...filters,
        // Normalizar para evitar diferenças de ordem
        status: Array.isArray(filters.status) ? filters.status.sort() : filters.status,
      },
      userId,
      canViewAllRequests,
      canViewAllCostCenters,
    });

    // Verificar se já existe uma requisição idêntica em andamento
    const pendingRequest = pendingRequestsCache.get(requestKey);
    if (pendingRequest) {
      logger.info('Reutilizando requisição em andamento', { requestKey: requestKey.substring(0, 50) });
      return pendingRequest;
    }

    // Criar nova requisição
    const requestPromise = (async () => {
      try {
        const page = filters.page ?? 1;
        const limit = filters.limit ?? 10;
        const skip = (page - 1) * limit;
        const draftSupported = await isDraftStatusSupported();

        const statusFilters = Array.isArray(filters.status) ? filters.status : (filters.status ? [filters.status] : []);
        if (!draftSupported && statusFilters.includes('DRAFT' as any)) {
          return {
            data: [],
            pagination: {
              page,
              limit,
              total: 0,
              pages: 0,
            },
          };
        }

        const where = buildBaseWhere(filters);

        // Excluir rascunhos da listagem geral (somente mostrar quando filtrado explicitamente por DRAFT)
        const isFilteringDrafts = draftSupported && statusFilters.includes('DRAFT' as any);
        if (!isFilteringDrafts) {
          // Se não está filtrando rascunhos explicitamente, excluí-los
          if (where.status && typeof where.status === 'object' && 'in' in where.status) {
            // Já tem filtro de status específico (ex: ['SUBMITTED', 'BUDGET_APPROVED'...]) 
            // DRAFT não estará incluído, não precisa fazer nada
          } else if (!where.status) {
            // Sem filtro de status = "Todas" - excluir DRAFT
            if (draftSupported) {
              where.status = { not: 'DRAFT' as any };
            }
          }
        } else if (isFilteringDrafts && userId) {
          // Rascunhos são SEMPRE filtrados por criador (requesterId)
          // Mesmo admins só veem seus próprios rascunhos na aba Rascunhos
          where.requesterId = userId;
        }

        // Excluir despesas de cartão das listagens normais (a menos que seja explicitamente solicitado)
        // Não aplicar para rascunhos (que podem ter paymentMethod nulo)
        if (excludeCardExpenses && !filters.paymentMethod && !filters.excludePaymentMethod && !isFilteringDrafts) {
          where.paymentMethod = { not: 'CARD' };
        }

        // Lógica de filtragem por permissões:
        // 1. Se canViewAllRequests = false → ver apenas próprias (requesterId)
        // 2. Se canViewAllRequests = true E canViewAllCostCenters = false → ver dos departamentos OU próprias
        // 3. Se canViewAllRequests = true E canViewAllCostCenters = true → ver todas (sem filtro)
        // 
        // EXCEÇÃO: Rascunhos (DRAFT) sempre filtram por requesterId (já aplicado acima),
        // então pulamos a lógica de permissões para não ampliar o escopo.
        //
        // IMPORTANTE: O usuário SEMPRE deve poder ver suas próprias solicitações, independente do departamento.
        // Se houver um filtro de departmentId aplicado (de filtros avançados), ele deve ser combinado com
        // requesterId usando OR para garantir que as solicitações próprias apareçam.
        
        if (isFilteringDrafts) {
          // Rascunhos: requesterId já foi aplicado acima, pular lógica de permissões
          logger.info('Filtrando rascunhos - apenas do próprio usuário', { 
            userId, 
            whereStatus: where.status, 
            whereRequesterId: where.requesterId,
            whereKeys: Object.keys(where),
          });
        } else if (userId && !canViewAllRequests) {
          // Caso 1: Ver apenas próprias solicitações
          // CORREÇÃO: Se houver filtro de departmentId, combinar com requesterId usando OR
          // para garantir que o usuário sempre veja suas próprias solicitações
          if (where.departmentId) {
            const departmentFilter = where.departmentId;
            delete where.departmentId;
            
            // Criar filtro que mostra: (solicitações do departamento filtrado E do usuário) OU (todas do usuário)
            // Na prática, como estamos no modo "apenas próprias", ignoramos o filtro de departamento
            // e mostramos todas as solicitações do usuário
            where.requesterId = userId;
            logger.info('Filtrando solicitações por requesterId (filtro de departamento ignorado para próprias)', { 
              userId, 
              ignoredDepartmentFilter: departmentFilter 
            });
          } else {
            where.requesterId = userId;
            logger.info('Filtrando solicitações por requesterId', { userId });
          }
        } else if (userId && canViewAllRequests && !canViewAllCostCenters && moduleName) {
          // Caso 2: Ver solicitações dos departamentos do usuário OU solicitações que ele criou
          const { ModulePermissionService } = await import('../modulePermissionService');
          
          // Buscar permissão para passar como parâmetro e evitar queries duplicadas
          const permission = await ModulePermissionService.getUserModulePermissions(userId, moduleName);
          const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { role: true },
          });
          
          const departmentIds = await ModulePermissionService.getUserDepartmentIds(
            userId, 
            moduleName, 
            permission, 
            user?.role
          );
          
          logger.info('🔍 [DEBUG] Filtragem de solicitações por departamentos', {
            userId,
            moduleName,
            canViewAllRequests,
            canViewAllCostCenters,
            departmentIds,
            departmentIdsLength: departmentIds.length,
            permissionDepartmentIds: permission?.departmentIds,
            permissionCanViewAllCostCenters: permission?.canViewAllCostCenters,
          });
          
          // CORREÇÃO: Capturar filtro de departmentId existente (de filtros avançados)
          // e incorporá-lo na lógica de permissões corretamente
          const existingDepartmentFilter = where.departmentId;
          if (existingDepartmentFilter) {
            delete where.departmentId;
          }
          
          if (departmentIds.length > 0) {
            // Construir o filtro de permissões: (departamentos permitidos) OU (próprias)
            const permissionFilter: Prisma.PaymentRequestWhereInput[] = [
              { departmentId: { in: departmentIds } },
              { requesterId: userId }
            ];
            
            // Se há um filtro de departamento específico do usuário, combinar com a lógica de permissões
            // O resultado deve ser: (filtro do usuário) AND (permissões)
            // Onde permissões = (departamentos permitidos OR próprias)
            if (existingDepartmentFilter) {
              // O usuário quer filtrar por um departamento específico
              // Mostrar: (solicitações do dept filtrado que estão nos permitidos) OU (próprias no dept filtrado)
              // Simplificando: filtrar pelo departamento, mas sempre incluir as próprias
              if (where.OR) {
                const existingOR = where.OR;
                where.AND = [
                  { OR: existingOR },
                  {
                    OR: [
                      { departmentId: existingDepartmentFilter },
                      { requesterId: userId }
                    ]
                  },
                  { OR: permissionFilter }
                ];
                delete where.OR;
              } else {
                where.AND = [
                  {
                    OR: [
                      { departmentId: existingDepartmentFilter },
                      { requesterId: userId }
                    ]
                  },
                  { OR: permissionFilter }
                ];
              }
              logger.info('Filtrando por departamento específico com permissões', { 
                userId, 
                departmentIds, 
                filteredDepartment: existingDepartmentFilter 
              });
            } else {
              // Sem filtro de departamento específico - usar apenas permissões
              if (where.OR) {
                const existingOR = where.OR;
                where.AND = [
                  { OR: existingOR },
                  { OR: permissionFilter }
                ];
                delete where.OR;
              } else {
                where.OR = permissionFilter;
              }
              logger.info('Filtrando solicitações por departamentos do usuário OU solicitações próprias', { userId, departmentIds });
            }
          } else {
            // Se não tem departamentos, ver apenas próprias
            // Mas se há filtro de departamento, aplicar para filtrar as próprias
            if (existingDepartmentFilter) {
              // Usuário quer ver suas solicitações em um departamento específico
              // Mostrar todas as próprias (o filtro de departamento é ignorado pois não tem permissão de ver por departamento)
              where.requesterId = userId;
              logger.info('Usuário sem departamentos, mostrando apenas próprias (filtro de departamento ignorado)', { 
                userId,
                ignoredDepartmentFilter: existingDepartmentFilter
              });
            } else {
              where.requesterId = userId;
              logger.info('Usuário sem departamentos, filtrando por requesterId', { userId });
            }
          }
        }
        // Caso 3: canViewAllRequests = true E canViewAllCostCenters = true → sem filtro (ver todas)

    // Mapear colunas do frontend para campos do banco
    const columnMapping: Record<string, string> = {
      'id': 'id',
      'requester': 'requesterId', // Ordenar por requesterId (não por relacionamento)
      'createdAt': 'createdAt',
      'type': 'requestType',
      'status': 'status',
      'amount': 'grossAmount',
      'dueDate': 'dueDate',
      'supplier': 'supplierName',
      'costCenter': 'costCenter',
      'lastPaidAt': 'lastPaidAt', // Desnormalizado: data do último pagamento
    };

    // Construir orderBy
    let orderBy: Prisma.PaymentRequestOrderByWithRelationInput = { createdAt: 'desc' }; // Default
    
    if (filters.sortBy && columnMapping[filters.sortBy]) {
      const field = columnMapping[filters.sortBy];
      const direction: Prisma.SortOrder = filters.sortOrder === 'asc' ? 'asc' : 'desc';
      
      // Construir orderBy de forma type-safe usando switch
      switch (field) {
        case 'id':
          orderBy = { id: direction };
          break;
        case 'requesterId':
          orderBy = { requesterId: direction };
          break;
        case 'createdAt':
          orderBy = { createdAt: direction };
          break;
        case 'requestType':
          orderBy = { requestType: direction };
          break;
        case 'status':
          orderBy = { status: direction };
          break;
        case 'grossAmount':
          orderBy = { grossAmount: direction };
          break;
        case 'dueDate':
          orderBy = { dueDate: direction };
          break;
        case 'supplierName':
          orderBy = { supplierName: direction };
          break;
        case 'costCenter':
          orderBy = { costCenter: direction };
          break;
        case 'lastPaidAt':
          orderBy = { lastPaidAt: { sort: direction, nulls: 'last' as const } } as unknown as Prisma.PaymentRequestOrderByWithRelationInput;
          break;
        default:
          // Manter default
          break;
      }
    }

    // Log apenas em desenvolvimento se necessário
    if (process.env['NODE_ENV'] === 'development') {
      logger.debug('Executando listPaymentRequests', { skip, limit });
    }

    // Para ordenação customizada por data de pagamento, precisamos buscar todos os registros
    // e ordenar antes de paginar (senão cada página é ordenada independentemente)
    let requests: any[];
    let total: number;
    
    if (filters.sortBy === 'statusPriority') {
      // Ordenação por prioridade de status (para aba "Todas" do frontend)
      // Buckets mutuamente exclusivos: Rejected → Pending/Other → Completed → Canceled
      // Dentro de cada bucket, ordenar por createdAt desc + id desc (tie-breaker estável)
      
      const baseOrderBy = [
        { createdAt: 'desc' as Prisma.SortOrder },
        { id: 'desc' as Prisma.SortOrder }
      ];
      
      // Definir buckets mutuamente exclusivos
      const rejectedWhere: Prisma.PaymentRequestWhereInput = {
        ...where,
        status: { in: ['BUDGET_REJECTED', 'COMPLIANCE_REJECTED'] }
      };
      
      const canceledWhere: Prisma.PaymentRequestWhereInput = {
        ...where,
        status: 'CANCELED'
      };
      
      // Completed: PAID, CLOSED
      // Nota: SCHEDULED com todas parcelas pagas será tratado como "pending" aqui
      // (o frontend faz verificação de parcelas pagas localmente se necessário)
      const completedWhere: Prisma.PaymentRequestWhereInput = {
        ...where,
        status: { in: ['PAID', 'CLOSED'] }
      };
      
      // Pending/Other: tudo que não é rejected, completed, canceled ou rascunho
      const pendingWhere: Prisma.PaymentRequestWhereInput = {
        ...where,
        status: {
          notIn: (draftSupported
            ? ['DRAFT', 'BUDGET_REJECTED', 'COMPLIANCE_REJECTED', 'PAID', 'CLOSED', 'CANCELED']
            : ['BUDGET_REJECTED', 'COMPLIANCE_REJECTED', 'PAID', 'CLOSED', 'CANCELED']) as any
        }
      };
      
      // Calcular counts com uma ÚNICA query groupBy (em vez de 4 counts paralelos)
      // Isso reduz conexões de banco simultâneas
      const statusCounts = await prisma.paymentRequest.groupBy({
        by: ['status'],
        where,
        _count: { id: true },
      });
      
      const countByStatus = (statuses: string[]) => 
        statusCounts
          .filter(s => statuses.includes(s.status))
          .reduce((sum, s) => sum + s._count.id, 0);
      
      const rejectedCount = countByStatus(['BUDGET_REJECTED', 'COMPLIANCE_REJECTED']);
      const completedCount = countByStatus(['PAID', 'CLOSED']);
      const canceledCount = countByStatus(['CANCELED']);
      // Pending = total - rejected - completed - canceled - draft
      const draftCount = draftSupported ? countByStatus(['DRAFT']) : 0;
      const totalAll = statusCounts.reduce((sum, s) => sum + s._count.id, 0);
      const pendingCount = totalAll - rejectedCount - completedCount - canceledCount - draftCount;
      
      total = rejectedCount + pendingCount + completedCount + canceledCount;
      
      // Calcular quais buckets precisam ser buscados para a página atual
      // Ordem: Rejected → Pending → Completed → Canceled
      const buckets = [
        { name: 'rejected', where: rejectedWhere, count: rejectedCount },
        { name: 'pending', where: pendingWhere, count: pendingCount },
        { name: 'completed', where: completedWhere, count: completedCount },
        { name: 'canceled', where: canceledWhere, count: canceledCount }
      ];
      
      requests = [];
      let remainingSkip = skip;
      let remainingLimit = limit;
      
      for (const bucket of buckets) {
        if (remainingLimit <= 0) break;
        
        // Se ainda precisamos pular registros e este bucket tem registros
        if (remainingSkip > 0) {
          if (remainingSkip >= bucket.count) {
            // Pular bucket inteiro
            remainingSkip -= bucket.count;
            continue;
          } else {
            // Buscar parcialmente este bucket
            const bucketSkip = remainingSkip;
            const bucketTake = Math.min(remainingLimit, bucket.count - bucketSkip);
            
            const bucketRequests = await prisma.paymentRequest.findMany({
              where: bucket.where,
              select: PAYMENT_REQUEST_LIST_SELECT_SAFE,
              orderBy: baseOrderBy,
              skip: bucketSkip,
              take: bucketTake
            });
            
            requests.push(...bucketRequests);
            remainingLimit -= bucketRequests.length;
            remainingSkip = 0;
          }
        } else {
          // Não precisa mais pular, buscar diretamente
          const bucketTake = Math.min(remainingLimit, bucket.count);
          
          if (bucketTake > 0) {
            const bucketRequests = await prisma.paymentRequest.findMany({
              where: bucket.where,
              select: PAYMENT_REQUEST_LIST_SELECT_SAFE,
              orderBy: baseOrderBy,
              take: bucketTake
            });
            
            requests.push(...bucketRequests);
            remainingLimit -= bucketRequests.length;
          }
        }
      }
      
      logger.info('✅ [statusPriority] Ordenação por buckets aplicada:', {
        total,
        bucketCounts: { rejectedCount, pendingCount, completedCount, canceledCount },
        page,
        skip,
        limit,
        returnedCount: requests.length
      });
    } else {
      // Ordenação normal do Prisma
      [requests, total] = await Promise.all([
        prisma.paymentRequest.findMany({
          where,
          select: PAYMENT_REQUEST_LIST_SELECT_SAFE,
          orderBy,
          skip,
          take: limit
        }),
        prisma.paymentRequest.count({ where })
      ]);
    }


      const mappedRequests = requests.map((request) => {
        try {
          return mapPaymentRequest(request);
        } catch (error) {
          logger.error('Erro ao mapear solicitação:', { requestId: request?.id, error });
          return null;
        }
      }).filter(Boolean);

        return {
          data: mappedRequests,
          pagination: {
            page,
            limit,
            total,
            pages: Math.ceil(total / limit)
          }
        };
      } catch (error: any) {
        logger.error('Erro em listPaymentRequests:', {
          error: error?.message,
          code: error?.code,
          meta: error?.meta,
          stack: error?.stack
        });
        throw error;
      } finally {
        // Remover da cache após completar (sucesso ou erro)
        pendingRequestsCache.delete(requestKey);
      }
    })();

    // Adicionar à cache de requisições pendentes
    pendingRequestsCache.set(requestKey, requestPromise);

    // Limpar cache antigo (manter apenas últimas 50 requisições)
    if (pendingRequestsCache.size > 50) {
      const firstKey = pendingRequestsCache.keys().next().value;
      if (firstKey) {
        pendingRequestsCache.delete(firstKey);
      }
    }

    return requestPromise;
  }

  static async getPaymentRequestById(id: string, viewMode: 'full' | 'modal' = 'full') {
    const includeToUse = viewMode === 'modal' ? PAYMENT_REQUEST_LIST_INCLUDE : PAYMENT_REQUEST_INCLUDE;
    
    const request = await prisma.paymentRequest.findUnique({
      where: { id },
      include: includeToUse
    });

    return mapPaymentRequest(request);
  }

  /**
   * Retorna resumo/contagens para otimizar abas e totais no frontend
   * Evita loops paginados - frontend chama isso 1x para ter totais
   */
  static async getPaymentRequestsSummary(
    filters: ListPaymentRequestsInput,
    userId?: string,
    canViewAllRequests?: boolean,
    excludeCardExpenses: boolean = true,
    canViewAllCostCenters?: boolean,
    moduleName?: 'japfinance' | 'jappay'
  ) {
    const where = buildBaseWhere(filters);

    // Excluir despesas de cartão
    if (excludeCardExpenses && !filters.paymentMethod && !filters.excludePaymentMethod) {
      where.paymentMethod = { not: 'CARD' };
    }

    // Aplicar mesma lógica de permissões do listPaymentRequests
    if (userId && !canViewAllRequests) {
      if (where.departmentId) {
        delete where.departmentId;
      }
      where.requesterId = userId;
    } else if (userId && canViewAllRequests && !canViewAllCostCenters && moduleName) {
      const { ModulePermissionService } = await import('../modulePermissionService');
      const permission = await ModulePermissionService.getUserModulePermissions(userId, moduleName);
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { role: true },
      });
      
      const departmentIds = await ModulePermissionService.getUserDepartmentIds(
        userId, 
        moduleName, 
        permission, 
        user?.role
      );
      
      if (departmentIds.length > 0) {
        if (where.OR) {
          const existingOR = where.OR;
          where.AND = [
            { OR: existingOR },
            { OR: [
              { departmentId: { in: departmentIds } },
              { requesterId: userId }
            ]}
          ];
          delete where.OR;
        } else {
          where.OR = [
            { departmentId: { in: departmentIds } },
            { requesterId: userId }
          ];
        }
      } else {
        where.requesterId = userId;
      }
    }

    // Excluir rascunhos do summary (não fazem parte das métricas)
    if (!where.status) {
      where.status = { not: 'DRAFT' as any };
    }

    // Buscar dados com o MÍNIMO de queries possível (reduzir uso do pool de conexões)
    // 1) GroupBy status já nos dá contagens E somas por status
    const countsByStatus = await prisma.paymentRequest.groupBy({
      by: ['status'],
      where,
      _count: { id: true },
      _sum: { grossAmount: true }
    });

    // Derivar totais a partir do groupBy (sem query extra)
    const totalCount = countsByStatus.reduce((sum, s) => sum + s._count.id, 0);
    const totalAmountValue = countsByStatus.reduce((sum, s) => sum + Number(s._sum.grossAmount || 0), 0);
    const pendingRequests = countsByStatus.find(s => s.status === 'SCHEDULED')?._count.id || 0;
    const completedRequests = countsByStatus
      .filter(s => s.status === 'PAID' || s.status === 'CLOSED')
      .reduce((sum, s) => sum + s._count.id, 0);

    // Apenas esta query precisa ser separada (JOIN com installments)
    const inProgressRequests = await prisma.paymentRequest.findMany({
      where: {
        ...where,
        status: 'SCHEDULED',
        installments: { some: { paidAt: { not: null } } }
      },
      select: { id: true }
    });

    // Montar resposta
    return {
      total: totalCount,
      totalAmount: totalAmountValue,
      countsByStatus: countsByStatus.map(item => ({
        status: item.status,
        count: item._count.id,
        amount: Number(item._sum.grossAmount || 0)
      })),
      // Abas específicas (AccountsPayable/AccountsPaid)
      tabs: {
        pending: pendingRequests - inProgressRequests.length, // Apenas os que não têm parcela paga
        completed: completedRequests,
        inProgress: inProgressRequests.length,
        all: totalCount
      }
    };
  }

  static async createPaymentRequest(data: CreatePaymentRequestInput, requesterId: string) {
    return prisma.$transaction(async (tx) => {
      const normalizedCnpj = sanitizeCnpj(data.supplierCnpj);

      // === RASCUNHO: Se isDraft, criar com status DRAFT e pular validações ===
      const isDraft = (data as any).isDraft === true;

      // Validação orçamentária automática - sempre requerida
      // Garantir que budgetRequired seja sempre true
      const budgetRequired = data.budgetRequired ?? true;
      
      // Para despesas de cartão, não validar orçamento na criação (será validado quando marcar como paga)
      const isCardExpense = data.paymentMethod === 'CARD';
      
      let initialStatus: PaymentRequestStatusEnum = isDraft ? ('DRAFT' as PaymentRequestStatusEnum) : PaymentRequestStatus.SUBMITTED;
      let costCenterId: string | null = null;
      let budgetCheckResult: any = null;

      // Buscar centro de custo para todas as solicitações (incluindo despesas de cartão)
      // Para despesas de cartão, apenas buscar o costCenterId (sem validação orçamentária)
      // Para outras despesas, fazer validação orçamentária completa
      let costCenterMetadata: any = null;
      
      // Verificar se é pagamento já realizado
      const isAlreadyPaid = (data as any).isAlreadyPaid === true;
      const executedDate = (data as any).executedDate ? new Date((data as any).executedDate) : new Date();

      // Verificar se é o caso especial "Compras e gastos 2025"
      const isComprasGastos2025 = data.departmentId === 'COMPRAS_GASTOS_2025';
      
      // Verificar se é departamento INSUMOS (MSM ou JAPURÁ)
      // Normalizar para comparação case-insensitive e sem acentos
      const normalizeDepartmentName = (name: string | null) => {
        if (!name) return '';
        return name.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      };
      
      let isInsumosDepartment = false;
      let departmentName: string | null = null;
      if (data.departmentId && data.departmentId !== 'COMPRAS_GASTOS_2025') {
        const department = await (tx as any).department.findUnique({
          where: { id: data.departmentId },
          select: { name: true }
        });
        if (department) {
          departmentName = department.name;
          const normalizedName = normalizeDepartmentName(departmentName);
          isInsumosDepartment = normalizedName === 'INSUMOS MSM' || normalizedName === 'INSUMOS JAPURA';
        }
      }

      // Verificar se é departamento Fiscal Japurá ou Fiscal MSM (fornecedor e CNPJ são opcionais)
      const isFiscalJapura = departmentName ? normalizeDepartmentName(departmentName).includes('FISCAL') && normalizeDepartmentName(departmentName).includes('JAPURA') : false;
      const isFiscalMSM = departmentName ? normalizeDepartmentName(departmentName).includes('FISCAL') && normalizeDepartmentName(departmentName).includes('MSM') : false;
      
      // Verificar se é departamento DP Japurá ou DP MSM (fornecedor, CNPJ e número do documento são opcionais)
      const departmentNormalizedForDP = departmentName ? normalizeDepartmentName(departmentName) : '';
      const isDPJapuraGlobal = departmentNormalizedForDP.includes('DP') && departmentNormalizedForDP.includes('JAPURA');
      const isDPMSMGlobal = departmentNormalizedForDP.includes('DP') && departmentNormalizedForDP.includes('MSM');
      
      // Para SUPPLIER nos departamentos Fiscal Japurá/MSM ou DP Japurá/MSM, fornecedor, CNPJ e número do documento são opcionais
      // Verificar outros casos onde fornecedor e CNPJ são obrigatórios
      // Rascunhos não precisam de validação de fornecedor/CNPJ
      if (!isDraft && data.requestType === 'SUPPLIER' && !isFiscalJapura && !isFiscalMSM && !isDPJapuraGlobal && !isDPMSMGlobal) {
        // Verificar se é EMPRÉSTIMO COLABORADORES, LIQUIDO RESCISÕES no DP Japurá, RPA, ISS, ou IMPOSTOS FEDERAIS/FGTS nos departamentos DP permitidos
        const itemNormalized = data.item?.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') || '';
        const isEmprestimoColaboradores = itemNormalized.includes('EMPRESTIMO') && itemNormalized.includes('COLABORADORES');
        const isLiquidoRescisoes = itemNormalized.includes('LIQUIDO') && itemNormalized.includes('RESCISOES');
        const isRPA = itemNormalized.includes('RPA');
        const isPensao = itemNormalized.includes('PENSAO');
        const isPhysicalPersonItem = isRPA || isPensao;
        const isISSItem = (itemNormalized.includes('ISS') && itemNormalized.includes('PROPRIO')) || (itemNormalized.includes('ISS') && itemNormalized.includes('RETIDO'));
        const departmentNormalized = departmentName ? normalizeDepartmentName(departmentName) : '';
        const isDPJapura = departmentNormalized.includes('DP') && departmentNormalized.includes('JAPURA');
        const isDPMSM = departmentNormalized.includes('DP') && departmentNormalized.includes('MSM');
        const isCardPayment = data.paymentMethod === 'CARD';
        const isImpostosFederais = itemNormalized.includes('IMPOSTOS') && itemNormalized.includes('FEDERAIS');
        const isFGTS = itemNormalized.includes('FGTS');
        const isImpostosFederaisInAllowedDepts = isImpostosFederais && (isDPJapura || isDPMSM);
        const isFGTSInAllowedDepts = isFGTS && (isDPJapura || isDPMSM);
        const isAluguel = itemNormalized.includes('ALUGUEL');
        
        // Verificar se é pessoa física (physicalPersonName + cpf preenchidos como alternativa ao PJ)
        const hasPhysicalPersonData = data.physicalPersonName && typeof data.physicalPersonName === 'string' && data.physicalPersonName.trim() !== ''
          && data.cpf && typeof data.cpf === 'string' && data.cpf.trim() !== '';
        
        // Se não for nenhum dos casos especiais, fornecedor PJ (nome+CNPJ) ou PF (nome+CPF) são obrigatórios
        if (!isEmprestimoColaboradores && !(isLiquidoRescisoes && isDPJapura) && !isPhysicalPersonItem && !isISSItem && !isCardPayment && !isImpostosFederaisInAllowedDepts && !isFGTSInAllowedDepts && !isAluguel && !hasPhysicalPersonData) {
          if (!data.supplierName || (typeof data.supplierName === 'string' && !data.supplierName.trim())) {
            throw new Error('Fornecedor é obrigatório no JAPPAY.');
          }
          if (!data.supplierCnpj || (typeof data.supplierCnpj === 'string' && !data.supplierCnpj.trim())) {
            throw new Error('CNPJ é obrigatório no JAPPAY.');
          }
        }
      }
      
      // Validação adicional: Para IMPOSTOS FEDERAIS e FGTS, verificar se está nos departamentos permitidos (DP Japurá ou DP MSM)
      // Se não estiver, CNPJ e fornecedor são obrigatórios
      // NOTA: Para departamentos Fiscal Japurá/MSM e DP Japurá/MSM, fornecedor, CNPJ e número do documento são sempre opcionais
      if (!isDraft && data.item && !isFiscalJapura && !isFiscalMSM && !isDPJapuraGlobal && !isDPMSMGlobal) {
        const itemNormalized = data.item.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const isImpostosFederais = itemNormalized.includes('IMPOSTOS') && itemNormalized.includes('FEDERAIS');
        const isFGTS = itemNormalized.includes('FGTS');
        
        if ((isImpostosFederais || isFGTS) && departmentName) {
          const departmentNormalized = normalizeDepartmentName(departmentName);
          const isDPJapura = departmentNormalized.includes('DP') && departmentNormalized.includes('JAPURA');
          const isDPMSM = departmentNormalized.includes('DP') && departmentNormalized.includes('MSM');
          const isInAllowedDepts = isDPJapura || isDPMSM;
          
          // Se for IMPOSTOS FEDERAIS ou FGTS mas não estiver nos departamentos permitidos, CNPJ e fornecedor são obrigatórios (exceto se for PF)
          if (!isInAllowedDepts) {
            const hasPhysicalPerson = data.physicalPersonName && typeof data.physicalPersonName === 'string' && data.physicalPersonName.trim() !== ''
              && data.cpf && typeof data.cpf === 'string' && data.cpf.trim() !== '';
            if (!hasPhysicalPerson) {
              const itemName = isImpostosFederais ? 'IMPOSTOS FEDERAIS' : 'FGTS';
              if (!data.supplierName || (typeof data.supplierName === 'string' && !data.supplierName.trim())) {
                throw new Error(`Fornecedor é obrigatório para ${itemName} fora dos departamentos DP Japurá e DP MSM.`);
              }
              if (!data.supplierCnpj || (typeof data.supplierCnpj === 'string' && !data.supplierCnpj.trim())) {
                throw new Error(`CNPJ é obrigatório para ${itemName} fora dos departamentos DP Japurá e DP MSM.`);
              }
            }
          }
        }
      }
      
      // Validação do número do documento: obrigatório quando há fornecedor preenchido,
      // exceto para despesa não contabilizada, RPA, ISS, ALUGUEL, ou departamentos DP Japurá/MSM e Fiscal Japurá/MSM
      if (!isDraft && !isDPJapuraGlobal && !isDPMSMGlobal && !isFiscalJapura && !isFiscalMSM) {
        const itemNormalizedForDoc = data.item?.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') || '';
        const isRPAForDoc = itemNormalizedForDoc.includes('RPA');
        const isPensaoForDoc = itemNormalizedForDoc.includes('PENSAO');
        const isPhysicalPersonForDoc = isRPAForDoc || isPensaoForDoc;
        const isISSForDoc = (itemNormalizedForDoc.includes('ISS') && itemNormalizedForDoc.includes('PROPRIO')) || (itemNormalizedForDoc.includes('ISS') && itemNormalizedForDoc.includes('RETIDO'));
        const isAluguelForDoc = itemNormalizedForDoc.includes('ALUGUEL');
        const hasSupplierForDoc = data.supplierName && typeof data.supplierName === 'string' && data.supplierName.trim().length > 0;
        
        if (hasSupplierForDoc && (!data.documentNumber || (typeof data.documentNumber === 'string' && !data.documentNumber.trim())) && !data.isUnaccountedExpense && !isPhysicalPersonForDoc && !isISSForDoc && !isAluguelForDoc) {
          throw new Error('Número do documento é obrigatório quando há fornecedor.');
        }
      }

      // Se for solicitação em lote (isBatchRequest), validar que items foi fornecido
      // A validação do schema já garante que isBatchRequest requer items, mas validamos aqui também
      // para garantir consistência e calcular a soma dos itens
      // Rascunhos não precisam de validação de batch
      if (!isDraft && data.isBatchRequest) {
        if (!data.items || data.items.length === 0) {
          throw new Error('Para solicitações em lote, é necessário fornecer pelo menos um item na lista de itens.');
        }
        // Calcular soma dos itens e validar que é igual ao amount
        const totalItems = data.items.reduce((sum: number, item: any) => sum + Number(item.amount), 0);
        const totalAmount = Number((data as any).amount);
        const tolerance = 0.01;
        if (Math.abs(totalItems - totalAmount) > tolerance) {
          throw new Error(`A soma dos valores dos itens (${totalItems.toFixed(2)}) deve igualar o valor total (${totalAmount.toFixed(2)}).`);
        }
      }
      
      const isUnplannedExpense = (data as any).isUnplannedExpense === true;

      if (!isDraft && budgetRequired && data.costCenter && !isComprasGastos2025 && !isUnplannedExpense) {
        try {
          // Buscar centro de custo por código (incluindo metadata)
          const costCenter = await (tx as any).costCenter.findFirst({
            where: {
              code: data.costCenter,
              department: {
                isActive: true
              }
            },
            include: {
              balances: {
                where: {
                  budgetYear: new Date().getFullYear()
                },
                take: 1
              }
            },
            orderBy: {
              budgetYear: 'desc'
            }
          });

          if (costCenter) {
            costCenterId = costCenter.id;
            costCenterMetadata = costCenter.metadata;
            
            // Log para debug
            logger.info('🔍 Centro de custo encontrado:', {
              code: costCenter.code,
              id: costCenter.id,
              metadata: costCenterMetadata,
              skipCompliance: shouldSkipCompliance(costCenterMetadata),
            });
            
            const balance = costCenter.balances[0];

            if (!balance) {
              // Centro de custo existe mas não tem balance - bloquear criação
              throw new Error(
                `Centro de custo "${data.costCenter}" não possui orçamento configurado para o ano atual. ` +
                `Entre em contato com o financeiro para configurar o orçamento.`
              );
            }

            // Para despesas de cartão, apenas buscar o costCenterId (sem validação orçamentária)
            // Para outras despesas, fazer validação orçamentária completa
            if (!isCardExpense && balance) {
              const requestedAmount = (data as any).amount;
              const budgetTotal = Number(balance.budgetTotal);
              const budgetCommitted = Number(balance.budgetCommitted);
              
              // Calcular pendingBudget: soma de solicitações pendentes do mesmo centro de custo
              // que ainda não foram comprometidas
              // Nota: A solicitação atual ainda não existe, então não precisamos excluí-la
              // Incluir apenas solicitações em status SUBMITTED (ainda não validadas)
              // ou que têm status pendente mas não têm PaymentBudgetCheck aprovado
              const pendingRequests = await tx.paymentRequest.findMany({
                where: {
                  costCenterId: costCenterId,
                  OR: [
                    // Solicitações em SUBMITTED (ainda não validadas)
                    {
                      status: PaymentRequestStatus.SUBMITTED,
                      budgetRequired: true
                    },
                    // Solicitações em outros status pendentes mas sem budget check aprovado
                    {
                      status: {
                        in: [
                          PaymentRequestStatus.BUDGET_APPROVED,
                          PaymentRequestStatus.BUDGET_WARNING,
                          PaymentRequestStatus.COMPLIANCE_PENDING
                        ]
                      },
                      budgetRequired: true,
                      budgetChecks: {
                        none: {
                          status: {
                            in: [
                              PaymentBudgetStatus.APPROVED,
                              PaymentBudgetStatus.WARNING
                            ]
                          }
                        }
                      }
                    }
                  ]
                },
                select: {
                  grossAmount: true
                }
              });

              // Calcular pendingBudget (soma das solicitações pendentes)
              const pendingBudget = pendingRequests.reduce((sum, req) => {
                return sum + Number(req.grossAmount);
              }, 0);

              // Usar budgetEngine para validação consistente
              // IMPORTANTE: budgetAvailable já tem committed e spent descontados
              // Então usamos budgetTotal como availableBudget e passamos committed e spent separadamente
              const tolerance = costCenter.tolerancePercentage
                ? Number(costCenter.tolerancePercentage)
                : 0.85;

              const evaluation = evaluateBudgetScenario({
                availableBudget: budgetTotal, // Usar budgetTotal como base
                committedBudget: budgetCommitted,
                pendingBudget: pendingBudget,
                requestedAmount: requestedAmount,
                thresholdPercentage: tolerance
              });

              // Determinar status inicial baseado na avaliação
              if (evaluation.status === PaymentBudgetStatus.REJECTED) {
                // BLOQUEAR criação quando orçamento estoura
                // Apenas o financeiro pode aprovar através de aumento de orçamento ou aprovação manual
                const availableAfterCommitments = budgetTotal - budgetCommitted - pendingBudget;
                const deficit = requestedAmount - availableAfterCommitments;
                
                throw new Error(
                  `Orçamento insuficiente. O valor solicitado (R$ ${requestedAmount.toFixed(2)}) ` +
                  `excede o orçamento disponível em R$ ${Math.abs(deficit).toFixed(2)}. ` +
                  `Orçamento total: R$ ${budgetTotal.toFixed(2)}, ` +
                  `Comprometido: R$ ${budgetCommitted.toFixed(2)}, ` +
                  `Pendente: R$ ${pendingBudget.toFixed(2)}, ` +
                  `Disponível: R$ ${availableAfterCommitments.toFixed(2)}. ` +
                  `Entre em contato com o financeiro para aprovação ou aumento de orçamento.`
                );
              } else if (evaluation.status === PaymentBudgetStatus.WARNING) {
                initialStatus = PaymentRequestStatus.BUDGET_WARNING;
              } else {
                initialStatus = PaymentRequestStatus.BUDGET_APPROVED;
              }

              budgetCheckResult = {
                status: evaluation.status,
                thresholdExceeded: evaluation.thresholdExceeded,
                availableBudget: budgetTotal,
                committedBudget: budgetCommitted,
                pendingBudget: pendingBudget,
                requestedAmount: requestedAmount,
              };
            }
          } else {
            // Centro de custo não encontrado - bloquear criação
            throw new Error(
              `Centro de custo "${data.costCenter}" não encontrado ou inativo. ` +
              `É necessário um centro de custo válido com orçamento configurado para criar solicitações.`
            );
          }
        } catch (error) {
          // Relançar erros de validação de orçamento para bloquear criação
          if (error instanceof Error && (
            error.message.includes('Orçamento insuficiente') ||
            error.message.includes('Centro de custo') ||
            error.message.includes('orçamento configurado')
          )) {
            throw error; // Relançar o erro para bloquear a criação
          }
          
          logger.warn('⚠️ Erro ao validar orçamento automaticamente', {
            costCenter: data.costCenter,
            error: error instanceof Error ? error.message : 'Erro desconhecido'
          });
          // Continua com status SUBMITTED apenas se for erro técnico (não de validação de orçamento)
        }
      }
      
      // Para despesas não previstas, pular validação orçamentária e definir como aprovado
      if (isUnplannedExpense && !isDraft && budgetRequired && data.costCenter) {
        // Buscar costCenterId sem validar orçamento
        if (!costCenterId) {
          const costCenter = await (tx as any).costCenter.findFirst({
            where: {
              code: data.costCenter,
              department: { isActive: true }
            }
          });
          if (costCenter) {
            costCenterId = costCenter.id;
            costCenterMetadata = costCenter.metadata;
          }
        }
        initialStatus = PaymentRequestStatus.BUDGET_APPROVED;
        budgetCheckResult = {
          status: PaymentBudgetStatus.APPROVED,
          thresholdExceeded: false,
          availableBudget: 0,
          committedBudget: 0,
          pendingBudget: 0,
          requestedAmount: (data as any).amount,
          notes: 'Despesa não prevista - orçamento não validado',
        };
      }

      // Para "Compras e gastos 2025", pular validação orçamentária e definir como aprovado para seguir fluxo normal
      if (isComprasGastos2025 && budgetRequired) {
        initialStatus = PaymentRequestStatus.BUDGET_APPROVED;
        budgetCheckResult = {
          status: PaymentBudgetStatus.APPROVED,
          thresholdExceeded: false,
          availableBudget: 0,
          committedBudget: 0,
          pendingBudget: 0,
          requestedAmount: (data as any).amount,
        };
      }

      // Verificar se o centro de custo tem itemsAreSuppliers e mapear item → fornecedor
      let finalSupplierName = data.supplierName ?? null;
      let finalSupplierCnpj = normalizedCnpj;
      
      if (costCenterId && data.itemId && areItemsSuppliers(costCenterMetadata)) {
        // Para centros de custo onde itens são fornecedores (ex: Importação)
        // Buscar o item e usar o nome do item como nome do fornecedor
        const expenseItem = await (tx as any).expenseItem.findUnique({
          where: { id: data.itemId },
          select: { item: true }
        });
        
        if (expenseItem) {
          // O nome do item é o nome do fornecedor
          finalSupplierName = expenseItem.item;
          // CNPJ pode ser preenchido manualmente ou vir de outro campo
          // Por enquanto, mantém o CNPJ fornecido pelo usuário
        }
      }
      
      // Preparar campos adicionais
      const createData: any = {
          requester: {
            connect: {
              id: requesterId
            }
          },
          requestType: data.requestType,
          expenseType: (data.expenseType && typeof data.expenseType === 'string' && data.expenseType.trim() !== '') ? data.expenseType : null,
          costCenter: isComprasGastos2025 ? '' : (data.costCenter || ''),
          ...(costCenterId && !isComprasGastos2025 ? {
            costCenterRef: {
              connect: {
                id: costCenterId
              }
            }
          } : {}),
          supplierName: (finalSupplierName && typeof finalSupplierName === 'string' && finalSupplierName.trim() !== '') ? finalSupplierName : null,
          supplierCnpj: (finalSupplierCnpj && typeof finalSupplierCnpj === 'string' && finalSupplierCnpj.trim() !== '') ? finalSupplierCnpj : null,
          documentNumber: (data.documentNumber && typeof data.documentNumber === 'string' && data.documentNumber.trim() !== '') ? data.documentNumber : null,
          physicalPersonName: (data.physicalPersonName && typeof data.physicalPersonName === 'string' && data.physicalPersonName.trim() !== '') ? data.physicalPersonName : null,
          cpf: (data.cpf && typeof data.cpf === 'string' && data.cpf.trim() !== '') ? sanitizeCnpj(data.cpf) : null,
          grossAmount: new Prisma.Decimal(((data as any).amount || 0).toFixed(2)),
          netAmount: null, // Removido: não usamos mais valor líquido
          dueDate: data.dueDate || (isDraft ? new Date() : (data.paymentMethod === 'CARD' ? new Date() : new Date())), // Para rascunho sem dueDate, usar data atual
          description: (data.description && typeof data.description === 'string' && data.description.trim() !== '') ? data.description : null,
          budgetRequired: budgetRequired, // Sempre requer validação orçamentária
        status: initialStatus,
        // Novos campos
        // Não conectar department se for o caso especial "Compras e gastos 2025"
        ...(data.departmentId && !isComprasGastos2025 ? {
          department: {
            connect: { id: data.departmentId }
          }
        } : {}),
        item: isInsumosDepartment ? null : (data.item && typeof data.item === 'string' && data.item.trim() !== '' ? data.item : null), // Para INSUMOS, item fica null (usa items)
        ...(isInsumosDepartment ? {} : (data.itemId ? {
          expenseItem: {
            connect: { id: data.itemId }
          }
        } : {})),
        itemCode: isInsumosDepartment ? null : (data.itemCode && typeof data.itemCode === 'string' && data.itemCode.trim() !== '' ? data.itemCode : null),
        itemCategory: isInsumosDepartment ? null : (data.itemCategory && typeof data.itemCategory === 'string' && data.itemCategory.trim() !== '' ? data.itemCategory : null),
        itemCompany: (data.itemCompany && typeof data.itemCompany === 'string' && data.itemCompany.trim() !== '') ? data.itemCompany : null, // Empresa é para toda a solicitação
        ...(data.expenseUnitId ? {
          expenseUnit: {
            connect: { id: data.expenseUnitId }
          }
        } : {}),
        paymentMethod: data.paymentMethod ?? null,
        isUnaccountedExpense: data.isUnaccountedExpense ?? false,
        isUnplannedExpense: isUnplannedExpense,
        unplannedJustification: isUnplannedExpense ? ((data as any).unplannedJustification || null) : null,
        isBatchRequest: isInsumosDepartment || (data.isBatchRequest ?? false),
        isAlreadyPaid: isAlreadyPaid,
        invoiceLaunched: (data as any).invoiceLaunched ?? false,
        // Campos bancários (só incluir se tiverem valores para evitar erros se migration não foi executada)
        ...(data.bankName ? { bankName: data.bankName } : {}),
        ...(data.agency ? { agency: data.agency } : {}),
        ...(data.account ? { account: data.account } : {}),
        ...(data.pixKey ? { pixKey: data.pixKey } : {}),
        ...(data.beneficiaryName ? { beneficiaryName: data.beneficiaryName } : {}),
        ...(data.cardLastDigits ? { cardLastDigits: data.cardLastDigits } : {}),
        // Campos específicos para despesas de cartão
        // Calcular automaticamente cardInvoiceDueDate baseado no mês da dueDate
        // Data de vencimento = último dia do mês seguinte à transação
        ...(data.paymentMethod === 'CARD' && data.dueDate ? (() => {
          const transactionDate = new Date(data.dueDate);
          // Último dia do mês seguinte: mês + 2, dia 0
          const invoiceDueDate = new Date(transactionDate.getFullYear(), transactionDate.getMonth() + 2, 0);
          invoiceDueDate.setHours(23, 59, 59, 999);
          return { cardInvoiceDueDate: invoiceDueDate };
        })() : {}),
      };

      const created = await tx.paymentRequest.create({
        data: createData,
        include: PAYMENT_REQUEST_INCLUDE
      });

      await linkAttachments(data.attachmentIds, created.id, tx);

      // === RASCUNHO: retornar imediatamente sem processar orçamento/compliance ===
      if (isDraft) {
        // Criar parcelas se fornecidas (para manter progresso)
        if (data.installments && data.installments.length > 0) {
          await tx.paymentInstallment.createMany({
            data: data.installments.map((inst: any) => ({
              paymentRequestId: created.id,
              installmentNumber: inst.installmentNumber,
              amount: new Prisma.Decimal(inst.amount.toFixed(2)),
              dueDate: inst.dueDate,
              isDownPayment: inst.isDownPayment ?? false,
            })),
          });
        }

        logger.info('Rascunho salvo com sucesso', {
          paymentRequestId: created.id,
          requesterId,
        });

        return created;
      }

      // Criar itens em lote se for solicitação em lote
      if (isInsumosDepartment && data.items && data.items.length > 0) {
        await (tx as any).paymentRequestItem.createMany({
          data: data.items.map((item: any) => ({
            paymentRequestId: created.id,
            item: item.item,
            itemId: item.itemId || null,
            itemCode: item.itemCode || null,
            itemCategory: item.itemCategory || null,
            amount: new Prisma.Decimal(Number(item.amount).toFixed(2)),
          })),
        });

        logger.info('Itens em lote criados', {
          paymentRequestId: created.id,
          itemsCount: data.items.length,
        });
      }

      // Criar parcelas se fornecidas
      if (data.installments && data.installments.length > 0) {
        await tx.paymentInstallment.createMany({
          data: data.installments.map((inst: any) => ({
            paymentRequestId: created.id,
            installmentNumber: inst.installmentNumber,
            amount: new Prisma.Decimal(inst.amount.toFixed(2)),
            dueDate: inst.dueDate,
            isDownPayment: inst.isDownPayment ?? false,
          })),
        });

        logger.info('Parcelas criadas', {
          paymentRequestId: created.id,
          installmentsCount: data.installments.length,
        });
      }

      // Registrar validação orçamentária automática se foi feita
      if (budgetCheckResult && costCenterId) {
        await tx.paymentBudgetCheck.create({
          data: {
            requestId: created.id,
            status: budgetCheckResult.status,
            availableBudget: new Prisma.Decimal(budgetCheckResult.availableBudget.toFixed(2)),
            committedBudget: new Prisma.Decimal(budgetCheckResult.committedBudget.toFixed(2)),
            pendingBudget: new Prisma.Decimal(budgetCheckResult.pendingBudget.toFixed(2)),
            requestedAmount: new Prisma.Decimal(budgetCheckResult.requestedAmount.toFixed(2)),
            thresholdExceeded: budgetCheckResult.thresholdExceeded,
            notes: 'Validação orçamentária automática realizada na criação da solicitação.',
            checkedBy: requesterId
          }
        });

        // Atualizar saldo comprometido do centro de custo
        // Para despesas de cartão, também comprometer na criação (mas não validar orçamento)
        if (budgetCheckResult.status !== $Enums.PaymentBudgetStatus.REJECTED) {
          const balance = await (tx as any).costCenterBalance.findUnique({
            where: {
              costCenterId_budgetYear: {
                costCenterId,
                budgetYear: new Date().getFullYear()
              }
            }
          });

          if (balance) {
            const newCommitted = Number(balance.budgetCommitted) + (data as any).amount;
            const newAvailable = Number(balance.budgetTotal) - newCommitted - Number(balance.budgetSpent);

            await (tx as any).costCenterBalance.update({
              where: {
                costCenterId_budgetYear: {
                  costCenterId,
                  budgetYear: new Date().getFullYear()
                }
              },
              data: {
                budgetCommitted: new Prisma.Decimal(newCommitted.toFixed(2)),
                budgetAvailable: new Prisma.Decimal(newAvailable.toFixed(2)),
                updatedAt: new Date()
              }
            });

            // Registrar transação de orçamento
            await (tx as any).budgetTransaction.create({
              data: {
                costCenterId,
                requestId: created.id,
                transactionType: 'created',
                amount: new Prisma.Decimal((data as any).amount.toFixed(2)),
                description: `Solicitação criada: ${data.expenseType}`,
              }
            });
          }
        }
      }
      
      // Para despesas de cartão, comprometer orçamento na criação (sem validação orçamentária)
      if (isCardExpense && costCenterId) {
        const balance = await (tx as any).costCenterBalance.findUnique({
          where: {
            costCenterId_budgetYear: {
              costCenterId,
              budgetYear: new Date().getFullYear()
            }
          }
        });

        if (balance) {
          const newCommitted = Number(balance.budgetCommitted) + (data as any).amount;
          const newAvailable = Number(balance.budgetTotal) - newCommitted - Number(balance.budgetSpent);

          await (tx as any).costCenterBalance.update({
            where: {
              costCenterId_budgetYear: {
                costCenterId,
                budgetYear: new Date().getFullYear()
              }
            },
            data: {
              budgetCommitted: new Prisma.Decimal(newCommitted.toFixed(2)),
              budgetAvailable: new Prisma.Decimal(newAvailable.toFixed(2)),
              updatedAt: new Date()
            }
          });

          // Registrar transação de orçamento
          await (tx as any).budgetTransaction.create({
            data: {
              costCenterId,
              requestId: created.id,
              transactionType: 'created',
              amount: new Prisma.Decimal((data as any).amount.toFixed(2)),
              description: `Despesa de cartão criada: ${data.expenseType || data.item || 'Solicitação'}`,
            }
          });
        }
      }

      // ===== LÓGICA ESPECIAL PARA PAGAMENTOS JÁ REALIZADOS =====
      if (isAlreadyPaid) {
        // Buscar centro de custo apenas para obter costCenterId (sem validação orçamentária)
        if (!costCenterId && data.costCenter && !isComprasGastos2025) {
          const costCenter = await (tx as any).costCenter.findFirst({
            where: {
              code: data.costCenter,
              department: {
                isActive: true
              }
            },
            select: { id: true }
          });
          if (costCenter) {
            costCenterId = costCenter.id;
          }
        }

        // Para parcelamentos, marcar apenas parcelas já vencidas como pagas
        // Para pagamentos sem parcela, marcar tudo como pago
        const hasInstallments = data.installments && data.installments.length > 0;
        let allInstallmentsPaid = true;

        if (hasInstallments) {
          const installments = await tx.paymentInstallment.findMany({
            where: { paymentRequestId: created.id },
            orderBy: { installmentNumber: 'asc' }
          });

          let paidCount = 0;
          for (const installment of installments) {
            if (installment.dueDate <= executedDate) {
              await tx.paymentInstallment.update({
                where: { id: installment.id },
                data: {
                  paidAt: executedDate,
                  paidAmount: installment.amount
                }
              });

              await tx.paymentSchedule.create({
                data: {
                  requestId: created.id,
                  installmentId: installment.id,
                  paymentMethod: data.paymentMethod || 'PIX',
                  scheduledDate: executedDate,
                  executedDate: executedDate,
                  status: PaymentScheduleStatus.PAID,
                  notes: `Parcela ${installment.installmentNumber} - Pagamento já realizado.`,
                  responsibleId: requesterId
                }
              });
              paidCount++;
            }
          }

          allInstallmentsPaid = paidCount === installments.length;

          logger.info('Parcelas marcadas como pagas (isAlreadyPaid)', {
            paymentRequestId: created.id,
            totalInstallments: installments.length,
            paidInstallments: paidCount,
          });
        } else {
          await tx.paymentSchedule.create({
            data: {
              requestId: created.id,
              paymentMethod: data.paymentMethod || 'PIX',
              scheduledDate: executedDate,
              executedDate: executedDate,
              status: PaymentScheduleStatus.PAID,
              notes: 'Pagamento já realizado - lançado diretamente no sistema.',
              responsibleId: requesterId
            }
          });
        }

        const finalPaidStatus = allInstallmentsPaid
          ? PaymentRequestStatus.PAID
          : PaymentRequestStatus.AWAITING_SCHEDULING;

        await tx.paymentRequest.update({
          where: { id: created.id },
          data: {
            status: finalPaidStatus,
            lastPaidAt: executedDate
          } as Prisma.PaymentRequestUpdateInput
        });
        created.status = finalPaidStatus;

        // Atualizar saldo do centro de custo: mover de comprometido para gasto (ou criar comprometido e já mover)
        if (costCenterId && budgetRequired) {
          let balance = await (tx as any).costCenterBalance.findUnique({
            where: {
              costCenterId_budgetYear: {
                costCenterId,
                budgetYear: new Date().getFullYear()
              }
            }
          });

          // Se não existir balance, criar
          if (!balance) {
            const costCenter = await (tx as any).costCenter.findUnique({
              where: { id: costCenterId },
              select: { budgetTotal: true }
            });
            const budgetTotal = costCenter?.budgetTotal ? Number(costCenter.budgetTotal) : 0;

            balance = await (tx as any).costCenterBalance.create({
              data: {
                costCenterId,
                budgetYear: new Date().getFullYear(),
                budgetTotal: new Prisma.Decimal(budgetTotal.toFixed(2)),
                budgetCommitted: new Prisma.Decimal('0.00'),
                budgetSpent: new Prisma.Decimal('0.00'),
                budgetAvailable: new Prisma.Decimal(budgetTotal.toFixed(2))
              }
            });
          }

          const currentCommitted = Number(balance.budgetCommitted);
          const currentSpent = Number(balance.budgetSpent);
          const amount = Number((data as any).amount);

          // Mover de comprometido para gasto (ou criar comprometido e já mover)
          const newCommitted = Math.max(0, currentCommitted - amount);
          const newSpent = currentSpent + amount;
          const newAvailable = Number(balance.budgetTotal) - newCommitted - newSpent;

          await (tx as any).costCenterBalance.update({
            where: {
              costCenterId_budgetYear: {
                costCenterId,
                budgetYear: new Date().getFullYear()
              }
            },
            data: {
              budgetCommitted: new Prisma.Decimal(newCommitted.toFixed(2)),
              budgetSpent: new Prisma.Decimal(newSpent.toFixed(2)),
              budgetAvailable: new Prisma.Decimal(newAvailable.toFixed(2)),
              updatedAt: new Date()
            }
          });

          // Registrar transação de orçamento
          await (tx as any).budgetTransaction.create({
            data: {
              costCenterId,
              requestId: created.id,
              transactionType: 'approved',
              amount: new Prisma.Decimal(amount.toFixed(2)),
              description: `Pagamento já realizado lançado: ${data.expenseType || data.item || 'Solicitação'}`,
            }
          });
        }

        // Criar histórico de status
        await tx.paymentStatusHistory.create({
          data: {
            requestId: created.id,
            fromStatus: null,
            toStatus: finalPaidStatus,
            changedBy: requesterId,
            notes: allInstallmentsPaid
              ? 'Pagamento já realizado - lançado diretamente no sistema sem passar pelo fluxo de aprovação.'
              : 'Pagamento parcial já realizado - parcelas vencidas marcadas como pagas, parcelas futuras aguardando agendamento.'
          }
        });

        logger.info(`✅ Pagamento já realizado criado (${allInstallmentsPaid ? 'totalmente pago' : 'parcialmente pago'})`, {
          id: created.id,
          requesterId,
          status: finalPaidStatus,
          executedDate: executedDate.toISOString()
        });

        // Buscar novamente para garantir que todas as relações estejam atualizadas
        const finalRequest = await tx.paymentRequest.findUnique({
          where: { id: created.id },
          include: PAYMENT_REQUEST_INCLUDE
        });

        return mapPaymentRequest(finalRequest);
      }
      // ===== FIM DA LÓGICA ESPECIAL PARA PAGAMENTOS JÁ REALIZADOS =====

      // Se aprovado orçamentariamente, verificar se deve pular compliance
      // Nota: Solicitações com orçamento insuficiente são bloqueadas antes da criação
      // Para despesas de cartão, status inicial é SUBMITTED (não precisa de aprovação orçamentária)
      let finalStatus: PaymentRequestStatusEnum = initialStatus;
      
      if (isCardExpense) {
        // Despesas de cartão começam como SUBMITTED e não precisam de aprovação
        finalStatus = PaymentRequestStatus.SUBMITTED;
        await tx.paymentRequest.update({
          where: { id: created.id },
          data: { status: PaymentRequestStatus.SUBMITTED }
        });
        created.status = PaymentRequestStatus.SUBMITTED;
      } else if (initialStatus === PaymentRequestStatus.BUDGET_APPROVED || initialStatus === PaymentRequestStatus.BUDGET_WARNING) {
        // Verificar se deve pular compliance baseado no metadata do centro de custo ou forma de pagamento
        const isEncontroDeContas = created.paymentMethod === ('ENCONTRO_DE_CONTAS' as any);
        if (shouldSkipCompliance(costCenterMetadata) || isEncontroDeContas) {
          // Para ENCONTRO_DE_CONTAS e centros de custo especiais, ir direto para AWAITING_SCHEDULING
          finalStatus = PaymentRequestStatus.AWAITING_SCHEDULING;
          await tx.paymentRequest.update({
            where: { id: created.id },
            data: { status: PaymentRequestStatus.AWAITING_SCHEDULING }
          });
          created.status = PaymentRequestStatus.AWAITING_SCHEDULING;
        } else {
          // Aprovado orçamentariamente - deve passar por Compliance
          finalStatus = PaymentRequestStatus.COMPLIANCE_PENDING;
          await tx.paymentRequest.update({
            where: { id: created.id },
            data: { status: PaymentRequestStatus.COMPLIANCE_PENDING }
          });
          // ✅ CORREÇÃO: Atualizar objeto em memória
          // O Prisma não atualiza objetos JavaScript automaticamente após update
          created.status = PaymentRequestStatus.COMPLIANCE_PENDING;
        }
      }

      await tx.paymentStatusHistory.create({
        data: {
          requestId: created.id,
          fromStatus: null,
          toStatus: finalStatus,
          changedBy: requesterId,
          notes: budgetCheckResult
            ? (shouldSkipCompliance(costCenterMetadata) || created.paymentMethod === ('ENCONTRO_DE_CONTAS' as any))
              ? `Solicitação criada com validação orçamentária automática: ${budgetCheckResult.status}. Compliance pulado${created.paymentMethod === ('ENCONTRO_DE_CONTAS' as any) ? ' (Encontro de Contas)' : ' (centro de custo especial)'}.`
              : `Solicitação criada com validação orçamentária automática: ${budgetCheckResult.status}. Aguardando aprovação de compliance.`
            : 'Solicitação criada pelo usuário. Aguardando validação orçamentária.'
        }
      });

      logger.info('✅ Solicitação de pagamento criada', {
        id: created.id,
        requesterId,
        requestType: created.requestType,
        status: finalStatus,
        budgetValidated: !!budgetCheckResult
      });

      // Notificar gestores e CFO sobre alerta de orçamento quando status é BUDGET_WARNING
      if (initialStatus === PaymentRequestStatus.BUDGET_WARNING && budgetCheckResult) {
        try {
          const budgetAlertRecipients = await NotificationService.getBudgetAlertRecipients(
            data.departmentId || null,
            'jappay'
          );
          
          const requester = await tx.user.findUnique({
            where: { id: requesterId },
            select: { name: true },
          });

          const utilizationPercent = budgetCheckResult.thresholdExceeded 
            ? ((budgetCheckResult.committedBudget + budgetCheckResult.pendingBudget + budgetCheckResult.requestedAmount) / budgetCheckResult.availableBudget * 100).toFixed(1)
            : 'N/A';

          if (budgetAlertRecipients.length > 0) {
            await NotificationService.createBulkNotifications(
              budgetAlertRecipients,
              '⚠️ Alerta de Orçamento: Solicitação próxima do limite',
              `Solicitação #${created.id.substring(0, 8)} de ${requester?.name || 'Usuário'} está próxima do limite do orçamento. Centro de custo: ${data.costCenter}. Valor: R$ ${Number(created.grossAmount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}. Utilização: ${utilizationPercent}%`,
              'warning',
              {
                resourceType: 'payment_request',
                resourceId: created.id,
                actionUrl: `/jappay/requests`,
                costCenter: data.costCenter,
                utilizationPercent,
              }
            );
          }
        } catch (error: any) {
          // Não falhar a criação da solicitação se a notificação falhar
          logger.error('Erro ao criar notificação de alerta de orçamento:', {
            error: error?.message,
            requestId: created.id,
          });
        }
      }

      // Notificar usuários de compliance quando status é COMPLIANCE_PENDING
      if (finalStatus === PaymentRequestStatus.COMPLIANCE_PENDING) {
        try {
          const complianceUserIds = await NotificationService.getComplianceUsers('jappay');
          const requester = await tx.user.findUnique({
            where: { id: requesterId },
            select: { name: true },
          });
          
          if (complianceUserIds.length > 0) {
            await NotificationService.createBulkNotifications(
              complianceUserIds,
              'Nova solicitação aguardando Compliance',
              `Solicitação #${created.id.substring(0, 8)} de ${requester?.name || 'Usuário'} aguarda análise de compliance. Valor: R$ ${Number(created.grossAmount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
              'action',
              {
                resourceType: 'payment_request',
                resourceId: created.id,
                actionUrl: `/jappay/compliance`,
              }
            );
          }
        } catch (error: any) {
          // Não falhar a criação da solicitação se a notificação falhar
          logger.error('Erro ao criar notificação de compliance:', {
            error: error?.message,
            requestId: created.id,
          });
        }
      }

      // Buscar novamente para garantir que todas as relações estejam atualizadas
      // (parcelas, status, etc.) - especialmente importante quando parcelas foram criadas
      const finalRequest = await tx.paymentRequest.findUnique({
        where: { id: created.id },
        include: PAYMENT_REQUEST_INCLUDE
      });
      
      return mapPaymentRequest(finalRequest);
    }, {
      maxWait: 10000, // 10 segundos para iniciar a transação
      timeout: 15000, // 15 segundos para completar a transação (aumentado de 5s padrão)
    });
  }

  /**
   * Submeter um rascunho (DRAFT -> SUBMITTED) - executa validação orçamentária completa
   */
  static async submitDraft(id: string, userId: string) {
    return prisma.$transaction(async (tx) => {
      const request = await tx.paymentRequest.findUnique({
        where: { id },
        include: PAYMENT_REQUEST_INCLUDE,
      });

      if (!request) {
        throw new Error('Solicitação não encontrada.');
      }

      if (request.status !== ('DRAFT' as any)) {
        throw new Error('Esta solicitação não é um rascunho.');
      }

      if (request.requesterId !== userId) {
        // Verificar se é admin
        const user = await tx.user.findUnique({ where: { id: userId }, select: { role: true } });
        if (user?.role !== 'admin') {
          throw new Error('Apenas o criador do rascunho ou um administrador pode submetê-lo.');
        }
      }

      // Validar dados mínimos antes de submeter
      const amount = Number(request.grossAmount);
      if (!amount || amount <= 0) {
        throw new Error('O rascunho precisa ter um valor maior que zero para ser submetido.');
      }

      if (!request.departmentId) {
        throw new Error('O rascunho precisa ter um departamento para ser submetido.');
      }

      // Atualizar status para SUBMITTED
      const updated = await tx.paymentRequest.update({
        where: { id },
        data: { status: PaymentRequestStatus.SUBMITTED },
        include: PAYMENT_REQUEST_INCLUDE,
      });

      logger.info('Rascunho submetido com sucesso', {
        paymentRequestId: id,
        userId,
      });

      return updated;
    });
  }

  /**
   * Excluir um rascunho (somente DRAFT pode ser excluído)
   */
  static async deleteDraft(id: string, userId: string) {
    return prisma.$transaction(async (tx) => {
      const request = await tx.paymentRequest.findUnique({
        where: { id },
        select: { id: true, status: true, requesterId: true },
      });

      if (!request) {
        throw new Error('Solicitação não encontrada.');
      }

      if (request.status !== ('DRAFT' as any)) {
        throw new Error('Apenas rascunhos podem ser excluídos.');
      }

      if (request.requesterId !== userId) {
        const user = await tx.user.findUnique({ where: { id: userId }, select: { role: true } });
        if (user?.role !== 'admin') {
          throw new Error('Apenas o criador do rascunho ou um administrador pode excluí-lo.');
        }
      }

      // Deletar parcelas e desvincular anexos antes de deletar o registro
      await tx.paymentInstallment.deleteMany({ where: { paymentRequestId: id } });
      await (tx as any).paymentRequestItem.deleteMany({ where: { paymentRequestId: id } });
      // Desvincular arquivos (evitar cascade delete dos arquivos)
      await tx.file.updateMany({ where: { paymentRequestId: id }, data: { paymentRequestId: null } });
      await tx.paymentRequest.delete({ where: { id } });

      logger.info('Rascunho excluído com sucesso', {
        paymentRequestId: id,
        userId,
      });

      return { success: true };
    });
  }

  static async updatePaymentRequest(id: string, data: UpdatePaymentRequestInput, userId: string) {
    return prisma.$transaction(async (tx) => {
      // Verificar se o usuário é administrador
      const user = await tx.user.findUnique({
        where: { id: userId },
        select: { role: true }
      });
      const isAdmin = user?.role === 'admin';

      const existing = await tx.paymentRequest.findUnique({
        where: { id },
        include: {
          complianceReviews: {
            orderBy: { reviewedAt: 'desc' },
            take: 1
          },
          schedules: {
            where: {
              status: {
                in: [PaymentScheduleStatus.SCHEDULED, PaymentScheduleStatus.PAID]
              }
            },
            take: 1
          }
        }
      });

      if (!existing) {
        throw new Error('Solicitação não encontrada.');
      }

      // Rascunhos só podem ser editados pelo criador (ou admin)
      if (existing.status === ('DRAFT' as any) && existing.requesterId !== userId && !isAdmin) {
        throw new Error('Apenas o criador do rascunho pode editá-lo.');
      }

      // Validações de negócio: não permitir editar em certos status
      // EXCETO para invoiceLaunched que pode ser atualizado mesmo em PAID/CLOSED
      // EXCETO para administradores que podem editar mesmo em PAID/CLOSED (mas não CANCELED)
      const nonEditableStatuses: PaymentRequestStatusEnum[] = [
        PaymentRequestStatus.PAID,
        PaymentRequestStatus.CLOSED,
        PaymentRequestStatus.CANCELED
      ];

      // Verificar se é apenas atualização de invoiceLaunched
      const isOnlyInvoiceLaunchedUpdate = Object.keys(data).filter(key => key !== 'invoiceLaunched').length === 0 && 
        'invoiceLaunched' in data;

      // Permitir atualizar apenas invoiceLaunched quando status é PAID ou CLOSED
      // Administradores podem editar mesmo em PAID/CLOSED (mas não CANCELED)
      if (nonEditableStatuses.includes(existing.status as PaymentRequestStatusEnum) && !isOnlyInvoiceLaunchedUpdate) {
        // Administradores podem editar mesmo em PAID/CLOSED, mas não em CANCELED
        if (existing.status === PaymentRequestStatus.CANCELED || !isAdmin) {
          throw new Error(`Não é possível editar uma solicitação com status ${existing.status}.`);
        }
      }

      // Permitir edição em todas as etapas do fluxo apenas para administradores
      // Usuários normais têm restrições: não podem editar após compliance aprovado e schedule criado
      const lastCompliance = existing.complianceReviews?.[0];
      const hasActiveSchedule = existing.schedules && existing.schedules.length > 0;

      // Usuários normais não podem editar após compliance aprovado e schedule criado (exceto invoiceLaunched)
      if (!isAdmin && lastCompliance?.status === PaymentComplianceStatus.APPROVED && hasActiveSchedule && !isOnlyInvoiceLaunchedUpdate) {
        throw new Error('Não é possível editar uma solicitação após compliance aprovado e pagamento programado. Apenas administradores podem editar em todas as etapas.');
      }

      const normalizedCnpj = data.supplierCnpj ? sanitizeCnpj(data.supplierCnpj) : undefined;

    const updateData: Prisma.PaymentRequestUpdateInput = {};

    if (data.expenseType !== undefined) {
      updateData.expenseType = (data.expenseType && typeof data.expenseType === 'string' && data.expenseType.trim() !== '') ? data.expenseType : null;
    }
    // Se for "Compras e gastos 2025", não atualizar costCenter (deve ficar vazio)
    const isComprasGastos2025 = (data as any).departmentId === 'COMPRAS_GASTOS_2025' || existing.expenseType === 'Compras e gastos 2025';
    if (isComprasGastos2025) {
      // Sempre limpar costCenter para "Compras e gastos 2025"
      updateData.costCenter = '';
      updateData.costCenterRef = { disconnect: true };
    } else if (data.costCenter !== undefined) {
      updateData.costCenter = data.costCenter;
    }
    if (data.supplierName !== undefined) {
      updateData.supplierName = (data.supplierName && typeof data.supplierName === 'string' && data.supplierName.trim() !== '') ? data.supplierName : null;
    }
    if (normalizedCnpj !== undefined) {
      updateData.supplierCnpj = (normalizedCnpj && typeof normalizedCnpj === 'string' && normalizedCnpj.trim() !== '') ? normalizedCnpj : null;
    }
    if (data.documentNumber !== undefined) {
      updateData.documentNumber = (data.documentNumber && typeof data.documentNumber === 'string' && data.documentNumber.trim() !== '') ? data.documentNumber : null;
    }
    if ((data as any).physicalPersonName !== undefined) {
      (updateData as Record<string, unknown>)['physicalPersonName'] = ((data as any).physicalPersonName && typeof (data as any).physicalPersonName === 'string' && (data as any).physicalPersonName.trim() !== '') ? (data as any).physicalPersonName : null;
    }
    if ((data as any).cpf !== undefined) {
      const normalizedCpf = (data as any).cpf ? sanitizeCnpj((data as any).cpf) : undefined;
      (updateData as Record<string, unknown>)['cpf'] = (normalizedCpf && typeof normalizedCpf === 'string' && normalizedCpf.trim() !== '') ? normalizedCpf : null;
    }
      if ((data as any).amount !== undefined) {
        updateData.grossAmount = new Prisma.Decimal((data as any).amount.toFixed(2));
        updateData.netAmount = null; // Sempre null agora
    }
    if (data.dueDate !== undefined) updateData.dueDate = data.dueDate;
    if (data.description !== undefined) updateData.description = data.description ?? null;
    if (data.status !== undefined) updateData.status = data.status as any;
    // Sempre garantir que budgetRequired seja true
    updateData.budgetRequired = data.budgetRequired ?? true;
    
    // Novos campos adicionados
    if ((data as any).departmentId !== undefined) {
      const departmentId = (data as any).departmentId;
      // Se for "Compras e gastos 2025", não conectar department (é um caso especial)
      if (departmentId === 'COMPRAS_GASTOS_2025') {
        updateData.department = { disconnect: true };
      } else if (departmentId) {
        updateData.department = {
          connect: { id: departmentId }
        };
      } else {
        updateData.department = { disconnect: true };
      }
    }
    if ((data as any).item !== undefined) updateData.item = (data as any).item ?? null;
    if ((data as any).itemId !== undefined) {
      updateData.expenseItem = (data as any).itemId ? {
        connect: { id: (data as any).itemId }
      } : { disconnect: true };
    }
    if ((data as any).itemCode !== undefined) updateData.itemCode = (data as any).itemCode ?? null;
    if ((data as any).itemCategory !== undefined) updateData.itemCategory = (data as any).itemCategory ?? null;
    if ((data as any).itemCompany !== undefined) updateData.itemCompany = (data as any).itemCompany ?? null;
    if ((data as any).expenseUnitId !== undefined) {
      updateData.expenseUnit = (data as any).expenseUnitId ? {
        connect: { id: (data as any).expenseUnitId }
      } : { disconnect: true };
    }
    if ((data as any).paymentMethod !== undefined) updateData.paymentMethod = (data as any).paymentMethod ?? null;
    if ((data as any).isUnaccountedExpense !== undefined) updateData.isUnaccountedExpense = (data as any).isUnaccountedExpense ?? false;
    if ((data as any).isUnplannedExpense !== undefined) (updateData as any).isUnplannedExpense = (data as any).isUnplannedExpense ?? false;
    if ((data as any).unplannedJustification !== undefined) (updateData as any).unplannedJustification = (data as any).unplannedJustification || null;
    if (data.invoiceLaunched !== undefined) (updateData as any).invoiceLaunched = data.invoiceLaunched ?? false;
    
    // Campos bancários
    if ((data as any).bankName !== undefined) updateData.bankName = (data as any).bankName ?? null;
    if ((data as any).agency !== undefined) updateData.agency = (data as any).agency ?? null;
    if ((data as any).account !== undefined) updateData.account = (data as any).account ?? null;
    if ((data as any).pixKey !== undefined) updateData.pixKey = (data as any).pixKey ?? null;
    if ((data as any).beneficiaryName !== undefined) updateData.beneficiaryName = (data as any).beneficiaryName ?? null;

      // Verificar mudanças para histórico
      const amountChanged = (data as any).amount !== undefined && 
        Number((data as any).amount) !== Number(existing.grossAmount);
      const costCenterChanged = data.costCenter !== undefined && 
        data.costCenter !== existing.costCenter;
      const invoiceLaunchedChanged = data.invoiceLaunched !== undefined && 
        data.invoiceLaunched !== existing.invoiceLaunched;

      // Variável para armazenar o resultado da revalidação orçamentária (se houver)
      let budgetEvaluationResult: $Enums.PaymentBudgetStatus | null = null;

      // Verificar se a solicitação já foi paga (PAID ou CLOSED)
      // Para solicitações pagas, o valor está em budgetSpent, não em budgetCommitted
      const isPaidOrClosed = existing.status === PaymentRequestStatus.PAID || 
                             existing.status === PaymentRequestStatus.CLOSED;

      // Se o valor ou centro de custo mudou e há orçamento, precisa ajustar os saldos
      if ((amountChanged || costCenterChanged) && existing.budgetRequired) {
        const oldAmount = Number(existing.grossAmount);
        const newAmount = (data as any).amount ? Number((data as any).amount) : oldAmount;
        
        // Reverter saldo do centro de custo anterior se necessário
        if (existing.costCenterId) {
          const oldBalance = await (tx as any).costCenterBalance.findUnique({
            where: {
              costCenterId_budgetYear: {
                costCenterId: existing.costCenterId,
                budgetYear: new Date().getFullYear()
              }
            }
          });

          if (oldBalance) {
            const currentCommitted = Number(oldBalance.budgetCommitted);
            const currentSpent = Number(oldBalance.budgetSpent);
            const budgetTotal = Number(oldBalance.budgetTotal);

            if (isPaidOrClosed) {
              // Para solicitações PAID/CLOSED: ajustar budgetSpent
              const newSpent = Math.max(0, currentSpent - oldAmount);
              const newAvailable = budgetTotal - currentCommitted - newSpent;

              await (tx as any).costCenterBalance.update({
                where: {
                  costCenterId_budgetYear: {
                    costCenterId: existing.costCenterId,
                    budgetYear: new Date().getFullYear()
                  }
                },
                data: {
                  budgetSpent: new Prisma.Decimal(newSpent.toFixed(2)),
                  budgetAvailable: new Prisma.Decimal(newAvailable.toFixed(2)),
                  updatedAt: new Date()
                }
              });

              logger.info('💰 Saldo do CC antigo ajustado (solicitação paga)', {
                costCenterId: existing.costCenterId,
                oldAmount,
                oldSpent: currentSpent,
                newSpent
              });
            } else {
              // Para outras solicitações: ajustar budgetCommitted
              const newCommitted = Math.max(0, currentCommitted - oldAmount);
              const newAvailable = budgetTotal - newCommitted - currentSpent;

              await (tx as any).costCenterBalance.update({
                where: {
                  costCenterId_budgetYear: {
                    costCenterId: existing.costCenterId,
                    budgetYear: new Date().getFullYear()
                  }
                },
                data: {
                  budgetCommitted: new Prisma.Decimal(newCommitted.toFixed(2)),
                  budgetAvailable: new Prisma.Decimal(newAvailable.toFixed(2)),
                  updatedAt: new Date()
                }
              });
            }
          }
        }

        // Se mudou o centro de custo, buscar o novo
        let newCostCenterId = existing.costCenterId;
        if (costCenterChanged && data.costCenter) {
          const newCostCenter = await (tx as any).costCenter.findFirst({
            where: { code: data.costCenter }
          });
          if (newCostCenter) {
            newCostCenterId = newCostCenter.id;
            updateData.costCenterRef = { connect: { id: newCostCenter.id } };
          }
        }

        // Atualizar o novo centro de custo
        if (newCostCenterId) {
          const newCostCenter = await (tx as any).costCenter.findUnique({
            where: { id: newCostCenterId },
            include: {
              balances: {
                where: { budgetYear: new Date().getFullYear() },
                take: 1
              }
            }
          });

          if (newCostCenter && newCostCenter.balances?.[0]) {
            const balance = newCostCenter.balances[0];
            const requestedAmount = newAmount;
            const budgetTotal = Number(balance.budgetTotal);
            const budgetCommitted = Number(balance.budgetCommitted);
            const budgetSpent = Number(balance.budgetSpent);

            if (isPaidOrClosed) {
              // Para solicitações PAID/CLOSED: adicionar ao budgetSpent do novo CC
              // Não precisa de validação orçamentária pois já foi pago
              const newSpent = budgetSpent + requestedAmount;
              const newAvailable = budgetTotal - budgetCommitted - newSpent;

              await (tx as any).costCenterBalance.update({
                where: {
                  costCenterId_budgetYear: {
                    costCenterId: newCostCenterId,
                    budgetYear: new Date().getFullYear()
                  }
                },
                data: {
                  budgetSpent: new Prisma.Decimal(newSpent.toFixed(2)),
                  budgetAvailable: new Prisma.Decimal(newAvailable.toFixed(2)),
                  updatedAt: new Date()
                }
              });

              // Criar registro de transação orçamentária para rastreabilidade
              await (tx as any).budgetTransaction.create({
                data: {
                  costCenterId: newCostCenterId,
                  requestId: id,
                  transactionType: 'transfer',
                  amount: new Prisma.Decimal(requestedAmount.toFixed(2)),
                  description: `Transferência de centro de custo após edição (solicitação paga)`,
                }
              });

              logger.info('💰 Saldo do CC novo ajustado (solicitação paga)', {
                costCenterId: newCostCenterId,
                amount: requestedAmount,
                oldSpent: budgetSpent,
                newSpent
              });
            } else {
              // Para outras solicitações: validar orçamento e adicionar ao budgetCommitted
              // Calcular pendingBudget: soma de solicitações pendentes do mesmo centro de custo
              // excluindo a solicitação atual que está sendo editada
              const pendingRequests = await tx.paymentRequest.findMany({
                where: {
                  costCenterId: newCostCenterId,
                  id: { not: id }, // Excluir a solicitação atual
                  OR: [
                    // Solicitações em SUBMITTED (ainda não validadas)
                    {
                      status: PaymentRequestStatus.SUBMITTED,
                      budgetRequired: true
                    },
                    // Solicitações em outros status pendentes mas sem budget check aprovado
                    {
                      status: {
                        in: [
                          PaymentRequestStatus.BUDGET_APPROVED,
                          PaymentRequestStatus.BUDGET_WARNING,
                          PaymentRequestStatus.COMPLIANCE_PENDING
                        ]
                      },
                      budgetRequired: true,
                      budgetChecks: {
                        none: {
                          status: {
                            in: [
                              PaymentBudgetStatus.APPROVED,
                              PaymentBudgetStatus.WARNING
                            ]
                          }
                        }
                      }
                    }
                  ]
                },
                select: {
                  grossAmount: true
                }
              });

              const pendingBudget = pendingRequests.reduce((sum, req) => {
                return sum + Number(req.grossAmount);
              }, 0);

              // Buscar tolerance do centro de custo
              const costCenterTolerance = newCostCenter.tolerancePercentage
                ? Number(newCostCenter.tolerancePercentage)
                : 0.85;

              // Criar nova validação orçamentária usando budgetEngine
              // IMPORTANTE: usar budgetTotal como availableBudget (não budgetAvailable)
              const evaluation = evaluateBudgetScenario({
                availableBudget: budgetTotal,
                committedBudget: budgetCommitted,
                pendingBudget: pendingBudget,
                requestedAmount: requestedAmount,
                thresholdPercentage: costCenterTolerance
              });

              // Armazenar o resultado da avaliação para uso posterior na atualização de status
              budgetEvaluationResult = evaluation.status;

              await tx.paymentBudgetCheck.create({
                data: {
                  requestId: id,
                  status: evaluation.status,
                  availableBudget: new Prisma.Decimal(budgetTotal.toFixed(2)),
                  committedBudget: new Prisma.Decimal(budgetCommitted.toFixed(2)),
                  pendingBudget: new Prisma.Decimal(pendingBudget.toFixed(2)),
                  requestedAmount: new Prisma.Decimal(requestedAmount.toFixed(2)),
                  thresholdExceeded: evaluation.thresholdExceeded,
                  notes: 'Revalidação orçamentária após edição da solicitação.',
                  checkedBy: userId
                }
              });

              // Atualizar saldo comprometido
              if (evaluation.status !== PaymentBudgetStatus.REJECTED) {
                const newCommitted = budgetCommitted + requestedAmount;
                const newAvailable = budgetTotal - newCommitted - budgetSpent;

                await (tx as any).costCenterBalance.update({
                  where: {
                    costCenterId_budgetYear: {
                      costCenterId: newCostCenterId,
                      budgetYear: new Date().getFullYear()
                    }
                  },
                  data: {
                    budgetCommitted: new Prisma.Decimal(newCommitted.toFixed(2)),
                    budgetAvailable: new Prisma.Decimal(newAvailable.toFixed(2)),
                    updatedAt: new Date()
                  }
                });
              }
            }
          }
        }
      }

      // Linkar novos anexos se fornecidos
      if (data.attachmentIds) {
        await linkAttachments(data.attachmentIds, id, tx);
      }

      // Se a solicitação estava pendente ou rejeitada no compliance e está sendo editada,
      // manter/voltar para COMPLIANCE_PENDING para nova análise
      // Exceto se for apenas atualização de invoiceLaunched
      const wasInComplianceReview = existing.status === PaymentRequestStatus.COMPLIANCE_REJECTED || 
                                     existing.status === PaymentRequestStatus.COMPLIANCE_PENDING;
      
      if (wasInComplianceReview && !isOnlyInvoiceLaunchedUpdate) {
        // Se houve revalidação orçamentária e foi rejeitada, ir para BUDGET_REJECTED
        // Caso contrário, manter/voltar para COMPLIANCE_PENDING
        if (budgetEvaluationResult === PaymentBudgetStatus.REJECTED) {
          updateData.status = PaymentRequestStatus.BUDGET_REJECTED;
        } else {
          updateData.status = PaymentRequestStatus.COMPLIANCE_PENDING;
        }
      }

      const updated = await tx.paymentRequest.update({
      where: { id },
      data: updateData,
      include: PAYMENT_REQUEST_INCLUDE
    });
    
    // Notificar usuários de compliance se solicitação estava em revisão de compliance e foi editada
    // Inclui tanto COMPLIANCE_REJECTED quanto COMPLIANCE_PENDING
    if (wasInComplianceReview && 
        updated.status === PaymentRequestStatus.COMPLIANCE_PENDING &&
        !isOnlyInvoiceLaunchedUpdate) {
      try {
        const complianceUserIds = await NotificationService.getComplianceUsers('jappay');
        const requester = await tx.user.findUnique({
          where: { id: updated.requesterId },
          select: { name: true },
        });
        
        if (complianceUserIds.length > 0) {
          const wasRejected = existing.status === PaymentRequestStatus.COMPLIANCE_REJECTED;
          await NotificationService.createBulkNotifications(
            complianceUserIds,
            wasRejected ? 'Solicitação corrigida aguardando Compliance' : 'Solicitação editada aguardando nova análise',
            `Solicitação #${updated.id.substring(0, 8)} de ${requester?.name || 'Usuário'} foi ${wasRejected ? 'corrigida após reprovação' : 'editada'} e aguarda ${wasRejected ? 'nova' : ''} análise de compliance. Valor: R$ ${Number(updated.grossAmount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
            'action',
            {
              resourceType: 'payment_request',
              resourceId: updated.id,
              actionUrl: `/jappay/compliance`,
            }
          );
        }
      } catch (notificationError) {
        // Log do erro mas não falhar a transação
        logger.error('Erro ao notificar usuários de compliance após edição:', notificationError);
      }
    }

      // Registrar histórico de status se o status mudou
      const finalStatus = updateData.status || existing.status;
      const statusChanged = finalStatus !== existing.status;
      
      if (statusChanged) {
        // Mensagem mais específica quando volta para compliance ou orçamento após reprovação/pendência
        let notes = 'Solicitação atualizada pelo usuário.';
        if (existing.status === PaymentRequestStatus.COMPLIANCE_REJECTED) {
          if (finalStatus === PaymentRequestStatus.COMPLIANCE_PENDING) {
            notes = 'Solicitação editada após reprovação em compliance. Retornando para revisão.';
          } else if (finalStatus === PaymentRequestStatus.BUDGET_REJECTED) {
            notes = 'Solicitação editada após reprovação em compliance. Revalidação orçamentária resultou em rejeição.';
          }
        } else if (existing.status === PaymentRequestStatus.COMPLIANCE_PENDING) {
          if (finalStatus === PaymentRequestStatus.COMPLIANCE_PENDING) {
            notes = 'Solicitação editada enquanto aguardava análise de compliance. Aguardando nova revisão.';
          } else if (finalStatus === PaymentRequestStatus.BUDGET_REJECTED) {
            notes = 'Solicitação editada enquanto aguardava compliance. Revalidação orçamentária resultou em rejeição.';
          }
        }
        
        await tx.paymentStatusHistory.create({
          data: {
            requestId: id,
            fromStatus: existing.status,
            toStatus: finalStatus as PaymentRequestStatusEnum,
            changedBy: userId,
            notes
          }
        });
      } else if (amountChanged || costCenterChanged || invoiceLaunchedChanged || 
                 data.supplierName !== undefined || data.supplierCnpj !== undefined ||
                 data.documentNumber !== undefined || data.description !== undefined ||
                 (data as any).item !== undefined || (data as any).paymentMethod !== undefined ||
                 data.attachmentIds !== undefined) {
        // Registrar histórico mesmo sem mudança de status se valores importantes mudaram
        let notes = '';
        
        if (invoiceLaunchedChanged) {
          notes = `Nota Fiscal ${data.invoiceLaunched ? 'marcada como lançada' : 'desmarcada'} no sistema contábil.`;
        } else {
          const changes: string[] = [];
          if (amountChanged) changes.push('valor alterado');
          if (costCenterChanged) changes.push('centro de custo alterado');
          if (data.supplierName !== undefined) changes.push('fornecedor alterado');
          if (data.supplierCnpj !== undefined) changes.push('CNPJ alterado');
          if (data.documentNumber !== undefined) changes.push('número do documento alterado');
          if (data.description !== undefined) changes.push('descrição alterada');
          if ((data as any).item !== undefined) changes.push('item alterado');
          if ((data as any).paymentMethod !== undefined) changes.push('método de pagamento alterado');
          if (data.attachmentIds !== undefined) changes.push('anexos atualizados');
          
          notes = changes.length > 0 
            ? `Solicitação editada: ${changes.join(', ')}.`
            : 'Solicitação atualizada pelo usuário.';
        }
        
        await tx.paymentStatusHistory.create({
          data: {
            requestId: id,
            fromStatus: existing.status,
            toStatus: existing.status,
            changedBy: userId,
            notes
          }
        });
      }

      logger.info('ℹ️ Solicitação de pagamento atualizada', { id, userId });
    return mapPaymentRequest(updated);
    }, {
      timeout: 15000, // 15 seconds - increased from default 5s to handle complex operations
      maxWait: 10000 // 10 seconds max wait to acquire transaction
    });
  }

  static async recordBudgetEvaluation(requestId: string, input: BudgetEvaluationInput, userId: string) {
    return prisma.$transaction(async (tx) => {
      const request = await tx.paymentRequest.findUnique({
        where: { id: requestId }
      });

      if (!request) {
        throw new Error('Solicitação não encontrada.');
      }

      const evaluation = evaluateBudgetScenario({
        availableBudget: input.availableBudget,
        committedBudget: input.committedBudget,
        pendingBudget: input.pendingBudget,
        requestedAmount: input.requestedAmount,
        ...(input.thresholdPercentage !== undefined ? { thresholdPercentage: input.thresholdPercentage } : {})
      });

      const budgetRecord = await tx.paymentBudgetCheck.create({
        data: {
          requestId,
          status: evaluation.status,
          availableBudget: new Prisma.Decimal(input.availableBudget.toFixed(2)),
          committedBudget: new Prisma.Decimal(input.committedBudget.toFixed(2)),
          pendingBudget: new Prisma.Decimal(input.pendingBudget.toFixed(2)),
          requestedAmount: new Prisma.Decimal(input.requestedAmount.toFixed(2)),
          thresholdExceeded: evaluation.thresholdExceeded,
          notes: input.notes ?? null,
          checkedBy: userId
        }
      });

      let nextStatus = request.status;

      if (evaluation.status === PaymentBudgetStatus.REJECTED) {
        nextStatus = PaymentRequestStatus.BUDGET_REJECTED;
      } else {
        // Verificar se é ENCONTRO_DE_CONTAS para pular compliance
        const isEncontroDeContas = request.paymentMethod === ('ENCONTRO_DE_CONTAS' as any);
        if (isEncontroDeContas) {
          nextStatus = PaymentRequestStatus.AWAITING_SCHEDULING;
        } else {
          nextStatus = PaymentRequestStatus.COMPLIANCE_PENDING;
        }
      }

      const updatedRequest = await tx.paymentRequest.update({
        where: { id: requestId },
        data: {
          status: nextStatus
        },
        include: PAYMENT_REQUEST_INCLUDE
      });

      await tx.paymentStatusHistory.create({
        data: {
          requestId,
          fromStatus: request.status,
          toStatus: nextStatus,
          changedBy: userId,
          notes: input.notes ?? `Resultado da validação orçamentária: ${evaluation.status}`
        }
      });

      logger.info('📊 Validação orçamentária registrada', {
        requestId,
        status: evaluation.status,
        nextStatus
      });

      return {
        budget: {
          ...budgetRecord,
          availableBudget: Number(budgetRecord.availableBudget),
          committedBudget: Number(budgetRecord.committedBudget),
          pendingBudget: Number(budgetRecord.pendingBudget),
          requestedAmount: Number(budgetRecord.requestedAmount)
        },
        request: mapPaymentRequest(updatedRequest)
      };
    });
  }

  static async recordComplianceReview(requestId: string, input: ComplianceReviewInput, analystId: string) {
    return prisma.$transaction(async (tx) => {
      const request = await tx.paymentRequest.findUnique({
        where: { id: requestId }
      });

      if (!request) {
        throw new Error('Solicitação não encontrada.');
      }

      const review = await tx.paymentComplianceReview.create({
        data: {
          requestId,
          analystId: analystId ?? null,
          status: input.status,
          notes: input.notes ?? null,
          invoiceValid: input.invoiceValid ?? false,
          cnpjValid: input.cnpjValid ?? false,
          contractAttached: input.contractAttached ?? false,
          documentsComplete: input.documentsComplete ?? false,
          policyCompliant: input.policyCompliant ?? false,
          bankDataVerified: input.bankDataVerified ?? false,
          reviewedAt: new Date()
        }
      });

      let nextStatus: PaymentRequestStatusEnum;
      if (input.status === PaymentComplianceStatus.APPROVED) {
        // Verificar se já existe schedule criado (na criação da solicitação)
        const existingSchedule = await tx.paymentSchedule.findFirst({
          where: { requestId },
          orderBy: { createdAt: 'desc' }
        });

        if (existingSchedule && existingSchedule.status === PaymentScheduleStatus.PENDING) {
          // Se já existe schedule PENDING, ativá-lo para SCHEDULED
          await tx.paymentSchedule.update({
            where: { id: existingSchedule.id },
            data: {
              status: PaymentScheduleStatus.SCHEDULED,
              notes: existingSchedule.notes 
                ? `${existingSchedule.notes} Ativado após aprovação de compliance.`
                : 'Ativado após aprovação de compliance.'
            }
          });
          nextStatus = PaymentRequestStatus.SCHEDULED;
        } else if (existingSchedule && existingSchedule.status === PaymentScheduleStatus.SCHEDULED) {
          // Se já está SCHEDULED, manter como SCHEDULED
          nextStatus = PaymentRequestStatus.SCHEDULED;
        } else {
          // Se não existe schedule, aguardar programação
        nextStatus = PaymentRequestStatus.AWAITING_SCHEDULING;
        }
      } else if (input.status === PaymentComplianceStatus.REJECTED) {
        nextStatus = PaymentRequestStatus.COMPLIANCE_REJECTED;
      } else {
        nextStatus = PaymentRequestStatus.COMPLIANCE_PENDING;
      }

      const updatedRequest = await tx.paymentRequest.update({
        where: { id: requestId },
        data: {
          status: nextStatus,
          complianceNotes: input.notes ?? null
        },
        include: PAYMENT_REQUEST_INCLUDE
      });

      await tx.paymentStatusHistory.create({
        data: {
          requestId,
          fromStatus: request.status,
          toStatus: nextStatus,
          changedBy: analystId ?? null,
          notes: input.notes ?? `Resultado da análise de compliance: ${input.status}`
        }
      });

      // Notificar requester sobre o resultado do compliance
      try {
        if (input.status === PaymentComplianceStatus.APPROVED) {
          // Se status mudou para SCHEDULED (schedule já existia), notificar scheduling e accounts payable também
          if (nextStatus === PaymentRequestStatus.SCHEDULED) {
            try {
              const requester = await tx.user.findUnique({
                where: { id: request.requesterId },
                select: { name: true },
              });
              
              // Notificar usuários de scheduling
              const schedulingUserIds = await NotificationService.getSchedulingUsers('jappay');
              if (schedulingUserIds.length > 0) {
                await NotificationService.createBulkNotifications(
                  schedulingUserIds,
                  'Nova solicitação agendada para pagamento',
                  `Solicitação #${requestId.substring(0, 8)} de ${requester?.name || 'Usuário'} foi aprovada em compliance e agendada automaticamente. Valor: R$ ${Number(request.grossAmount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
                  'action',
                  {
                    resourceType: 'payment_request',
                    resourceId: requestId,
                    actionUrl: `/jappay/scheduling`,
                  }
                );
              }

              // Notificar usuários de accounts payable
              const accountsPayableUserIds = await NotificationService.getAccountsPayableUsers('jappay');
              if (accountsPayableUserIds.length > 0) {
                await NotificationService.createBulkNotifications(
                  accountsPayableUserIds,
                  'Nova solicitação aguardando pagamento',
                  `Solicitação #${requestId.substring(0, 8)} de ${requester?.name || 'Usuário'} foi aprovada em compliance e está aguardando pagamento. Valor: R$ ${Number(request.grossAmount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
                  'action',
                  {
                    resourceType: 'payment_request',
                    resourceId: requestId,
                    actionUrl: `/jappay/accounts-payable`,
                  }
                );
              }
            } catch (error: any) {
              logger.error('Erro ao criar notificação de scheduling (após compliance):', {
                error: error?.message,
                requestId,
              });
            }
          }

          await NotificationService.createNotification({
            userId: request.requesterId,
            title: nextStatus === PaymentRequestStatus.SCHEDULED 
              ? 'Solicitação aprovada e agendada'
              : 'Solicitação aprovada em Compliance',
            message: nextStatus === PaymentRequestStatus.SCHEDULED
              ? `Sua solicitação #${requestId.substring(0, 8)} foi aprovada em compliance e agendada automaticamente para pagamento.`
              : `Sua solicitação #${requestId.substring(0, 8)} foi aprovada em compliance e está aguardando programação.`,
            type: 'success',
            data: {
              resourceType: 'payment_request',
              resourceId: requestId,
              actionUrl: `/jappay/requests`,
            },
            skipSlack: true,
          });
        } else if (input.status === PaymentComplianceStatus.REJECTED) {
          await NotificationService.createNotification({
            userId: request.requesterId,
            title: 'Solicitação reprovada em Compliance',
            message: `Sua solicitação #${requestId.substring(0, 8)} foi reprovada em compliance.${input.notes ? ` Motivo: ${input.notes}` : ''}`,
            type: 'error',
            data: {
              resourceType: 'payment_request',
              resourceId: requestId,
              actionUrl: `/jappay/requests`,
            },
            skipSlack: true,
          });
        }
      } catch (error: any) {
        // Não falhar a revisão se a notificação falhar
        logger.error('Erro ao criar notificação de compliance:', {
          error: error?.message,
          requestId,
          status: input.status,
        });
      }

      logger.info('🛡️ Revisão de compliance registrada', {
        requestId,
        status: input.status,
        nextStatus
      });

      return {
        review,
        request: mapPaymentRequest(updatedRequest)
      };
    });
  }

  static async schedulePayment(requestId: string, input: SchedulePaymentInput, responsibleId: string) {
    const txResult = await prisma.$transaction(async (tx: any) => {
      const request = await tx.paymentRequest.findUnique({
        where: { id: requestId },
        include: {
          installments: {
            orderBy: { installmentNumber: 'asc' }
          },
          schedules: {
            where: { status: { in: ['SCHEDULED', 'PENDING'] } }
          }
        }
      });

      if (!request) {
        throw new Error('Solicitação não encontrada.');
      }

      // Verificar se já existem schedules ativos para evitar duplicação
      if (request.schedules && request.schedules.length > 0) {
        const activeScheduleCount = request.schedules.length;
        logger.warn('⚠️ Solicitação já possui schedules ativos, cancelando anteriores', {
          requestId,
          activeScheduleCount,
        });
        await tx.paymentSchedule.updateMany({
          where: {
            requestId,
            status: { in: ['SCHEDULED', 'PENDING'] }
          },
          data: { status: 'CANCELED' }
        });
      }

      // Se a solicitação tem parcelas, criar um schedule para cada parcela pendente
      if (request.installments && request.installments.length > 0) {
        const unpaidInstallments = request.installments.filter((i: any) => !(i as any).paidAt);
        
        if (unpaidInstallments.length === 0) {
          throw new Error('Todas as parcelas desta solicitação já foram pagas.');
        }

        // Se o input tem installments definidos, usar os dados fornecidos pelo usuário
        if (input.installments && input.installments.length > 0) {
          // Validar que todas as parcelas pendentes foram fornecidas
          const providedInstallmentIds = new Set(input.installments.map(i => i.installmentId));
          const missingInstallments = unpaidInstallments.filter((i: any) => !providedInstallmentIds.has(i.id));
          
          if (missingInstallments.length > 0) {
            throw new Error(`Faltam dados para ${missingInstallments.length} parcela(s) pendente(s).`);
          }

          // Criar schedules usando os dados fornecidos pelo usuário
          const schedules = await Promise.all(
            input.installments.map(async (instSchedule) => {
              const installment = unpaidInstallments.find((i: any) => i.id === instSchedule.installmentId);
              if (!installment) {
                throw new Error(`Parcela com ID ${instSchedule.installmentId} não encontrada ou já foi paga.`);
              }

              // Usar valor fornecido pelo usuário ou o valor original da parcela
              const scheduleAmount = instSchedule.amount ?? Number(installment.amount);
              
              // Atualizar o valor da parcela se foi fornecido um valor diferente
              if (instSchedule.amount && Math.abs(scheduleAmount - Number(installment.amount)) > 0.01) {
                await tx.paymentInstallment.update({
                  where: { id: installment.id },
                  data: {
                    amount: new Prisma.Decimal(scheduleAmount.toFixed(2))
                  }
                });
              }

              return tx.paymentSchedule.create({
                data: {
                  requestId,
                  installmentId: installment.id,
                  paymentMethod: input.paymentMethod as PaymentMethodEnum,
                  bankName: input.bankName ?? null,
                  agency: input.agency ?? null,
                  account: input.account ?? null,
                  pixKey: input.pixKey ?? null,
                  scheduledDate: instSchedule.scheduledDate, // Usar data fornecida pelo usuário
                  status: input.status ?? PaymentScheduleStatus.SCHEDULED,
                  responsibleId: responsibleId ?? null,
                  notes: input.notes 
                    ? `${input.notes} - Parcela ${installment.installmentNumber}${installment.isDownPayment ? ' (Entrada)' : ''}`
                    : `Parcela ${installment.installmentNumber}${installment.isDownPayment ? ' (Entrada)' : ''}`
                } as any,
                include: {
                  installment: true,
                  responsible: {
                    select: {
                      id: true,
                      name: true,
                      email: true
                    }
                  },
                  attachments: true
                }
              });
            })
          );

          await Promise.all(
            schedules.map((schedule: any) => 
              linkScheduleAttachments(input.attachmentIds, schedule.id, tx)
            )
          );

          let nextStatus = request.status;

          // Schedules recém-criados sempre começam como SCHEDULED, não PAID
          // Verificar apenas se algum foi cancelado
          if (schedules.some((s: any) => s.status === PaymentScheduleStatus.CANCELED)) {
            nextStatus = PaymentRequestStatus.CANCELED;
          } else {
            // Se há parcelas pendentes (já verificado na linha 1624), definir como SCHEDULED
            nextStatus = PaymentRequestStatus.SCHEDULED;
          }

          const updatedRequest = await tx.paymentRequest.update({
            where: { id: requestId },
            data: {
              status: nextStatus
            },
            include: PAYMENT_REQUEST_INCLUDE
          });

          await tx.paymentStatusHistory.create({
            data: {
              requestId,
              fromStatus: request.status,
              toStatus: nextStatus,
              changedBy: responsibleId ?? null,
              notes: input.notes ?? `Pagamento programado - ${unpaidInstallments.length} parcela(s) pendente(s).`
            }
          });

          logger.info('💳 Pagamentos programados para parcelas', {
            requestId,
            schedulesCount: schedules.length,
            status: nextStatus
          });

          return {
            schedule: schedules[0],
            schedules: schedules,
            request: mapPaymentRequest(updatedRequest),
            _notifMeta: { nextStatus, requesterId: request.requesterId, grossAmount: Number(request.grossAmount) }
          };
        } else {
          // Se não tem installments no input, criar schedules usando as datas de vencimento das parcelas
          const schedules = await Promise.all(
            unpaidInstallments.map((installment: any) => {
              return tx.paymentSchedule.create({
                data: {
                  requestId,
                  installmentId: installment.id,
                  paymentMethod: input.paymentMethod as PaymentMethodEnum,
                  bankName: input.bankName ?? null,
                  agency: input.agency ?? null,
                  account: input.account ?? null,
                  pixKey: input.pixKey ?? null,
                  scheduledDate: installment.dueDate, // Usar data de vencimento da parcela
                  status: input.status ?? PaymentScheduleStatus.SCHEDULED,
                  responsibleId: responsibleId ?? null,
                  notes: input.notes 
                    ? `${input.notes} - Parcela ${installment.installmentNumber}${installment.isDownPayment ? ' (Entrada)' : ''}`
                    : `Parcela ${installment.installmentNumber}${installment.isDownPayment ? ' (Entrada)' : ''}`
                } as any,
                include: {
                  installment: true,
                  responsible: {
                    select: {
                      id: true,
                      name: true,
                      email: true
                    }
                  },
                  attachments: true
                }
              });
            })
          );

          await Promise.all(
            schedules.map((schedule: any) => 
              linkScheduleAttachments(input.attachmentIds, schedule.id, tx)
            )
          );

          let nextStatus = request.status;

          // Schedules recém-criados sempre começam como SCHEDULED, não PAID
          // Verificar apenas se algum foi cancelado
          if (schedules.some((s: any) => s.status === PaymentScheduleStatus.CANCELED)) {
            nextStatus = PaymentRequestStatus.CANCELED;
          } else {
            // Se há parcelas pendentes (já verificado na linha 1624), definir como SCHEDULED
            nextStatus = PaymentRequestStatus.SCHEDULED;
          }

          const updatedRequest = await tx.paymentRequest.update({
            where: { id: requestId },
            data: {
              status: nextStatus
            },
            include: PAYMENT_REQUEST_INCLUDE
          });

          await tx.paymentStatusHistory.create({
            data: {
              requestId,
              fromStatus: request.status,
              toStatus: nextStatus,
              changedBy: responsibleId ?? null,
              notes: input.notes ?? `Pagamento programado - ${unpaidInstallments.length} parcela(s) pendente(s).`
            }
          });

          logger.info('💳 Pagamentos programados para parcelas', {
            requestId,
            schedulesCount: schedules.length,
            status: nextStatus
          });

          return {
            schedule: schedules[0],
            schedules: schedules,
            request: mapPaymentRequest(updatedRequest),
            _notifMeta: { nextStatus, requesterId: request.requesterId, grossAmount: Number(request.grossAmount) }
          };
        }
      } else {
        // Comportamento antigo: sem parcelas, criar schedule único
        const schedule = await tx.paymentSchedule.create({
          data: {
            requestId,
            paymentMethod: input.paymentMethod as PaymentMethodEnum,
            bankName: input.bankName ?? null,
            agency: input.agency ?? null,
            account: input.account ?? null,
            pixKey: input.pixKey ?? null,
            scheduledDate: input.scheduledDate ?? new Date(),
            status: input.status ?? PaymentScheduleStatus.SCHEDULED,
            responsibleId: responsibleId ?? null,
            notes: input.notes ?? null
          },
          include: {
            responsible: {
              select: {
                id: true,
                name: true,
                email: true
              }
            },
            attachments: true
          }
        });

        await linkScheduleAttachments(input.attachmentIds, schedule.id, tx);

        let nextStatus = request.status;

        if (schedule.status === PaymentScheduleStatus.PAID) {
          nextStatus = PaymentRequestStatus.PAID;
        } else if (schedule.status === PaymentScheduleStatus.CANCELED) {
          nextStatus = PaymentRequestStatus.CANCELED;
        } else {
          nextStatus = PaymentRequestStatus.SCHEDULED;
        }

        const updatedRequest = await tx.paymentRequest.update({
          where: { id: requestId },
          data: {
            status: nextStatus
          },
          include: PAYMENT_REQUEST_INCLUDE
        });

        await tx.paymentStatusHistory.create({
          data: {
            requestId,
            fromStatus: request.status,
            toStatus: nextStatus,
            changedBy: responsibleId ?? null,
            notes: input.notes ?? 'Pagamento programado.'
          }
        });

        logger.info('💳 Pagamento programado', {
          requestId,
          scheduleId: schedule.id,
          status: schedule.status
        });

        return {
          schedule,
          request: mapPaymentRequest(updatedRequest),
          _notifMeta: { nextStatus, requesterId: request.requesterId, grossAmount: Number(request.grossAmount) }
        };
      }
    }, {
      maxWait: 10000,
      timeout: 30000,
    });

    // Notificações disparadas FORA da transação (fire-and-forget)
    const notifMeta = (txResult as any)?._notifMeta;
    if (notifMeta?.nextStatus === PaymentRequestStatus.SCHEDULED) {
      (async () => {
        try {
          const requester = await prisma.user.findUnique({
            where: { id: notifMeta.requesterId },
            select: { name: true },
          });

          const schedulingUserIds = await NotificationService.getSchedulingUsers('jappay');
          if (schedulingUserIds.length > 0) {
            await NotificationService.createBulkNotifications(
              schedulingUserIds,
              'Nova solicitação agendada para pagamento',
              `Solicitação #${requestId.substring(0, 8)} de ${requester?.name || 'Usuário'} foi agendada para pagamento. Valor: R$ ${notifMeta.grossAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
              'action',
              { resourceType: 'payment_request', resourceId: requestId, actionUrl: `/jappay/scheduling` }
            );
          }

          const accountsPayableUserIds = await NotificationService.getAccountsPayableUsers('jappay');
          if (accountsPayableUserIds.length > 0) {
            await NotificationService.createBulkNotifications(
              accountsPayableUserIds,
              'Nova solicitação aguardando pagamento',
              `Solicitação #${requestId.substring(0, 8)} de ${requester?.name || 'Usuário'} está aguardando pagamento. Valor: R$ ${notifMeta.grossAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
              'action',
              { resourceType: 'payment_request', resourceId: requestId, actionUrl: `/jappay/accounts-payable` }
            );
          }

          await NotificationService.createNotification({
            userId: notifMeta.requesterId,
            title: 'Solicitação agendada para pagamento',
            message: `Sua solicitação #${requestId.substring(0, 8)} foi agendada para pagamento.`,
            type: 'success',
            data: { resourceType: 'payment_request', resourceId: requestId, actionUrl: `/jappay/requests` },
            skipSlack: true,
          });
        } catch (error: any) {
          logger.error('Erro ao criar notificações de scheduling (pós-transação):', {
            error: error?.message,
            requestId,
          });
        }
      })();
    }

    // Retornar resultado sem metadata interna
    const { _notifMeta, ...result } = txResult as any;
    return result;
  }

  static async executePayment(scheduleId: string, input: ExecutePaymentInput, userId: string) {
    // Buscar dados pesados fora da transação (incluindo saldos do centro de custo)
    const schedule = await prisma.paymentSchedule.findUnique({
      where: { id: scheduleId },
      include: {
        installment: true,
        request: {
          include: {
            ...PAYMENT_REQUEST_INCLUDE,
            costCenterRef: {
              include: {
                balances: {
                  where: {
                    budgetYear: new Date().getFullYear()
                  },
                  take: 1
                }
              }
            }
          }
        }
      }
    });

    if (!schedule) {
      throw new Error('Programação de pagamento não encontrada.');
    }

    const request = (schedule as any).request;

    if (!request) {
      throw new Error('Solicitação não encontrada para a programação informada.');
    }

    const costCenterId = (request as any).costCenterId as string | undefined;
    const costCenter = (request as any).costCenterRef as any;
    const balance =
      costCenter && costCenter.balances && costCenter.balances.length > 0
        ? costCenter.balances[0]
        : null;

    const { updatedSchedule, updatedRequest, nextStatus } = await prisma.$transaction(
      async (tx) => {
        // Determinar o valor pago baseado no tipo de pagamento
        let paidAmountValue: Prisma.Decimal | null = null;
        const targetStatus = input.status ?? PaymentScheduleStatus.PAID;
        if (targetStatus === PaymentScheduleStatus.PAID) {
          if (input.paidAmount !== undefined && input.paidAmount !== null) {
            paidAmountValue = new Prisma.Decimal(input.paidAmount.toFixed(2));
          } else {
            const scheduleInstallment = (schedule as any).installment;
            if (scheduleInstallment) {
              paidAmountValue = scheduleInstallment.amount;
            } else {
              paidAmountValue = request.grossAmount;
            }
          }
        }

        const updatedSchedule = await tx.paymentSchedule.update({
          where: { id: scheduleId },
          data: {
            executedDate: input.executedDate ?? new Date(),
            status: targetStatus,
            paidAmount: paidAmountValue,
            notes: input.notes ?? null
          },
          include: {
            installment: true,
            responsible: {
              select: {
                id: true,
                name: true,
                email: true
              }
            },
            attachments: true
          }
        });

        await linkScheduleAttachments(input.attachmentIds, scheduleId, tx);

        let nextStatus: PaymentRequestStatusEnum = request.status;

        if (updatedSchedule.status === PaymentScheduleStatus.PAID) {
          // Se o schedule está vinculado a uma parcela específica, marcar apenas ela como paga
          const scheduleInstallmentId = (updatedSchedule as any).installmentId;
          const scheduleInstallment = (updatedSchedule as any).installment;
          if (scheduleInstallmentId && scheduleInstallment) {
            const installment = scheduleInstallment;
            
            // Marcar parcela como paga (usar valor informado pelo usuário se disponível)
            const finalPaidAmount = paidAmountValue ?? installment.amount;
            await tx.paymentInstallment.update({
              where: { id: installment.id },
              data: {
                paidAt: input.executedDate ?? new Date(),
                paidAmount: finalPaidAmount
              } as any
            });

            // Atualizar saldo do centro de custo: mover apenas o valor da parcela de comprometido para gasto
            if (costCenterId && request.budgetRequired && balance) {
              const currentCommitted = Number(balance.budgetCommitted);
              const currentSpent = Number(balance.budgetSpent);
              const installmentAmount = Number(installment.amount);

              const newCommitted = Math.max(0, currentCommitted - installmentAmount);
              const newSpent = currentSpent + installmentAmount;
              const newAvailable = Number(balance.budgetTotal) - newCommitted - newSpent;

              await (tx as any).costCenterBalance.update({
                where: {
                  costCenterId_budgetYear: {
                    costCenterId: costCenterId,
                    budgetYear: new Date().getFullYear()
                  }
                },
                data: {
                  budgetCommitted: new Prisma.Decimal(newCommitted.toFixed(2)),
                  budgetSpent: new Prisma.Decimal(newSpent.toFixed(2)),
                  budgetAvailable: new Prisma.Decimal(newAvailable.toFixed(2)),
                  updatedAt: new Date()
                }
              });

              await (tx as any).budgetTransaction.create({
                data: {
                  costCenterId: costCenterId,
                  requestId: request.id,
                  transactionType: 'approved',
                  amount: new Prisma.Decimal(installmentAmount.toFixed(2)),
                  description: `Pagamento executado - Parcela ${installment.installmentNumber}${installment.isDownPayment ? ' (Entrada)' : ''}: ${request.expenseType || request.item || 'Solicitação'}`,
                }
              });

              logger.info('💰 Saldo do centro de custo atualizado após execução de parcela', {
                costCenterId: costCenterId,
                installmentNumber: installment.installmentNumber,
                installmentAmount,
                newCommitted,
                newSpent,
                newAvailable
              });
            }

            // Verificar se todas as parcelas foram pagas
            const unpaidInstallments = await tx.paymentInstallment.findMany({
              where: {
                paymentRequestId: request.id,
                paidAt: null
              } as any
            });

            if (unpaidInstallments.length === 0) {
              // Todas as parcelas foram pagas
              nextStatus = PaymentRequestStatus.PAID;
            } else {
              // Ainda há parcelas pendentes - manter como SCHEDULED
              nextStatus = PaymentRequestStatus.SCHEDULED;
            }
          } else {
            // Comportamento antigo: pagamento único (sem parcelas ou schedule sem parcela específica)
            // AVISO: Se a solicitação tem parcelas mas o schedule não está vinculado, isso pode ser um erro
            if (request.installments && request.installments.length > 0) {
              logger.warn('⚠️ Schedule sem installmentId para solicitação com parcelas', {
                requestId: request.id,
                scheduleId: updatedSchedule.id,
                installmentsCount: request.installments.length
              });
              
              // Mesmo sem installmentId, verificar se todas as parcelas foram pagas antes de atualizar status
              const unpaidInstallments = await tx.paymentInstallment.findMany({
                where: {
                  paymentRequestId: request.id,
                  paidAt: null
                } as any
              });

              if (unpaidInstallments.length === 0) {
                // Todas as parcelas foram pagas (mesmo sem schedule vinculado)
                nextStatus = PaymentRequestStatus.PAID;
              } else {
                // Ainda há parcelas pendentes - manter como SCHEDULED
                nextStatus = PaymentRequestStatus.SCHEDULED;
              }
            } else {
              // Solicitação sem parcelas: atualizar diretamente para PAID
              nextStatus = PaymentRequestStatus.PAID;
            }
            
            const amount = Number(request.grossAmount);

            // Atualizar saldo do centro de custo: mover de comprometido para gasto
            if (costCenterId && request.budgetRequired && balance) {
              const currentCommitted = Number(balance.budgetCommitted);
              const currentSpent = Number(balance.budgetSpent);

              const newCommitted = Math.max(0, currentCommitted - amount);
              const newSpent = currentSpent + amount;
              const newAvailable = Number(balance.budgetTotal) - newCommitted - newSpent;

              await (tx as any).costCenterBalance.update({
                where: {
                  costCenterId_budgetYear: {
                    costCenterId: costCenterId,
                    budgetYear: new Date().getFullYear()
                  }
                },
                data: {
                  budgetCommitted: new Prisma.Decimal(newCommitted.toFixed(2)),
                  budgetSpent: new Prisma.Decimal(newSpent.toFixed(2)),
                  budgetAvailable: new Prisma.Decimal(newAvailable.toFixed(2)),
                  updatedAt: new Date()
                }
              });

              await (tx as any).budgetTransaction.create({
                data: {
                  costCenterId: costCenterId,
                  requestId: request.id,
                  transactionType: 'approved',
                  amount: new Prisma.Decimal(amount.toFixed(2)),
                  description: `Pagamento executado: ${request.expenseType || request.item || 'Solicitação'}`,
                }
              });

              logger.info('💰 Saldo do centro de custo atualizado após execução', {
                costCenterId: costCenterId,
                amount,
                newCommitted,
                newSpent,
                newAvailable
              });
            }
          }
        } else if (updatedSchedule.status === PaymentScheduleStatus.CANCELED) {
          nextStatus = PaymentRequestStatus.CANCELED;
        }

        // Atualizar status e lastPaidAt quando pagamento foi executado
        const paymentDate = input.executedDate ?? new Date();
        const updatedRequest = await tx.paymentRequest.update({
          where: { id: request.id },
          data: {
            status: nextStatus,
            ...(updatedSchedule.status === PaymentScheduleStatus.PAID ? {
              lastPaidAt: (!request.lastPaidAt || paymentDate > request.lastPaidAt) ? paymentDate : request.lastPaidAt
            } : {})
          }
        });

        await tx.paymentStatusHistory.create({
          data: {
            requestId: request.id,
            fromStatus: request.status,
            toStatus: nextStatus,
            changedBy: userId,
            notes: input.notes ?? 'Pagamento executado.'
          }
        });

        return { updatedSchedule, updatedRequest, nextStatus };
      },
      {
        timeout: 15000
      }
    );

    logger.info('💰 Pagamento executado', {
      requestId: request.id,
      scheduleId,
      status: updatedSchedule.status
    });

    // Notificar quando pagamento é executado
    if (nextStatus === PaymentRequestStatus.PAID) {
      try {
        // Notificar requester
        await NotificationService.createNotification({
          userId: request.requesterId,
          title: 'Pagamento realizado',
          message: `Sua solicitação #${request.id.substring(0, 8)} foi paga com sucesso.`,
          type: 'success',
          data: {
            resourceType: 'payment_request',
            resourceId: request.id,
            actionUrl: `/jappay/requests`,
          },
          skipSlack: true,
        });

        // Notificar usuários de accounts paid
        const accountsPaidUserIds = await NotificationService.getAccountsPaidUsers('jappay');
        const requester = (request as any).requester;
        
        if (accountsPaidUserIds.length > 0) {
          await NotificationService.createBulkNotifications(
            accountsPaidUserIds,
            'Pagamento realizado',
            `Solicitação #${request.id.substring(0, 8)} de ${requester?.name || 'Usuário'} foi paga. Valor: R$ ${Number(request.grossAmount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
            'success',
            {
              resourceType: 'payment_request',
              resourceId: request.id,
              actionUrl: `/jappay/accounts-paid`,
            }
          );
        }
      } catch (error: any) {
        logger.error('Erro ao criar notificação de pagamento executado:', {
          error: error?.message,
          requestId: request.id,
        });
      }
    }

    const mappedRequest = mapPaymentRequest({
      ...(updatedRequest as any),
      requester: (request as any).requester,
      costCenterRef: (request as any).costCenterRef,
      expenseItem: (request as any).expenseItem,
      expenseUnit: (request as any).expenseUnit,
      installments: (request as any).installments,
      budgetChecks: (request as any).budgetChecks,
      complianceReviews: (request as any).complianceReviews,
      schedules: (request as any).schedules,
      attachments: (request as any).attachments,
      statusHistory: (request as any).statusHistory,
      status: nextStatus,
    } as any);

    return {
      schedule: updatedSchedule,
      request: mappedRequest
    };
  }

  static async updatePayment(scheduleId: string, input: { executedDate?: Date; paidAmount?: number; notes?: string; paymentMethod?: string }, _userId: string, isAdmin: boolean = false) {
    const schedule = await prisma.paymentSchedule.findUnique({
      where: { id: scheduleId },
      include: {
        request: {
          include: {
            requester: true,
            costCenterRef: true,
            expenseItem: true,
            expenseUnit: true,
            installments: true,
            schedules: true,
            attachments: true,
            budgetChecks: true,
            complianceReviews: true,
            statusHistory: true,
          }
        },
        installment: true,
      }
    });

    if (!schedule) {
      throw new Error('Programação de pagamento não encontrada.');
    }

    if (schedule.status !== PaymentScheduleStatus.PAID) {
      throw new Error('Apenas pagamentos já executados podem ser editados.');
    }

    // Verificar permissões: apenas admin pode editar método de pagamento e notas
    const updateData: {
      executedDate?: Date;
      paidAmount?: Prisma.Decimal | null;
      paymentMethod?: PaymentMethodEnum;
      notes?: string | null;
    } = {};
    if (input.executedDate) {
      updateData.executedDate = input.executedDate;
    }
    if (input.paidAmount !== undefined) {
      // Salvar paidAmount diretamente no schedule (prática recomendada)
      updateData.paidAmount = new Prisma.Decimal(input.paidAmount.toFixed(2));
    }
    if (isAdmin && input.paymentMethod) {
      updateData.paymentMethod = input.paymentMethod as PaymentMethodEnum;
    }
    if (isAdmin && input.notes !== undefined) {
      updateData.notes = input.notes || null;
    }

    const { updatedSchedule, updatedRequest } = await prisma.$transaction(async (tx) => {
      const updatedSchedule = await tx.paymentSchedule.update({
        where: { id: scheduleId },
        data: updateData,
        include: {
          installment: true,
          attachments: true,
        }
      });

      // Se foi informado paidAmount e tem installment vinculado, atualizar também o installment
      // (para manter consistência com pagamentos parcelados)
      if (input.paidAmount !== undefined && schedule.installmentId) {
        await tx.paymentInstallment.update({
          where: { id: schedule.installmentId },
          data: {
            paidAt: input.executedDate || schedule.executedDate,
            paidAmount: new Prisma.Decimal(input.paidAmount.toFixed(2)),
          }
        });
      }

      // Se executedDate foi alterado, recalcular lastPaidAt do PaymentRequest
      if (input.executedDate) {
        const paidSchedules = await tx.paymentSchedule.findMany({
          where: { requestId: schedule.requestId, status: PaymentScheduleStatus.PAID, executedDate: { not: null } },
          select: { executedDate: true },
          orderBy: { executedDate: 'desc' },
          take: 1
        });
        const paidInstallments = await tx.paymentInstallment.findMany({
          where: { paymentRequestId: schedule.requestId, paidAt: { not: null } },
          select: { paidAt: true },
          orderBy: { paidAt: 'desc' },
          take: 1
        });
        const maxScheduleDate = paidSchedules[0]?.executedDate;
        const maxInstallmentDate = paidInstallments[0]?.paidAt;
        const newLastPaidAt = maxScheduleDate && maxInstallmentDate
          ? (maxScheduleDate > maxInstallmentDate ? maxScheduleDate : maxInstallmentDate)
          : maxScheduleDate || maxInstallmentDate;
        if (newLastPaidAt) {
          await tx.paymentRequest.update({
            where: { id: schedule.requestId },
            data: { lastPaidAt: newLastPaidAt } as Prisma.PaymentRequestUpdateInput
          });
        }
      }

      // Recarregar schedule atualizado com installment
      const scheduleWithInstallment = await tx.paymentSchedule.findUnique({
        where: { id: scheduleId },
        include: {
          installment: true,
          attachments: true,
        }
      });

      // Recarregar request atualizado
      const updatedRequest = await tx.paymentRequest.findUnique({
        where: { id: schedule.requestId },
        include: {
          requester: true,
          costCenterRef: true,
          expenseItem: true,
          expenseUnit: true,
          installments: true,
          schedules: true,
          attachments: true,
          budgetChecks: true,
          complianceReviews: true,
          statusHistory: true,
        }
      });

      return { updatedSchedule: scheduleWithInstallment || updatedSchedule, updatedRequest };
    });

    const mappedRequest = mapPaymentRequest(updatedRequest as any);

    return {
      schedule: updatedSchedule,
      request: mappedRequest
    };
  }

  static async updateInstallment(installmentId: string, input: { paidAt?: Date; paidAmount?: number; dueDate?: Date }, _userId: string, _isAdmin: boolean = false) {
    const installment = await prisma.paymentInstallment.findUnique({
      where: { id: installmentId },
      include: {
        paymentRequest: {
          include: {
            requester: true,
            costCenterRef: true,
            expenseItem: true,
            expenseUnit: true,
            installments: true,
            schedules: true,
            attachments: true,
            budgetChecks: true,
            complianceReviews: true,
            statusHistory: true,
          }
        },
        schedules: true,
      }
    });

    if (!installment) {
      throw new Error('Parcela não encontrada.');
    }

    // Validação: apenas parcelas pagas podem ter paidAt/paidAmount editados
    if ((input.paidAt || input.paidAmount !== undefined) && !installment.paidAt) {
      throw new Error('Apenas parcelas já pagas podem ter valores de pagamento editados.');
    }

    // Validação: apenas parcelas NÃO pagas podem ter dueDate editado (recomendação de segurança)
    if (input.dueDate && installment.paidAt) {
      throw new Error('Não é possível alterar o vencimento de uma parcela já paga.');
    }

    const { updatedInstallment, updatedRequest } = await prisma.$transaction(async (tx) => {
      const updateData: any = {};
      if (input.paidAt) {
        updateData.paidAt = input.paidAt;
      }
      if (input.paidAmount !== undefined) {
        updateData.paidAmount = new Prisma.Decimal(input.paidAmount.toFixed(2));
      }
      if (input.dueDate) {
        updateData.dueDate = input.dueDate;
      }

      const updatedInstallment = await tx.paymentInstallment.update({
        where: { id: installmentId },
        data: updateData,
      });

      // Se atualizou dueDate, atualizar schedules pendentes vinculados a esta parcela
      if (input.dueDate) {
        const pendingSchedules = installment.schedules?.filter(
          s => (s.status === PaymentScheduleStatus.PENDING || s.status === PaymentScheduleStatus.SCHEDULED) && !s.executedDate
        );
        
        if (pendingSchedules && pendingSchedules.length > 0) {
          for (const schedule of pendingSchedules) {
            await tx.paymentSchedule.update({
              where: { id: schedule.id },
              data: {
                scheduledDate: input.dueDate,
              }
            });
          }
          logger.info(`Atualizados ${pendingSchedules.length} schedule(s) pendente(s) vinculado(s) à parcela ${installmentId}`);
        }

        // Recalcular e atualizar dueDate da request (usar a maior data entre todas as parcelas)
        const allInstallments = await tx.paymentInstallment.findMany({
          where: { paymentRequestId: installment.paymentRequestId },
          orderBy: { dueDate: 'desc' },
          take: 1,
        });

        const firstInstallment = allInstallments[0];
        if (firstInstallment && firstInstallment.dueDate) {
          const maxDueDate = firstInstallment.dueDate;
          await tx.paymentRequest.update({
            where: { id: installment.paymentRequestId },
            data: {
              dueDate: maxDueDate,
            }
          });
          logger.info(`Atualizado dueDate da request ${installment.paymentRequestId} para ${maxDueDate.toISOString()}`);
        }
      }

      // Atualizar schedule relacionado se houver (para paidAt)
      const relatedSchedule = installment.schedules?.find(s => s.status === PaymentScheduleStatus.PAID);
      if (relatedSchedule && input.paidAt) {
        await tx.paymentSchedule.update({
          where: { id: relatedSchedule.id },
          data: {
            executedDate: input.paidAt,
          }
        });
      }

      // Recalcular lastPaidAt se paidAt foi alterado
      if (input.paidAt) {
        const paidSchedules = await tx.paymentSchedule.findMany({
          where: { requestId: installment.paymentRequestId, status: PaymentScheduleStatus.PAID, executedDate: { not: null } },
          select: { executedDate: true },
          orderBy: { executedDate: 'desc' },
          take: 1
        });
        const paidInstallments = await tx.paymentInstallment.findMany({
          where: { paymentRequestId: installment.paymentRequestId, paidAt: { not: null } },
          select: { paidAt: true },
          orderBy: { paidAt: 'desc' },
          take: 1
        });
        const maxScheduleDate = paidSchedules[0]?.executedDate;
        const maxInstallmentDate = paidInstallments[0]?.paidAt;
        const newLastPaidAt = maxScheduleDate && maxInstallmentDate
          ? (maxScheduleDate > maxInstallmentDate ? maxScheduleDate : maxInstallmentDate)
          : maxScheduleDate || maxInstallmentDate;
        if (newLastPaidAt) {
          await tx.paymentRequest.update({
            where: { id: installment.paymentRequestId },
            data: { lastPaidAt: newLastPaidAt } as Prisma.PaymentRequestUpdateInput
          });
        }
      }

      // Recarregar request atualizado
      const updatedRequest = await tx.paymentRequest.findUnique({
        where: { id: installment.paymentRequestId },
        include: {
          requester: true,
          costCenterRef: true,
          expenseItem: true,
          expenseUnit: true,
          installments: true,
          schedules: true,
          attachments: true,
          budgetChecks: true,
          complianceReviews: true,
          statusHistory: true,
        }
      });

      return { updatedInstallment, updatedRequest };
    });

    const mappedRequest = mapPaymentRequest(updatedRequest as any);

    return {
      installment: updatedInstallment,
      request: mappedRequest
    };
  }

  static async updateStatus(requestId: string, input: StatusTransitionInput, userId: string, isAdmin: boolean = false) {
    return prisma.$transaction(async (tx) => {
      const request = await tx.paymentRequest.findUnique({
        where: { id: requestId },
        include: {
          costCenterRef: {
            include: {
              balances: {
                where: {
                  budgetYear: new Date().getFullYear()
                },
                take: 1
              }
            }
          }
        }
      });

      if (!request) {
        throw new Error('Solicitação não encontrada.');
      }

      // Verificar se pode cancelar (admin pode cancelar qualquer status, exceto já cancelada)
      if (input.status === PaymentRequestStatus.CANCELED) {
        if (request.status === PaymentRequestStatus.CANCELED) {
          throw new Error('Solicitação já está cancelada.');
        }
        
        // Se não é admin, verificar restrições normais
        if (!isAdmin) {
          if (request.status === PaymentRequestStatus.PAID || request.status === PaymentRequestStatus.CLOSED) {
            throw new Error('Não é possível cancelar solicitações já pagas ou fechadas.');
          }
        }
      }

      // Se está cancelando e a solicitação tinha orçamento, reverter valores
      if (input.status === PaymentRequestStatus.CANCELED && request.budgetRequired) {
        const costCenter = (request as any).costCenterRef;
        if (costCenter && costCenter.balances && costCenter.balances.length > 0) {
          const balance = costCenter.balances[0];
          const currentCommitted = Number(balance.budgetCommitted);
          const currentSpent = Number(balance.budgetSpent);
          const amount = Number(request.grossAmount);

          // Se foi pago ou fechado, reverter do budgetSpent
          if (request.status === PaymentRequestStatus.PAID || request.status === PaymentRequestStatus.CLOSED) {
            const newSpent = Math.max(0, currentSpent - amount);
            const newAvailable = Number(balance.budgetTotal) - currentCommitted - newSpent;

            await tx.costCenterBalance.update({
              where: {
                costCenterId_budgetYear: {
                  costCenterId: costCenter.id,
                  budgetYear: new Date().getFullYear()
                }
              },
              data: {
                budgetSpent: new Prisma.Decimal(newSpent.toFixed(2)),
                budgetAvailable: new Prisma.Decimal(newAvailable.toFixed(2)),
                updatedAt: new Date()
              }
            });

            // Registrar transação de cancelamento (reversão de gasto)
            await tx.budgetTransaction.create({
              data: {
                costCenterId: costCenter.id,
                requestId: request.id,
                transactionType: 'canceled',
                amount: new Prisma.Decimal(amount.toFixed(2)),
                description: `Solicitação cancelada (reversão de gasto): ${request.expenseType}`,
                metadata: {
                  reason: input.notes,
                  reversedSpent: true
                }
              }
            });
          } else {
            // Se ainda não foi pago, reverter do budgetCommitted
            const newCommitted = Math.max(0, currentCommitted - amount);
            const newAvailable = Number(balance.budgetTotal) - newCommitted - currentSpent;

            await tx.costCenterBalance.update({
              where: {
                costCenterId_budgetYear: {
                  costCenterId: costCenter.id,
                  budgetYear: new Date().getFullYear()
                }
              },
              data: {
                budgetCommitted: new Prisma.Decimal(newCommitted.toFixed(2)),
                budgetAvailable: new Prisma.Decimal(newAvailable.toFixed(2)),
                updatedAt: new Date()
              }
            });

            // Registrar transação de cancelamento (reversão de comprometido)
            await tx.budgetTransaction.create({
              data: {
                costCenterId: costCenter.id,
                requestId: request.id,
                transactionType: 'canceled',
                amount: new Prisma.Decimal(amount.toFixed(2)),
                description: `Solicitação cancelada: ${request.expenseType}`,
                metadata: {
                  reason: input.notes
                }
              }
            });
          }
        }
      }

      if (input.status === PaymentRequestStatus.CANCELED) {
        await tx.paymentSchedule.updateMany({
          where: {
            requestId,
            status: { not: PaymentScheduleStatus.CANCELED }
          },
          data: {
            status: PaymentScheduleStatus.CANCELED,
            updatedAt: new Date()
          }
        });
      }

      const updateData: any = {
          status: input.status
      };
      
      if (input.status === PaymentRequestStatus.CANCELED) {
        updateData.cancellationReason = input.notes ?? null;
        updateData.lastPaidAt = null;
      } else {
        updateData.cancellationReason = null;
      }

      const updated = await tx.paymentRequest.update({
        where: { id: requestId },
        data: updateData,
        include: PAYMENT_REQUEST_INCLUDE
      });

      await tx.paymentStatusHistory.create({
        data: {
          requestId,
          fromStatus: request.status,
          toStatus: input.status as any,
          changedBy: userId,
          notes: input.notes ?? null
        }
      });

      logger.info('🔄 Status da solicitação atualizado', {
        requestId,
        fromStatus: request.status,
        toStatus: input.status
      });

      // Notificar sobre cancelamento
      if (input.status === PaymentRequestStatus.CANCELED) {
        try {
          const requester = await tx.user.findUnique({
            where: { id: request.requesterId },
            select: { name: true },
          });

          // Notificar requester
          await NotificationService.createNotification({
            userId: request.requesterId,
            title: 'Solicitação cancelada',
            message: `Sua solicitação #${requestId.substring(0, 8)} foi cancelada.${input.notes ? ` Motivo: ${input.notes}` : ''}`,
            type: 'warning',
            data: {
              resourceType: 'payment_request',
              resourceId: requestId,
              actionUrl: `/jappay/requests`,
            },
            skipSlack: true,
          });

          // Notificar usuários de compliance se estava em compliance
          const wasInCompliance = [
            PaymentRequestStatus.COMPLIANCE_PENDING,
            PaymentRequestStatus.COMPLIANCE_REJECTED,
          ].includes(request.status as any);

          if (wasInCompliance) {
            const complianceUserIds = await NotificationService.getComplianceUsers('jappay');
            if (complianceUserIds.length > 0) {
              await NotificationService.createBulkNotifications(
                complianceUserIds,
                'Solicitação cancelada',
                `Solicitação #${requestId.substring(0, 8)} de ${requester?.name || 'Usuário'} foi cancelada.${input.notes ? ` Motivo: ${input.notes}` : ''}`,
                'warning',
                {
                  resourceType: 'payment_request',
                  resourceId: requestId,
                  actionUrl: `/jappay/compliance`,
                }
              );
            }
          }

          // Notificar usuários de scheduling se estava agendado ou aguardando agendamento
          const wasInScheduling = [
            PaymentRequestStatus.AWAITING_SCHEDULING,
            PaymentRequestStatus.SCHEDULED,
          ].includes(request.status as any);

          if (wasInScheduling) {
            const schedulingUserIds = await NotificationService.getSchedulingUsers('jappay');
            if (schedulingUserIds.length > 0) {
              await NotificationService.createBulkNotifications(
                schedulingUserIds,
                'Solicitação cancelada',
                `Solicitação #${requestId.substring(0, 8)} de ${requester?.name || 'Usuário'} foi cancelada.${input.notes ? ` Motivo: ${input.notes}` : ''}`,
                'warning',
                {
                  resourceType: 'payment_request',
                  resourceId: requestId,
                  actionUrl: `/jappay/scheduling`,
                }
              );
            }
          }
        } catch (error: any) {
          // Não falhar a atualização se a notificação falhar
          logger.error('Erro ao criar notificação de cancelamento:', {
            error: error?.message,
            requestId,
          });
        }
      }

      return mapPaymentRequest(updated);
    }, {
      maxWait: 10000, // 10 segundos para esperar a transação começar
      timeout: 30000, // 30 segundos para a transação completar (aumentado de 5s padrão)
    });
  }

  static async cancelRequest(
    requestId: string,
    reason: string,
    userId: string,
    isAdmin: boolean = false
  ) {
    return this.updateStatus(requestId, {
      status: PaymentRequestStatus.CANCELED,
      notes: reason
    }, userId, isAdmin);
  }

  /**
   * Marca uma despesa de cartão como paga
   * Move o valor de budgetCommitted para budgetSpent
   * (O orçamento já deve estar comprometido na criação da despesa)
   */
  static async markCardExpenseAsPaid(requestId: string, userId: string) {
    return prisma.$transaction(async (tx) => {
      const request = await tx.paymentRequest.findUnique({
        where: { id: requestId },
        include: {
          costCenterRef: {
            include: {
              balances: {
                where: {
                  budgetYear: new Date().getFullYear()
                },
                take: 1
              }
            }
          }
        }
      });

      if (!request) {
        throw new Error('Solicitação não encontrada.');
      }

      if (request.paymentMethod !== 'CARD') {
        throw new Error('Esta função é apenas para despesas de cartão.');
      }

      if (request.status === PaymentRequestStatus.PAID || request.status === PaymentRequestStatus.CLOSED) {
        throw new Error('Esta despesa já foi marcada como paga.');
      }

      const costCenter = (request as any).costCenterRef;
      if (!costCenter || !costCenter.balances || costCenter.balances.length === 0) {
        throw new Error('Centro de custo não encontrado ou sem orçamento configurado.');
      }

      const balance = costCenter.balances[0];
      const amount = Number(request.grossAmount);
      const currentCommitted = Number(balance.budgetCommitted);
      const currentSpent = Number(balance.budgetSpent);
      const budgetTotal = Number(balance.budgetTotal);

      // Verificar se o orçamento já está comprometido para esta solicitação
      // Despesas de cartão devem estar comprometidas na criação
      const budgetTransactions = await tx.budgetTransaction.findMany({
        where: {
          requestId: requestId,
          transactionType: 'created'
        }
      });

      const isAlreadyCommitted = budgetTransactions.length > 0;

      if (!isAlreadyCommitted) {
        throw new Error('Esta despesa de cartão não está comprometida no orçamento. Entre em contato com o suporte.');
      }

      // Mover de comprometido para gasto (já está comprometido na criação)
      const newCommitted = Math.max(0, currentCommitted - amount);
      const newSpent = currentSpent + amount;
      const newAvailable = budgetTotal - newCommitted - newSpent;

      // Atualizar saldo do centro de custo
      await tx.costCenterBalance.update({
        where: {
          costCenterId_budgetYear: {
            costCenterId: costCenter.id,
            budgetYear: new Date().getFullYear()
          }
        },
        data: {
          budgetCommitted: new Prisma.Decimal(newCommitted.toFixed(2)),
          budgetSpent: new Prisma.Decimal(newSpent.toFixed(2)),
          budgetAvailable: new Prisma.Decimal(newAvailable.toFixed(2)),
          updatedAt: new Date()
        }
      });

      // Registrar transação de pagamento
      await tx.budgetTransaction.create({
        data: {
          costCenterId: costCenter.id,
          requestId: requestId,
          transactionType: 'approved',
          amount: new Prisma.Decimal(amount.toFixed(2)),
          description: `Despesa de cartão paga: ${request.expenseType || request.item || 'Solicitação'}`,
        }
      });

      // Atualizar status da solicitação
      const updated = await tx.paymentRequest.update({
        where: { id: requestId },
        data: {
          status: PaymentRequestStatus.PAID
        },
        include: PAYMENT_REQUEST_INCLUDE
      });

      // Registrar histórico
      await tx.paymentStatusHistory.create({
        data: {
          requestId,
          fromStatus: request.status,
          toStatus: PaymentRequestStatus.PAID,
          changedBy: userId,
          notes: 'Despesa de cartão marcada como paga'
        }
      });

      logger.info('💳 Despesa de cartão marcada como paga', {
        requestId,
        amount,
        costCenterId: costCenter.id
      });

      return mapPaymentRequest(updated);
    });
  }

  /**
   * Marca uma fatura de cartão como paga (todas as despesas do mesmo cartão no mesmo mês)
   * Move o valor total da fatura de budgetCommitted para budgetSpent
   */
  static async markCardInvoiceAsPaid(dueDate: string, userId: string, paymentDate?: Date, cardLastDigits?: string) {
    return prisma.$transaction(async (tx) => {
      // dueDate pode ser uma data ISO ou um mês/ano no formato "YYYY-MM"
      let targetYear: number;
      let targetMonth: number; // 0-indexed (mês da fatura)
      
      // Verificar se é formato YYYY-MM
      if (/^\d{4}-\d{2}$/.test(dueDate)) {
        const parts = dueDate.split('-').map(Number);
        const year = parts[0];
        const month = parts[1];
        if (!year || !month) {
          throw new Error('Formato de data inválido. Esperado: YYYY-MM');
        }
        targetYear = year;
        targetMonth = month - 1; // Converter para 0-indexed (dezembro = 11)
      } else {
        // Se for uma data ISO, extrair mês/ano
        const dueDateObj = new Date(dueDate);
        if (isNaN(dueDateObj.getTime())) {
          throw new Error('Data inválida fornecida');
        }
        targetYear = dueDateObj.getFullYear();
        targetMonth = dueDateObj.getMonth();
      }

      // Criar range de datas para o mês da fatura (cardInvoiceDueDate)
      const invoiceMonthStart = new Date(targetYear, targetMonth, 1, 0, 0, 0, 0);
      const invoiceMonthEnd = new Date(targetYear, targetMonth + 1, 0, 23, 59, 59, 999);

      // O mês da transação é o mês anterior ao mês da fatura
      // Se a fatura vence em dezembro, as transações foram em novembro
      const transactionMonth = targetMonth === 0 ? 11 : targetMonth - 1;
      const transactionYear = targetMonth === 0 ? targetYear - 1 : targetYear;
      const transactionMonthStart = new Date(transactionYear, transactionMonth, 1, 0, 0, 0, 0);
      const transactionMonthEnd = new Date(transactionYear, transactionMonth + 1, 0, 23, 59, 59, 999);

      // Buscar todas as despesas de cartão que ainda não foram pagas
      // Incluir despesas que:
      // 1. Têm cardInvoiceDueDate no mês da fatura (despesas sem parcelas ou primeira parcela)
      // 2. Têm dueDate no mês da transação (fallback para compatibilidade)
      // 3. Têm parcelas não pagas que pertencem à fatura (será verificado depois)
      const allConditions: any[] = [
        { paymentMethod: 'CARD' },
        {
          status: {
            notIn: [PaymentRequestStatus.PAID, PaymentRequestStatus.CLOSED]
          }
        },
        {
          OR: [
            // Despesas com cardInvoiceDueDate no mês da fatura
            {
              cardInvoiceDueDate: {
                gte: invoiceMonthStart,
                lte: invoiceMonthEnd
              }
            },
            // Despesas sem cardInvoiceDueDate, mas com dueDate no mês da transação
            {
              AND: [
                { cardInvoiceDueDate: null },
                {
                  dueDate: {
                    gte: transactionMonthStart,
                    lte: transactionMonthEnd
                  }
                }
              ]
            },
            // Despesas com dueDate no mês da transação (mesmo que tenham cardInvoiceDueDate)
            // Isso cobre casos onde cardInvoiceDueDate pode estar incorreto
            {
              dueDate: {
                gte: transactionMonthStart,
                lte: transactionMonthEnd
              }
            },
            // Despesas com parcelas (será verificado depois se alguma parcela pertence à fatura)
            {
              installments: {
                some: {
                  paidAt: null // Tem pelo menos uma parcela não paga
                }
              }
            }
          ]
        }
      ];

      if (cardLastDigits && cardLastDigits !== 'Sem cartão') {
        allConditions.push({ cardLastDigits });
      }

      const unpaidExpenses = await tx.paymentRequest.findMany({
        where: {
          AND: allConditions
        },
        include: {
          costCenterRef: {
            include: {
              balances: {
                where: {
                  budgetYear: new Date().getFullYear()
                },
                take: 1
              }
            }
          },
          installments: {
            where: {
              paidAt: null // Apenas parcelas não pagas
            },
            orderBy: {
              installmentNumber: 'asc'
            }
          }
        }
      });

      // Filtrar despesas que realmente pertencem à fatura:
      // 1. Despesas sem parcelas: verificar cardInvoiceDueDate ou dueDate
      // 2. Despesas com parcelas: verificar se alguma parcela não paga pertence à fatura
      const expensesForInvoice = unpaidExpenses.filter((expense) => {
        // Se não tem parcelas, usar lógica antiga
        if (!expense.installments || expense.installments.length === 0) {
          const expenseInvoiceDueDate = expense.cardInvoiceDueDate 
            ? new Date(expense.cardInvoiceDueDate)
            : expense.dueDate 
              ? calculateCardInvoiceDueDate(new Date(expense.dueDate))
              : null;
          
          if (!expenseInvoiceDueDate) return false;
          
          return expenseInvoiceDueDate >= invoiceMonthStart && expenseInvoiceDueDate <= invoiceMonthEnd;
        }
        
        // Se tem parcelas, verificar se alguma parcela não paga pertence à fatura
        return expense.installments.some((installment: any) => {
          const installmentDate = new Date(installment.dueDate);
          return installmentBelongsToInvoice(installmentDate, invoiceMonthStart, invoiceMonthEnd);
        });
      });

      // Log temporário para debug
      logger.info('🔍 Busca de despesas para marcar fatura como paga', {
        dueDate,
        targetYear,
        targetMonth: targetMonth + 1, // Para exibir como mês normal (1-12)
        invoiceMonthStart: invoiceMonthStart.toISOString(),
        invoiceMonthEnd: invoiceMonthEnd.toISOString(),
        transactionMonthStart: transactionMonthStart.toISOString(),
        transactionMonthEnd: transactionMonthEnd.toISOString(),
        cardLastDigits,
        conditionsCount: allConditions.length,
        foundExpenses: unpaidExpenses.length,
        filteredExpenses: expensesForInvoice.length
      });

      if (expensesForInvoice.length === 0) {
        // Buscar todas as despesas de cartão para debug
        const allCardExpenses = await tx.paymentRequest.findMany({
          where: {
            paymentMethod: 'CARD',
            ...(cardLastDigits && cardLastDigits !== 'Sem cartão' ? { cardLastDigits } : {})
          },
          select: {
            id: true,
            dueDate: true,
            cardInvoiceDueDate: true,
            cardLastDigits: true,
            status: true
          },
          take: 10
        });

        logger.warn('⚠️ Nenhuma despesa encontrada. Despesas de cartão disponíveis:', {
          totalFound: allCardExpenses.length,
          expenses: allCardExpenses.map(e => ({
            id: e.id,
            dueDate: e.dueDate?.toISOString(),
            cardInvoiceDueDate: e.cardInvoiceDueDate?.toISOString(),
            cardLastDigits: e.cardLastDigits,
            status: e.status
          }))
        });

        throw new Error('Nenhuma despesa pendente encontrada para esta fatura.');
      }

      // Agrupar por centro de custo para atualizar o orçamento corretamente
      // Calcular valor total considerando apenas parcelas que pertencem à fatura
      const expensesByCostCenter = new Map<string, { expense: any; amount: number; installments: any[] }[]>();
      
      expensesForInvoice.forEach(expense => {
        const costCenter = (expense as any).costCenterRef;
        if (costCenter && costCenter.id) {
          if (!expensesByCostCenter.has(costCenter.id)) {
            expensesByCostCenter.set(costCenter.id, []);
          }
          
          // Calcular valor e parcelas que pertencem à fatura
          let amount = 0;
          const installmentsForInvoice: any[] = [];
          
          if (expense.installments && expense.installments.length > 0) {
            // Se tem parcelas, calcular apenas das parcelas que pertencem à fatura
            expense.installments.forEach((installment: any) => {
              const installmentDate = new Date(installment.dueDate);
              if (installmentBelongsToInvoice(installmentDate, invoiceMonthStart, invoiceMonthEnd)) {
                amount += Number(installment.amount);
                installmentsForInvoice.push(installment);
              }
            });
          } else {
            // Se não tem parcelas, usar valor total da despesa
            amount = Number(expense.grossAmount);
          }
          
          expensesByCostCenter.get(costCenter.id)!.push({
            expense,
            amount,
            installments: installmentsForInvoice
          });
        }
      });

      // Atualizar cada centro de custo
      for (const [, expenseData] of expensesByCostCenter.entries()) {
        if (!expenseData || expenseData.length === 0) continue;
        const firstExpense = expenseData[0]?.expense;
        if (!firstExpense) continue;
        const costCenter = (firstExpense as any).costCenterRef;
        if (!costCenter || !costCenter.balances || costCenter.balances.length === 0) {
          throw new Error(`Centro de custo não encontrado ou sem orçamento configurado para uma das despesas.`);
        }

        const balance = costCenter.balances[0];
        const totalAmount = expenseData.reduce((sum, ed) => sum + ed.amount, 0);
        const currentCommitted = Number(balance.budgetCommitted);
        const currentSpent = Number(balance.budgetSpent);
        const budgetTotal = Number(balance.budgetTotal);

        // Verificar se todas as despesas estão comprometidas
        const expenseIds = expenseData.map(ed => ed.expense.id);
        const budgetTransactions = await tx.budgetTransaction.findMany({
          where: {
            requestId: { in: expenseIds },
            transactionType: 'created'
          }
        });

        if (budgetTransactions.length < expenseData.length) {
          throw new Error('Algumas despesas desta fatura não estão comprometidas no orçamento. Entre em contato com o suporte.');
        }

        // Mover de comprometido para gasto
        const newCommitted = Math.max(0, currentCommitted - totalAmount);
        const newSpent = currentSpent + totalAmount;
        const newAvailable = budgetTotal - newCommitted - newSpent;

        // Atualizar saldo do centro de custo
        await tx.costCenterBalance.update({
          where: {
            costCenterId_budgetYear: {
              costCenterId: costCenter.id,
              budgetYear: new Date().getFullYear()
            }
          },
          data: {
            budgetCommitted: new Prisma.Decimal(newCommitted.toFixed(2)),
            budgetSpent: new Prisma.Decimal(newSpent.toFixed(2)),
            budgetAvailable: new Prisma.Decimal(newAvailable.toFixed(2)),
            updatedAt: new Date()
          }
        });

        // Registrar transação de pagamento da fatura
        if (expenseData.length > 0 && expenseData[0]?.expense) {
          const totalInstallments = expenseData.reduce((sum, ed) => sum + (ed.installments?.length || 0), 0);
          await tx.budgetTransaction.create({
            data: {
              costCenterId: costCenter.id,
              requestId: expenseData[0].expense.id, // Usar primeira despesa como referência
              transactionType: 'approved',
              amount: new Prisma.Decimal(totalAmount.toFixed(2)),
              description: `Fatura de cartão paga (${expenseData.length} despesa(s), ${totalInstallments} parcela(s)): ${dueDate}`,
            }
          });
        }
      }

      const actualPaymentDate = paymentDate || new Date();

      // Atualizar parcelas e despesas
      const updatedExpenses = await Promise.all(
        expensesForInvoice.map(async (expense) => {
          const expenseData = Array.from(expensesByCostCenter.values())
            .flat()
            .find(ed => ed.expense.id === expense.id);
          
          if (!expenseData) {
            throw new Error(`Dados da despesa ${expense.id} não encontrados`);
          }

          // Se tem parcelas, marcar apenas as que pertencem à fatura
          if (expenseData.installments.length > 0) {
            // Marcar parcelas como pagas
            await Promise.all(
              expenseData.installments.map(async (installment: any) => {
                await tx.paymentInstallment.update({
                  where: { id: installment.id },
                  data: {
                    paidAt: actualPaymentDate,
                    paidAmount: installment.amount
                  }
                });

                // Criar schedule para cada parcela
                await tx.paymentSchedule.create({
                  data: {
                    requestId: expense.id,
                    installmentId: installment.id,
                    paymentMethod: 'CARD',
                    scheduledDate: actualPaymentDate,
                    executedDate: actualPaymentDate,
                    status: PaymentScheduleStatus.PAID,
                    responsibleId: userId,
                    notes: `Parcela ${installment.installmentNumber} - Fatura de cartão marcada como paga (vencimento: ${dueDate})`
                  } as any
                });
              })
            );

            // Verificar se todas as parcelas foram pagas
            const allInstallments = await tx.paymentInstallment.findMany({
              where: { paymentRequestId: expense.id }
            });
            
            const allPaid = allInstallments.every((inst: any) => inst.paidAt !== null);
            
            // Atualizar status da despesa apenas se todas as parcelas foram pagas
            // Atualizar lastPaidAt para ordenação eficiente
            return tx.paymentRequest.update({
              where: { id: expense.id },
              data: { 
                status: allPaid ? PaymentRequestStatus.PAID : expense.status,
                cardInvoiceStatus: allPaid ? CardInvoiceStatus.PAID : expense.cardInvoiceStatus,
                lastPaidAt: actualPaymentDate
              } as Prisma.PaymentRequestUpdateInput,
              include: PAYMENT_REQUEST_INCLUDE
            });
          } else {
            // Despesa sem parcelas: criar schedule e marcar como paga
            await tx.paymentSchedule.create({
              data: {
                requestId: expense.id,
                paymentMethod: 'CARD',
                scheduledDate: actualPaymentDate,
                executedDate: actualPaymentDate,
                status: PaymentScheduleStatus.PAID,
                responsibleId: userId,
                notes: `Fatura de cartão marcada como paga (vencimento: ${dueDate})`
              } as any
            });

            // Atualizar status da despesa e status da fatura
            // Atualizar lastPaidAt para ordenação eficiente
            return tx.paymentRequest.update({
              where: { id: expense.id },
              data: { 
                status: PaymentRequestStatus.PAID,
                cardInvoiceStatus: CardInvoiceStatus.PAID,
                lastPaidAt: actualPaymentDate
              } as Prisma.PaymentRequestUpdateInput,
              include: PAYMENT_REQUEST_INCLUDE
            });
          }
        })
      );

      // Registrar histórico para cada despesa
      await Promise.all(
        expensesForInvoice.map(expense => {
          const expenseData = Array.from(expensesByCostCenter.values())
            .flat()
            .find(ed => ed.expense.id === expense.id);
          
          const installmentsCount = expenseData?.installments.length || 0;
          const notes = installmentsCount > 0
            ? `Fatura de cartão marcada como paga (vencimento: ${dueDate}, ${installmentsCount} parcela(s), paga em: ${actualPaymentDate.toISOString().split('T')[0]})`
            : `Fatura de cartão marcada como paga (vencimento: ${dueDate}, paga em: ${actualPaymentDate.toISOString().split('T')[0]})`;
          
          return tx.paymentStatusHistory.create({
            data: {
              requestId: expense.id,
              fromStatus: expense.status,
              toStatus: expense.installments && expense.installments.length > 0 && (expenseData?.installments?.length || 0) < expense.installments.length
                ? expense.status // Manter status se nem todas as parcelas foram pagas
                : PaymentRequestStatus.PAID,
              changedBy: userId,
              notes
            }
          });
        })
      );

      const totalAmount = Array.from(expensesByCostCenter.values())
        .flat()
        .reduce((sum, ed) => sum + ed.amount, 0);
      const totalInstallments = Array.from(expensesByCostCenter.values())
        .flat()
        .reduce((sum, ed) => sum + ed.installments.length, 0);

      logger.info('💳 Fatura de cartão marcada como paga', {
        dueDate,
        expensesCount: expensesForInvoice.length,
        totalInstallments,
        totalAmount
      });

      return updatedExpenses.map(mapPaymentRequest);
    }, {
      timeout: 15000, // 15 seconds - increased from default 5s to handle complex operations
      maxWait: 10000 // 10 seconds max wait to acquire transaction
    });
  }

  static async getDashboardMetrics(
    filters: DashboardFiltersInput,
    userId?: string,
    canViewAllRequests?: boolean,
    canViewAllCostCenters?: boolean,
    departmentIds?: string[]
  ) {
    const where = buildBaseWhere(filters);

    // Lógica de filtragem por permissões:
    // 1. Se canViewAllRequests = false → ver apenas próprias (requesterId)
    // 2. Se canViewAllRequests = true E canViewAllCostCenters = false → ver dos departamentos OU próprias
    // 3. Se canViewAllRequests = true E canViewAllCostCenters = true → ver todas (sem filtro)
    if (userId && !canViewAllRequests) {
      // Caso 1: Ver apenas próprias solicitações
      where.requesterId = userId;
      logger.info('Filtrando métricas do dashboard por requesterId', { userId });
    } else if (userId && canViewAllRequests && !canViewAllCostCenters && departmentIds && departmentIds.length > 0) {
      // Caso 2: Ver solicitações dos departamentos do usuário OU solicitações que ele criou
      // Se já existe um OR (de busca, por exemplo), precisamos envolver tudo em um AND
      if (where.OR) {
        // Salvar o OR existente
        const existingOR = where.OR;
        // Criar novo filtro que combina: (busca existente) AND (departamentos OU próprias)
        where.AND = [
          { OR: existingOR },
          {
            OR: [
              { departmentId: { in: departmentIds } },
              { requesterId: userId }
            ]
          }
        ];
        // Remover o OR antigo pois agora está dentro do AND
        delete where.OR;
      } else {
        // Se não há OR existente, simplesmente criar o OR
        where.OR = [
          { departmentId: { in: departmentIds } },
          { requesterId: userId }
        ];
      }
      logger.info('Filtrando métricas do dashboard por departamentos OU solicitações próprias', { userId, departmentIds });
    }
    // Caso 3: canViewAllRequests = true E canViewAllCostCenters = true → sem filtro (ver todas)

    const now = new Date();
    const nextThreeDays = new Date();
    nextThreeDays.setDate(now.getDate() + 3);

    // Status para pagamentos concluídos
    const paidStatuses = [
      PaymentRequestStatus.PAID,
      PaymentRequestStatus.CLOSED
    ];

    // Status para pagamentos pendentes
    const pendingPaymentStatuses = [
      PaymentRequestStatus.AWAITING_SCHEDULING,
      PaymentRequestStatus.SCHEDULED
    ];

    // Status em aprovação
    const inApprovalStatuses = [
      PaymentRequestStatus.COMPLIANCE_PENDING,
      PaymentRequestStatus.BUDGET_APPROVED,
      PaymentRequestStatus.BUDGET_WARNING
    ];

    const [
      overview,
      byRequestType,
      byStatus,
      overdueCount,
      dueSoonCount,
      sumAmounts,
      paidAmounts,
      pendingAmounts,
      inApprovalAmounts,
      submittedAmounts,
      rejectedAmounts,
      averageAmountResult,
      paidRequests,
      processingTimeData,
      topSuppliersData,
      // Dados para previsão de caixa
      next7DaysAmount,
      next30DaysAmount,
      overdueAmount,
      dueSoonAmount,
      // IDs das requests para buscar distribuição por método de pagamento
      requestIdsForPaymentMethod,
      // Dados de orçamento (apenas se canViewAllRequests)
      budgetWarningsCount,
      // Despesas não previstas
      unplannedExpensesData
    ] = await prisma.$transaction([
      prisma.paymentRequest.count({ where }),
      prisma.paymentRequest.groupBy({
        by: ['requestType'],
        where,
        orderBy: {
          requestType: 'asc'
        },
        _count: { _all: true }
      }),
      prisma.paymentRequest.groupBy({
        by: ['status'],
        where,
        orderBy: {
          status: 'asc'
        },
        _count: { _all: true }
      }),
      prisma.paymentRequest.count({
        where: {
          ...where,
          status: {
            in: [
              PaymentRequestStatus.SUBMITTED,
              PaymentRequestStatus.BUDGET_APPROVED,
              PaymentRequestStatus.BUDGET_WARNING,
              PaymentRequestStatus.COMPLIANCE_PENDING,
              PaymentRequestStatus.AWAITING_SCHEDULING,
              PaymentRequestStatus.SCHEDULED
            ]
          },
          dueDate: {
            lt: now
          }
        }
      }),
      prisma.paymentRequest.count({
        where: {
          ...where,
          status: {
            in: [
              PaymentRequestStatus.SUBMITTED,
              PaymentRequestStatus.BUDGET_APPROVED,
              PaymentRequestStatus.BUDGET_WARNING,
              PaymentRequestStatus.COMPLIANCE_PENDING,
              PaymentRequestStatus.AWAITING_SCHEDULING,
              PaymentRequestStatus.SCHEDULED
            ]
          },
          dueDate: {
            gte: now,
            lte: nextThreeDays
          }
        }
      }),
      prisma.paymentRequest.aggregate({
        where,
        _sum: {
          grossAmount: true
        }
      }),
      // Valor total pago
      prisma.paymentRequest.aggregate({
        where: {
          ...where,
          status: {
            in: paidStatuses
          }
        },
        _sum: {
          grossAmount: true
        }
      }),
      // Valor pendente de pagamento
      prisma.paymentRequest.aggregate({
        where: {
          ...where,
          status: {
            in: pendingPaymentStatuses
          }
        },
        _sum: {
          grossAmount: true
        }
      }),
      // Valor em aprovação
      prisma.paymentRequest.aggregate({
        where: {
          ...where,
          status: {
            in: inApprovalStatuses
          }
        },
        _sum: {
          grossAmount: true
        }
      }),
      // Valor em submissão (aguardando avaliação orçamentária)
      prisma.paymentRequest.aggregate({
        where: {
          ...where,
          status: PaymentRequestStatus.SUBMITTED
        },
        _sum: {
          grossAmount: true
        }
      }),
      // Valor rejeitado/cancelado
      prisma.paymentRequest.aggregate({
        where: {
          ...where,
          status: {
            in: [
              PaymentRequestStatus.BUDGET_REJECTED,
              PaymentRequestStatus.COMPLIANCE_REJECTED,
              PaymentRequestStatus.CANCELED
            ]
          }
        },
        _sum: {
          grossAmount: true
        }
      }),
      // Valor médio por solicitação
      prisma.paymentRequest.aggregate({
        where,
        _avg: {
          grossAmount: true
        }
      }),
      // Contagem de solicitações pagas (para taxa de conversão)
      prisma.paymentRequest.count({
        where: {
          ...where,
          status: {
            in: paidStatuses
          }
        }
      }),
      // Dados para cálculo de tempo médio de processamento
      prisma.paymentRequest.findMany({
        where: {
          ...where,
          status: {
            in: paidStatuses
          }
        },
        select: {
          createdAt: true,
          updatedAt: true,
          schedules: {
            where: {
              status: PaymentScheduleStatus.PAID
            },
            select: {
              executedDate: true
            },
            take: 1,
            orderBy: {
              executedDate: 'desc'
            }
          }
        },
        take: 100 // Limitar para performance
      }),
      // Top fornecedores por valor
      prisma.paymentRequest.groupBy({
        by: ['supplierName'],
        where: {
          ...where,
          supplierName: {
            not: null
          }
        },
        _sum: {
          grossAmount: true
        },
        _count: {
          _all: true
        },
        orderBy: {
          _sum: {
            grossAmount: 'desc'
          }
        },
        take: 10
      }),
      // Previsão de caixa - próximos 7 dias
      prisma.paymentRequest.aggregate({
        where: {
          ...where,
          status: {
            in: [PaymentRequestStatus.SCHEDULED, PaymentRequestStatus.AWAITING_SCHEDULING]
          },
          schedules: {
            some: {
              scheduledDate: {
                gte: now,
                lte: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
              }
            }
          }
        },
        _sum: {
          grossAmount: true
        }
      }),
      // Previsão de caixa - próximos 30 dias
      prisma.paymentRequest.aggregate({
        where: {
          ...where,
          status: {
            in: [PaymentRequestStatus.SCHEDULED, PaymentRequestStatus.AWAITING_SCHEDULING]
          },
          schedules: {
            some: {
              scheduledDate: {
                gte: now,
                lte: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
              }
            }
          }
        },
        _sum: {
          grossAmount: true
        }
      }),
      // Valor vencido
      prisma.paymentRequest.aggregate({
        where: {
          ...where,
          status: {
            in: [PaymentRequestStatus.SUBMITTED, PaymentRequestStatus.BUDGET_APPROVED, PaymentRequestStatus.BUDGET_WARNING, PaymentRequestStatus.COMPLIANCE_PENDING, PaymentRequestStatus.AWAITING_SCHEDULING, PaymentRequestStatus.SCHEDULED]
          },
          dueDate: {
            lt: now
          }
        },
        _sum: {
          grossAmount: true
        }
      }),
      // Valor a vencer em 7 dias
      prisma.paymentRequest.aggregate({
        where: {
          ...where,
          status: {
            in: [PaymentRequestStatus.SUBMITTED, PaymentRequestStatus.BUDGET_APPROVED, PaymentRequestStatus.BUDGET_WARNING, PaymentRequestStatus.COMPLIANCE_PENDING, PaymentRequestStatus.AWAITING_SCHEDULING, PaymentRequestStatus.SCHEDULED]
          },
          dueDate: {
            gte: now,
            lte: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
          }
        },
        _sum: {
          grossAmount: true
        }
      }),
      // IDs das requests para buscar distribuição por método de pagamento
      prisma.paymentRequest.findMany({
        where,
        select: { id: true }
      }),
      // Contagem de alertas de orçamento
      prisma.paymentRequest.count({
        where: {
          ...where,
          status: PaymentRequestStatus.BUDGET_WARNING
        }
      }),
      // Despesas não previstas - contagem e valor total
      prisma.paymentRequest.aggregate({
        where: {
          ...where,
          isUnplannedExpense: true,
        } as any,
        _sum: { grossAmount: true },
        _count: { _all: true },
      }),
    ]);

    // Buscar distribuição por método de pagamento após obter os IDs das requests
    const requestIds = requestIdsForPaymentMethod.map(r => r.id);
    const paymentMethodData = requestIds.length > 0 ? await prisma.paymentSchedule.findMany({
      where: {
        requestId: { in: requestIds },
        status: {
          in: [PaymentScheduleStatus.SCHEDULED, PaymentScheduleStatus.PAID]
        }
      },
      select: {
        paymentMethod: true,
        request: {
          select: {
            grossAmount: true
          }
        }
      }
    }) : [];

    // Calcular tempo médio de processamento
    let averageProcessingTime = 0;
    if (processingTimeData.length > 0) {
      const totalDays = processingTimeData.reduce((sum, req) => {
        const endDate = req.schedules?.[0]?.executedDate 
          ? new Date(req.schedules[0].executedDate)
          : new Date(req.updatedAt);
        const startDate = new Date(req.createdAt);
        const days = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
        return sum + (days > 0 ? days : 0);
      }, 0);
      averageProcessingTime = totalDays / processingTimeData.length;
    }

    // Calcular taxa de conversão (solicitações pagas / total de solicitações)
    const conversionRate = overview > 0 
      ? (paidRequests / overview) * 100 
      : 0;

    // Preparar top fornecedores
    const topSuppliers = topSuppliersData
      .filter(item => item.supplierName && item._sum)
      .map(item => ({
        supplierName: item.supplierName!,
        count: typeof item._count === 'object' && item._count?._all ? item._count._all : 0,
        totalAmount: Number(item._sum?.grossAmount ?? 0)
      }));

    // Calcular previsão de caixa
    const cashFlowProjection = {
      next7Days: Number(next7DaysAmount._sum.grossAmount ?? 0),
      next30Days: Number(next30DaysAmount._sum.grossAmount ?? 0),
      overdue: Number(overdueAmount._sum.grossAmount ?? 0),
      dueSoon: Number(dueSoonAmount._sum.grossAmount ?? 0)
    };

    // Calcular distribuição por método de pagamento
    const paymentMethodMap = new Map<PaymentMethodEnum, { count: number; totalAmount: number }>();
    
    paymentMethodData.forEach(schedule => {
      const method = schedule.paymentMethod as PaymentMethodEnum;
      const amount = Number(schedule.request?.grossAmount ?? 0);
      
      if (!paymentMethodMap.has(method)) {
        paymentMethodMap.set(method, { count: 0, totalAmount: 0 });
      }
      
      const current = paymentMethodMap.get(method)!;
      current.count += 1;
      current.totalAmount += amount;
    });

    const totalPaymentAmount = Array.from(paymentMethodMap.values()).reduce(
      (sum, item) => sum + item.totalAmount,
      0
    );

    const paymentMethodDistribution = Array.from(paymentMethodMap.entries()).map(([method, data]) => ({
      method,
      count: data.count,
      totalAmount: data.totalAmount,
      averageAmount: data.count > 0 ? data.totalAmount / data.count : 0,
      percentage: totalPaymentAmount > 0 ? (data.totalAmount / totalPaymentAmount) * 100 : 0
    }));

    // Calcular métricas de orçamento (apenas se canViewAllRequests)
    let budgetMetrics = undefined;
    if (canViewAllRequests) {
      const currentYear = new Date().getFullYear();
      
      // Buscar totais de orçamento e utilização por centro de custo
      const costCenterBalances = await prisma.costCenterBalance.findMany({
        where: {
          budgetYear: currentYear
        },
        include: {
          costCenter: {
            select: {
              code: true,
              description: true
            }
          }
        }
      });

      const totalBudget = costCenterBalances.reduce(
        (sum, balance) => sum + Number(balance.budgetTotal),
        0
      );
      const usedBudget = costCenterBalances.reduce(
        (sum, balance) => sum + Number(balance.budgetCommitted) + Number(balance.budgetSpent),
        0
      );
      const availableBudget = costCenterBalances.reduce(
        (sum, balance) => sum + Number(balance.budgetAvailable),
        0
      );
      const utilizationRate = totalBudget > 0 ? (usedBudget / totalBudget) * 100 : 0;

      // Top centros de custo por utilização
      const topCostCenters = costCenterBalances
        .map(balance => {
          const budgetTotal = Number(balance.budgetTotal);
          const totalUsed = Number(balance.budgetCommitted) + Number(balance.budgetSpent);
          const utilizationRate = budgetTotal > 0 ? (totalUsed / budgetTotal) * 100 : 0;
          return {
            costCenterCode: balance.costCenter.code,
            costCenterName: balance.costCenter.description || balance.costCenter.code,
            utilizationRate: Math.round(utilizationRate * 10) / 10,
            totalAmount: totalUsed,
            budgetTotal
          };
        })
        .filter(cc => cc.budgetTotal > 0)
        .sort((a, b) => b.utilizationRate - a.utilizationRate)
        .slice(0, 10);

      budgetMetrics = {
        totalBudget,
        usedBudget,
        availableBudget,
        utilizationRate: Math.round(utilizationRate * 10) / 10,
        warningsCount: budgetWarningsCount,
        topCostCenters
      };
    }

    return {
      totalRequests: overview,
      totalsByType: byRequestType.map((item) => ({
        requestType: item.requestType as PaymentRequestTypeEnum,
        count: typeof item._count === 'object' && item._count?._all ? item._count._all : 0
      })),
      totalsByStatus: byStatus.map((item) => ({
        status: item.status as PaymentRequestStatusEnum,
        count: typeof item._count === 'object' && item._count?._all ? item._count._all : 0
      })),
      overdueCount,
      dueSoonCount,
      amounts: {
        gross: Number(sumAmounts._sum.grossAmount ?? 0),
        net: Number(sumAmounts._sum.grossAmount ?? 0), // Usar grossAmount como net agora
        paid: Number(paidAmounts._sum.grossAmount ?? 0),
        pending: Number(pendingAmounts._sum.grossAmount ?? 0),
        inApproval: Number(inApprovalAmounts._sum.grossAmount ?? 0),
        submitted: Number(submittedAmounts._sum.grossAmount ?? 0),
        rejected: Number(rejectedAmounts._sum.grossAmount ?? 0)
      },
      averageAmount: Number(averageAmountResult._avg.grossAmount ?? 0),
      averageProcessingTime: Math.round(averageProcessingTime * 10) / 10, // Arredondar para 1 casa decimal
      conversionRate: Math.round(conversionRate * 10) / 10, // Arredondar para 1 casa decimal
      topSuppliers,
      budgetMetrics,
      cashFlowProjection,
      paymentMethodDistribution,
      unplannedExpenses: {
        count: (unplannedExpensesData._count as any)?._all ?? 0,
        totalAmount: Number((unplannedExpensesData._sum as any)?.grossAmount ?? 0),
      },
    };
  }

  static async getPipelineData(startDate: Date, endDate: Date) {
    const requests = await prisma.paymentRequest.findMany({
      where: {
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      select: {
        id: true,
        status: true,
        grossAmount: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    // Agrupar por status e mês
    const pipelineByMonth: Record<string, {
      month: string;
      submitted: number;
      approved: number;
      scheduled: number;
      paid: number;
      submittedAmount: number;
      approvedAmount: number;
      scheduledAmount: number;
      paidAmount: number;
    }> = {};

    requests.forEach((request) => {
      const month = new Date(request.createdAt).toISOString().substring(0, 7); // YYYY-MM
      if (!pipelineByMonth[month]) {
        pipelineByMonth[month] = {
          month,
          submitted: 0,
          approved: 0,
          scheduled: 0,
          paid: 0,
          submittedAmount: 0,
          approvedAmount: 0,
          scheduledAmount: 0,
          paidAmount: 0,
        };
      }
      const entry = pipelineByMonth[month]!;
      const amount = Number(request.grossAmount);

      // Contar por status
      if (['SUBMITTED', 'BUDGET_APPROVED', 'BUDGET_WARNING', 'BUDGET_REJECTED', 'COMPLIANCE_PENDING'].includes(request.status)) {
        entry.submitted++;
        entry.submittedAmount += amount;
      }
      if (['COMPLIANCE_APPROVED', 'AWAITING_SCHEDULING'].includes(request.status)) {
        entry.approved++;
        entry.approvedAmount += amount;
      }
      if (request.status === 'SCHEDULED') {
        entry.scheduled++;
        entry.scheduledAmount += amount;
      }
      if (['PAID', 'CLOSED'].includes(request.status)) {
        entry.paid++;
        entry.paidAmount += amount;
      }
    });

    // Converter para array e ordenar
    const pipeline = Object.values(pipelineByMonth).sort((a, b) => a.month.localeCompare(b.month));

    // Estatísticas gerais
    const totalSubmitted = requests.filter(r => 
      ['SUBMITTED', 'BUDGET_APPROVED', 'BUDGET_WARNING', 'BUDGET_REJECTED', 'COMPLIANCE_PENDING'].includes(r.status)
    ).length;
    const totalApproved = requests.filter(r => 
      ['COMPLIANCE_APPROVED', 'AWAITING_SCHEDULING'].includes(r.status)
    ).length;
    const totalScheduled = requests.filter(r => r.status === 'SCHEDULED').length;
    const totalPaid = requests.filter(r => ['PAID', 'CLOSED'].includes(r.status)).length;

    return {
      pipeline,
      summary: {
        totalSubmitted,
        totalApproved,
        totalScheduled,
        totalPaid,
        conversionRate: totalSubmitted > 0 ? (totalPaid / totalSubmitted) * 100 : 0,
      },
    };
  }

  static async getConsumptionData(costCenterId?: string, departmentId?: string, year?: number) {
    const currentYear = year ?? new Date().getFullYear();
    const startDate = new Date(currentYear, 0, 1);
    const endDate = new Date(currentYear, 11, 31, 23, 59, 59);

    const where: Prisma.PaymentRequestWhereInput = {
      createdAt: {
        gte: startDate,
        lte: endDate,
      },
    };

    if (costCenterId) {
      where.costCenterId = costCenterId;
    } else if (departmentId) {
      where.costCenterRef = {
        departmentId,
      };
    }

    // Buscar solicitações pagas
    const paidRequests = await prisma.paymentRequest.findMany({
      where: {
        ...where,
        status: {
          in: ['PAID', 'CLOSED'],
        },
      },
      select: {
        id: true,
        grossAmount: true,
        createdAt: true,
        costCenter: true,
      },
    });

    // Agrupar por mês
    const consumptionByMonth: Record<string, {
      month: string;
      amount: number;
      count: number;
    }> = {};

    paidRequests.forEach((request) => {
      const month = new Date(request.createdAt).toISOString().substring(0, 7); // YYYY-MM
      if (!consumptionByMonth[month]) {
        consumptionByMonth[month] = {
          month,
          amount: 0,
          count: 0,
        };
      }
      const entry = consumptionByMonth[month]!;
      entry.amount += Number(request.grossAmount);
      entry.count++;
    });

    // Converter para array e ordenar
    const consumption = Object.values(consumptionByMonth).sort((a, b) => a.month.localeCompare(b.month));

    // Total do ano
    const totalAmount = consumption.reduce((sum, item) => sum + item.amount, 0);
    const totalCount = consumption.reduce((sum, item) => sum + item.count, 0);

    // Média mensal
    const averageMonthly = consumption.length > 0 ? totalAmount / consumption.length : 0;

    return {
      consumption,
      summary: {
        totalAmount,
        totalCount,
        averageMonthly,
        year: currentYear,
      },
    };
  }

  static async getTimelineData(
    filters: DashboardFiltersInput,
    userId?: string,
    canViewAllRequests?: boolean,
    canViewAllCostCenters?: boolean,
    departmentIds?: string[]
  ) {
    // Determinar período de datas PRIMEIRO (antes de buildBaseWhere para evitar conflito)
    // Usar utilitário de data que evita problemas de timezone (mesma lógica do frontend)
    let startDate: Date;
    let endDate: Date;
    
    if (filters.startDate) {
      const adjusted = adjustToStartOfDay(filters.startDate);
      startDate = adjusted || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    } else {
      startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); // Últimos 30 dias por padrão
    }
    
    if (filters.endDate) {
      const adjusted = adjustToEndOfDay(filters.endDate);
      endDate = adjusted || new Date();
    } else {
      endDate = new Date();
    }

    // Normalizar datas para início e fim do dia usando o utilitário
    const start = adjustToStartOfDay(startDate) || startDate;
    const end = adjustToEndOfDay(endDate) || endDate;

    // Criar filtros sem data para buildBaseWhere (vamos aplicar data depois)
    const filtersWithoutDate = { ...filters };
    delete filtersWithoutDate.startDate;
    delete filtersWithoutDate.endDate;

    const where = buildBaseWhere(filtersWithoutDate);

    // Lógica de filtragem por permissões:
    // 1. Se canViewAllRequests = false → ver apenas próprias (requesterId)
    // 2. Se canViewAllRequests = true E canViewAllCostCenters = false → ver dos departamentos OU próprias
    // 3. Se canViewAllRequests = true E canViewAllCostCenters = true → ver todas (sem filtro)
    if (userId && !canViewAllRequests) {
      // Caso 1: Ver apenas próprias solicitações
      where.requesterId = userId;
    } else if (userId && canViewAllRequests && !canViewAllCostCenters && departmentIds && departmentIds.length > 0) {
      // Caso 2: Ver solicitações dos departamentos do usuário OU solicitações que ele criou
      // Se já existe um OR (de busca, por exemplo), precisamos envolver tudo em um AND
      if (where.OR) {
        // Salvar o OR existente
        const existingOR = where.OR;
        // Criar novo filtro que combina: (busca existente) AND (departamentos OU próprias)
        where.AND = [
          { OR: existingOR },
          {
            OR: [
              { departmentId: { in: departmentIds } },
              { requesterId: userId }
            ]
          }
        ];
        // Remover o OR antigo pois agora está dentro do AND
        delete where.OR;
      } else {
        // Se não há OR existente, simplesmente criar o OR
        where.OR = [
          { departmentId: { in: departmentIds } },
          { requesterId: userId }
        ];
      }
    }
    // Caso 3: canViewAllRequests = true E canViewAllCostCenters = true → sem filtro (ver todas)

    // Aplicar filtro de data (sobrescrever qualquer filtro de data anterior)
    where.createdAt = {
      gte: start,
      lte: end,
    };

    // Buscar todas as solicitações do período
    const requests = await prisma.paymentRequest.findMany({
      where,
      select: {
        id: true,
        createdAt: true,
        grossAmount: true,
        status: true,
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    // Criar mapa de dias
    const timelineByDay: Record<string, {
      date: string;
      count: number;
      amount: number;
      paidCount: number;
      paidAmount: number;
    }> = {};

    // Helper function para obter a chave da data (YYYY-MM-DD)
    const getDateKey = (date: Date): string => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };

    // Preencher todos os dias do período (incluindo dias sem dados)
    const daysDiff = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    for (let i = 0; i <= daysDiff; i++) {
      const currentDate = new Date(start);
      currentDate.setDate(start.getDate() + i);
      const dateKey = getDateKey(currentDate);
      
      if (!timelineByDay[dateKey]) {
        timelineByDay[dateKey] = {
          date: dateKey,
          count: 0,
          amount: 0,
          paidCount: 0,
          paidAmount: 0,
        };
      }
    }

    // Agrupar solicitações por dia
    requests.forEach((request) => {
      const requestDate = new Date(request.createdAt);
      const dateKey = getDateKey(requestDate);

      // Garantir que a entrada existe
      if (!timelineByDay[dateKey]) {
        timelineByDay[dateKey] = {
          date: dateKey,
          count: 0,
          amount: 0,
          paidCount: 0,
          paidAmount: 0,
        };
      }

      // Processar dados da solicitação
      const dayData = timelineByDay[dateKey];
      if (!dayData) return;
      const amount = Number(request.grossAmount);
      
      dayData.count++;
      dayData.amount += amount;

      // Contar pagamentos concluídos
      if (request.status === PaymentRequestStatus.PAID || request.status === PaymentRequestStatus.CLOSED) {
        dayData.paidCount++;
        dayData.paidAmount += amount;
      }
    });

    // Converter para array e ordenar por data
    const timeline = Object.values(timelineByDay)
      .sort((a, b) => a.date.localeCompare(b.date));

    return {
      timeline,
      period: {
        startDate: start.toISOString().split('T')[0],
        endDate: end.toISOString().split('T')[0],
      },
    };
  }

  /**
   * Marca uma solicitação de compliance como visualizada pelo usuário
   */
  static async markComplianceAsViewed(requestId: string, userId: string) {
    return prisma.$transaction(async (tx) => {
      // Verificar se a solicitação existe e tem status de compliance pendente/rejeitado
      const request = await tx.paymentRequest.findUnique({
        where: { id: requestId },
        select: {
          id: true,
          status: true,
          requesterId: true
        }
      });

      if (!request) {
        throw new Error('Solicitação não encontrada.');
      }

      // Verificar se o status é de compliance pendente ou rejeitado
      const isComplianceStatus = request.status === PaymentRequestStatus.COMPLIANCE_PENDING ||
                                 request.status === PaymentRequestStatus.COMPLIANCE_REJECTED;

      if (!isComplianceStatus) {
        throw new Error('Esta solicitação não está em status de compliance pendente ou rejeitado.');
      }

      // Verificar se o usuário é o criador da solicitação
      if (request.requesterId !== userId) {
        throw new Error('Você só pode marcar como visualizada suas próprias solicitações.');
      }

      // Criar ou atualizar registro de visualização
      const view = await tx.paymentComplianceView.upsert({
        where: {
          requestId_userId: {
            requestId,
            userId
          }
        },
        create: {
          requestId,
          userId,
          viewedAt: new Date()
        },
        update: {
          viewedAt: new Date()
        }
      });

      logger.info('✅ Compliance marcado como visualizado', { requestId, userId });
      return { viewed: true, viewedAt: view.viewedAt };
    });
  }
}

