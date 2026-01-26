import { logger } from '../../utils/logger';
import { N8NIntegrationConfig } from './integrationService';

export class N8NService {
  /**
   * Enviar webhook para N8N
   */
  static async sendWebhook(
    config: N8NIntegrationConfig,
    event: 'submission' | 'approval' | 'rejection',
    data: any
  ): Promise<boolean> {
    try {
      const { webhookUrl, method = 'POST', headers = {}, bodyTemplate } = config;
      const { submission, form, submitter, approver, approved } = data;

      if (!webhookUrl) {
        logger.warn('N8N webhook URL não configurado');
        return false;
      }

      // Preparar body do webhook
      let body: any = {};

      if (bodyTemplate) {
        // Se houver template customizado, usar substituição de variáveis
        try {
          body = JSON.parse(this.replaceVariables(bodyTemplate, {
            event,
            submissionId: submission.id,
            formId: submission.formId,
            formTitle: form?.title || 'Formulário',
            submitterName: submitter?.name || 'Usuário',
            submitterEmail: submitter?.email || '',
            approverName: approver?.name || '',
            approved: approved || false,
            status: submission.status,
            submissionData: submission.submissionData,
            createdAt: submission.createdAt,
            updatedAt: submission.updatedAt
          }));
        } catch (error) {
          logger.error('Erro ao processar template N8N:', error);
          // Fallback para body padrão
          body = this.getDefaultBody(event, data);
        }
      } else {
        // Body padrão
        body = this.getDefaultBody(event, data);
      }

      // Fazer requisição HTTP
      const response = await fetch(webhookUrl, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...headers
        },
        body: JSON.stringify(body)
      });

      if (!response.ok) {
        logger.error('Erro ao enviar webhook N8N:', {
          status: response.status,
          statusText: response.statusText,
          webhookUrl
        });
        return false;
      }

      logger.info('Webhook N8N enviado com sucesso', {
        event,
        submissionId: submission.id,
        webhookUrl
      });

      return true;
    } catch (error: any) {
      logger.error('Erro ao enviar webhook N8N:', {
        error: error.message,
        webhookUrl: config.webhookUrl
      });
      return false;
    }
  }

  /**
   * Body padrão para webhook N8N
   */
  private static getDefaultBody(
    event: 'submission' | 'approval' | 'rejection',
    data: any
  ): any {
    const { submission, form, submitter, approver, approved } = data;

    return {
      event,
      timestamp: new Date().toISOString(),
      form: {
        id: form?.id || submission.formId,
        title: form?.title || 'Formulário'
      },
      submission: {
        id: submission.id,
        status: submission.status,
        data: submission.submissionData,
        createdAt: submission.createdAt,
        updatedAt: submission.updatedAt
      },
      submitter: {
        id: submitter?.id || submission.submittedBy,
        name: submitter?.name || 'Usuário',
        email: submitter?.email || ''
      },
      ...(event !== 'submission' && {
        approver: {
          id: approver?.id || submission.approvedBy,
          name: approver?.name || '',
          email: approver?.email || ''
        },
        approved: approved || false,
        comments: submission.comments || null
      })
    };
  }

  /**
   * Substituir variáveis em template
   */
  private static replaceVariables(template: string, variables: Record<string, any>): string {
    let result = template;
    
    Object.keys(variables).forEach(key => {
      const value = variables[key];
      let stringValue: string;
      
      if (typeof value === 'object' && value !== null) {
        stringValue = JSON.stringify(value);
      } else {
        stringValue = String(value);
      }
      
      const regex = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
      result = result.replace(regex, stringValue);
    });

    return result;
  }

  /**
   * Testar conexão com webhook N8N
   */
  static async testConnection(webhookUrl: string, method: string = 'POST'): Promise<boolean> {
    try {
      if (!webhookUrl || !webhookUrl.trim()) {
        logger.warn('N8N webhook URL vazio ou inválido');
        return false;
      }

      const testBody = {
        event: 'test',
        timestamp: new Date().toISOString(),
        message: 'Teste de conexão do JAPForm'
      };

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 segundos de timeout

      try {
        const response = await fetch(webhookUrl, {
          method,
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(testBody),
          signal: controller.signal
        });

        clearTimeout(timeoutId);
        return response.ok;
      } catch (fetchError: any) {
        clearTimeout(timeoutId);
        if (fetchError.name === 'AbortError') {
          logger.error('Timeout ao testar conexão N8N');
          return false;
        }
        throw fetchError;
      }
    } catch (error: any) {
      logger.error('Erro ao testar conexão N8N:', {
        error: error.message,
        webhookUrl: webhookUrl ? 'configurado' : 'não configurado'
      });
      return false;
    }
  }
}
