import { sharedApiClient } from './sharedApiClient';

export interface JotFormLabel {
  id: string;
  name: string;
  color?: string;
}

export interface JotFormForm {
  id: string;
  title: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  url: string;
  count?: number;
  labels?: JotFormLabel[];
}

export interface JotFormFormDetails {
  form: any;
  questions: Record<string, any>;
  conditionalLogic: Record<string, any>;
  webhooks: any[];
  emailSettings: any;
  fieldsCount: number;
  integrationsCount: number;
}

export interface ImportResult {
  form: any;
  integrations: any[];
  warnings: string[];
  errors: string[];
}

export interface BatchImportResult {
  results: Array<ImportResult & { jotformFormId: string }>;
  summary: {
    total: number;
    success: number;
    errors: number;
  };
}

export interface ImportOptions {
  importIntegrations?: boolean;
  importConditionalLogic?: boolean;
  importAsPublished?: boolean;
  labelName?: string;
  labelColor?: string;
}

class JotFormService {
  /**
   * Testar conexão com a API do JotForm
   */
  async testConnection(apiKey: string, customDomain?: string): Promise<boolean> {
    try {
      const response = await sharedApiClient.post<{ connected: boolean }>('/jotform/connect', {
        apiKey,
        customDomain
      });
      return response?.connected || false;
    } catch (error: any) {
      console.error('Erro ao testar conexão com JotForm:', error);
      throw error;
    }
  }

  /**
   * Listar formulários disponíveis no JotForm
   */
  async getForms(apiKey: string, customDomain?: string, signal?: AbortSignal): Promise<JotFormForm[]> {
    try {
      const headers: Record<string, string> = { 'X-JotForm-ApiKey': apiKey };
      if (customDomain) headers['X-JotForm-Domain'] = customDomain;
      const response = await sharedApiClient.get<JotFormForm[]>(
        '/jotform/forms',
        { headers, ...(signal ? { signal } : {}) }
      );
      return response || [];
    } catch (error: any) {
      if (error?.name === 'AbortError') {
        throw error; // Re-throw para que o componente possa tratar
      }
      console.error('Erro ao listar formulários do JotForm:', error);
      throw error;
    }
  }

  /**
   * Obter detalhes de um formulário do JotForm (sem importar)
   */
  async getFormDetails(formId: string, apiKey: string, customDomain?: string, signal?: AbortSignal): Promise<JotFormFormDetails> {
    try {
      const headers: Record<string, string> = { 'X-JotForm-ApiKey': apiKey };
      if (customDomain) headers['X-JotForm-Domain'] = customDomain;
      const response = await sharedApiClient.get<JotFormFormDetails>(
        `/jotform/forms/${formId}`,
        { headers, ...(signal ? { signal } : {}) }
      );
      return response;
    } catch (error: any) {
      if (error?.name === 'AbortError') {
        throw error; // Re-throw para que o componente possa tratar
      }
      console.error('Erro ao obter detalhes do formulário JotForm:', error);
      throw error;
    }
  }

  /**
   * Importar um formulário específico do JotForm
   */
  async importForm(formId: string, apiKey: string, customDomain?: string, signal?: AbortSignal, options?: ImportOptions): Promise<ImportResult> {
    try {
      const response = await sharedApiClient.post<{ form: any; integrations: any[]; warnings: string[]; errors: string[] }>(
        `/jotform/import/${formId}`,
        { apiKey, customDomain, options },
        signal ? { signal } : {}
      );
      return {
        form: response.form,
        integrations: response.integrations || [],
        warnings: response.warnings || [],
        errors: response.errors || []
      };
    } catch (error: any) {
      if (error?.name === 'AbortError') {
        throw error; // Re-throw para que o componente possa tratar
      }
      console.error('Erro ao importar formulário do JotForm:', error);
      throw error;
    }
  }

  /**
   * Listar formulários JAPFORM importados do JotForm
   */
  async getImportedForms(): Promise<Array<{
    id: string;
    title: string;
    jotformFormId: string;
    isActive: boolean;
    isPublished: boolean;
  }>> {
    try {
      const response = await sharedApiClient.get<any[]>('/jotform/imported-forms');
      return response || [];
    } catch (error: any) {
      console.error('Erro ao listar formulários importados:', error);
      throw error;
    }
  }

  /**
   * Atualizar integrações de um formulário específico já importado
   */
  async updateFormIntegrations(formId: string, apiKey: string, customDomain?: string): Promise<{
    formId: string;
    formTitle: string;
    jotformFormId: string;
    created: any[];
    skipped: string[];
    warnings: string[];
    errors: string[];
    message: string;
  }> {
    try {
      const response = await sharedApiClient.post<any>(
        `/jotform/update-integrations/${formId}`,
        { apiKey, customDomain }
      );
      return response;
    } catch (error: any) {
      console.error('Erro ao atualizar integrações do formulário:', error);
      throw error;
    }
  }

  /**
   * Importar múltiplos formulários do JotForm
   */
  async importForms(formIds: string[], apiKey: string, customDomain?: string): Promise<BatchImportResult> {
    try {
      const response = await sharedApiClient.post<BatchImportResult>(
        '/jotform/import/batch',
        { apiKey, formIds, customDomain }
      );
      return response;
    } catch (error: any) {
      console.error('Erro ao importar formulários em lote do JotForm:', error);
      throw error;
    }
  }
}

export const jotformService = new JotFormService();
