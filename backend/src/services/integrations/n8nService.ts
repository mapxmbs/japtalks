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

      logger.debug('🔍 Configuração N8N recebida', {
        hasBodyTemplate: !!bodyTemplate,
        bodyTemplateLength: bodyTemplate?.length || 0,
        bodyTemplatePreview: bodyTemplate?.substring(0, 200) || 'N/A',
        webhookUrl: webhookUrl.substring(0, 50) + '...'
      });

      // Preparar body do webhook
      let body: any = {};
      
      // Se não houver bodyTemplate, tentar gerar um automaticamente usando o mapeamento JotForm
      let finalBodyTemplate = bodyTemplate;
      if (!finalBodyTemplate || !finalBodyTemplate.trim() || finalBodyTemplate === '{}') {
        const jotformQidMapping = form?.formSchema?.metadata?.jotformQidMapping || {};
        if (jotformQidMapping && Object.keys(jotformQidMapping).length > 0) {
          // Gerar template compatível com JotForm
          const { IntegrationImporter } = await import('../jotform/integrationImporter');
          // Garantir que os valores sejam strings (corrigir tipo TypeScript)
          const fieldNameMap = new Map<string, string>();
          Object.entries(jotformQidMapping).forEach(([qid, uniqueName]) => {
            if (typeof uniqueName === 'string') {
              fieldNameMap.set(qid, uniqueName);
            }
          });
          finalBodyTemplate = IntegrationImporter.generateJotFormCompatibleTemplate(fieldNameMap);
          logger.info('📝 BodyTemplate gerado automaticamente (não estava salvo)', {
            fieldCount: fieldNameMap.size,
            templateLength: finalBodyTemplate.length
          });
        }
      }

      // Buscar mapeamento JotForm QID → nome único (se existir)
      const jotformQidMapping = form?.formSchema?.metadata?.jotformQidMapping || {};
      const hasJotFormMapping = jotformQidMapping && Object.keys(jotformQidMapping).length > 0;
      
      logger.debug('Processando webhook N8N', {
        hasFormSchema: !!form?.formSchema,
        hasMetadata: !!form?.formSchema?.metadata,
        hasQidMapping: hasJotFormMapping,
        qidMappingSize: Object.keys(jotformQidMapping).length,
        hasBodyTemplate: !!finalBodyTemplate && finalBodyTemplate !== '{}',
        submissionDataKeys: Object.keys(submission.submissionData as Record<string, any> || {})
      });
      
      // Expandir submissionData para incluir campos no formato JotForm (q{QID}_{nomeUnico})
      const submissionData = submission.submissionData as Record<string, any> || {};
      
      if (hasJotFormMapping) {
        // Criar body no formato JotForm (compatível com N8N existente)
        const prettyParts: string[] = [];
        
        // Construir objeto com campos no formato JotForm
        body = {
          formID: submission.formId,
          submissionID: submission.id,
          formTitle: form?.title || 'Formulário',
          username: submitter?.name || 'Usuário',
          event: event,
          type: "WEB",
          action: "",
          customParams: "",
          product: "",
          customTitle: "",
          documentID: "",
          teamID: "",
          subject: "",
          isSilent: "",
          customBody: "",
          fromTable: "",
          appID: "",
          unread: "",
          parent: "",
          ip: ""
        };
        
        // Adicionar campos no formato JotForm: q30_motorista, q35_rota, etc.
        Object.entries(jotformQidMapping).forEach(([qid, uniqueName]: [string, any]) => {
          const jotformFieldName = `q${qid}_${uniqueName}`;
          const value = submissionData[uniqueName] ?? '';
          body[jotformFieldName] = value;
          
          // Criar pretty format
          const label = uniqueName
            .charAt(0)
            .toUpperCase() + 
            uniqueName
              .slice(1)
              .replace(/_/g, ' ')
              .replace(/([A-Z])/g, ' $1')
              .trim();
          prettyParts.push(`${label}:${value}`);
        });
        
        // Criar rawRequest no formato JotForm
        const rawRequestData: Record<string, any> = {
          formID: submission.formId,
          submissionID: submission.id,
          formTitle: form?.title || 'Formulário',
          submitter: {
            name: submitter?.name || 'Usuário',
            email: submitter?.email || ''
          },
          createdAt: submission.createdAt,
          updatedAt: submission.updatedAt
        };
        
        // Adicionar campos originais ao rawRequest
        Object.entries(submissionData).forEach(([key, value]) => {
          rawRequestData[key] = value;
        });
        
        // Adicionar campos no formato JotForm ao rawRequest
        Object.entries(jotformQidMapping).forEach(([qid, uniqueName]: [string, any]) => {
          const jotformFieldName = `q${qid}_${uniqueName}`;
          rawRequestData[jotformFieldName] = submissionData[uniqueName] ?? '';
        });
        
        body.rawRequest = JSON.stringify(rawRequestData);
        body.pretty = prettyParts.join(', ');
        
        logger.info('📝 Body JotForm gerado', {
          fieldCount: Object.keys(jotformQidMapping).length,
          bodyKeys: Object.keys(body).filter(k => k.startsWith('q')).length,
          hasRawRequest: !!body.rawRequest,
          hasPretty: !!body.pretty
        });
      } else if (finalBodyTemplate && finalBodyTemplate.trim() && finalBodyTemplate !== '{}') {
        // Se houver template customizado mas SEM mapeamento JotForm, usar substituição simples
        try {
          const variables: Record<string, any> = {
            event,
            submissionId: submission.id,
            formId: submission.formId,
            formTitle: form?.title || 'Formulário',
            submitterName: submitter?.name || 'Usuário',
            submitterEmail: submitter?.email || '',
            approverName: approver?.name || '',
            approved: approved || false,
            status: submission.status,
            submissionData: submissionData,
            createdAt: submission.createdAt,
            updatedAt: submission.updatedAt
          };
          
          // Adicionar campos individuais
          Object.entries(submissionData).forEach(([key, value]) => {
            variables[key] = value;
          });
          
          body = JSON.parse(this.replaceVariables(finalBodyTemplate, variables));
        } catch (error: any) {
          logger.error('Erro ao processar template N8N:', {
            error: error.message,
            bodyTemplate: bodyTemplate?.substring(0, 500)
          });
          body = this.getDefaultBody(event, data);
        }
      } else {
        // Body padrão (quando não há template ou template está vazio)
        logger.warn('⚠️ Usando body padrão (sem bodyTemplate)', {
          hasBodyTemplate: !!bodyTemplate,
          bodyTemplateValue: bodyTemplate,
          formId: submission.formId,
          hasJotFormMapping: !!form?.formSchema?.metadata?.jotformQidMapping
        });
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
        const errorText = await response.text().catch(() => 'Não foi possível ler resposta');
        logger.error('Erro ao enviar webhook N8N:', {
          status: response.status,
          statusText: response.statusText,
          webhookUrl,
          errorResponse: errorText.substring(0, 500),
          bodySent: JSON.stringify(body).substring(0, 500)
        });
        return false;
      }

      logger.info('✅ Webhook N8N enviado com sucesso', {
        event,
        submissionId: submission.id,
        webhookUrl,
        bodySize: JSON.stringify(body).length,
        hasJotFormFields: Object.keys(body).some(k => k.startsWith('q') && k.includes('_'))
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
   * Suporta variáveis simples: {{key}}
   * E propriedades aninhadas: {{key.property}} ou {{key.property.subproperty}}
   * IMPORTANTE: Detecta se a variável está dentro de uma string JSON e ajusta o escape
   */
  private static replaceVariables(template: string, variables: Record<string, any>): string {
    let result = template;
    
    // Função auxiliar para escapar valor para dentro de string JSON
    const escapeForJsonString = (value: any): string => {
      if (value === null || value === undefined) {
        return '';
      }
      if (typeof value === 'string') {
        // Escapar caracteres especiais para dentro de string JSON
        return value
          .replace(/\\/g, '\\\\')
          .replace(/"/g, '\\"')
          .replace(/\n/g, '\\n')
          .replace(/\r/g, '\\r')
          .replace(/\t/g, '\\t');
      }
      return String(value);
    };
    
    // Função auxiliar para obter valor como JSON (para valores fora de strings)
    const getJsonValue = (value: any): string => {
      return JSON.stringify(value);
    };
    
    // Primeiro, substituir propriedades aninhadas dentro de aspas (ex: "{{submissionData.motorista}}")
    const nestedInQuotesPattern = /"\{\{\s*(\w+(?:\.\w+)+)\s*\}\}"/g;
    result = result.replace(nestedInQuotesPattern, (_match, path) => {
      const parts = path.split('.');
      let value: any = variables;
      
      for (const part of parts) {
        if (value && typeof value === 'object' && part in value) {
          value = value[part];
        } else {
          return '""';
        }
      }
      
      // Manter as aspas externas e escapar o valor
      return `"${escapeForJsonString(value)}"`;
    });
    
    // Depois, substituir propriedades aninhadas fora de aspas (ex: {{rawRequest}})
    const nestedPattern = /\{\{\s*(\w+(?:\.\w+)+)\s*\}\}/g;
    result = result.replace(nestedPattern, (_match, path) => {
      const parts = path.split('.');
      let value: any = variables;
      
      for (const part of parts) {
        if (value && typeof value === 'object' && part in value) {
          value = value[part];
        } else {
          return 'null';
        }
      }
      
      return getJsonValue(value);
    });
    
    // Por último, substituir variáveis simples dentro de aspas (ex: "{{formId}}")
    Object.keys(variables).forEach(key => {
      const value = variables[key];
      
      // Tratamento especial para rawRequest: já é uma string JSON, então quando está dentro de aspas,
      // precisamos inserir o valor diretamente (escapando apenas para dentro de string JSON)
      if (key === 'rawRequest' && typeof value === 'string') {
        // Substituir dentro de aspas: "{{rawRequest}}" -> "valor_ja_escapado"
        // O valor já é uma string JSON, então precisamos escapar para dentro de outra string JSON
        const inQuotesPattern = new RegExp(`"\\{\\{\\s*${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\}\\}"`, 'g');
        result = result.replace(inQuotesPattern, `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`);
        
        // Substituir fora de aspas: {{rawRequest}} -> "valor_ja_escapado"
        const outQuotesPattern = new RegExp(`\\{\\{\\s*${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\}\\}`, 'g');
        result = result.replace(outQuotesPattern, JSON.stringify(value));
      } else {
        const escapedValue = escapeForJsonString(value);
        
        // Substituir dentro de aspas
        const inQuotesPattern = new RegExp(`"\\{\\{\\s*${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\}\\}"`, 'g');
        result = result.replace(inQuotesPattern, `"${escapedValue}"`);
        
        // Substituir fora de aspas (se ainda não foi substituído)
        const outQuotesPattern = new RegExp(`\\{\\{\\s*${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\}\\}`, 'g');
        result = result.replace(outQuotesPattern, getJsonValue(value));
      }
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
