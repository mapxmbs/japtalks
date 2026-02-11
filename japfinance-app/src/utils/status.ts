import {
  PaymentBudgetStatus,
  PaymentComplianceStatus,
  PaymentRequest,
  PaymentRequestStatus,
  PaymentScheduleStatus,
} from '../services/types';

/**
 * Status de exibição que estende o PaymentRequestStatus com valores visuais extras.
 * Esses valores NÃO existem no banco de dados, são apenas para exibição de badges no frontend.
 */
export type DisplayPaymentStatus = PaymentRequestStatus | 'PARTIALLY_PAID';

interface StatusStyle {
  label: string;
  description?: string;
  tone: 'neutral' | 'positive' | 'warning' | 'error' | 'info';
}

const STATUS_MAP: Record<DisplayPaymentStatus, StatusStyle> = {
  DRAFT: {
    label: 'Rascunho',
    description: 'Solicitação em rascunho - não submetida',
    tone: 'neutral',
  },
  SUBMITTED: {
    label: 'Recebida',
    description: 'Aguardando validação orçamentária',
    tone: 'info',
  },
  BUDGET_APPROVED: {
    label: 'Orçamento aprovado',
    description: 'Saldo disponível confirmado',
    tone: 'positive',
  },
  BUDGET_WARNING: {
    label: 'Orçamento com alerta',
    description: 'Solicitação acima do limite recomendado',
    tone: 'warning',
  },
  BUDGET_REJECTED: {
    label: 'Orçamento reprovado',
    description: 'Centro de custo sem disponibilidade',
    tone: 'error',
  },
  COMPLIANCE_PENDING: {
    label: 'Compliance pendente',
    description: 'Checklist aguardando análise',
    tone: 'info',
  },
  COMPLIANCE_APPROVED: {
    label: 'Compliance aprovado',
    description: 'Documentação validada',
    tone: 'positive',
  },
  COMPLIANCE_REJECTED: {
    label: 'Compliance reprovado',
    description: 'Pendências identificadas',
    tone: 'error',
  },
  AWAITING_SCHEDULING: {
    label: 'Aguardando programação',
    description: 'Pronto para execução de pagamento',
    tone: 'neutral',
  },
  SCHEDULED: {
    label: 'Pagamento programado',
    description: 'Execução agendada',
    tone: 'info',
  },
  PARTIALLY_PAID: {
    label: 'Parcialmente pago',
    description: 'Algumas parcelas já foram pagas',
    tone: 'warning',
  },
  PAID: {
    label: 'Pago',
    description: 'Comprovante disponível',
    tone: 'positive',
  },
  CLOSED: {
    label: 'Encerrado',
    description: 'Fluxo finalizado',
    tone: 'neutral',
  },
  CANCELED: {
    label: 'Cancelado',
    description: 'Solicitação encerrada',
    tone: 'error',
  },
};

const BUDGET_STATUS: Record<PaymentBudgetStatus, StatusStyle> = {
  APPROVED: { label: 'Dentro do orçamento', tone: 'positive' },
  WARNING: { label: 'Alerta de orçamento', tone: 'warning' },
  REJECTED: { label: 'Sem disponibilidade', tone: 'error' },
};

const COMPLIANCE_STATUS: Record<PaymentComplianceStatus, StatusStyle> = {
  PENDING: { label: 'Em análise', tone: 'info' },
  APPROVED: { label: 'Aderente', tone: 'positive' },
  REJECTED: { label: 'Não conforme', tone: 'error' },
};

const SCHEDULE_STATUS: Record<PaymentScheduleStatus, StatusStyle> = {
  PENDING: { label: 'Pendente', tone: 'info' },
  SCHEDULED: { label: 'Programado', tone: 'info' },
  PAID: { label: 'Pago', tone: 'positive' },
  CANCELED: { label: 'Cancelado', tone: 'error' },
};

const TONE_STYLES: Record<StatusStyle['tone'], string> = {
  neutral: 'bg-japhub-gray-light text-japhub-gray-dark',
  positive: 'bg-success-50 text-success-700 border border-success-200',
  warning: 'bg-warning-50 text-warning-700 border border-warning-200',
  error: 'bg-error-50 text-error-700 border border-error-200',
  info: 'bg-info-50 text-info-700 border border-info-200',
};

export const getStatusStyle = (status: DisplayPaymentStatus): StatusStyle & { className: string } => {
  const entry = STATUS_MAP[status];
  return {
    ...entry,
    className: TONE_STYLES[entry.tone],
  };
};

export const getBudgetStatusStyle = (status: PaymentBudgetStatus): StatusStyle & { className: string } => {
  const entry = BUDGET_STATUS[status];
  return {
    ...entry,
    className: TONE_STYLES[entry.tone],
  };
};

export const getComplianceStatusStyle = (status: PaymentComplianceStatus): StatusStyle & { className: string } => {
  const entry = COMPLIANCE_STATUS[status];
  return {
    ...entry,
    className: TONE_STYLES[entry.tone],
  };
};

export const getScheduleStatusStyle = (status: PaymentScheduleStatus): StatusStyle & { className: string } => {
  const entry = SCHEDULE_STATUS[status];
  return {
    ...entry,
    className: TONE_STYLES[entry.tone],
  };
};

/**
 * Retorna o status de exibição da solicitação.
 * Leva em consideração o estado real de pagamento para exibir a badge correta:
 * 
 * - Sem parcelas + schedule PAID → PAID
 * - Sem parcelas + isAlreadyPaid → PAID
 * - Com parcelas + TODAS pagas → PAID
 * - Com parcelas + ALGUMAS pagas → PARTIALLY_PAID
 * - Com parcelas + nenhuma paga + sem execução → SCHEDULED (mantém)
 * - Qualquer outro status → mantém o status original
 */
export const getDisplayStatus = (request: PaymentRequest): DisplayPaymentStatus => {
  if (request.status === 'SCHEDULED') {
    // Marcado manualmente como já pago
    if (request.isAlreadyPaid) {
      return 'PAID';
    }

    // Com parcelas: verificar quantas foram pagas
    if (request.installments && request.installments.length > 0) {
      const paidInstallments = request.installments.filter(i => i.paidAt !== null);
      
      if (paidInstallments.length === request.installments.length) {
        // Todas as parcelas pagas
        return 'PAID';
      }
      
      if (paidInstallments.length > 0) {
        // Algumas parcelas pagas, mas não todas
        return 'PARTIALLY_PAID';
      }
      
      // Nenhuma parcela paga ainda - manter SCHEDULED
      return 'SCHEDULED';
    }

    // Sem parcelas: verificar se há schedule executado/pago
    const hasPaidSchedule = request.schedules?.some(s => s.status === 'PAID');
    if (hasPaidSchedule) {
      return 'PAID';
    }
  }
  
  return request.status;
};

/**
 * Verifica se uma solicitação está totalmente concluída (paga ou encerrada).
 * Para solicitações com parcelas, garante que todas as parcelas foram pagas.
 */
export const isRequestCompleted = (request: PaymentRequest): boolean => {
  const isPaidStatus = request.status === 'PAID' || request.status === 'CLOSED';
  
  if (request.installments && request.installments.length > 0) {
    const allInstallmentsPaid = request.installments.every(i => i.paidAt !== null);
    // Se todas as parcelas estão pagas, consideramos concluída mesmo que o status ainda não tenha sido atualizado para PAID
    // Mas geralmente o backend já faz essa atualização.
    return allInstallmentsPaid && (isPaidStatus || request.status === 'SCHEDULED');
  }
  
  return isPaidStatus;
};

/**
 * Verifica se uma solicitação está pendente.
 * Considera solicitações que não estão concluídas e não foram canceladas/rejeitadas.
 */
export const isRequestPending = (request: PaymentRequest): boolean => {
  const isInactive = ['CANCELED', 'BUDGET_REJECTED', 'COMPLIANCE_REJECTED'].includes(request.status);
  if (isInactive) return false;
  
  return !isRequestCompleted(request);
};

/**
 * Verifica se uma solicitação foi rejeitada ou cancelada.
 */
export const isRequestRejected = (request: PaymentRequest): boolean => {
  return ['CANCELED', 'BUDGET_REJECTED', 'COMPLIANCE_REJECTED'].includes(request.status);
};

