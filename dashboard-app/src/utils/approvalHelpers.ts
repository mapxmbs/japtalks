/**
 * Helper functions para trabalhar com aprovação de formulários
 * Normaliza a leitura de approvalWorkflow independente da fonte
 */

export interface ApprovalWorkflow {
  requiresApproval: boolean;
  approvers: string[];
  approvalType: 'single' | 'multiple' | 'sequential';
  allowSelfApproval: boolean;
  notifyApprovers: boolean;
  notifySubmitter: boolean;
  approvalTimeoutHours?: number;
  approverMessage?: string;
  minimumApprovals?: number;
}

/**
 * Obtém o approvalWorkflow de um formulário, independente de onde esteja armazenado
 * Suporta tanto form.approvalWorkflow quanto form.formSchema.approvalWorkflow
 */
export function getApprovalWorkflow(form: any): ApprovalWorkflow | null {
  if (!form) return null;

  // Tentar em form.approvalWorkflow primeiro (usado em algumas telas)
  if (form.approvalWorkflow && typeof form.approvalWorkflow === 'object') {
    return form.approvalWorkflow;
  }

  // Tentar em form.formSchema.approvalWorkflow (fonte da verdade do backend)
  if (form.formSchema?.approvalWorkflow && typeof form.formSchema.approvalWorkflow === 'object') {
    return form.formSchema.approvalWorkflow;
  }

  return null;
}

/**
 * Verifica se um formulário requer aprovação
 */
export function requiresApproval(form: any): boolean {
  const workflow = getApprovalWorkflow(form);
  return workflow?.requiresApproval === true;
}

/**
 * Obtém a lista de aprovadores de um formulário
 */
export function getApprovers(form: any): string[] {
  const workflow = getApprovalWorkflow(form);
  return workflow?.approvers || [];
}

/**
 * Verifica se um usuário é aprovador de um formulário
 */
export function isApprover(form: any, userId: string): boolean {
  const approvers = getApprovers(form);
  return approvers.includes(userId);
}

/**
 * Obtém o tipo de aprovação de um formulário
 */
export function getApprovalType(form: any): 'single' | 'multiple' | 'sequential' | null {
  const workflow = getApprovalWorkflow(form);
  return workflow?.approvalType || null;
}

/**
 * Obtém um resumo legível da configuração de aprovação
 */
export function getApprovalSummary(form: any): string {
  const workflow = getApprovalWorkflow(form);
  
  if (!workflow?.requiresApproval) {
    return 'Sem aprovação';
  }

  const typeLabels = {
    single: 'Simples',
    multiple: 'Múltipla',
    sequential: 'Sequencial'
  };

  const type = typeLabels[workflow.approvalType] || workflow.approvalType;
  const approversCount = workflow.approvers?.length || 0;

  return `${type} - ${approversCount} aprovador${approversCount !== 1 ? 'es' : ''}`;
}
