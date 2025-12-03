/**
 * Tipos relacionados ao sistema de aprovações configurável
 * Sistema permite que apenas formulários específicos precisem de aprovação
 * e permite definir usuários específicos como aprovadores
 */
/**
 * Configurações de workflow de aprovação para um formulário
 */
export interface ApprovalWorkflowSettings {
    /** Se o formulário requer aprovação */
    requiresApproval: boolean;
    /** IDs dos usuários que podem aprovar submissões deste formulário */
    approvers: string[];
    /** Tipo de aprovação requerida */
    approvalType: 'single' | 'multiple' | 'sequential';
    /** Número mínimo de aprovações necessárias (para tipo 'multiple') */
    minimumApprovals?: number;
    /** Se permite auto-aprovação (usuário que submeteu pode aprovar) */
    allowSelfApproval: boolean;
    /** Tempo limite para aprovação em horas (opcional) */
    approvalTimeoutHours?: number;
    /** Se deve notificar aprovadores */
    notifyApprovers: boolean;
    /** Se deve notificar o submissor após aprovação/rejeição */
    notifySubmitter: boolean;
    /** Mensagem customizada para os aprovadores */
    approverMessage?: string;
}
/**
 * Dados de um aprovador
 */
export interface Approver {
    id: string;
    name: string;
    email: string;
    role: string;
    department?: string;
}
/**
 * Histórico de uma ação de aprovação
 */
export interface ApprovalAction {
    id: string;
    submissionId: string;
    approverId: string;
    approverName: string;
    approverEmail: string;
    action: 'approved' | 'rejected' | 'requested_changes';
    comments?: string;
    timestamp: string;
}
/**
 * Status de aprovação de uma submissão
 */
export interface ApprovalStatus {
    /** Status atual da aprovação */
    status: 'pending' | 'approved' | 'rejected' | 'in_review';
    /** Aprovações realizadas */
    approvals: ApprovalAction[];
    /** Número de aprovações necessárias */
    requiredApprovals: number;
    /** Número de aprovações realizadas */
    currentApprovals: number;
    /** IDs dos aprovadores pendentes */
    pendingApprovers: string[];
    /** IDs dos aprovadores que já aprovaram */
    completedApprovers: string[];
    /** Data/hora da submissão */
    submittedAt: string;
    /** Data/hora da última atualização */
    updatedAt: string;
    /** Data/hora de timeout (se configurado) */
    timeoutAt?: string;
}
/**
 * Formulário com configurações de aprovação
 */
export interface FormWithApproval {
    id: string;
    title: string;
    description: string;
    status: 'draft' | 'active' | 'inactive';
    isPublished: boolean;
    /** Configurações de aprovação */
    approvalWorkflow?: ApprovalWorkflowSettings;
    /** Outros campos do formulário */
    formSchema: any;
    createdAt: string;
    updatedAt: string;
    createdBy: string;
    sector?: any;
}
/**
 * Submissão com status de aprovação
 */
export interface SubmissionWithApproval {
    id: string;
    formId: string;
    submittedBy: string;
    submissionData: Record<string, any>;
    /** Status básico (compatível com sistema antigo) */
    status: 'pending' | 'approved' | 'rejected';
    /** Status detalhado de aprovação */
    approvalStatus?: ApprovalStatus;
    /** Comentários de aprovação/rejeição */
    comments?: string;
    /** Dados do formulário */
    form?: {
        id: string;
        title: string;
        description: string;
        approvalWorkflow?: ApprovalWorkflowSettings;
    };
    /** Dados do submissor */
    submitter?: {
        id: string;
        name: string;
        email: string;
    };
    createdAt: string;
    updatedAt: string;
}
/**
 * Request para configurar aprovação de um formulário
 */
export interface ConfigureApprovalRequest {
    formId: string;
    approvalWorkflow: ApprovalWorkflowSettings;
}
/**
 * Request para aprovar/rejeitar uma submissão
 */
export interface ProcessApprovalRequest {
    submissionId: string;
    action: 'approve' | 'reject' | 'request_changes';
    approverId: string;
    comments?: string;
}
/**
 * Response da API de configuração de aprovação
 */
export interface ApprovalConfigResponse {
    success: boolean;
    data: FormWithApproval;
    message: string;
}
/**
 * Response da API de processamento de aprovação
 */
export interface ApprovalProcessResponse {
    success: boolean;
    data: SubmissionWithApproval;
    message: string;
}
/**
 * Estatísticas de aprovações
 */
export interface ApprovalStats {
    totalPendingApprovals: number;
    myPendingApprovals: number;
    approvedToday: number;
    rejectedToday: number;
    averageApprovalTime: number;
    overdueApprovals: number;
}
//# sourceMappingURL=Approval.d.ts.map