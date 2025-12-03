/**
 * Helper para mapear usuário logado para ID de aprovador
 * Resolve incompatibilidade entre IDs do Google Auth e IDs mockados
 */

/**
 * Mapeia email ou ID do usuário para ID de aprovador mockado
 */
export const mapUserToApproverId = (user: any): string => {
  if (!user) {
    return 'admin_001'; // Fallback padrão
  }

  // Se já tem um ID mockado válido, usar direto
  if (user.id && (user.id.startsWith('admin_') || user.id?.startsWith('tech_') || user.id?.startsWith('hr_') || user.id?.startsWith('ops_'))) {
    return user.id;
  }

  // Mapear por email
  const emailMap: Record<string, string> = {
    'admin@japura.com.br': 'admin_001',
    'gerente.financeiro@japura.com.br': 'manager_002',
    'tech.lead@japura.com.br': 'tech_lead_003',
    'gerente.rh@japura.com.br': 'hr_manager_004',
    'gerente.ops@japura.com.br': 'ops_manager_005',
  };

  // Tentar mapear por email
  if (user.email && emailMap[user.email]) {
    return emailMap[user.email];
  }

  // Mapear por role (fallback)
  const roleMap: Record<string, string> = {
    'admin': 'admin_001',
  };

  if (user.role && roleMap[user.role]) {
    return roleMap[user.role];
  }

  // Se chegou aqui, usar admin_001 como fallback
  console.warn('⚠️ Usuário não mapeado, usando admin_001 como fallback:', user);
  return 'admin_001';
};

/**
 * Verifica se o usuário pode aprovar uma submissão
 */
export const canUserApprove = (user: any, submission: any): boolean => {
  // Se não requer aprovação, ninguém pode aprovar (não tem botões)
  if (!submission.form?.approvalWorkflow?.requiresApproval) {
    return false;
  }

  const approverId = mapUserToApproverId(user);
  const approvers = submission.form.approvalWorkflow.approvers || [];

  return approvers.includes(approverId);
};

