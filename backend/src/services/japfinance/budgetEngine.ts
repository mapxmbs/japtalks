import { PaymentBudgetStatus } from '@prisma/client';

export interface BudgetEvaluationInput {
  availableBudget: number;
  committedBudget: number;
  pendingBudget: number;
  requestedAmount: number;
  thresholdPercentage?: number;
}

export interface BudgetEvaluationResult {
  status: PaymentBudgetStatus;
  thresholdExceeded: boolean;
  utilizationPercentage: number;
  remainingBudget: number;
}

const DEFAULT_THRESHOLD_PERCENTAGE = 0.85;

export function evaluateBudgetScenario(input: BudgetEvaluationInput): BudgetEvaluationResult {
  const {
    availableBudget,
    committedBudget,
    pendingBudget,
    requestedAmount,
    thresholdPercentage = DEFAULT_THRESHOLD_PERCENTAGE
  } = input;

  const availableAfterCommitments = availableBudget - committedBudget - pendingBudget;
  const remainingBudget = availableAfterCommitments - requestedAmount;
  const utilization = requestedAmount / Math.max(availableBudget, 1);
  const thresholdExceeded = utilization > thresholdPercentage || remainingBudget < 0;

  if (remainingBudget < 0) {
    return {
      status: PaymentBudgetStatus.REJECTED,
      thresholdExceeded: true,
      utilizationPercentage: utilization,
      remainingBudget
    };
  }

  if (thresholdExceeded) {
    return {
      status: PaymentBudgetStatus.WARNING,
      thresholdExceeded: true,
      utilizationPercentage: utilization,
      remainingBudget
    };
  }

  return {
    status: PaymentBudgetStatus.APPROVED,
    thresholdExceeded: false,
    utilizationPercentage: utilization,
    remainingBudget
  };
}

