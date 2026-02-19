import { prisma } from '../lib/prisma';
import { logger } from '../utils/logger';

export interface ApprovalHistoryEntry {
  userId: string;
  userName: string;
  action: 'approved' | 'rejected';
  comments?: string;
  timestamp: string;
  stepOrder?: number;
}

interface ApprovalWorkflow {
  requiresApproval: boolean;
  approvers: string[];
  approvalType: 'single' | 'multiple' | 'sequential';
  allowSelfApproval: boolean;
  notifyApprovers: boolean;
  notifySubmitter: boolean;
  minimumApprovals?: number;
}

interface ApprovalResult {
  finalStatus: 'approved' | 'rejected' | 'pending';
  updatedHistory: ApprovalHistoryEntry[];
  message: string;
}

function getWorkflow(formSchema: any): ApprovalWorkflow | null {
  const wf = formSchema?.approvalWorkflow;
  if (!wf || !wf.requiresApproval) return null;
  return wf;
}

/**
 * Processa uma ação de aprovação/rejeição respeitando o tipo de workflow configurado.
 * Retorna o status final da submissão e o histórico atualizado.
 */
export async function processApprovalAction(
  submissionId: string,
  userId: string,
  userName: string,
  action: 'approved' | 'rejected',
  comments?: string
): Promise<ApprovalResult> {
  const submission = await prisma.formSubmission.findUnique({
    where: { id: submissionId },
    include: {
      form: { select: { formSchema: true } }
    }
  });

  if (!submission) throw new Error('Submissão não encontrada');
  if (submission.status !== 'pending') throw new Error('Submissão já foi processada');

  const workflow = getWorkflow(submission.form.formSchema as any);
  if (!workflow) throw new Error('Formulário sem workflow de aprovação');

  const existingHistory: ApprovalHistoryEntry[] =
    (submission.approvalHistory as any as ApprovalHistoryEntry[]) || [];

  const alreadyActed = existingHistory.some((e) => e.userId === userId);
  if (alreadyActed) throw new Error('Você já registrou sua decisão nesta submissão');

  const newEntry: ApprovalHistoryEntry = {
    userId,
    userName,
    action,
    comments,
    timestamp: new Date().toISOString(),
  };

  switch (workflow.approvalType) {
    case 'multiple':
      return processMultiple(workflow, existingHistory, newEntry);

    case 'sequential':
      return processSequential(workflow, existingHistory, newEntry);

    case 'single':
    default:
      return processSingle(existingHistory, newEntry);
  }
}

function processSingle(
  history: ApprovalHistoryEntry[],
  entry: ApprovalHistoryEntry
): ApprovalResult {
  const updated = [...history, entry];
  return {
    finalStatus: entry.action === 'approved' ? 'approved' : 'rejected',
    updatedHistory: updated,
    message: entry.action === 'approved' ? 'Submissão aprovada' : 'Submissão rejeitada',
  };
}

function processMultiple(
  workflow: ApprovalWorkflow,
  history: ApprovalHistoryEntry[],
  entry: ApprovalHistoryEntry
): ApprovalResult {
  const updated = [...history, entry];

  if (entry.action === 'rejected') {
    return {
      finalStatus: 'rejected',
      updatedHistory: updated,
      message: 'Submissão rejeitada por um dos aprovadores',
    };
  }

  const approvalCount = updated.filter((e) => e.action === 'approved').length;
  const required = workflow.minimumApprovals || workflow.approvers.length;

  if (approvalCount >= required) {
    return {
      finalStatus: 'approved',
      updatedHistory: updated,
      message: `Submissão aprovada (${approvalCount}/${required} aprovações)`,
    };
  }

  return {
    finalStatus: 'pending',
    updatedHistory: updated,
    message: `Aprovação registrada (${approvalCount}/${required}). Aguardando demais aprovadores.`,
  };
}

function processSequential(
  workflow: ApprovalWorkflow,
  history: ApprovalHistoryEntry[],
  entry: ApprovalHistoryEntry
): ApprovalResult {
  const currentStep = history.length;
  const totalSteps = workflow.approvers.length;

  const expectedApprover = workflow.approvers[currentStep];
  if (expectedApprover && entry.userId !== expectedApprover) {
    throw new Error('Não é sua vez de aprovar nesta sequência');
  }

  const entryWithStep: ApprovalHistoryEntry = { ...entry, stepOrder: currentStep + 1 };
  const updated = [...history, entryWithStep];

  if (entry.action === 'rejected') {
    return {
      finalStatus: 'rejected',
      updatedHistory: updated,
      message: `Submissão rejeitada na etapa ${currentStep + 1} de ${totalSteps}`,
    };
  }

  if (updated.length >= totalSteps) {
    return {
      finalStatus: 'approved',
      updatedHistory: updated,
      message: 'Submissão aprovada por todos os aprovadores na sequência',
    };
  }

  return {
    finalStatus: 'pending',
    updatedHistory: updated,
    message: `Etapa ${currentStep + 1} de ${totalSteps} aprovada. Aguardando próximo aprovador.`,
  };
}
