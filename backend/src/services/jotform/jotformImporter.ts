import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';
import { JotFormApiClient } from './jotformApiClient';
import { FieldMapper } from './fieldMapper';
import { ConditionalLogicConverter } from './conditionalLogicConverter';
import { IntegrationImporter } from './integrationImporter';

export interface ImportResult {
  form: any;
  integrations: any[];
  warnings: string[];
  errors: string[];
}

/**
 * Serviço principal para importar formulários do JotForm para JAPFORM
 */
export class JotFormImporter {
  private apiClient: JotFormApiClient;

  constructor(apiKey: string, customDomain?: string) {
    this.apiClient = new JotFormApiClient(apiKey, customDomain);
  }

  /**
   * Delay helper para evitar rate limiting
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Testar conexão com a API do JotForm
   */
  async testConnection(): Promise<boolean> {
    return await this.apiClient.testConnection();
  }

  /**
   * Listar formulários disponíveis no JotForm
   */
  async listForms(): Promise<any[]> {
    return await this.apiClient.getForms();
  }

  /**
   * Obter detalhes de um formulário do JotForm (sem importar)
   * Otimizado: faz requisições em grupos pequenos para não sobrecarregar a API
   * O rate limiter global serializa as requisições, mas fazemos em grupos para ser mais eficiente
   */
  async getFormDetails(formId: string): Promise<any> {
    // Fazer todas as requisições em paralelo
    // O rate limiter global serializa automaticamente, então não precisamos de delays manuais
    const [form, questions, conditionalLogic, webhooks, emailSettings] = await Promise.all([
      this.apiClient.getForm(formId),
      this.apiClient.getQuestions(formId),
      this.apiClient.getConditionalLogic(formId),
      this.apiClient.getWebhooks(formId),
      this.apiClient.getEmailSettings(formId)
    ]);

    return {
      form,
      questions,
      conditionalLogic,
      webhooks,
      emailSettings,
      fieldsCount: Object.keys(questions).length,
      integrationsCount: webhooks.length + (emailSettings ? 1 : 0)
    };
  }

  /**
   * Importar um formulário do JotForm para JAPFORM
   */
  async importForm(
    jotformFormId: string,
    targetUserId: string
  ): Promise<ImportResult> {
    const warnings: string[] = [];
    const errors: string[] = [];

    try {
      logger.info('Iniciando importação do formulário JotForm', {
        jotformFormId,
        targetUserId
      });

      // 1. Buscar dados do formulário do JotForm
      // Otimizado: fazer todas as requisições em paralelo
      // O rate limiter global serializa automaticamente, então não precisamos de delays manuais
      const [
        jotformForm,
        jotformQuestions,
        jotformConditionalLogic,
        jotformWebhooks,
        jotformEmailSettings,
        jotformGoogleSheets,
        jotformProperties,
      ] = await Promise.all([
        this.apiClient.getForm(jotformFormId),
        this.apiClient.getQuestions(jotformFormId),
        this.apiClient.getConditionalLogic(jotformFormId),
        this.apiClient.getWebhooks(jotformFormId),
        this.apiClient.getEmailSettings(jotformFormId),
        this.apiClient.getGoogleSheetsIntegration(jotformFormId),
        this.apiClient.getFormProperties(jotformFormId),
      ]);

      // Log das integrações encontradas
      logger.info('Integrações encontradas no JotForm', {
        jotformFormId,
        webhooksCount: Array.isArray(jotformWebhooks) ? jotformWebhooks.length : 0,
        hasEmailSettings: !!jotformEmailSettings,
        hasGoogleSheets: !!jotformGoogleSheets,
        webhooks: jotformWebhooks,
        emailSettings: jotformEmailSettings ? { enabled: jotformEmailSettings.enabled, hasTo: !!jotformEmailSettings.to } : null
      });

      // 2. Converter campos e preservar nomes únicos
      const { fields, fieldNameMap, fieldMappingDetailed } = FieldMapper.convertJotFormFields(jotformQuestions);

      logger.info('Campos convertidos', {
        count: fields.length,
        fieldNameMapSize: fieldNameMap.size,
        fieldMappingDetailedSample: Array.from(fieldMappingDetailed.entries()).slice(0, 5)
      });

      // 2.5. Verificar se as condições estão dentro das propriedades
      let conditionsFromProperties: Record<string, any> = {};

      if (jotformProperties) {
        // Log COMPLETO para análise
        if (jotformProperties.conditions) {
          logger.info('🔍 ANÁLISE DETALHADA DAS CONDIÇÕES DAS PROPRIEDADES', {
            conditionsType: typeof jotformProperties.conditions,
            isArray: Array.isArray(jotformProperties.conditions),
            isObject: typeof jotformProperties.conditions === 'object' && !Array.isArray(jotformProperties.conditions),
            conditionsLength: Array.isArray(jotformProperties.conditions) ? jotformProperties.conditions.length : null,
            conditionsKeys: typeof jotformProperties.conditions === 'object' && !Array.isArray(jotformProperties.conditions)
              ? Object.keys(jotformProperties.conditions)
              : null,
            // JSON completo (limitado)
            conditionsFullJSON: JSON.stringify(jotformProperties.conditions).substring(0, 10000),
            // Se for array, mostrar todas as condições
            allConditions: Array.isArray(jotformProperties.conditions)
              ? jotformProperties.conditions.map((cond: any, idx: number) => ({
                  index: idx,
                  type: cond.type,
                  keys: Object.keys(cond),
                  fullCondition: JSON.stringify(cond).substring(0, 1000)
                }))
              : null,
            // Se for objeto, mostrar estrutura
            objectStructure: typeof jotformProperties.conditions === 'object' && !Array.isArray(jotformProperties.conditions)
              ? Object.entries(jotformProperties.conditions).slice(0, 5).map(([key, value]: [string, any]) => ({
                  key,
                  valueType: typeof value,
                  valueKeys: typeof value === 'object' ? Object.keys(value) : null,
                  valueSample: JSON.stringify(value).substring(0, 500)
                }))
              : null
          });
        }

        // Verificar se conditions é um array (formato novo do JotForm)
        if (jotformProperties.conditions && Array.isArray(jotformProperties.conditions)) {
          logger.info('Array de condições encontrado nas propriedades', {
            conditionsCount: jotformProperties.conditions.length,
            firstCondition: jotformProperties.conditions[0]
          });
          
          // Converter array de condições para o formato esperado
          conditionsFromProperties = ConditionalLogicConverter.convertConditionsArray(
            jotformProperties.conditions,
            fieldNameMap
          );
          
          logger.info('Condições convertidas do array', {
            convertedCount: Object.keys(conditionsFromProperties).length,
            conditionKeys: Object.keys(conditionsFromProperties)
          });
        }
        // Verificar formato antigo (objeto com QIDs como chaves)
        else if (jotformProperties.conditions && typeof jotformProperties.conditions === 'object' && !Array.isArray(jotformProperties.conditions)) {
          conditionsFromProperties = jotformProperties.conditions;
          logger.info('Condições encontradas nas propriedades (formato objeto)', {
            conditionsCount: Object.keys(conditionsFromProperties).length,
            conditionKeys: Object.keys(conditionsFromProperties)
          });
        }
        // Verificar conditionalLogic
        else if (jotformProperties.conditionalLogic && typeof jotformProperties.conditionalLogic === 'object' && !Array.isArray(jotformProperties.conditionalLogic)) {
          conditionsFromProperties = jotformProperties.conditionalLogic;
          logger.info('Lógica condicional encontrada nas propriedades (formato objeto)', {
            conditionsCount: Object.keys(conditionsFromProperties).length
          });
        }
      }

      // 2.6. Extrair condições das próprias questões
      // O JotForm pode armazenar condições dentro das questões
      const conditionsFromQuestions: Record<string, any> = {};

      Object.entries(jotformQuestions).forEach(([qid, question]: [string, any]) => {
        // Verificar diferentes propriedades onde condições podem estar
        const conditionData = question.showWhen || 
                              question.conditional || 
                              question.visibility ||
                              question.dependents ||
                              (question.properties && question.properties.showWhen);
        
        if (conditionData) {
          logger.debug('Condição encontrada dentro da questão', {
            qid,
            questionLabel: question.text || question.name,
            hasShowWhen: !!question.showWhen,
            hasConditional: !!question.conditional,
            hasVisibility: !!question.visibility,
            hasDependents: !!question.dependents,
            conditionData
          });
          
          // Se já existe condição para este QID, mesclar
          if (!conditionsFromQuestions[qid]) {
            conditionsFromQuestions[qid] = conditionData;
          }
        }
        
        // Verificar se há dependents (campos que dependem desta questão)
        if (question.dependents && Array.isArray(question.dependents) && question.dependents.length > 0) {
          question.dependents.forEach((dependentQid: string) => {
            if (!conditionsFromQuestions[dependentQid]) {
              conditionsFromQuestions[dependentQid] = {
                name: qid,
                action: 'show',
                operator: 'is',
                value: '',
                dependents: [dependentQid]
              };
            }
          });
        }
      });

      if (Object.keys(conditionsFromQuestions).length > 0) {
        logger.info('Condições extraídas das questões', {
          conditionsFromQuestionsCount: Object.keys(conditionsFromQuestions).length,
          conditionKeys: Object.keys(conditionsFromQuestions)
        });
      }

      // Mesclar todas as fontes de condições
      const allConditionalLogic = {
        ...jotformConditionalLogic,
        ...conditionsFromProperties,
        ...conditionsFromQuestions
      };

      if (Object.keys(conditionsFromProperties).length > 0 || Object.keys(conditionsFromQuestions).length > 0) {
        logger.info('Condições encontradas em múltiplas fontes', {
          fromEndpoint: Object.keys(jotformConditionalLogic).length,
          fromProperties: Object.keys(conditionsFromProperties).length,
          fromQuestions: Object.keys(conditionsFromQuestions).length,
          total: Object.keys(allConditionalLogic).length
        });
      }

      // 3. Aplicar lógica condicional
      if (Object.keys(allConditionalLogic).length > 0) {
        ConditionalLogicConverter.applyConditionalLogicToFields(
          fields,
          allConditionalLogic,
          fieldNameMap
        );
        logger.info('Lógica condicional aplicada', {
          fromEndpoint: Object.keys(jotformConditionalLogic).length,
          fromProperties: Object.keys(conditionsFromProperties).length,
          fromQuestions: Object.keys(conditionsFromQuestions).length,
          total: Object.keys(allConditionalLogic).length
        });
      } else {
        logger.info('Nenhuma lógica condicional encontrada no formulário');
      }

      // 4. Criar formulário no JAPFORM
      // Extrair configurações de tema e estilo do JotForm (se disponível)
      const formSettings: any = {
        allowMultipleSubmissions: jotformForm.allowMultipleSubmissions !== false,
        successMessage: jotformForm.successMessage || jotformProperties?.successMessage || 'Formulário enviado com sucesso!',
        successPageDescription: jotformForm.successPageDescription || jotformProperties?.successPageDescription || null
      };

      // Adicionar propriedades de tema se disponíveis
      if (jotformProperties) {
        if (jotformProperties.theme || jotformProperties.themeID || jotformProperties.defaultTheme) {
          formSettings.theme = jotformProperties.theme || jotformProperties.themeID || jotformProperties.defaultTheme;
        }
        if (jotformProperties.formWidth) {
          formSettings.formWidth = jotformProperties.formWidth;
        }
        if (jotformProperties.backgroundColor || jotformProperties.background) {
          formSettings.backgroundColor = jotformProperties.backgroundColor || jotformProperties.background;
        }
      }

      // Converter mapeamento detalhado para objeto serializável
      // Formato: { "30": { uniqueName: "motorista", jotformOriginalName: "motorista", type: "control_textbox" }, ... }
      const jotformFieldMappingDetailed: Record<string, { uniqueName: string; jotformOriginalName: string; type: string }> = {};
      fieldMappingDetailed.forEach((mapping, qid) => {
        jotformFieldMappingDetailed[qid] = mapping;
      });

      const form = await prisma.form.create({
        data: {
          title: jotformForm.title || `Formulário Importado ${Date.now()}`,
          description: jotformForm.description || null,
          formSchema: {
            fields,
            settings: formSettings,
            // Salvar mapeamento QID → informações completas para compatibilidade com webhooks JotForm
            metadata: {
              jotformFormId: jotformFormId,
              jotformQidMapping: Object.fromEntries(fieldNameMap), // Compatibilidade: { "30": "motorista", ... }
              // NOVO: Mapeamento detalhado com nomes originais e tipos
              jotformFieldMapping: jotformFieldMappingDetailed // { "30": { uniqueName: "motorista", jotformOriginalName: "motorista", type: "control_textbox" }, ... }
            }
          },
          createdBy: targetUserId,
          isPublished: jotformForm.status === 'ENABLED',
          isActive: true
        }
      });

      logger.info('Formulário criado no JAPFORM', { formId: form.id });

      // 5. Importar integrações
      const integrations: any[] = [];

      logger.info('Iniciando importação de integrações', {
        formId: form.id,
        webhooksReceived: Array.isArray(jotformWebhooks) ? jotformWebhooks.length : (jotformWebhooks ? 1 : 0),
        hasEmailSettings: !!jotformEmailSettings,
        hasGoogleSheets: !!jotformGoogleSheets
      });

      // 5.1. Webhooks (N8N)
      // Garantir que jotformWebhooks seja um array
      let webhooksArray = Array.isArray(jotformWebhooks) 
        ? jotformWebhooks 
        : (jotformWebhooks && typeof jotformWebhooks === 'object' 
            ? Object.values(jotformWebhooks) 
            : []);

      // Normalizar webhooks: se for string (URL), converter para objeto
      // O endpoint /webhooks pode retornar apenas URLs como strings
      webhooksArray = webhooksArray.map((webhook: any) => {
        // Se for apenas uma string (URL), converter para objeto
        if (typeof webhook === 'string') {
          return {
            url: webhook,
            status: 'ENABLED', // Assumir habilitado se está no endpoint
            events: ['form_submit'] // Evento padrão
          };
        }
        // Se já for objeto, retornar como está
        return webhook;
      });

      logger.info('Webhooks processados', { 
        formId: form.id,
        originalType: typeof jotformWebhooks,
        isArray: Array.isArray(jotformWebhooks),
        arrayLength: webhooksArray.length,
        webhooks: webhooksArray.map((w: any) => ({
          url: typeof w === 'string' ? w : w.url,
          status: typeof w === 'string' ? 'ENABLED' : w.status,
          type: typeof w
        }))
      });

      if (webhooksArray.length > 0) {
        logger.info('Processando webhooks', { count: webhooksArray.length });
      } else {
        logger.info('Nenhum webhook encontrado para importar');
      }

      for (const webhook of webhooksArray) {
        try {
          // Aceitar tanto objetos com status quanto strings normalizadas
          const webhookUrl = typeof webhook === 'string' ? webhook : webhook.url;
          const webhookStatus = webhook.status || 'ENABLED';
          
          if (webhookUrl && (webhookStatus === 'ENABLED' || !webhook.status)) {
            // Normalizar para objeto se necessário
            const webhookObj = typeof webhook === 'string' 
              ? { url: webhook, status: 'ENABLED', events: ['form_submit'] }
              : webhook;
              
            const n8nConfig = IntegrationImporter.convertJotFormWebhookToN8N(webhookObj, fieldNameMap);
            
            logger.debug('Configuração N8N gerada', {
              formId: form.id,
              webhookUrl: n8nConfig.webhookUrl,
              hasBodyTemplate: !!n8nConfig.bodyTemplate,
              bodyTemplateLength: n8nConfig.bodyTemplate?.length || 0,
              bodyTemplatePreview: n8nConfig.bodyTemplate?.substring(0, 200) || 'N/A',
              events: n8nConfig.events
            });
            
            const integration = await prisma.formIntegration.create({
              data: {
                formId: form.id,
                type: 'n8n',
                config: n8nConfig as any, // Prisma espera InputJsonValue
                isActive: true
              }
            });

            integrations.push(integration);
            logger.info('Integração N8N criada', { 
              integrationId: integration.id,
              webhookUrl: webhookUrl,
              hasBodyTemplate: !!n8nConfig.bodyTemplate,
              bodyTemplateLength: n8nConfig.bodyTemplate?.length || 0
            });
          } else {
            logger.debug('Webhook ignorado (desabilitado ou sem URL)', {
              webhook,
              url: webhookUrl,
              status: webhookStatus
            });
          }
        } catch (error: any) {
          const errorMsg = `Erro ao importar webhook: ${error.message}`;
          errors.push(errorMsg);
          logger.error(errorMsg, { webhook, error: error.message });
        }
      }

      // 5.2. Email notifications
      // O JotForm pode retornar um array de configurações de email ou um objeto único
      const emailSettingsArray = Array.isArray(jotformEmailSettings) 
        ? jotformEmailSettings 
        : (jotformEmailSettings ? [jotformEmailSettings] : []);

      logger.info('Processando configurações de email', {
        formId: form.id,
        emailSettingsCount: emailSettingsArray.length,
        emailSettings: emailSettingsArray.map((email: any) => ({
          enabled: email.enabled,
          to: email.to,
          subject: email.subject,
          hasBody: !!email.body
        }))
      });

      for (const emailSetting of emailSettingsArray) {
        try {
          // Processar apenas emails habilitados
          if (!emailSetting || !emailSetting.enabled) {
            logger.debug('Pulando email desabilitado', {
              formId: form.id,
              emailSetting: emailSetting
            });
            continue;
          }

          logger.debug('Convertendo configuração de email', {
            formId: form.id,
            emailSetting: {
              to: emailSetting.to,
              subject: emailSetting.subject,
              enabled: emailSetting.enabled
            }
          });

          const emailConfig = IntegrationImporter.convertJotFormEmail(emailSetting);
          
          logger.debug('Configuração de email convertida', {
            formId: form.id,
            recipientsCount: emailConfig.recipients.length,
            recipients: emailConfig.recipients,
            events: emailConfig.events
          });

          if (emailConfig.recipients.length > 0) {
            const integration = await prisma.formIntegration.create({
              data: {
                formId: form.id,
                type: 'email',
                config: emailConfig as any, // Prisma espera InputJsonValue
                isActive: true
              }
            });

            integrations.push(integration);
            logger.info('Integração Email criada', { 
              integrationId: integration.id,
              recipientsCount: emailConfig.recipients.length,
              recipients: emailConfig.recipients
            });
          } else {
            warnings.push(`Configuração de email encontrada, mas sem destinatários válidos (to: ${emailSetting.to})`);
            logger.warn('Email sem destinatários válidos', {
              formId: form.id,
              emailSetting: emailSetting
            });
          }
        } catch (error: any) {
          const errorMsg = `Erro ao importar configuração de email: ${error.message}`;
          errors.push(errorMsg);
          logger.error(errorMsg, { 
            formId: form.id,
            emailSetting: emailSetting,
            error: error.message,
            stack: error.stack
          });
        }
      }

      // 5.3. Google Sheets (se configurado)
      if (jotformGoogleSheets) {
        try {
          const sheetsConfig = IntegrationImporter.convertJotFormGoogleSheets(jotformGoogleSheets);
          
          if (sheetsConfig) {
            const integration = await prisma.formIntegration.create({
              data: {
                formId: form.id,
                type: 'google_sheets',
                config: sheetsConfig as any, // Prisma espera InputJsonValue
                isActive: false // Desativar até que OAuth seja reautorizado
              }
            });

            integrations.push(integration);
            warnings.push('Integração Google Sheets importada, mas precisa ser reautorizada (OAuth)');
            logger.info('Integração Google Sheets criada (pendente OAuth)', {
              integrationId: integration.id
            });
          }
        } catch (error: any) {
          const errorMsg = `Erro ao importar integração Google Sheets: ${error.message}`;
          errors.push(errorMsg);
          logger.error(errorMsg, { error: error.message });
        }
      }

      logger.info('Importação concluída', {
        formId: form.id,
        integrationsCount: integrations.length,
        warningsCount: warnings.length,
        errorsCount: errors.length
      });

      return {
        form,
        integrations,
        warnings,
        errors
      };
    } catch (error: any) {
      logger.error('Erro ao importar formulário do JotForm', {
        jotformFormId,
        error: error.message,
        stack: error.stack
      });
      throw error;
    }
  }

  /**
   * Importar múltiplos formulários
   */
  async importForms(
    jotformFormIds: string[],
    targetUserId: string
  ): Promise<Array<ImportResult & { jotformFormId: string }>> {
    const results: Array<ImportResult & { jotformFormId: string }> = [];

    for (let i = 0; i < jotformFormIds.length; i++) {
      const formId = jotformFormIds[i];
      
      if (!formId) {
        logger.warn('FormId vazio ou undefined, pulando', { index: i });
        continue;
      }
      
      try {
        logger.info(`Importando formulário ${i + 1}/${jotformFormIds.length}`, {
          formId,
          progress: `${i + 1}/${jotformFormIds.length}`
        });

        const result = await this.importForm(formId, targetUserId);
        results.push({
          ...result,
          jotformFormId: formId
        });

        // Delay entre importações para evitar rate limiting
        if (i < jotformFormIds.length - 1) {
          await this.delay(1000); // 1 segundo entre formulários
        }
      } catch (error: any) {
        logger.error('Erro ao importar formulário', {
          jotformFormId: formId,
          error: error.message,
          status: error.response?.status
        });
        
        // Se for erro 429, adicionar delay maior antes de continuar
        if (error.response?.status === 429) {
          const retryAfter = error.response?.headers?.['retry-after'] 
            ? parseInt(error.response.headers['retry-after']) * 1000 
            : 10000; // Default: 10 segundos
          
          logger.warn('Rate limit detectado, aguardando antes de continuar', {
            retryAfter: `${retryAfter}ms`
          });
          await this.delay(retryAfter);
        }
        
        results.push({
          form: null as any,
          integrations: [],
          warnings: [],
          errors: [`Erro ao importar: ${error.message || 'Erro desconhecido'}`],
          jotformFormId: formId
        });
      }
    }

    return results;
  }
}
