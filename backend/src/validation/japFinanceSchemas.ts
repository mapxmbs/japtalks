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
  'DRAFT',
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
const paymentMethodEnum = z.enum(['PIX', 'BOLETO', 'CARD', 'TED', 'TRANSFER', 'TEF', 'ENCONTRO_DE_CONTAS', 'ARQUIVO_BANCARIO', 'DINHEIRO', 'DINHEIRO_LOGISTICA', 'DEBITO_AUTOMATICO']);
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
  // Campos específicos para RPA (Recibo de Pagamento a Autônomo)
  physicalPersonName: z.preprocess(
    (val) => (val === '' || val === null ? undefined : val),
    z.string().max(150).optional()
  ),
  cpf: z.preprocess(
    (val) => (val === '' || val === null ? undefined : val),
    z.string()
      .optional()
      .refine((val) => {
        if (!val) return true; // Opcional quando não fornecido
        // Aceita CPF com ou sem formatação (apenas dígitos ou formatado)
        const digitsOnly = val.replace(/[^\d]/g, '');
        return digitsOnly.length === 11;
      }, 'CPF deve ter 11 dígitos')
  ),
  amount: z.coerce.number().nonnegative(), // Permite 0 para rascunhos; validação de positivo no superRefine
  dueDate: z.coerce.date().optional(),
  description: z.string().max(5000).optional(),
  budgetRequired: z.boolean().optional(),
  attachmentIds: z.array(z.string().uuid()).optional(),
  // Novos campos
  departmentId: z.string().optional()
    .refine((val) => {
      if (!val) return true; // Opcional para rascunhos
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
  itemCompany: z.string().max(150).optional().refine(
    (val) => !val || ['JAPURA', 'MSM', 'MM Enterprise'].includes(val),
    { message: 'Empresa deve ser JAPURA, MSM ou MM Enterprise' }
  ),
  expenseUnitId: z.string().uuid({ message: 'Unidade da despesa deve ser um UUID válido.' }).optional(),
  paymentMethod: paymentMethodEnum.optional(),
  isUnaccountedExpense: z.boolean().optional().default(false),
  isUnplannedExpense: z.boolean().optional().default(false),
  unplannedJustification: z.string().min(20, 'Justificativa deve ter no mínimo 20 caracteres.').max(2000).optional(),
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
  // Rascunho - quando true, pula validações obrigatórias
  isDraft: z.boolean().optional().default(false),
}).superRefine((data, ctx) => {
  // Rascunhos não precisam de validações obrigatórias
  if (data.isDraft) return;

  // Validação: justificativa obrigatória para despesa não prevista
  if (data.isUnplannedExpense && (!data.unplannedJustification || data.unplannedJustification.trim().length < 20)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Justificativa é obrigatória para despesa não prevista (mínimo 20 caracteres).',
      path: ['unplannedJustification'],
    });
  }

  // Validação: amount deve ser positivo (não-rascunho)
  if (!data.amount || data.amount <= 0) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Valor deve ser maior que zero.',
      path: ['amount'],
    });
  }

  // Validação: departmentId obrigatório (não-rascunho)
  if (!data.departmentId) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Departamento é obrigatório.',
      path: ['departmentId'],
    });
    return; // Sem departamento, não dá para continuar as validações abaixo
  }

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


  // No JAPPAY (requestType === 'SUPPLIER'), fornecedor é obrigatório
  // Exceto quando o item for "EMPRÉSTIMO COLABORADORES", "LIQUIDO RESCISÕES", "IMPOSTOS FEDERAIS", "FGTS" ou quando o método de pagamento for cartão de crédito
  // Nota: Para IMPOSTOS FEDERAIS e FGTS, a validação do departamento (DP Japurá ou DP MSM) é feita no service
  // Nota: Para departamentos "Fiscal Japurá" e "Fiscal MSM", fornecedor e CNPJ são opcionais (validação feita no service)
  // IMPORTANTE: A validação de obrigatoriedade de fornecedor e CNPJ é feita no service, pois o schema não tem acesso ao nome do departamento
  // O schema apenas valida o formato quando os campos são fornecidos
  if (data.requestType === 'SUPPLIER') {
    // Verificar se o item é "EMPRÉSTIMO COLABORADORES", "LIQUIDO RESCISÕES", "IMPOSTOS FEDERAIS", "FGTS", "RPA" ou "ISS" (case-insensitive, sem acentos)
    const itemNormalized = data.item?.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') || '';
    const isEmprestimoColaboradores = itemNormalized.includes('EMPRESTIMO') && itemNormalized.includes('COLABORADORES');
    const isLiquidoRescisoes = itemNormalized.includes('LIQUIDO') && itemNormalized.includes('RESCISOES');
    const isImpostosFederais = itemNormalized.includes('IMPOSTOS') && itemNormalized.includes('FEDERAIS');
    const isFGTS = itemNormalized.includes('FGTS');
    const isRPA = itemNormalized.includes('RPA');
    const isPensaoAlimenticia = itemNormalized.includes('PENSAO') && itemNormalized.includes('ALIMENTICIA');
    const isPhysicalPersonItem = isRPA || isPensaoAlimenticia;
    const isISSItem = (itemNormalized.includes('ISS') && itemNormalized.includes('PROPRIO')) || (itemNormalized.includes('ISS') && itemNormalized.includes('RETIDO'));
    const isCardPayment = data.paymentMethod === 'CARD';
    const shouldSkipSupplierValidation = isEmprestimoColaboradores || isLiquidoRescisoes || isImpostosFederais || isFGTS || isPhysicalPersonItem || isISSItem || isCardPayment;
    
    // A validação de obrigatoriedade é feita no service (que tem acesso ao nome do departamento)
    // Aqui apenas validamos o formato quando os campos são fornecidos
    if (data.supplierCnpj && data.supplierCnpj.trim()) {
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
    
    // Validação específica para itens de pessoa física (RPA e PENSÃO ALIMENTÍCIA)
    if (isPhysicalPersonItem) {
      if (!data.physicalPersonName || (typeof data.physicalPersonName === 'string' && !data.physicalPersonName.trim())) {
        ctx.addIssue({
          path: ['physicalPersonName'],
          code: z.ZodIssueCode.custom,
          message: 'Nome da pessoa física é obrigatório.'
        });
      }
      
      if (!data.cpf || (typeof data.cpf === 'string' && !data.cpf.trim())) {
        ctx.addIssue({
          path: ['cpf'],
          code: z.ZodIssueCode.custom,
          message: 'CPF é obrigatório.'
        });
      } else if (data.cpf && data.cpf.trim()) {
        const digitsOnly = data.cpf.replace(/[^\d]/g, '');
        if (digitsOnly.length !== 11) {
          ctx.addIssue({
            path: ['cpf'],
            code: z.ZodIssueCode.custom,
            message: 'CPF deve ter 11 dígitos.'
          });
        }
      }
    }
    
    // Para casos onde sabemos que é opcional (EMPRÉSTIMO, LIQUIDO RESCISÕES, IMPOSTOS FEDERAIS, FGTS, RPA, CARD),
    // não exigimos no schema. Para outros casos, a validação de obrigatoriedade será feita no service.
    // Isso permite que departamentos como "Fiscal Japurá" e "Fiscal MSM" sejam tratados corretamente no service.
    if (!shouldSkipSupplierValidation) {
      // Não validamos obrigatoriedade aqui - deixamos o service fazer essa validação
      // pois o service tem acesso ao nome do departamento para verificar se é Fiscal Japurá/MSM
    }
  }
  
  // Número NF obrigatório apenas se houver fornecedor preenchido e não for despesa não contabilizada
  // Exceto para RPA, ISS, e departamentos DP Japurá/MSM e Fiscal Japurá/MSM
  // NOTA: A validação completa de obrigatoriedade do número do documento é feita no service,
  // pois o schema não tem acesso ao nome do departamento para verificar se é DP Japurá/MSM ou Fiscal Japurá/MSM.
  // O schema apenas valida o formato quando o campo é fornecido.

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

  // Validar dueDate (obrigatório exceto para cartão, dinheiro e encontro de contas)
  if (data.paymentMethod !== 'CARD' && data.paymentMethod !== 'DINHEIRO' && data.paymentMethod !== 'ENCONTRO_DE_CONTAS' && !data.dueDate) {
    ctx.addIssue({
      path: ['dueDate'],
      code: z.ZodIssueCode.custom,
      message: 'Data limite de pagamento é obrigatória.'
    });
  }

  // Validar formato da data (mas permitir datas no passado)
  // Nota: Datas no passado são permitidas, mas o frontend deve mostrar um aviso
  if (data.dueDate && data.paymentMethod !== 'CARD' && data.paymentMethod !== 'DINHEIRO' && data.paymentMethod !== 'ENCONTRO_DE_CONTAS' && !data.isAlreadyPaid) {
    // Validar apenas se a data é válida (não verificar se está no passado)
    let dueDate: Date;
    if (data.dueDate instanceof Date) {
      dueDate = data.dueDate;
    } else {
      const dateStr = String(data.dueDate);
      const extracted = extractDateFromISO(dateStr);
      if (extracted) {
        dueDate = new Date(extracted);
      } else {
        dueDate = new Date(dateStr);
      }
    }
    
    if (isNaN(dueDate.getTime())) {
      ctx.addIssue({
        path: ['dueDate'],
        code: z.ZodIssueCode.custom,
        message: 'Data limite de pagamento inválida.'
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
  // Campos específicos para RPA (Recibo de Pagamento a Autônomo)
  physicalPersonName: z.preprocess(
    (val) => (val === '' || val === null ? undefined : val),
    z.string().max(150).optional()
  ),
  cpf: z.preprocess(
    (val) => (val === '' || val === null ? undefined : val),
    z.string()
      .refine((val) => {
        if (!val) return true; // Opcional quando não fornecido
        // Aceita CPF com ou sem formatação (apenas dígitos ou formatado)
        const digitsOnly = val.replace(/[^\d]/g, '');
        return digitsOnly.length === 11;
      }, 'CPF deve ter 11 dígitos')
      .optional()
  ),
  amount: z.coerce.number().positive().optional(),
  dueDate: z.coerce.date().optional(),
  description: z.preprocess(
    (val) => (val === '' || val === null ? undefined : val),
    z.string().max(5000).optional()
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
    z.string().max(150).optional().refine(
      (val) => !val || ['JAPURA', 'MSM', 'MM Enterprise'].includes(val),
      { message: 'Empresa deve ser JAPURA, MSM ou MM Enterprise' }
    )
  ),
  expenseUnitId: z.preprocess(
    (val) => (val === '' || val === null ? undefined : val),
    z.string().uuid().optional()
  ),
  paymentMethod: paymentMethodEnum.optional(),
  isUnaccountedExpense: z.boolean().optional(),
  isUnplannedExpense: z.boolean().optional(),
  unplannedJustification: z.string().min(20).max(2000).optional(),
  invoiceLaunched: z.boolean().optional(),
  // Campos bancários
  bankName: z.preprocess(
    (val) => (val === '' || val === null ? undefined : val),
    z.string().max(100).optional()
  ),
  agency: z.preprocess(
    (val) => (val === '' || val === null ? undefined : val),
    z.string().max(20).optional()
  ),
  account: z.preprocess(
    (val) => (val === '' || val === null ? undefined : val),
    z.string().max(30).optional()
  ),
  pixKey: z.preprocess(
    (val) => (val === '' || val === null ? undefined : val),
    z.string().max(100).optional()
  ),
  beneficiaryName: z.preprocess(
    (val) => (val === '' || val === null ? undefined : val),
    z.string().max(150).optional()
  ),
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
  // Se tem parcelas, validar cada uma
  if (data.installments && data.installments.length > 0) {
    data.installments.forEach((installment, index) => {
      // Validar se a data é válida
      const scheduledDate = installment.scheduledDate instanceof Date 
        ? installment.scheduledDate 
        : new Date(installment.scheduledDate);
      
      if (isNaN(scheduledDate.getTime())) {
        ctx.addIssue({
          path: ['installments', index, 'scheduledDate'],
          code: z.ZodIssueCode.custom,
          message: 'Data programada inválida.'
        });
      }
      // Validação de data passada removida: agora é permitido agendar pagamentos em datas passadas
    });
  } else if (data.scheduledDate) {
    // Validação para pagamento único (sem parcelas)
    const scheduledDate = data.scheduledDate instanceof Date 
      ? data.scheduledDate 
      : new Date(data.scheduledDate);
    
    if (isNaN(scheduledDate.getTime())) {
      ctx.addIssue({
        path: ['scheduledDate'],
        code: z.ZodIssueCode.custom,
        message: 'Data programada inválida.'
      });
    }
    // Validação de data passada removida: agora é permitido agendar pagamentos em datas passadas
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
  attachmentIds: z.array(z.string().uuid()).optional(),
  paidAmount: z.coerce.number().positive().optional(),
});

export const UpdatePaymentSchema = z.object({
  executedDate: z.coerce.date().optional(),
  paidAmount: z.coerce.number().positive().optional(),
  notes: z.string().max(500).optional(),
  paymentMethod: z.enum(['PIX', 'BOLETO', 'CARD', 'TED', 'TRANSFER', 'TEF', 'ENCONTRO_DE_CONTAS', 'ARQUIVO_BANCARIO', 'DINHEIRO', 'DINHEIRO_LOGISTICA']).optional(),
});

export const UpdateInstallmentSchema = z.object({
  paidAt: z.coerce.date().optional(),
  paidAmount: z.coerce.number().positive().optional(),
  dueDate: z.coerce.date().optional(),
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
  paidStart: z.coerce.date().optional(),
  paidEnd: z.coerce.date().optional(),
  amountMin: z.coerce.number().nonnegative().optional(),
  amountMax: z.coerce.number().nonnegative().optional(),
  sortBy: z.string().max(50).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
  invoiceLaunched: z.preprocess(
    (val) => {
      if (val === 'true' || val === true) return true;
      if (val === 'false' || val === false) return false;
      return undefined;
    },
    z.boolean().optional()
  ),
  isUnplannedExpense: z.preprocess(
    (val) => {
      if (val === 'true' || val === true) return true;
      if (val === 'false' || val === false) return false;
      return undefined;
    },
    z.boolean().optional()
  ),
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
  if (data.paidStart && data.paidEnd && data.paidStart > data.paidEnd) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Data de pagamento inicial não pode ser depois da data final.',
      path: ['paidStart']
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

