/**
 * Serviço para gerenciar aprovações de formulários
 * Segue o padrão estabelecido na documentação do projeto
 */

import { 
  ApprovalWorkflowSettings, 
  Approver, 
  ApprovalStats,
  FormWithApproval,
  SubmissionWithApproval 
} from '@japhub/shared/types/Approval';

// Função auxiliar para garantir que o baseURL sempre termine com /api
const getApiBaseURL = (): string => {
  const envURL = import.meta.env.VITE_API_BASE_URL;
  
  if (envURL) {
    // Se a variável de ambiente existe, garantir que termine com /api
    return envURL.endsWith('/api') 
      ? envURL 
      : `${envURL.replace(/\/$/, '')}/api`;
  }
  
  // Fallback padrão com /api
  return 'http://localhost:3001/api';
};

const API_BASE_URL = getApiBaseURL();

/**
 * Busca lista de usuários que podem ser aprovadores
 */
export const getApprovers = async (): Promise<Approver[]> => {
  try {
    console.log('🔄 [approvalService] Buscando aprovadores...');
    
    // Obter token de autenticação
    const token = localStorage.getItem('japhub_token');
    if (!token) {
      throw new Error('Token de autenticação não encontrado');
    }
    
    const response = await fetch(`${API_BASE_URL}/approvals/approvers`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('📡 [approvalService] Resposta recebida:', {
      status: response.status,
      ok: response.ok
    });
    
    const data = await response.json();
    console.log('📊 [approvalService] Dados recebidos:', data);
    
    if (!data.success) {
      throw new Error(data.message || 'Erro ao buscar aprovadores');
    }
    
    console.log('✅ [approvalService] Aprovadores carregados:', data.data);
    return data.data;
  } catch (error) {
    console.error('❌ [approvalService] Erro ao buscar aprovadores:', error);
    throw error;
  }
};

/**
 * Configura aprovação para um formulário específico
 */
export const configureFormApproval = async (
  formId: string,
  approvalWorkflow: ApprovalWorkflowSettings
): Promise<FormWithApproval> => {
  try {
    const token = localStorage.getItem('japhub_token')
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    }
    
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }
    
    const response = await fetch(`${API_BASE_URL}/approvals/configure/${formId}`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ approvalWorkflow }),
    });
    
    const data = await response.json();
    
    if (!data.success) {
      throw new Error(data.message || 'Erro ao configurar aprovação');
    }
    
    return data.data;
  } catch (error) {
    console.error('Erro ao configurar aprovação:', error);
    throw error;
  }
};

/**
 * Busca configuração de aprovação de um formulário
 */
export const getFormApprovalConfig = async (formId: string): Promise<{
  formId: string;
  formTitle: string;
  approvalWorkflow: ApprovalWorkflowSettings;
}> => {
  try {
    const token = localStorage.getItem('japhub_token')
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    }
    
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }
    
    const response = await fetch(`${API_BASE_URL}/approvals/configure/${formId}`, {
      headers
    });
    const data = await response.json();
    
    if (!data.success) {
      throw new Error(data.message || 'Erro ao buscar configuração');
    }
    
    return data.data;
  } catch (error) {
    console.error('Erro ao buscar configuração de aprovação:', error);
    throw error;
  }
};

/**
 * Remove configuração de aprovação de um formulário
 */
export const removeFormApproval = async (formId: string): Promise<void> => {
  try {
    const token = localStorage.getItem('japhub_token')
    const headers: HeadersInit = {}
    
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }
    
    const response = await fetch(`${API_BASE_URL}/approvals/configure/${formId}`, {
      method: 'DELETE',
      headers
    });
    
    const data = await response.json();
    
    if (!data.success) {
      throw new Error(data.message || 'Erro ao remover aprovação');
    }
  } catch (error) {
    console.error('Erro ao remover aprovação:', error);
    throw error;
  }
};

/**
 * Busca aprovações pendentes do usuário logado
 */
export const getMyPendingApprovals = async (): Promise<SubmissionWithApproval[]> => {
  try {
    const token = localStorage.getItem('japhub_token')
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    }
    
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }
    
    const response = await fetch(`${API_BASE_URL}/approvals/my-pending`, {
      headers
    });
    const data = await response.json();
    
    if (!data.success) {
      throw new Error(data.message || 'Erro ao buscar aprovações pendentes');
    }
    
    return data.data;
  } catch (error) {
    console.error('Erro ao buscar aprovações pendentes:', error);
    throw error;
  }
};

/**
 * Busca estatísticas de aprovações
 */
export const getApprovalStats = async (): Promise<ApprovalStats> => {
  try {
    const token = localStorage.getItem('japhub_token')
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    }
    
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }
    
    const response = await fetch(`${API_BASE_URL}/approvals/stats`, {
      headers
    });
    const data = await response.json();
    
    if (!data.success) {
      throw new Error(data.message || 'Erro ao buscar estatísticas');
    }
    
    return data.data;
  } catch (error) {
    console.error('Erro ao buscar estatísticas de aprovações:', error);
    throw error;
  }
};

/**
 * Aprova uma submissão
 */
export const approveSubmission = async (
  submissionId: string,
  comments?: string
): Promise<SubmissionWithApproval> => {
  try {
    const token = localStorage.getItem('japhub_token')
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    }
    
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }
    
    const response = await fetch(`${API_BASE_URL}/submissions/${submissionId}/approve`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ comments }),
    });
    
    const data = await response.json();
    
    if (!data.success) {
      throw new Error(data.message || 'Erro ao aprovar submissão');
    }
    
    return data.data;
  } catch (error) {
    console.error('Erro ao aprovar submissão:', error);
    throw error;
  }
};

/**
 * Rejeita uma submissão
 */
export const rejectSubmission = async (
  submissionId: string,
  comments: string
): Promise<SubmissionWithApproval> => {
  try {
    const token = localStorage.getItem('japhub_token')
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    }
    
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }
    
    const response = await fetch(`${API_BASE_URL}/submissions/${submissionId}/reject`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ comments }),
    });
    
    const data = await response.json();
    
    if (!data.success) {
      throw new Error(data.message || 'Erro ao rejeitar submissão');
    }
    
    return data.data;
  } catch (error) {
    console.error('Erro ao rejeitar submissão:', error);
    throw error;
  }
};
