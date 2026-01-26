import { sharedApiClient } from './sharedApiClient';
import { FormIntegration, AnyIntegrationConfig } from '../types/integration';

class IntegrationService {
  /**
   * Buscar integrações de um formulário
   */
  async getFormIntegrations(formId: string): Promise<FormIntegration[]> {
    const response = await sharedApiClient.get<FormIntegration[]>(`/integrations/${formId}`);
    return response || [];
  }

  /**
   * Criar nova integração
   */
  async createIntegration(
    formId: string,
    type: FormIntegration['type'],
    config: AnyIntegrationConfig
  ): Promise<FormIntegration> {
    const response = await sharedApiClient.post<FormIntegration>('/integrations', {
      formId,
      type,
      config
    });
    return response;
  }

  /**
   * Atualizar integração
   */
  async updateIntegration(
    id: string,
    updates: {
      config?: AnyIntegrationConfig;
      isActive?: boolean;
    }
  ): Promise<FormIntegration> {
    const response = await sharedApiClient.put<FormIntegration>(`/integrations/${id}`, updates);
    return response;
  }

  /**
   * Deletar integração
   */
  async deleteIntegration(id: string): Promise<void> {
    await sharedApiClient.delete(`/integrations/${id}`);
  }

  /**
   * Testar integração
   */
  async testIntegration(id: string): Promise<{ success: boolean; message: string }> {
    const response = await sharedApiClient.post<{ message: string; tested: boolean }>(
      `/integrations/${id}/test`
    );
    // O ApiClient retorna data.data, então response já é { message, tested }
    return {
      success: true,
      message: response.message || 'Teste executado com sucesso'
    };
  }
}

export const integrationService = new IntegrationService();
