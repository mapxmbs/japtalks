/**
 * Helper para mapear usuário logado para ID de aprovador
 * Agora usa IDs reais do banco de dados em vez de IDs mockados
 */

/**
 * Retorna o ID real do usuário para usar como aprovador
 * Não há mais necessidade de mapeamento - usa o ID real do usuário
 */
export const mapUserToApproverId = (user: any): string | null => {
  if (!user) {
    return null;
  }

  // Usar o ID real do usuário (UUID do banco de dados)
  if (user.id) {
    return user.id;
  }

  // Se não tem ID, retornar null (não pode aprovar)
  console.warn('⚠️ Usuário sem ID, não pode aprovar:', user);
  return null;
};

/**
 * Verifica se o usuário pode aprovar uma submissão
 */
export const canUserApprove = (user: any, submission: any): boolean => {
  // Se não requer aprovação, ninguém pode aprovar (não tem botões)
  if (!submission.form?.approvalWorkflow?.requiresApproval) {
    return false;
  }

  // Se o usuário é admin, sempre pode aprovar
  if (user?.role === 'admin') {
    return true;
  }

  const approverId = mapUserToApproverId(user);
  if (!approverId) {
    return false;
  }

  // Verificar se o usuário está na lista de aprovadores
  const approvers = submission.form.approvalWorkflow.approvers || [];
  return approvers.includes(approverId);
};

