export type PaymentRequestType = 'INTERNAL' | 'SUPPLIER' | 'BILLS';

export type PaymentRequestStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'BUDGET_APPROVED'
  | 'BUDGET_WARNING'
  | 'BUDGET_REJECTED'
  | 'COMPLIANCE_PENDING'
  | 'COMPLIANCE_APPROVED'
  | 'COMPLIANCE_REJECTED'
  | 'AWAITING_SCHEDULING'
  | 'SCHEDULED'
  | 'PAID'
  | 'CLOSED'
  | 'CANCELED';

export type PaymentBudgetStatus = 'APPROVED' | 'WARNING' | 'REJECTED';

export type PaymentComplianceStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type PaymentScheduleStatus = 'PENDING' | 'SCHEDULED' | 'PAID' | 'CANCELED';

export type PaymentMethod = 'PIX' | 'BOLETO' | 'CARD' | 'TED' | 'TRANSFER' | 'TEF' | 'ENCONTRO_DE_CONTAS' | 'ARQUIVO_BANCARIO' | 'DINHEIRO' | 'DINHEIRO_LOGISTICA' | 'DEBITO_AUTOMATICO';

export interface FileAttachment {
  id: string;
  filename: string;
  originalName: string;
  path: string;
  mimeType: string;
  size: number;
  createdAt: string;
  paymentScheduleId?: string | null; // ID do schedule vinculado (se houver)
}

export interface BudgetCheck {
  id: string;
  status: PaymentBudgetStatus;
  availableBudget: number;
  committedBudget: number;
  pendingBudget: number;
  requestedAmount: number;
  thresholdExceeded: boolean;
  notes?: string | null;
  checkedAt: string;
  checker?: {
    id: string;
    name: string;
    email: string;
  } | null;
}

export interface ComplianceReview {
  id: string;
  status: PaymentComplianceStatus;
  notes?: string | null;
  invoiceValid: boolean;
  cnpjValid: boolean;
  contractAttached: boolean;
  documentsComplete: boolean;
  policyCompliant: boolean;
  bankDataVerified: boolean;
  reviewedAt?: string | null;
  analyst?: {
    id: string;
    name: string;
    email: string;
  } | null;
}

export interface PaymentSchedule {
  id: string;
  paymentMethod: PaymentMethod;
  bankName?: string | null;
  agency?: string | null;
  account?: string | null;
  pixKey?: string | null;
  scheduledDate: string;
  executedDate?: string | null;
  paidAmount?: number | null; // Valor efetivamente pago nesta execução
  status: PaymentScheduleStatus;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  installmentId?: string | null; // ID da parcela vinculada a este schedule
  responsible?: {
    id: string;
    name: string;
    email: string;
  } | null;
  attachments: FileAttachment[];
}

export interface StatusHistory {
  id: string;
  fromStatus?: PaymentRequestStatus | null;
  toStatus: PaymentRequestStatus;
  notes?: string | null;
  createdAt: string;
  user?: {
    id: string;
    name: string;
    email: string;
  } | null;
}

export interface PaymentRequest {
  id: string;
  requesterId: string;
  requestType: PaymentRequestType;
  expenseType: string;
  costCenter: string;
  supplierName?: string | null; // Opcional
  supplierCnpj?: string | null; // Opcional
  documentNumber?: string | null;
  physicalPersonName?: string | null; // Para RPA
  cpf?: string | null; // Para RPA
  amount: number;
  grossAmount: number; // Manter para compatibilidade
  netAmount?: number | null; // Sempre null agora
  dueDate: string;
  description?: string | null;
  status: PaymentRequestStatus;
  priority?: string | null;
  budgetRequired: boolean;
  complianceNotes?: string | null;
  cancellationReason?: string | null;
  // Novos campos
  departmentId?: string | null;
  item?: string | null;
  itemId?: string | null;
  itemCode?: string | null;
  itemCategory?: string | null;
  itemCompany?: string | null;
  expenseUnitId?: string | null;
  paymentMethod?: PaymentMethod | null;
  isUnaccountedExpense?: boolean;
  isUnplannedExpense?: boolean;
  unplannedJustification?: string | null;
  isBatchRequest?: boolean;
  // Campos bancários
  bankName?: string | null;
  agency?: string | null;
  account?: string | null;
  pixKey?: string | null;
  beneficiaryName?: string | null;
  cardLastDigits?: string | null;
  // Campos de fatura de cartão
  cardInvoiceDueDate?: string | null;
  cardInvoiceStatus?: 'PENDING' | 'PAID' | 'OVERDUE' | null;
  invoiceLaunched?: boolean; // Indica se a NF foi lançada no sistema contábil
  isAlreadyPaid?: boolean; // Indica se o pagamento já foi realizado e foi lançado diretamente
  createdAt: string;
  updatedAt: string;
  requester?: {
    id: string;
    name: string;
    email: string;
    department?: string | null;
  } | null;
  department?: {
    id: string;
    name: string;
    description?: string | null;
  } | null;
  expenseItem?: {
    id: string;
    item: string;
    code: string;
    category: string;
    company: string;
  } | null;
  expenseUnit?: {
    id: string;
    name: string;
    code?: string | null;
    description?: string | null;
  } | null;
  budgetChecks: BudgetCheck[];
  complianceReviews: ComplianceReview[];
  schedules: PaymentSchedule[];
  installments?: PaymentInstallment[];
  items?: PaymentRequestItem[];
  attachments: FileAttachment[];
  statusHistory: StatusHistory[];
  complianceViewed?: boolean; // Indica se o usuário já visualizou a solicitação com compliance pendente/rejeitado
}

export interface PaymentRequestItem {
  id: string;
  item: string;
  itemId?: string | null;
  itemCode?: string | null;
  itemCategory?: string | null;
  amount: number;
  createdAt: string;
  updatedAt: string;
  expenseItem?: {
    id: string;
    item: string;
    code: string;
    category: string;
    company: string;
  } | null;
}

export interface ListPaymentRequestsResponse {
  success: boolean;
  data: PaymentRequest[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface DashboardMetrics {
  totalRequests: number;
  totalsByType: { requestType: PaymentRequestType; count: number }[];
  totalsByStatus: { status: PaymentRequestStatus; count: number }[];
  overdueCount: number;
  dueSoonCount: number;
  amounts: {
    gross: number;
    net: number; // Usar grossAmount como net agora
    paid: number; // Valor total pago (paidFromStatus + paidFromInstallments) - mantido para compatibilidade
    paidFromStatus: number; // Valor de solicitações completamente concluídas (PAID/CLOSED)
    paidFromInstallments: number; // Valor de parcelas pagas de solicitações parciais
    pending: number; // Valor pendente de pagamento (AWAITING_SCHEDULING/SCHEDULED)
    inApproval: number; // Valor em aprovação (COMPLIANCE_PENDING/BUDGET_APPROVED/BUDGET_WARNING)
    submitted: number; // Valor aguardando avaliação orçamentária (SUBMITTED)
    rejected: number; // Valor rejeitado/cancelado (BUDGET_REJECTED/COMPLIANCE_REJECTED/CANCELED)
  };
  // Métricas financeiras
  averageAmount: number; // Valor médio por solicitação
  averageProcessingTime: number; // Tempo médio de processamento em dias
  conversionRate: number; // Taxa de conversão SUBMITTED -> PAID (%)
  topSuppliers: Array<{
    supplierName: string;
    count: number;
    totalAmount: number;
  }>;
  // Métricas de orçamento
  budgetMetrics?: {
    totalBudget: number;
    usedBudget: number;
    availableBudget: number;
    utilizationRate: number; // % de utilização
    warningsCount: number; // Solicitações com BUDGET_WARNING
    topCostCenters: Array<{
      costCenterCode: string;
      costCenterName: string;
      utilizationRate: number;
      totalAmount: number;
      budgetTotal: number;
    }>;
  };
  // Previsão de caixa
  cashFlowProjection?: {
    next7Days: number;
    next30Days: number;
    overdue: number; // Valor vencido
    dueSoon: number; // Valor a vencer em 7 dias
  };
  // Distribuição por método de pagamento
  paymentMethodDistribution?: Array<{
    method: PaymentMethod;
    count: number;
    totalAmount: number;
    averageAmount: number;
    percentage: number; // % do total
  }>;
  unplannedExpenses?: {
    count: number;
    totalAmount: number;
  };
}

export interface ListPaymentRequestsQuery {
  page?: number;
  limit?: number;
  status?: PaymentRequestStatus | PaymentRequestStatus[];
  requestType?: PaymentRequestType | PaymentRequestType[];
  paymentMethod?: PaymentMethod;
  excludePaymentMethod?: PaymentMethod;
  search?: string;
  costCenter?: string;
  supplierName?: string;
  dueStart?: string;
  dueEnd?: string;
  createdStart?: string;
  createdEnd?: string;
  paidStart?: string;
  paidEnd?: string;
  amountMin?: number;
  amountMax?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  invoiceLaunched?: boolean;
  isUnplannedExpense?: boolean;
}

export interface PaymentInstallment {
  id?: string;
  installmentNumber: number;
  amount: number;
  dueDate: string;
  isDownPayment?: boolean;
  paidAt?: string | null;
  paidAmount?: number | null;
}

export interface CreatePaymentRequestPayload {
  requestType: PaymentRequestType;
  expenseType?: string;
  costCenter?: string;
  supplierName?: string; // Opcional
  supplierCnpj?: string; // Opcional
  documentNumber?: string;
  physicalPersonName?: string; // Para RPA
  cpf?: string; // Para RPA
  amount: number;
  dueDate?: string; // Opcional para ENCONTRO_DE_CONTAS e CARD
  description?: string;
  budgetRequired?: boolean;
  attachmentIds?: string[];
  // Novos campos
  departmentId?: string;
  item?: string;
  itemId?: string;
  itemCode?: string;
  itemCategory?: string;
  itemCompany?: string;
  expenseUnitId?: string;
  paymentMethod?: PaymentMethod;
  isUnaccountedExpense?: boolean;
  isUnplannedExpense?: boolean;
  unplannedJustification?: string;
  isAlreadyPaid?: boolean;
  executedDate?: string; // Data de pagamento quando isAlreadyPaid = true
  invoiceLaunched?: boolean; // Indica se a NF foi lançada no sistema contábil
  isBatchRequest?: boolean;
  items?: Array<{
    item: string;
    itemId?: string;
    itemCode?: string;
    itemCategory?: string;
    amount: number;
  }>;
  installments?: PaymentInstallment[];
  // Campos bancários
  bankName?: string;
  agency?: string;
  account?: string;
  pixKey?: string;
  beneficiaryName?: string;
  cardLastDigits?: string;
  // Rascunho
  isDraft?: boolean;
}

export interface BudgetEvaluationPayload {
  availableBudget: number;
  committedBudget: number;
  pendingBudget: number;
  requestedAmount: number;
  notes?: string;
  thresholdPercentage?: number;
}

export interface ComplianceReviewPayload {
  status: PaymentComplianceStatus;
  notes?: string;
  invoiceValid?: boolean;
  cnpjValid?: boolean;
  contractAttached?: boolean;
  documentsComplete?: boolean;
  policyCompliant?: boolean;
  bankDataVerified?: boolean;
}

export interface InstallmentSchedule {
  installmentId: string;
  scheduledDate: string;
  amount?: number; // Opcional: se não fornecido, usa o valor da parcela
}

export interface SchedulePaymentPayload {
  paymentMethod: PaymentMethod;
  bankName?: string;
  agency?: string;
  account?: string;
  pixKey?: string;
  scheduledDate?: string; // Opcional quando há installments
  installments?: InstallmentSchedule[]; // Array de parcelas com data e valor
  notes?: string;
  status?: PaymentScheduleStatus;
  attachmentIds?: string[];
}

export interface ExecutePaymentPayload {
  executedDate?: string;
  status?: PaymentScheduleStatus;
  notes?: string;
  attachmentIds?: string[];
  paidAmount?: number;
}

export interface UpdatePaymentRequestPayload {
  invoiceLaunched?: boolean;
  expenseType?: string;
  costCenter?: string;
  supplierName?: string; // Opcional
  supplierCnpj?: string; // Opcional
  documentNumber?: string;
  physicalPersonName?: string; // Para RPA
  cpf?: string; // Para RPA
  amount?: number;
  dueDate?: string;
  description?: string;
  status?: PaymentRequestStatus;
  budgetRequired?: boolean;
  attachmentIds?: string[];
  // Novos campos para edição
  departmentId?: string;
  item?: string;
  itemId?: string;
  itemCode?: string;
  itemCategory?: string;
  itemCompany?: string;
  expenseUnitId?: string;
  paymentMethod?: PaymentMethod;
  isUnaccountedExpense?: boolean;
  // Campos bancários
  bankName?: string;
  agency?: string;
  account?: string;
  pixKey?: string;
  beneficiaryName?: string;
}

export interface StatusTransitionPayload {
  status: PaymentRequestStatus;
  notes?: string;
}

export interface DashboardFilters {
  requestType?: PaymentRequestType | PaymentRequestType[];
  status?: PaymentRequestStatus | PaymentRequestStatus[];
  startDate?: string;
  endDate?: string;
  costCenter?: string;
  departmentId?: string;
  amountMin?: number;
  amountMax?: number;
  requesterId?: string;
}

export interface TimelineDataPoint {
  date: string;
  count: number;
  amount: number;
  paidCount: number;
  paidAmount: number;
}

export interface TimelineData {
  timeline: TimelineDataPoint[];
  period: {
    startDate: string;
    endDate: string;
  };
}

