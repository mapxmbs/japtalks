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
  neutral: 'bg-zinc-50 text-japhub-gray-dark border-zinc-200',
  positive: 'bg-success-50/60 text-success-800 border-success-200/80',
  warning: 'bg-warning-50/60 text-warning-800 border-warning-200/80',
  error: 'bg-error-50/60 text-error-800 border-error-200/80',
  info: 'bg-info-50/60 text-info-800 border-info-200/80',
};

const TONE_DOT_STYLES: Record<StatusStyle['tone'], string> = {
  neutral: 'bg-japhub-gray-medium',
  positive: 'bg-success-500',
  warning: 'bg-warning-500',
  error: 'bg-error-500',
  info: 'bg-info-500',
};

export type StatusStyleResult = StatusStyle & { className: string; dotClassName: string };

export const getStatusStyle = (status: DisplayPaymentStatus): StatusStyleResult => {
  const entry = STATUS_MAP[status];
  return {
    ...entry,
    className: TONE_STYLES[entry.tone],
    dotClassName: TONE_DOT_STYLES[entry.tone],
  };
};

export const getBudgetStatusStyle = (status: PaymentBudgetStatus): StatusStyleResult => {
  const entry = BUDGET_STATUS[status];
  return {
    ...entry,
    className: TONE_STYLES[entry.tone],
    dotClassName: TONE_DOT_STYLES[entry.tone],
  };
};

export const getComplianceStatusStyle = (status: PaymentComplianceStatus): StatusStyleResult => {
  const entry = COMPLIANCE_STATUS[status];
  return {
    ...entry,
    className: TONE_STYLES[entry.tone],
    dotClassName: TONE_DOT_STYLES[entry.tone],
  };
};

export const getScheduleStatusStyle = (status: PaymentScheduleStatus): StatusStyleResult => {
  const entry = SCHEDULE_STATUS[status];
  return {
    ...entry,
    className: TONE_STYLES[entry.tone],
    dotClassName: TONE_DOT_STYLES[entry.tone],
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
    if (request.isAlreadyPaid) {
      return 'PAID';
    }

    // Com parcelas: verificar quantas foram pagas (defensivo: paidAt pode ser null, undefined ou "")
    if (request.installments && request.installments.length > 0) {
      const paidInstallments = request.installments.filter(i => !!i.paidAt);
      
      if (paidInstallments.length === request.installments.length) {
        return 'PAID';
      }
      
      if (paidInstallments.length > 0) {
        return 'PARTIALLY_PAID';
      }
      
      // Mesmo sem parcelas pagas, verificar schedules (edge case: parcelas existem mas pagamento foi via schedule sem vínculo)
      const hasPaidSchedule = request.schedules?.some(s => s.status === 'PAID');
      if (hasPaidSchedule) {
        return 'PARTIALLY_PAID';
      }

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
    const allInstallmentsPaid = request.installments.every(i => !!i.paidAt);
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

