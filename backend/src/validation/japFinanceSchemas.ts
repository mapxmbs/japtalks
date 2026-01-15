import { z } from 'zod';

// Funções auxiliares de validação
const validateAgencyFormat = (agency: string | undefined | null): boolean => {
  if (!agency) return false;
  
  const cleaned = agency.trim();
  
  // Aceita apenas números e hífen
  if (!/^[\d-]+$/.test(cleaned)) return false;
  
  // Remove hífen para contar dígitos
  const digits = cleaned.replace(/-/g, '');
  
  // Deve ter pelo menos 4 dígitos e no máximo 6 dígitos
  if (digits.length < 4 || digits.length > 6) return false;
  
  // Se tiver hífen, deve ter formato XXXX-X (4 dígitos, hífen, 1 dígito)
  if (cleaned.includes('-')) {
    const parts = cleaned.split('-');
    if (parts.length !== 2) return false;
    if (!parts[0] || !parts[1] || parts[0].length !== 4 || parts[1].length !== 1) return false;
  }
  
  return true;
};

const validateAccountFormat = (account: string | undefined | null): boolean => {
  if (!account) return false;
  
  const cleaned = account.trim();
  
  // Aceita apenas números, hífen e barra
  if (!/^[\d/-]+$/.test(cleaned)) return false;
  
  // Remove caracteres especiais para contar dígitos
  const digits = cleaned.replace(/[-\/]/g, '');
  
  // Deve ter pelo menos 5 dígitos e no máximo 12 dígitos
  if (digits.length < 5 || digits.length > 12) return false;
  
  // Se tiver hífen ou barra, deve ter formato válido (números-separador-dígito verificador)
  if (cleaned.includes('-') || cleaned.includes('/')) {
    const separator = cleaned.includes('-') ? '-' : '/';
    const parts = cleaned.split(separator);
    if (parts.length !== 2) return false;
    // Primeira parte deve ter pelo menos 4 dígitos, segunda parte deve ter 1 dígito
    if (!parts[0] || !parts[1] || parts[0].length < 4 || parts[1].length !== 1) return false;
  }
  
  return true;
};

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
const paymentMethodEnum = z.enum(['PIX', 'BOLETO', 'CARD', 'TED', 'TRANSFER', 'TEF', 'ENCONTRO_DE_CONTAS', 'ARQUIVO_BANCARIO']);
const complianceStatusEnum = z.enum(['PENDING', 'APPROVED', 'REJECTED']);
const scheduleStatusEnum = z.enum(['PENDING', 'SCHEDULED', 'PAID', 'CANCELED']);

const PaymentRequestItemSchema = z.object({
  item: z.string().min(1, 'Item é obrigatório.').max(200),
  itemId: z.string().uuid().optional(),
  itemCode: z.string().max(50).optional(),
  itemCategory: z.string().max(100).optional(),
  amount: z.coerce.number().positive('Valor do item deve ser maior que zero'),
});

const InstallmentSchema = z.object({
  installmentNumber: z.number().int().positive(),
  amount: z.coerce.number().positive(),
  dueDate: z.coerce.date(),
  isDownPayment: z.boolean().optional().default(false),
});

export const CreatePaymentRequestSchema = z.object({
  requestType: paymentRequestTypeEnum,
  expenseType: z.string().max(150).optional().or(z.literal('')).optional(),
  costCenter: z.preprocess(
    (val) => (val === '' || val === null ? undefined : val),
    z.string().min(2).max(50).optional()
  ),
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
  departmentId: z.string({ required_error: 'Departamento é obrigatório.' })
    .refine((val) => {
      // Permite UUID válido ou o valor especial 'COMPRAS_GASTOS_2025'
      if (val === 'COMPRAS_GASTOS_2025') return true;
      // Valida UUID usando regex
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      return uuidRegex.test(val);
    }, { message: 'Departamento deve ser um UUID válido ou "Compras e gastos 2025".' }),
  item: z.string().min(1, 'Item é obrigatório.').max(200).optional(),
  itemId: z.string().uuid().optional(),
  itemCode: z.string().max(50).optional(),
  itemCategory: z.string().max(100).optional(),
  itemCompany: z.string().max(150).optional(),
  expenseUnitId: z.string().uuid({ message: 'Unidade da despesa deve ser um UUID válido.' }).optional(),
  paymentMethod: paymentMethodEnum.optional(),
  isUnaccountedExpense: z.boolean().optional().default(false),
  isBatchRequest: z.boolean().optional().default(false),
  isAlreadyPaid: z.boolean().optional().default(false),
  executedDate: z.coerce.date().optional(), // Data de pagamento quando isAlreadyPaid = true
  invoiceLaunched: z.boolean().optional().default(false), // Indica se a NF foi lançada no sistema contábil
  items: z.array(PaymentRequestItemSchema).optional(),
  installments: z.array(InstallmentSchema).optional(),
  // Campos bancários
  bankName: z.string().max(120).optional(),
  agency: z.string().max(20).optional(),
  account: z.string().max(30).optional(),
  pixKey: z.string().max(120).optional(),
  beneficiaryName: z.string().max(150).optional(),
  cardLastDigits: z.string().max(4).optional(),
  // Campos específicos para impostos
  taxType: z.enum(['A_RECOLHER', 'RETIDO']).optional(),
  taxSubtype: z.enum(['FISICO', 'JURIDICO']).optional(),
}).superRefine((data, ctx) => {
  // Validação condicional: costCenter é obrigatório exceto quando departmentId é 'COMPRAS_GASTOS_2025'
  if (data.departmentId !== 'COMPRAS_GASTOS_2025') {
    if (!data.costCenter || data.costCenter.trim().length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Centro de custo é obrigatório e deve ter pelo menos 2 caracteres.',
        path: ['costCenter'],
      });
    }
  }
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
  // Usa UTC para garantir consistência independente do timezone do servidor
  const normalizeDate = (date: Date | string, useUTC: boolean = true): string => {
    // Se for string, tentar extrair diretamente (isso evita problemas de timezone)
    if (typeof date === 'string') {
      const extracted = extractDateFromISO(date);
      if (extracted) return extracted;
      // Se não conseguir extrair, converter para Date
      date = new Date(date);
    }
    
    // Para Date, usar UTC para garantir consistência
    // Isso garante que a data seja interpretada corretamente independente do timezone do servidor
    const year = useUTC ? date.getUTCFullYear() : date.getFullYear();
    const month = String((useUTC ? date.getUTCMonth() : date.getMonth()) + 1).padStart(2, '0');
    const day = String(useUTC ? date.getUTCDate() : date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // No JAPPAY (requestType === 'SUPPLIER'), fornecedor é obrigatório
  // Exceto quando o item for "EMPRÉSTIMO COLABORADORES", "LIQUIDO RESCISÕES" ou quando o método de pagamento for cartão de crédito
  if (data.requestType === 'SUPPLIER') {
    // Verificar se o item é "EMPRÉSTIMO COLABORADORES" ou "LIQUIDO RESCISÕES" (case-insensitive, sem acentos)
    const itemNormalized = data.item?.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') || '';
    const isEmprestimoColaboradores = itemNormalized.includes('EMPRESTIMO') && itemNormalized.includes('COLABORADORES');
    const isLiquidoRescisoes = itemNormalized.includes('LIQUIDO') && itemNormalized.includes('RESCISOES');
    const isCardPayment = data.paymentMethod === 'CARD';
    const shouldSkipSupplierValidation = isEmprestimoColaboradores || isLiquidoRescisoes || isCardPayment;
    
    if (!shouldSkipSupplierValidation) {
      if (!data.supplierName || (typeof data.supplierName === 'string' && !data.supplierName.trim())) {
        ctx.addIssue({
          path: ['supplierName'],
          code: z.ZodIssueCode.custom,
          message: 'Fornecedor é obrigatório no JAPPAY.'
        });
      }
      
      if (!data.supplierCnpj || (typeof data.supplierCnpj === 'string' && !data.supplierCnpj.trim())) {
        ctx.addIssue({
          path: ['supplierCnpj'],
          code: z.ZodIssueCode.custom,
          message: 'CNPJ é obrigatório no JAPPAY.'
        });
      } else if (data.supplierCnpj) {
        // Validar formato do CNPJ quando fornecido
        const digitsOnly = data.supplierCnpj.replace(/[^\d]/g, '');
        if (digitsOnly.length !== 14) {
          ctx.addIssue({
            path: ['supplierCnpj'],
            code: z.ZodIssueCode.custom,
            message: 'CNPJ deve ter 14 dígitos.'
          });
        }
      }
    } else if (data.supplierCnpj) {
      // Se CNPJ foi preenchido mesmo sendo opcional, validar formato
      const digitsOnly = data.supplierCnpj.replace(/[^\d]/g, '');
      if (digitsOnly.length !== 14) {
        ctx.addIssue({
          path: ['supplierCnpj'],
          code: z.ZodIssueCode.custom,
          message: 'CNPJ deve ter 14 dígitos.'
        });
      }
    }
  }
  
  // Número NF obrigatório apenas se houver fornecedor preenchido e não for despesa não contabilizada
  const hasSupplier = data.supplierName && typeof data.supplierName === 'string' && data.supplierName.trim().length > 0;
  if (hasSupplier && (!data.documentNumber || (typeof data.documentNumber === 'string' && !data.documentNumber.trim())) && !data.isUnaccountedExpense) {
    ctx.addIssue({
      path: ['documentNumber'],
      code: z.ZodIssueCode.custom,
      message: 'Número do documento é obrigatório quando há fornecedor.'
    });
  }

  // Validação para solicitações em lote
  if (data.isBatchRequest) {
    // items é obrigatório e não pode estar vazio
    if (!data.items || data.items.length === 0) {
      ctx.addIssue({
        path: ['items'],
        code: z.ZodIssueCode.custom,
        message: 'Para solicitações em lote, é necessário pelo menos um item.'
      });
    } else {
      // Validar que soma dos valores dos itens = valor total
      const totalItems = data.items.reduce((sum, item) => sum + Number(item.amount), 0);
      const totalAmount = Number(data.amount);
      const tolerance = 0.01; // Tolerância para arredondamento

      if (Math.abs(totalItems - totalAmount) > tolerance) {
        ctx.addIssue({
          path: ['items'],
          code: z.ZodIssueCode.custom,
          message: `A soma dos valores dos itens (${totalItems.toFixed(2)}) deve igualar o valor total (${totalAmount.toFixed(2)}).`
        });
      }

      // Validar que todos os itens têm item preenchido
      data.items.forEach((item, index) => {
        if (!item.item || item.item.trim().length === 0) {
          ctx.addIssue({
            path: ['items', index, 'item'],
            code: z.ZodIssueCode.custom,
            message: 'Item é obrigatório.'
          });
        }
      });
    }

    // item não é obrigatório quando isBatchRequest é true
    // (já validado acima que items é obrigatório)
  } else {
    // Para solicitações normais, item é obrigatório
    if (!data.item || (typeof data.item === 'string' && data.item.trim().length === 0)) {
      ctx.addIssue({
        path: ['item'],
        code: z.ZodIssueCode.custom,
        message: 'Item é obrigatório.'
      });
    }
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

  // Validações específicas para pagamento já realizado
  if (data.isAlreadyPaid) {
    // Forma de pagamento é obrigatória quando isAlreadyPaid = true
    if (!data.paymentMethod) {
      ctx.addIssue({
        path: ['paymentMethod'],
        code: z.ZodIssueCode.custom,
        message: 'Forma de pagamento é obrigatória para pagamentos já realizados.'
      });
    }

    // Data de execução é obrigatória quando isAlreadyPaid = true (ou usar data atual)
    // Não vamos forçar, mas vamos validar se fornecida
    if (data.executedDate && data.executedDate > new Date()) {
      ctx.addIssue({
        path: ['executedDate'],
        code: z.ZodIssueCode.custom,
        message: 'Data de pagamento não pode ser futura.'
      });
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

  // Validar dueDate (obrigatório exceto para cartão e encontro de contas)
  if (data.paymentMethod !== 'CARD' && data.paymentMethod !== 'ENCONTRO_DE_CONTAS' && !data.dueDate) {
    ctx.addIssue({
      path: ['dueDate'],
      code: z.ZodIssueCode.custom,
      message: 'Data limite de pagamento é obrigatória.'
    });
  }

  // Validar que dueDate não está no passado (exceto para cartão, encontro de contas ou pagamento já realizado)
  if (data.dueDate && data.paymentMethod !== 'CARD' && data.paymentMethod !== 'ENCONTRO_DE_CONTAS' && !data.isAlreadyPaid) {
    // Usar UTC para garantir consistência independente do timezone do servidor
    const now = new Date();
    const todayUTC = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const todayStr = normalizeDate(todayUTC, true);
    
    // Normalizar a data recebida
    let dueDateStr: string;
    if (data.dueDate instanceof Date) {
      const utcDate = new Date(Date.UTC(
        data.dueDate.getUTCFullYear(),
        data.dueDate.getUTCMonth(),
        data.dueDate.getUTCDate()
      ));
      dueDateStr = normalizeDate(utcDate, true);
    } else {
      const dateStr = String(data.dueDate);
      const extracted = extractDateFromISO(dateStr);
      if (extracted) {
        dueDateStr = extracted;
      } else {
        const dueDate = new Date(dateStr);
        if (isNaN(dueDate.getTime())) {
          ctx.addIssue({
            path: ['dueDate'],
            code: z.ZodIssueCode.custom,
            message: 'Data limite de pagamento inválida.'
          });
          return;
        }
        const utcDate = new Date(Date.UTC(
          dueDate.getUTCFullYear(),
          dueDate.getUTCMonth(),
          dueDate.getUTCDate()
        ));
        dueDateStr = normalizeDate(utcDate, true);
      }
    }
    
    // Comparar strings YYYY-MM-DD (ordem lexicográfica funciona para datas)
    if (dueDateStr < todayStr) {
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

  if (['TED', 'TRANSFER', 'TEF'].includes(data.paymentMethod || '')) {
    if (!data.bankName || !data.bankName.trim()) {
      ctx.addIssue({
        path: ['bankName'],
        code: z.ZodIssueCode.custom,
        message: 'Banco é obrigatório para transferências bancárias.'
      });
    }
    
    if (!data.agency || !data.agency.trim()) {
      ctx.addIssue({
        path: ['agency'],
        code: z.ZodIssueCode.custom,
        message: 'Agência é obrigatória para transferências bancárias.'
      });
    } else if (!validateAgencyFormat(data.agency)) {
      ctx.addIssue({
        path: ['agency'],
        code: z.ZodIssueCode.custom,
        message: 'Agência inválida. Use o formato 0000 ou 0000-0'
      });
    }
    
    if (!data.account || !data.account.trim()) {
      ctx.addIssue({
        path: ['account'],
        code: z.ZodIssueCode.custom,
        message: 'Conta é obrigatória para transferências bancárias.'
      });
    } else if (!validateAccountFormat(data.account)) {
      ctx.addIssue({
        path: ['account'],
        code: z.ZodIssueCode.custom,
        message: 'Conta inválida. Use o formato 00000-0 ou 00000/0'
      });
    }
  }

  // Validação para campos de imposto: subtipo é obrigatório quando tipo é A_RECOLHER
  if (data.taxType === 'A_RECOLHER' && !data.taxSubtype) {
    ctx.addIssue({
      path: ['taxSubtype'],
      code: z.ZodIssueCode.custom,
      message: 'Subtipo do imposto é obrigatório quando o tipo é "A Recolher".'
    });
  }

});

export const UpdatePaymentRequestSchema = z.object({
  expenseType: z.string().min(3).max(150).optional(), // Mantido opcional para compatibilidade com dados existentes
  costCenter: z.preprocess(
    (val) => (val === '' || val === null ? undefined : val),
    z.string().min(2).max(50).optional()
  ),
  supplierName: z.preprocess(
    (val) => (val === '' || val === null ? undefined : val),
    z.string().max(150).optional()
  ),
  supplierCnpj: z.preprocess(
    (val) => (val === '' || val === null ? undefined : val),
    z.string()
      .refine((val) => {
        if (!val) return true; // Opcional quando não fornecido
        // Aceita CNPJ com ou sem formatação (apenas dígitos ou formatado)
        const digitsOnly = val.replace(/[^\d]/g, '');
        return digitsOnly.length === 14;
      }, 'CNPJ deve ter 14 dígitos')
      .optional()
  ),
  documentNumber: z.preprocess(
    (val) => (val === '' || val === null ? undefined : val),
    z.string().max(100).optional()
  ),
  amount: z.coerce.number().positive().optional(),
  dueDate: z.coerce.date().optional(),
  description: z.preprocess(
    (val) => (val === '' || val === null ? undefined : val),
    z.string().max(2000).optional()
  ),
  status: paymentStatusEnum.optional(),
  budgetRequired: z.boolean().optional(),
  attachmentIds: z.array(z.string().uuid()).optional(),
  // Novos campos adicionados para edição
  departmentId: z.preprocess(
    (val) => (val === '' || val === null ? undefined : val),
    z.string()
      .refine((val) => {
        if (!val) return true; // Opcional quando não fornecido
        // Permite UUID válido ou o valor especial 'COMPRAS_GASTOS_2025'
        if (val === 'COMPRAS_GASTOS_2025') return true;
        // Valida UUID usando regex
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        return uuidRegex.test(val);
      }, { message: 'Departamento deve ser um UUID válido ou "Compras e gastos 2025".' })
      .optional()
  ),
  item: z.preprocess(
    (val) => (val === '' || val === null ? undefined : val),
    z.string().min(1).max(200).optional()
  ),
  itemId: z.preprocess(
    (val) => (val === '' || val === null ? undefined : val),
    z.string().uuid().optional()
  ),
  itemCode: z.preprocess(
    (val) => (val === '' || val === null ? undefined : val),
    z.string().max(50).optional()
  ),
  itemCategory: z.preprocess(
    (val) => (val === '' || val === null ? undefined : val),
    z.string().max(100).optional()
  ),
  itemCompany: z.preprocess(
    (val) => (val === '' || val === null ? undefined : val),
    z.string().max(150).optional()
  ),
  expenseUnitId: z.preprocess(
    (val) => (val === '' || val === null ? undefined : val),
    z.string().uuid().optional()
  ),
  paymentMethod: paymentMethodEnum.optional(),
  isUnaccountedExpense: z.boolean().optional(),
  invoiceLaunched: z.boolean().optional()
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
  // Usa UTC para garantir consistência independente do timezone do servidor
  const normalizeDate = (date: Date | string, useUTC: boolean = true): string => {
    // Se for string, tentar extrair diretamente (isso evita problemas de timezone)
    if (typeof date === 'string') {
      const extracted = extractDateFromISO(date);
      if (extracted) return extracted;
      // Se não conseguir extrair, converter para Date
      date = new Date(date);
    }
    
    // Para Date, usar UTC para garantir consistência
    // Isso garante que a data seja interpretada corretamente independente do timezone do servidor
    const year = useUTC ? date.getUTCFullYear() : date.getFullYear();
    const month = String((useUTC ? date.getUTCMonth() : date.getMonth()) + 1).padStart(2, '0');
    const day = String(useUTC ? date.getUTCDate() : date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Criar data de hoje usando UTC para evitar problemas de timezone
  // Usar UTC garante que a comparação seja consistente independente do timezone do servidor
  const now = new Date();
  const todayUTC = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const todayStr = normalizeDate(todayUTC);

  // Se tem parcelas, validar cada uma
  if (data.installments && data.installments.length > 0) {
    data.installments.forEach((installment, index) => {
      // Normalizar a data para string YYYY-MM-DD
      // Se for string ISO, extrair diretamente a parte da data antes de converter
      let scheduledDateStr: string;
      
      if (installment.scheduledDate instanceof Date) {
        // Se for Date, usar UTC para garantir consistência
        const utcDate = new Date(Date.UTC(
          installment.scheduledDate.getUTCFullYear(),
          installment.scheduledDate.getUTCMonth(),
          installment.scheduledDate.getUTCDate()
        ));
        scheduledDateStr = normalizeDate(utcDate);
      } else {
        const dateStr = String(installment.scheduledDate);
        // Tentar extrair diretamente da string ISO primeiro (isso evita problemas de timezone)
        const extracted = extractDateFromISO(dateStr);
        if (extracted) {
          scheduledDateStr = extracted;
        } else {
          // Se não conseguir extrair, converter para Date e normalizar usando UTC
          const scheduledDate = new Date(dateStr);
          if (isNaN(scheduledDate.getTime())) {
            ctx.addIssue({
              path: ['installments', index, 'scheduledDate'],
              code: z.ZodIssueCode.custom,
              message: 'Data programada inválida.'
            });
            return;
          }
          // Usar UTC para garantir que a data seja interpretada corretamente
          const utcDate = new Date(Date.UTC(
            scheduledDate.getUTCFullYear(),
            scheduledDate.getUTCMonth(),
            scheduledDate.getUTCDate()
          ));
          scheduledDateStr = normalizeDate(utcDate);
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
      // Se for Date, usar UTC para garantir consistência
      const utcDate = new Date(Date.UTC(
        data.scheduledDate.getUTCFullYear(),
        data.scheduledDate.getUTCMonth(),
        data.scheduledDate.getUTCDate()
      ));
      scheduledDateStr = normalizeDate(utcDate);
    } else {
      const dateStr = String(data.scheduledDate);
      // Tentar extrair diretamente da string ISO primeiro (isso evita problemas de timezone)
      const extracted = extractDateFromISO(dateStr);
      if (extracted) {
        scheduledDateStr = extracted;
      } else {
        // Se não conseguir extrair, converter para Date e normalizar usando UTC
        const scheduledDate = new Date(dateStr);
        if (isNaN(scheduledDate.getTime())) {
          ctx.addIssue({
            path: ['scheduledDate'],
            code: z.ZodIssueCode.custom,
            message: 'Data programada inválida.'
          });
          return;
        }
        // Usar UTC para garantir que a data seja interpretada corretamente
        const utcDate = new Date(Date.UTC(
          scheduledDate.getUTCFullYear(),
          scheduledDate.getUTCMonth(),
          scheduledDate.getUTCDate()
        ));
        scheduledDateStr = normalizeDate(utcDate);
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

  if (['TED', 'TRANSFER', 'TEF'].includes(data.paymentMethod)) {
    if (!data.bankName || !data.bankName.trim()) {
      ctx.addIssue({
        path: ['bankName'],
        code: z.ZodIssueCode.custom,
        message: 'Banco é obrigatório para transferências bancárias.'
      });
    }
    
    if (!data.agency || !data.agency.trim()) {
      ctx.addIssue({
        path: ['agency'],
        code: z.ZodIssueCode.custom,
        message: 'Agência é obrigatória para transferências bancárias.'
      });
    } else if (!validateAgencyFormat(data.agency)) {
      ctx.addIssue({
        path: ['agency'],
        code: z.ZodIssueCode.custom,
        message: 'Agência inválida. Use o formato 0000 ou 0000-0'
      });
    }
    
    if (!data.account || !data.account.trim()) {
      ctx.addIssue({
        path: ['account'],
        code: z.ZodIssueCode.custom,
        message: 'Conta é obrigatória para transferências bancárias.'
      });
    } else if (!validateAccountFormat(data.account)) {
      ctx.addIssue({
        path: ['account'],
        code: z.ZodIssueCode.custom,
        message: 'Conta inválida. Use o formato 00000-0 ou 00000/0'
      });
    }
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

