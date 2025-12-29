import { z } from 'zod';

const paymentRequestTypeEnum = z.enum(['INTERNAL', 'SUPPLIER', 'BILLS']);
const paymentStatusEnum = z.enum([
  'SUBMITTED',
  'BUDGET_APPROVED',
  'BUDGET_WARNING',
  'BUDGET_REJECTED',
  'COMPLIANCE_PENDING',
  'COMPLIANCE_APPROVED',
  'COMPLIANCE_REJECTED',
  'AWAITING_SCHEDULING',
  'SCHEDULED',
  'PAID',
  'CLOSED',
  'CANCELED'
]);
const paymentMethodEnum = z.enum(['PIX', 'BOLETO', 'CARD', 'TED', 'TRANSFER', 'TEF']);
const complianceStatusEnum = z.enum(['PENDING', 'APPROVED', 'REJECTED']);
const scheduleStatusEnum = z.enum(['PENDING', 'SCHEDULED', 'PAID', 'CANCELED']);

const InstallmentSchema = z.object({
  installmentNumber: z.number().int().positive(),
  amount: z.coerce.number().positive(),
  dueDate: z.coerce.date(),
  isDownPayment: z.boolean().optional().default(false),
});

export const CreatePaymentRequestSchema = z.object({
  requestType: paymentRequestTypeEnum,
  expenseType: z.string().max(150).optional().or(z.literal('')).optional(),
  costCenter: z.string().min(2).max(50),
  supplierName: z.preprocess(
    (val) => (val === '' || val === null ? undefined : val),
    z.string().max(150).optional()
  ),
  supplierCnpj: z.preprocess(
    (val) => (val === '' || val === null ? undefined : val),
    z.string()
      .optional()
      .refine((val) => {
        if (!val) return true; // Opcional quando não fornecido
        // Aceita CNPJ com ou sem formatação (apenas dígitos ou formatado)
        const digitsOnly = val.replace(/[^\d]/g, '');
        return digitsOnly.length === 14;
      }, 'CNPJ deve ter 14 dígitos')
  ),
  documentNumber: z.preprocess(
    (val) => (val === '' || val === null ? undefined : val),
    z.string().max(100).optional()
  ),
  amount: z.coerce.number().positive(),
  dueDate: z.coerce.date().optional(),
  description: z.string().max(2000).optional(),
  budgetRequired: z.boolean().optional(),
  attachmentIds: z.array(z.string().uuid()).optional(),
  // Novos campos
  departmentId: z.string({ required_error: 'Departamento é obrigatório.' }).uuid({ message: 'Departamento deve ser um UUID válido.' }),
  item: z.string().min(1, 'Item é obrigatório.').max(200),
  itemId: z.string().uuid().optional(),
  itemCode: z.string().max(50).optional(),
  itemCategory: z.string().max(100).optional(),
  itemCompany: z.string().max(150).optional(),
  expenseUnitId: z.string({ required_error: 'Unidade da despesa é obrigatória.' }).uuid({ message: 'Unidade da despesa deve ser um UUID válido.' }),
  paymentMethod: paymentMethodEnum.optional(),
  isUnaccountedExpense: z.boolean().optional().default(false),
  installments: z.array(InstallmentSchema).optional(),
  // Campos bancários
  bankName: z.string().max(120).optional(),
  agency: z.string().max(20).optional(),
  account: z.string().max(30).optional(),
  pixKey: z.string().max(120).optional(),
  beneficiaryName: z.string().max(150).optional(),
  cardLastDigits: z.string().max(4).optional(),
}).superRefine((data, ctx) => {
  // Número NF obrigatório apenas se houver fornecedor preenchido e não for despesa não contabilizada
  const hasSupplier = data.supplierName && typeof data.supplierName === 'string' && data.supplierName.trim().length > 0;
  if (hasSupplier && (!data.documentNumber || (typeof data.documentNumber === 'string' && !data.documentNumber.trim())) && !data.isUnaccountedExpense) {
    ctx.addIssue({
      path: ['documentNumber'],
      code: z.ZodIssueCode.custom,
      message: 'Número do documento é obrigatório quando há fornecedor.'
    });
  }

  // Validar que soma das parcelas = valor total
  if (data.installments && data.installments.length > 0) {
    const totalInstallments = data.installments.reduce((sum, inst) => sum + Number(inst.amount), 0);
    const totalAmount = Number(data.amount);
    const tolerance = 0.01; // Tolerância para arredondamento

    if (Math.abs(totalInstallments - totalAmount) > tolerance) {
      ctx.addIssue({
        path: ['installments'],
        code: z.ZodIssueCode.custom,
        message: `A soma das parcelas (${totalInstallments.toFixed(2)}) deve igualar o valor total (${totalAmount.toFixed(2)}).`
      });
    }

    // Validar que as parcelas estão em ordem crescente de número e data
    const sortedByNumber = [...data.installments].sort((a, b) => a.installmentNumber - b.installmentNumber);
    for (let i = 0; i < sortedByNumber.length - 1; i++) {
      const current = sortedByNumber[i];
      const next = sortedByNumber[i + 1];
      if (current && next && current.dueDate > next.dueDate) {
        ctx.addIssue({
          path: ['installments'],
          code: z.ZodIssueCode.custom,
          message: 'As datas de vencimento das parcelas devem estar em ordem crescente.'
        });
        break;
      }
    }
  }

  // Validar que descrição é obrigatória
  if (!data.description || !data.description.trim()) {
    ctx.addIssue({
      path: ['description'],
      code: z.ZodIssueCode.custom,
      message: 'Descrição é obrigatória.'
    });
  }

  // Validar que forma de pagamento é obrigatória
  if (!data.paymentMethod) {
    ctx.addIssue({
      path: ['paymentMethod'],
      code: z.ZodIssueCode.custom,
      message: 'Forma de pagamento é obrigatória.'
    });
  }

  // Validar dueDate (obrigatório exceto para cartão)
  if (data.paymentMethod !== 'CARD' && !data.dueDate) {
    ctx.addIssue({
      path: ['dueDate'],
      code: z.ZodIssueCode.custom,
      message: 'Data limite de pagamento é obrigatória.'
    });
  }

  // Validar que dueDate não está no passado (exceto para cartão)
  if (data.dueDate && data.paymentMethod !== 'CARD') {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dueDate = new Date(data.dueDate);
    dueDate.setHours(0, 0, 0, 0);
    if (dueDate < today) {
      ctx.addIssue({
        path: ['dueDate'],
        code: z.ZodIssueCode.custom,
        message: 'Data limite de pagamento não pode estar no passado. Selecione uma data de hoje ou futura.'
      });
    }
  }

  // Validar dados bancários conforme forma de pagamento
  if (data.paymentMethod === 'PIX') {
    if (!data.pixKey) {
      ctx.addIssue({
        path: ['pixKey'],
        code: z.ZodIssueCode.custom,
        message: 'Chave PIX é obrigatória para pagamentos via PIX.'
      });
    }
    if (!data.beneficiaryName || !data.beneficiaryName.trim()) {
      ctx.addIssue({
        path: ['beneficiaryName'],
        code: z.ZodIssueCode.custom,
        message: 'Nome/Razão Social do beneficiário é obrigatório para pagamentos via PIX.'
      });
    }
    if (!data.bankName || !data.bankName.trim()) {
      ctx.addIssue({
        path: ['bankName'],
        code: z.ZodIssueCode.custom,
        message: 'Banco é obrigatório para pagamentos via PIX.'
      });
    }
  }

  if (data.paymentMethod === 'CARD') {
    if (!data.cardLastDigits || data.cardLastDigits.length !== 4) {
      ctx.addIssue({
        path: ['cardLastDigits'],
        code: z.ZodIssueCode.custom,
        message: 'Últimos 4 dígitos do cartão são obrigatórios para pagamentos via cartão.'
      });
    } else if (!/^\d{4}$/.test(data.cardLastDigits)) {
      ctx.addIssue({
        path: ['cardLastDigits'],
        code: z.ZodIssueCode.custom,
        message: 'Últimos 4 dígitos devem conter apenas números.'
      });
    }
  }

  if (['TED', 'TRANSFER', 'TEF'].includes(data.paymentMethod || '') && (!data.bankName || !data.account)) {
    ctx.addIssue({
      path: ['bankName'],
      code: z.ZodIssueCode.custom,
      message: 'Banco e conta são obrigatórios para transferências bancárias.'
    });
  }

});

export const UpdatePaymentRequestSchema = z.object({
  expenseType: z.string().min(3).max(150).optional(), // Mantido opcional para compatibilidade com dados existentes
  costCenter: z.string().min(2).max(50).optional(),
  supplierName: z.string().max(150).optional(),
  supplierCnpj: z
    .string()
    .refine((val) => {
      if (!val) return true; // Opcional quando não fornecido
      // Aceita CNPJ com ou sem formatação (apenas dígitos ou formatado)
      const digitsOnly = val.replace(/[^\d]/g, '');
      return digitsOnly.length === 14;
    }, 'CNPJ deve ter 14 dígitos')
    .optional(),
  documentNumber: z.string().max(100).optional(),
  amount: z.coerce.number().positive().optional(),
  dueDate: z.coerce.date().optional(),
  description: z.string().max(2000).optional(),
  status: paymentStatusEnum.optional(),
  budgetRequired: z.boolean().optional(),
  attachmentIds: z.array(z.string().uuid()).optional(),
  // Novos campos adicionados para edição
  departmentId: z.string().uuid().optional(),
  item: z.string().min(1).max(200).optional(),
  itemId: z.string().uuid().optional(),
  itemCode: z.string().max(50).optional(),
  itemCategory: z.string().max(100).optional(),
  itemCompany: z.string().max(150).optional(),
  expenseUnitId: z.string().uuid().optional(),
  paymentMethod: paymentMethodEnum.optional(),
  isUnaccountedExpense: z.boolean().optional()
});

export const BudgetEvaluationSchema = z.object({
  availableBudget: z.coerce.number().nonnegative(),
  committedBudget: z.coerce.number().nonnegative(),
  pendingBudget: z.coerce.number().nonnegative(),
  requestedAmount: z.coerce.number().positive(),
  notes: z.string().max(500).optional(),
  thresholdPercentage: z.coerce.number().min(0.1).max(1).optional()
});

export const ComplianceReviewSchema = z.object({
  status: complianceStatusEnum,
  notes: z.string().max(500).optional(),
  invoiceValid: z.boolean().optional(),
  cnpjValid: z.boolean().optional(),
  contractAttached: z.boolean().optional(),
  documentsComplete: z.boolean().optional(),
  policyCompliant: z.boolean().optional(),
  bankDataVerified: z.boolean().optional()
});

const InstallmentScheduleSchema = z.object({
  installmentId: z.string().uuid(),
  scheduledDate: z.coerce.date(),
  amount: z.coerce.number().positive().optional(), // Opcional: se não fornecido, usa o valor da parcela
});

export const SchedulePaymentSchema = z.object({
  paymentMethod: paymentMethodEnum,
  bankName: z.string().max(120).optional(),
  agency: z.string().max(20).optional(),
  account: z.string().max(30).optional(),
  pixKey: z.string().max(120).optional(),
  scheduledDate: z.coerce.date().optional(), // Opcional quando há installments
  installments: z.array(InstallmentScheduleSchema).optional(), // Array de parcelas com data e valor
  notes: z.string().max(500).optional(),
  status: scheduleStatusEnum.default('SCHEDULED'),
  attachmentIds: z.array(z.string().uuid()).optional()
}).superRefine((data, ctx) => {
  // Função auxiliar para extrair YYYY-MM-DD de uma string ISO
  const extractDateFromISO = (isoString: string): string | null => {
    // Se for formato ISO (YYYY-MM-DDTHH:mm:ss.sssZ ou similar)
    const match = isoString.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
      return `${match[1]}-${match[2]}-${match[3]}`;
    }
    return null;
  };

  // Função auxiliar para normalizar data para YYYY-MM-DD
  const normalizeDate = (date: Date | string): string => {
    // Se for string, tentar extrair diretamente
    if (typeof date === 'string') {
      const extracted = extractDateFromISO(date);
      if (extracted) return extracted;
      // Se não conseguir extrair, converter para Date
      date = new Date(date);
    }
    
    // Para Date, usar métodos locais (já está no timezone do servidor)
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Criar data de hoje no timezone local
  const now = new Date();
  const todayStr = normalizeDate(now);

  // Se tem parcelas, validar cada uma
  if (data.installments && data.installments.length > 0) {
    data.installments.forEach((installment, index) => {
      // Normalizar a data para string YYYY-MM-DD
      // Se for string ISO, extrair diretamente a parte da data antes de converter
      let scheduledDateStr: string;
      
      if (installment.scheduledDate instanceof Date) {
        scheduledDateStr = normalizeDate(installment.scheduledDate);
      } else {
        const dateStr = String(installment.scheduledDate);
        // Tentar extrair diretamente da string ISO primeiro
        const extracted = extractDateFromISO(dateStr);
        if (extracted) {
          scheduledDateStr = extracted;
        } else {
          // Se não conseguir extrair, converter para Date e normalizar
          const scheduledDate = new Date(dateStr);
          if (isNaN(scheduledDate.getTime())) {
            ctx.addIssue({
              path: ['installments', index, 'scheduledDate'],
              code: z.ZodIssueCode.custom,
              message: 'Data programada inválida.'
            });
            return;
          }
          scheduledDateStr = normalizeDate(scheduledDate);
        }
      }
      
      // Permitir hoje ou futuro (não pode ser anterior a hoje)
      // Comparar strings YYYY-MM-DD (ordem lexicográfica funciona para datas)
      if (scheduledDateStr < todayStr) {
        ctx.addIssue({
          path: ['installments', index, 'scheduledDate'],
          code: z.ZodIssueCode.custom,
          message: 'Data programada não pode estar no passado. Selecione uma data de hoje ou futura.'
        });
      }
    });
  } else if (data.scheduledDate) {
    // Validação para pagamento único (sem parcelas)
    // Normalizar a data para string YYYY-MM-DD
    let scheduledDateStr: string;
    
    if (data.scheduledDate instanceof Date) {
      scheduledDateStr = normalizeDate(data.scheduledDate);
    } else {
      const dateStr = String(data.scheduledDate);
      // Tentar extrair diretamente da string ISO primeiro
      const extracted = extractDateFromISO(dateStr);
      if (extracted) {
        scheduledDateStr = extracted;
      } else {
        // Se não conseguir extrair, converter para Date e normalizar
        const scheduledDate = new Date(dateStr);
        if (isNaN(scheduledDate.getTime())) {
          ctx.addIssue({
            path: ['scheduledDate'],
            code: z.ZodIssueCode.custom,
            message: 'Data programada inválida.'
          });
          return;
        }
        scheduledDateStr = normalizeDate(scheduledDate);
      }
    }
    
    // Verificar se a data é válida (já normalizada)
    if (!scheduledDateStr || !/^\d{4}-\d{2}-\d{2}$/.test(scheduledDateStr)) {
      ctx.addIssue({
        path: ['scheduledDate'],
        code: z.ZodIssueCode.custom,
        message: 'Data programada inválida.'
      });
    } else {
      
      // Permitir hoje ou futuro (não pode ser anterior a hoje)
      // Comparar strings YYYY-MM-DD (ordem lexicográfica funciona para datas)
      if (scheduledDateStr < todayStr) {
        ctx.addIssue({
          path: ['scheduledDate'],
          code: z.ZodIssueCode.custom,
          message: 'Data programada não pode estar no passado. Selecione uma data de hoje ou futura.'
        });
      }
    }
  } else {
    // Se não tem parcelas nem scheduledDate, é obrigatório ter um dos dois
    ctx.addIssue({
      path: ['scheduledDate'],
      code: z.ZodIssueCode.custom,
      message: 'Data programada é obrigatória ou deve fornecer parcelas.'
    });
  }

  if (data.paymentMethod === 'PIX' && !data.pixKey) {
    ctx.addIssue({
      path: ['pixKey'],
      code: z.ZodIssueCode.custom,
      message: 'Chave PIX é obrigatória para pagamentos via PIX.'
    });
  }

  if (['TED', 'TRANSFER', 'TEF'].includes(data.paymentMethod) && (!data.bankName || !data.account)) {
    ctx.addIssue({
      path: ['bankName'],
      code: z.ZodIssueCode.custom,
      message: 'Banco e conta são obrigatórios para transferências bancárias.'
    });
  }
});

export const ExecutePaymentSchema = z.object({
  executedDate: z.coerce.date().optional(),
  status: scheduleStatusEnum.default('PAID'),
  notes: z.string().max(500).optional(),
  attachmentIds: z.array(z.string().uuid()).optional()
});

export const StatusTransitionSchema = z.object({
  status: paymentStatusEnum,
  notes: z.string().max(500).optional()
});

export const ListPaymentRequestsSchema = z.object({
  page: z.coerce.number().min(1).optional().default(1),
  limit: z.coerce.number().min(1).max(100).optional().default(10),
  status: z.union([paymentStatusEnum, z.array(paymentStatusEnum)]).optional(),
  requestType: z.union([paymentRequestTypeEnum, z.array(paymentRequestTypeEnum)]).optional(),
  paymentMethod: paymentMethodEnum.optional(),
  excludePaymentMethod: paymentMethodEnum.optional(), // Para excluir um método de pagamento
  search: z.string().max(200).optional(),
  costCenter: z.string().max(50).optional(),
  supplierName: z.string().max(150).optional(),
  dueStart: z.coerce.date().optional(),
  dueEnd: z.coerce.date().optional(),
  createdStart: z.coerce.date().optional(),
  createdEnd: z.coerce.date().optional(),
  amountMin: z.coerce.number().nonnegative().optional(),
  amountMax: z.coerce.number().nonnegative().optional(),
  sortBy: z.string().max(50).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional()
}).superRefine((data, ctx) => {
  if (data.dueStart && data.dueEnd && data.dueStart > data.dueEnd) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Data de vencimento inicial não pode ser depois da data final.',
      path: ['dueStart']
    });
  }
  if (data.createdStart && data.createdEnd && data.createdStart > data.createdEnd) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Data de criação inicial não pode ser depois da data final.',
      path: ['createdStart']
    });
  }
  if (data.amountMin !== undefined && data.amountMax !== undefined && data.amountMin > data.amountMax) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Valor mínimo não pode ser maior que o valor máximo.',
      path: ['amountMin']
    });
  }
});

export type CreatePaymentRequestInput = z.infer<typeof CreatePaymentRequestSchema>;
export type UpdatePaymentRequestInput = z.infer<typeof UpdatePaymentRequestSchema>;
export type BudgetEvaluationInput = z.infer<typeof BudgetEvaluationSchema>;
export type ComplianceReviewInput = z.infer<typeof ComplianceReviewSchema>;
export type SchedulePaymentInput = z.infer<typeof SchedulePaymentSchema>;
export type ExecutePaymentInput = z.infer<typeof ExecutePaymentSchema>;
export type StatusTransitionInput = z.infer<typeof StatusTransitionSchema>;
export type ListPaymentRequestsInput = z.infer<typeof ListPaymentRequestsSchema>;

export const DashboardFiltersSchema = z.object({
  requestType: z.union([paymentRequestTypeEnum, z.array(paymentRequestTypeEnum)]).optional(),
  status: z.union([paymentStatusEnum, z.array(paymentStatusEnum)]).optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  costCenter: z.string().max(50).optional(),
  departmentId: z.string().uuid().optional(),
  amountMin: z.coerce.number().nonnegative().optional(),
  amountMax: z.coerce.number().nonnegative().optional(),
  requesterId: z.string().uuid().optional()
}).superRefine((data, ctx) => {
  if (data.startDate && data.endDate && data.startDate > data.endDate) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Período inválido: data inicial maior que data final.',
      path: ['startDate']
    });
  }
  if (data.amountMin !== undefined && data.amountMax !== undefined && data.amountMin > data.amountMax) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Valor mínimo não pode ser maior que o valor máximo.',
      path: ['amountMin']
    });
  }
});

export type DashboardFiltersInput = z.infer<typeof DashboardFiltersSchema>;

