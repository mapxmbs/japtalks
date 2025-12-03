/**
 * Constantes do módulo japfinance
 * Centraliza valores mágicos e configurações para facilitar manutenção
 */

export const REQUEST_LIMITS = {
  DASHBOARD_REQUESTS: 5,
  LIST_PAGE_SIZE: 20,
  SEARCH_DEBOUNCE_MS: 500,
} as const;

export const PENDING_STATUSES = [
  'SUBMITTED',
  'BUDGET_APPROVED',
  'BUDGET_WARNING',
  'COMPLIANCE_PENDING',
  'AWAITING_SCHEDULING',
] as const;

export const COMPLETED_STATUSES = ['PAID', 'CLOSED'] as const;

export const REJECTED_STATUSES = ['BUDGET_REJECTED', 'COMPLIANCE_REJECTED', 'CANCELED'] as const;

export type PendingStatus = typeof PENDING_STATUSES[number];
export type CompletedStatus = typeof COMPLETED_STATUSES[number];
export type RejectedStatus = typeof REJECTED_STATUSES[number];

