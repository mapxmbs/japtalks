import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';
import { emailService } from '../emailService';
import { FormSubmission } from '@prisma/client';

export type IntegrationType = 'email' | 'n8n' | 'slack' | 'google_drive' | 'google_sheets' | 'google_calendar';

export interface IntegrationConfig {
  type: IntegrationType;
  [key: string]: any;
}

export interface EmailIntegrationConfig {
  type: 'email';
  recipients: string[];
  events: Array<'submission' | 'approval' | 'rejection' | 'reminder'>;
  template?: {
    subject?: string;
    body?: string;
  };
}

export interface N8NIntegrationConfig {
  type: 'n8n';
  webhookUrl: string;
  method?: 'POST' | 'PUT' | 'PATCH';
  headers?: Record<string, string>;
  bodyTemplate?: string;
  events: Array<'submission' | 'approval' | 'rejection'>;
}

export interface SlackIntegrationConfig {
  type: 'slack';
  // OAuth (único método suportado)
  botToken?: string;
  channel?: string; // Canal único (retrocompatibilidade)
  channels?: string[]; // Múltiplos canais/usuários
  events: Array<'submission' | 'approval' | 'rejection' | 'reminder'>;
  messageTemplate?: string;
  // Campos selecionados para incluir na mensagem
  selectedFields?: string[]; // IDs dos campos do formulário a serem incluídos
  // OAuth tokens (armazenados na integração após autorização)
  teamId?: string;
  teamName?: string;
  userId?: string;
  botUserId?: string;
  scope?: string;
  refreshToken?: string;
}

export interface GoogleDriveIntegrationConfig {
  type: 'google_drive';
  folderId: string;
  fileName?: string;
  events: Array<'submission' | 'approval' | 'rejection'>;
  // OAuth tokens (opcionais - podem vir do FormIntegration)
  accessToken?: string;
  refreshToken?: string;
  tokenExpiry?: Date | string;
}

export interface GoogleSheetsIntegrationConfig {
  type: 'google_sheets';
  spreadsheetId: string;
  sheetName?: string;
  events: Array<'submission' | 'approval' | 'rejection'>;
  // OAuth tokens (opcionais - podem vir do FormIntegration)
  accessToken?: string;
  refreshToken?: string;
  tokenExpiry?: Date | string;
}

export interface GoogleCalendarIntegrationConfig {
  type: 'google_calendar';
  calendarId: string;
  eventTitle?: string;
  eventDescription?: string;
  events: Array<'submission' | 'approval' | 'rejection'>;
  // Modo de operação: 'admin' (OAuth do admin, legado) ou 'user_calendar' (Service Account, cria no calendário do respondente)
  mode?: 'admin' | 'user_calendar';
  // Mapeamento de campos do formulário para o evento (modo user_calendar)
  fieldMapping?: {
    startDateField: string;
    endDateField?: string;
    titleField?: string;
    descriptionField?: string;
    locationField?: string;
  };
  defaultDuration?: number; // minutos, padrão 60
  eventTitleTemplate?: string;
  eventDescriptionTemplate?: string;
  timeZone?: string;
  // OAuth tokens (modo admin legado)
  accessToken?: string;
  refreshToken?: string;
  tokenExpiry?: Date | string;
}

/**
 * Serviço unificado para gerenciar integrações de formulários
 */
export class IntegrationService {
  /**
   * Buscar integrações ativas de um formulário
   */
  static async getFormIntegrations(formId: string): Promise<any[]> {
    try {
      const integrations = await prisma.formIntegration.findMany({
        where: {
          formId,
          isActive: true
        }
      });

      return integrations.map(integration => ({
        id: integration.id,
        type: integration.type,
        config: integration.config as any,
        isActive: integration.isActive
      }));
    } catch (error: any) {
      logger.error('Erro ao buscar integrações do formulário:', {
        formId,
        error: error.message
      });
      return [];
    }
  }

  /**
   * Transformar dados de submissão: IDs de campos para nomes únicos (quando disponível)
   */
  private static transformSubmissionData(
    submissionData: Record<string, any>,
    formSchema: any
  ): Record<string, any> {
    if (!formSchema || !formSchema.fields || !Array.isArray(formSchema.fields)) {
      // Se não houver schema, retornar dados originais
      return submissionData;
    }

    const transformedData: Record<string, any> = {};
    const fieldMap = new Map<string, string>(); // ID -> name (nome único)

    // Criar mapeamento de ID -> Nome Único
    formSchema.fields.forEach((field: any) => {
      if (field.id && field.name) {
        fieldMap.set(field.id, field.name);
      }
    });

    // Transformar dados
    Object.keys(submissionData).forEach(key => {
      const value = submissionData[key];
      
      // Se a chave é um ID de campo e tem nome único, usar o nome único
      if (fieldMap.has(key)) {
        const uniqueName = fieldMap.get(key)!;
        transformedData[uniqueName] = value;
        // Manter também o ID original para compatibilidade
        transformedData[`_${key}`] = value;
      } else {
        // Se não for um campo do formulário ou não tiver nome único, manter como está
        transformedData[key] = value;
      }
    });

    return transformedData;
  }

  /**
   * Executar integrações após criação de submissão
   */
  static async executeSubmissionIntegrations(
    submission: FormSubmission & { 
      form?: { id: string; title: string; description?: string | null; formSchema?: any } | null;
      submitter?: { name: string; email: string; id?: string } | null;
    }
  ): Promise<void> {
    try {
      logger.info('🔗 Executando integrações de submissão', {
        submissionId: submission.id,
        formId: submission.formId
      });

      // Buscar formulário completo para obter formSchema (IMPORTANTE: incluir formSchema completo)
      let formWithSchema = submission.form;
      if (!formWithSchema?.formSchema) {
        const form = await prisma.form.findUnique({
          where: { id: submission.formId },
          select: { 
            id: true,
            title: true,
            description: true,
            formSchema: true // ✅ Incluir formSchema completo
          }
        });
        if (form) {
          formWithSchema = {
            id: form.id,
            title: form.title,
            description: form.description,
            formSchema: form.formSchema
          };
        }
      }

      const formSchema = formWithSchema?.formSchema;

      // Transformar dados de submissão (IDs -> Nomes Únicos)
      const transformedSubmissionData = formSchema
        ? this.transformSubmissionData(submission.submissionData as Record<string, any>, formSchema)
        : submission.submissionData;

      // Criar submission com dados transformados
      const submissionWithTransformedData = {
        ...submission,
        submissionData: transformedSubmissionData
      };

      const integrations = await this.getFormIntegrations(submission.formId);

      logger.info('📋 Integrações encontradas', {
        count: integrations.length,
        integrations: integrations.map(i => ({ id: i.id, type: i.type, isActive: i.isActive }))
      });

      if (integrations.length === 0) {
        logger.info('ℹ️ Nenhuma integração configurada para este formulário');
        return;
      }

      // Executar integrações de forma assíncrona (não bloquear)
      await Promise.all(
        integrations.map(integration => {
          logger.info('🚀 Executando integração', {
            integrationId: integration.id,
            type: integration.type,
            isActive: integration.isActive,
            events: integration.config?.events
          });

          return this.executeIntegration(integration, 'submission', {
            submission: submissionWithTransformedData,
            form: formWithSchema, // ✅ Passar form com formSchema completo
            submitter: submission.submitter
          }).catch(error => {
            logger.error('❌ Erro ao executar integração:', {
              integrationId: integration.id,
              type: integration.type,
              error: error.message,
              stack: error.stack
            });
          });
        })
      );

      logger.info('✅ Integrações executadas', {
        submissionId: submission.id,
        count: integrations.length
      });
    } catch (error: any) {
      logger.error('❌ Erro ao executar integrações de submissão:', {
        submissionId: submission.id,
        error: error.message,
        stack: error.stack
      });
    }
  }

  /**
   * Executar integrações após aprovação/rejeição
   */
  static async executeApprovalIntegrations(
    submission: FormSubmission & { 
      form?: { id: string; title: string; description?: string | null; formSchema?: any } | null;
      submitter?: { name: string; email: string; id?: string } | null;
      approver?: { name: string; email: string; id?: string } | null;
    },
    approved: boolean
  ): Promise<void> {
    try {
      // Buscar formulário completo para obter formSchema
      let formSchema = submission.form?.formSchema;
      if (!formSchema) {
        const form = await prisma.form.findUnique({
          where: { id: submission.formId },
          select: { formSchema: true }
        });
        formSchema = form?.formSchema;
      }

      // Transformar dados de submissão (IDs -> Nomes Únicos)
      const transformedSubmissionData = formSchema
        ? this.transformSubmissionData(submission.submissionData as Record<string, any>, formSchema)
        : submission.submissionData;

      // Criar submission com dados transformados
      const submissionWithTransformedData = {
        ...submission,
        submissionData: transformedSubmissionData
      };

      const integrations = await this.getFormIntegrations(submission.formId);
      const event = approved ? 'approval' : 'rejection';

      // Executar integrações de forma assíncrona
      Promise.all(
        integrations.map(integration => {
          return this.executeIntegration(integration, event, {
            submission: submissionWithTransformedData,
            form: submission.form,
            submitter: submission.submitter,
            approver: submission.approver,
            approved
          }).catch(error => {
            logger.error('Erro ao executar integração:', {
              integrationId: integration.id,
              type: integration.type,
              error: error.message
            });
          });
        })
      ).catch(error => {
        logger.error('Erro ao executar integrações de aprovação:', error);
      });
    } catch (error: any) {
      logger.error('Erro ao executar integrações de aprovação:', {
        submissionId: submission.id,
        error: error.message
      });
    }
  }

  /**
   * Executar uma integração específica
   */
  private static async executeIntegration(
    integration: { id: string; type: IntegrationType; config: any; isActive?: boolean },
    event: 'submission' | 'approval' | 'rejection' | 'reminder',
    data: any
  ): Promise<void> {
    const { type, config, isActive = true } = integration;

    // Verificar se a integração está ativa
    if (!isActive) {
      logger.info('⏸️ Integração desativada, pulando execução', {
        integrationId: integration.id,
        type
      });
      return;
    }

    // Verificar se a integração está configurada para este evento
    if (config.events && !config.events.includes(event)) {
      logger.info('⏭️ Integração não configurada para este evento', {
        integrationId: integration.id,
        type,
        event,
        configuredEvents: config.events
      });
      return; // Integração não configurada para este evento
    }

    switch (type) {
      case 'email':
        await this.executeEmailIntegration(config as EmailIntegrationConfig, event, data);
        break;
      
      case 'n8n':
        // N8N só suporta submission, approval, rejection (não reminder)
        if (event !== 'reminder') {
          await this.executeN8NIntegration(config as N8NIntegrationConfig, event as 'submission' | 'approval' | 'rejection', data);
        }
        break;
      
      case 'slack':
        await this.executeSlackIntegration(config as SlackIntegrationConfig, event, data);
        break;
      
      case 'google_drive':
        if (event !== 'reminder') {
          await this.executeGoogleDriveIntegration(config as GoogleDriveIntegrationConfig, event as 'submission' | 'approval' | 'rejection', data);
        }
        break;
      
      case 'google_sheets':
        if (event !== 'reminder') {
          await this.executeGoogleSheetsIntegration(config as GoogleSheetsIntegrationConfig, event as 'submission' | 'approval' | 'rejection', data);
        }
        break;
      
      case 'google_calendar':
        if (event !== 'reminder') {
          await this.executeGoogleCalendarIntegration(config as GoogleCalendarIntegrationConfig, event as 'submission' | 'approval' | 'rejection', data);
        }
        break;
      
      default:
        logger.warn('Tipo de integração desconhecido', { type, event });
    }
  }

  /**
   * Executar integração de email
   */
  private static async executeEmailIntegration(
    config: EmailIntegrationConfig,
    event: 'submission' | 'approval' | 'rejection' | 'reminder',
    data: any
  ): Promise<void> {
    if (!config.recipients || config.recipients.length === 0) {
      return;
    }

    const { submission, form, submitter, approver, approved } = data;

    switch (event) {
      case 'submission':
        if (form && submitter) {
          await emailService.sendSubmissionNotification(
            config.recipients,
            form.title || 'Formulário',
            submitter.name || 'Usuário',
            submitter.email || '',
            submission.id,
            submission.submissionData as Record<string, any>,
            form.id || submission.formId
          );
        }
        break;

      case 'approval':
      case 'rejection':
        if (form && submitter) {
          await emailService.sendApprovalNotification(
            submitter.email || config.recipients[0],
            form.title || 'Formulário',
            submission.id,
            approved || false,
            approver?.name,
            submission.comments || undefined,
            form.id || submission.formId
          );
        }
        break;

      case 'reminder':
        if (form) {
          const hoursPending = Math.floor(
            (Date.now() - new Date(submission.createdAt).getTime()) / (1000 * 60 * 60)
          );
          
          await emailService.sendApprovalReminder(
            config.recipients,
            form.title || 'Formulário',
            submission.id,
            hoursPending,
            form.id || submission.formId
          );
        }
        break;
    }
  }

  /**
   * Executar integração N8N
   */
  private static async executeN8NIntegration(
    config: N8NIntegrationConfig,
    event: 'submission' | 'approval' | 'rejection',
    data: any
  ): Promise<void> {
    try {
      logger.info('🔗 Executando integração N8N', {
        event,
        webhookUrl: config.webhookUrl ? 'configurado' : 'não configurado',
        method: config.method || 'POST',
        hasBodyTemplate: !!config.bodyTemplate,
        bodyTemplateLength: config.bodyTemplate?.length || 0,
        bodyTemplatePreview: config.bodyTemplate?.substring(0, 200) || 'N/A',
        configKeys: Object.keys(config)
      });

      const { N8NService } = await import('./n8nService');
      const result = await N8NService.sendWebhook(config, event, data);

      if (result) {
        logger.info('✅ Webhook N8N enviado com sucesso', { event });
      } else {
        logger.warn('⚠️ Falha ao enviar webhook N8N', { event });
      }
    } catch (error: any) {
      logger.error('❌ Erro ao executar integração N8N:', {
        error: error.message,
        stack: error.stack,
        event
      });
      throw error;
    }
  }

  /**
   * Executar integração Slack
   * Se o config não tiver botToken, tenta buscar do SystemSetting global
   */
  private static async executeSlackIntegration(
    config: SlackIntegrationConfig,
    event: 'submission' | 'approval' | 'rejection' | 'reminder',
    data: any
  ): Promise<void> {
    let effectiveConfig = { ...config };

    if (!effectiveConfig.botToken) {
      logger.warn('Slack: botToken ausente na config da integração, buscando token global...');
      try {
        const slackOAuth = await prisma.systemSetting.findUnique({
          where: { key: 'slack_oauth' }
        });
        if (slackOAuth) {
          const oauthData = slackOAuth.value as any;
          if (oauthData.botToken) {
            effectiveConfig = {
              ...effectiveConfig,
              botToken: oauthData.botToken,
              teamId: oauthData.teamId,
              teamName: oauthData.teamName,
            };
            logger.info('Slack: token global encontrado e aplicado');
          }
        }
      } catch (err: any) {
        logger.error('Slack: erro ao buscar token global:', { error: err.message });
      }
    }

    const { SlackService } = await import('./slackService');
    await SlackService.sendMessage(effectiveConfig, event, data);
  }

  /**
   * Executar integração Google Drive
   */
  private static async executeGoogleDriveIntegration(
    config: GoogleDriveIntegrationConfig,
    event: 'submission' | 'approval' | 'rejection',
    data: any
  ): Promise<void> {
    const { GoogleDriveService } = await import('./googleDriveService');
    await GoogleDriveService.saveSubmission(config, event, data);
  }

  /**
   * Executar integração Google Sheets
   */
  private static async executeGoogleSheetsIntegration(
    config: GoogleSheetsIntegrationConfig,
    event: 'submission' | 'approval' | 'rejection',
    data: any
  ): Promise<void> {
    const { GoogleSheetsService } = await import('./googleSheetsService');
    await GoogleSheetsService.appendRow(config, event, data);
  }

  /**
   * Executar integração Google Calendar
   */
  private static async executeGoogleCalendarIntegration(
    config: GoogleCalendarIntegrationConfig,
    event: 'submission' | 'approval' | 'rejection',
    data: any
  ): Promise<void> {
    if (config.mode === 'user_calendar') {
      const { GoogleCalendarUserService } = await import('./googleCalendarUserService');
      const userCalConfig: Record<string, any> = {
        mode: 'user_calendar' as const,
        fieldMapping: config.fieldMapping!,
      };
      if (config.defaultDuration != null) userCalConfig['defaultDuration'] = config.defaultDuration;
      if (config.eventTitleTemplate) userCalConfig['eventTitleTemplate'] = config.eventTitleTemplate;
      if (config.eventDescriptionTemplate) userCalConfig['eventDescriptionTemplate'] = config.eventDescriptionTemplate;
      if (config.timeZone) userCalConfig['timeZone'] = config.timeZone;
      await GoogleCalendarUserService.executeUserCalendarIntegration(
        userCalConfig as any,
        event,
        data
      );
    } else {
      const { GoogleCalendarService } = await import('./googleCalendarService');
      await GoogleCalendarService.createEvent(config, event, data);
    }
  }
}
