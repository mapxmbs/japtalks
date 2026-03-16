import { logger } from '../../utils/logger';
import { N8NIntegrationConfig, EmailIntegrationConfig, SlackIntegrationConfig } from '../integrations/integrationService';

/**
 * Importador de integrações do JotForm para JAPFORM
 */
export class IntegrationImporter {
  /**
   * Mapear eventos do JotForm para eventos do JAPFORM
   */
  private static mapJotFormEvents(events: string[]): Array<'submission' | 'approval' | 'rejection' | 'reminder'> {
    const eventMap: Record<string, 'submission' | 'approval' | 'rejection' | 'reminder'> = {
      'form_submit': 'submission',
      'form_update': 'submission',
      'form_approve': 'approval',
      'form_reject': 'rejection',
      'form_reminder': 'reminder'
    };

    const mappedEvents = events
      .map(e => eventMap[e])
      .filter(Boolean) as Array<'submission' | 'approval' | 'rejection' | 'reminder'>;

    // Se não mapeou nenhum evento, usar 'submission' como padrão
    return mappedEvents.length > 0 ? mappedEvents : ['submission'];
  }

  /**
   * Mapear eventos do JotForm para eventos do JAPFORM (apenas eventos suportados por N8N)
   */
  private static mapJotFormEventsForN8N(events: string[]): Array<'submission' | 'approval' | 'rejection'> {
    const eventMap: Record<string, 'submission' | 'approval' | 'rejection'> = {
      'form_submit': 'submission',
      'form_update': 'submission',
      'form_approve': 'approval',
      'form_reject': 'rejection'
    };

    const mappedEvents = events
      .map(e => eventMap[e])
      .filter(Boolean) as Array<'submission' | 'approval' | 'rejection'>;

    // Se não mapeou nenhum evento, usar 'submission' como padrão
    return mappedEvents.length > 0 ? mappedEvents : ['submission'];
  }

  /**
   * Converter webhook do JotForm para integração N8N do JAPFORM
   * Aceita tanto strings (URLs) quanto objetos com propriedades
   */
  static convertJotFormWebhookToN8N(
    jotformWebhook: any,
    fieldNameMap: Map<string, string> // Mapeamento: JotForm QID → Nome Único JAPFORM
  ): N8NIntegrationConfig {
    // Se for apenas uma string (URL), normalizar para objeto
    const webhookObj = typeof jotformWebhook === 'string' 
      ? { url: jotformWebhook, events: ['form_submit'] }
      : jotformWebhook;
    
    // Extrair URL (pode estar em webhookObj.url ou ser a string diretamente)
    const webhookUrl = webhookObj.url || (typeof jotformWebhook === 'string' ? jotformWebhook : null);
    
    if (!webhookUrl) {
      throw new Error('Webhook URL é obrigatória');
    }
    
    // Se o webhook do JotForm usa nomes de campos no bodyTemplate,
    // precisamos mapear para os nomes únicos do JAPFORM
    let bodyTemplate = webhookObj.bodyTemplate || '{}';

    // Se não houver bodyTemplate customizado, gerar um compatível com formato JotForm
    if (!bodyTemplate || bodyTemplate === '{}') {
      bodyTemplate = this.generateJotFormCompatibleTemplate(fieldNameMap);
      logger.info('BodyTemplate compatível com JotForm gerado automaticamente', {
        fieldCount: fieldNameMap.size
      });
    } else {
      // Substituir referências de campos do JotForm (q1, q2, etc.) pelos nomes únicos
      fieldNameMap.forEach((uniqueName, jotformQid) => {
        // Substituir ${q1}, ${q2}, etc. pelos nomes únicos
        const regex = new RegExp(`\\$\\{${jotformQid}\\}`, 'g');
        bodyTemplate = bodyTemplate.replace(regex, `\${${uniqueName}}`);
        
        // Também substituir formato alternativo: q1, q2, etc.
        const regex2 = new RegExp(`"${jotformQid}"`, 'g');
        bodyTemplate = bodyTemplate.replace(regex2, `"${uniqueName}"`);
      });
    }

    // Garantir que bodyTemplate seja sempre uma string válida (não undefined)
    // Se não houver template ou for vazio, usar o template gerado automaticamente
    const finalBodyTemplate = bodyTemplate && bodyTemplate !== '{}' 
      ? bodyTemplate 
      : this.generateJotFormCompatibleTemplate(fieldNameMap);
    
    logger.debug('BodyTemplate final para N8N', {
      hadOriginalTemplate: !!bodyTemplate && bodyTemplate !== '{}',
      finalTemplateLength: finalBodyTemplate.length,
      fieldNameMapSize: fieldNameMap.size
    });

    return {
      type: 'n8n',
      webhookUrl: webhookUrl,
      method: 'POST', // JotForm sempre usa POST
      events: this.mapJotFormEventsForN8N(webhookObj.events || ['form_submit']), // N8N não suporta 'reminder'
      bodyTemplate: finalBodyTemplate, // Sempre incluir template (gerado automaticamente se necessário)
      headers: webhookObj.headers || {}
    };
  }

  /**
   * Gerar template compatível com formato JotForm (q{QID}_{nomeUnico})
   * Mantém compatibilidade com workflows N8N existentes
   */
  static generateJotFormCompatibleTemplate(
    fieldNameMap: Map<string, string>
  ): string {
    // Criar objeto com campos no formato JotForm: q30_motorista, q35_rota, etc.
    const jotformFields: Record<string, string> = {};
    const prettyParts: string[] = [];
    
    fieldNameMap.forEach((uniqueName, qid) => {
      // Formato JotForm: q30_motorista
      jotformFields[`q${qid}_${uniqueName}`] = `{{submissionData.${uniqueName}}}`;
      
      // Criar pretty format (formato legível)
      // Capitalizar primeira letra e substituir underscores por espaços
      const label = uniqueName
        .charAt(0)
        .toUpperCase() + 
        uniqueName
          .slice(1)
          .replace(/_/g, ' ')
          .replace(/([A-Z])/g, ' $1')
          .trim();
      prettyParts.push(`${label}:{{submissionData.${uniqueName}}}`);
    });
    
    // Template compatível com formato JotForm
    const template = {
      formID: "{{formId}}",
      submissionID: "{{submissionId}}",
      formTitle: "{{formTitle}}",
      username: "{{submitterName}}",
      event: "{{event}}",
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
      ip: "",
      // Campos no formato JotForm: q30_motorista, q35_rota, etc.
      ...jotformFields,
      // rawRequest com todos os dados (JSON stringificado)
      rawRequest: "{{rawRequest}}",
      // pretty format (legível)
      pretty: prettyParts.join(', ')
    };
    
    return JSON.stringify(template);
  }

  /**
   * Converter configurações de email do JotForm para integração Email do JAPFORM
   */
  static convertJotFormEmail(jotformEmail: any): EmailIntegrationConfig {
    const recipients: string[] = [];

    logger.debug('Convertendo email do JotForm', {
      jotformEmail: {
        to: jotformEmail.to,
        email: jotformEmail.email,
        toType: typeof jotformEmail.to,
        toIsArray: Array.isArray(jotformEmail.to)
      }
    });

    // JotForm pode ter diferentes formatos de destinatários
    if (jotformEmail.to) {
      if (Array.isArray(jotformEmail.to)) {
        recipients.push(...jotformEmail.to);
      } else if (typeof jotformEmail.to === 'string') {
        // Pode ser uma string separada por vírgulas, ponto e vírgula, ou espaços
        const separators = /[,;\s]+/;
        recipients.push(...jotformEmail.to.split(separators).map((email: string) => email.trim()).filter(Boolean));
      } else if (typeof jotformEmail.to === 'object') {
        // Se for um objeto, tentar extrair valores
        recipients.push(...Object.values(jotformEmail.to).map((email: any) => String(email).trim()).filter(Boolean));
      }
    }

    // Se não houver destinatários, tentar usar o campo 'email'
    if (recipients.length === 0 && jotformEmail.email) {
      if (Array.isArray(jotformEmail.email)) {
        recipients.push(...jotformEmail.email);
      } else if (typeof jotformEmail.email === 'string') {
        recipients.push(jotformEmail.email);
      }
    }

    // Tentar outros campos comuns
    if (recipients.length === 0) {
      const possibleFields = ['recipient', 'recipients', 'sendTo', 'sendto', 'toEmail', 'to_email'];
      for (const field of possibleFields) {
        if (jotformEmail[field]) {
          if (Array.isArray(jotformEmail[field])) {
            recipients.push(...jotformEmail[field]);
          } else if (typeof jotformEmail[field] === 'string') {
            recipients.push(jotformEmail[field]);
          }
          break;
        }
      }
    }

    // Filtrar e validar emails
    const validRecipients = recipients
      .map(email => String(email).trim())
      .filter(email => email && email.includes('@') && email.length > 3);

    logger.debug('Destinatários processados', {
      originalCount: recipients.length,
      validCount: validRecipients.length,
      validRecipients: validRecipients
    });

    return {
      type: 'email',
      recipients: validRecipients,
      events: this.mapJotFormEvents(jotformEmail.events || ['form_submit']),
      template: {
        subject: jotformEmail.subject || jotformEmail.emailSubject || 'Nova submissão de formulário',
        body: jotformEmail.body || jotformEmail.emailBody || jotformEmail.message || 'Uma nova submissão foi recebida.'
      }
    };
  }

  /**
   * Converter integração Slack do JotForm para JAPFORM
   * Extrai canal, eventos. OAuth precisará ser reautorizado no JAPFORM.
   */
  static convertJotFormSlack(jotformSlackIntegration: any): SlackIntegrationConfig | null {
    if (!jotformSlackIntegration) {
      return null;
    }

    // Log completo do objeto para debug — essencial para mapear campos corretos
    logger.info('🔍 [Slack Import] Objeto completo da integração JotForm Slack', {
      allKeys: Object.keys(jotformSlackIntegration),
      fullObject: JSON.stringify(jotformSlackIntegration, null, 2).substring(0, 3000)
    });

    const channels: string[] = [];

    // Lista de campos conhecidos onde o JotForm pode armazenar o canal
    const channelFieldNames = [
      'channel', 'channelName', 'channel_name', 'channelId', 'channel_id',
      'slack_channel', 'slackChannel', 'webhook_channel',
      'selectedChannel', 'selected_channel',
      'target', 'destination', 'room',
      'conversationId', 'conversation_id'
    ];

    // 1. Buscar em campos conhecidos (direto no objeto raiz)
    for (const fieldName of channelFieldNames) {
      const value = jotformSlackIntegration[fieldName];
      if (value && typeof value === 'string' && value.trim()) {
        channels.push(...value.split(',').map((c: string) => c.trim()).filter(Boolean));
        logger.info(`🔍 [Slack Import] Canal encontrado em campo '${fieldName}': ${value}`);
        break;
      }
      if (Array.isArray(value) && value.length > 0) {
        channels.push(...value.map((c: any) => String(c).trim()).filter(Boolean));
        logger.info(`🔍 [Slack Import] Canais encontrados em campo '${fieldName}': ${value.join(', ')}`);
        break;
      }
    }

    // 2. Se não achou, buscar em sub-objetos comuns (settings, config, webhook, etc.)
    if (channels.length === 0) {
      const subObjects = ['settings', 'config', 'configuration', 'webhook', 'incoming_webhook', 'slack'];
      for (const subKey of subObjects) {
        const sub = jotformSlackIntegration[subKey];
        if (sub && typeof sub === 'object' && !Array.isArray(sub)) {
          for (const fieldName of channelFieldNames) {
            const value = sub[fieldName];
            if (value && typeof value === 'string' && value.trim()) {
              channels.push(...value.split(',').map((c: string) => c.trim()).filter(Boolean));
              logger.info(`🔍 [Slack Import] Canal encontrado em '${subKey}.${fieldName}': ${value}`);
              break;
            }
          }
          if (channels.length > 0) break;
        }
      }
    }

    // 3. Último recurso: buscar qualquer valor string que pareça um canal Slack
    if (channels.length === 0) {
      const allValues = this.extractAllStringValues(jotformSlackIntegration);
      for (const { key, value } of allValues) {
        // Canal Slack: começa com # ou C (channel ID) seguido de letras/números
        if (value.startsWith('#') && value.length > 1) {
          channels.push(value);
          logger.info(`🔍 [Slack Import] Canal detectado por padrão '#' em campo '${key}': ${value}`);
        } else if (/^C[A-Z0-9]{8,}$/.test(value)) {
          channels.push(value);
          logger.info(`🔍 [Slack Import] Channel ID detectado em campo '${key}': ${value}`);
        }
      }
    }

    // Normalizar: garantir que canais públicos tenham prefixo #
    const normalizedChannels = channels.map(ch => {
      if (!ch.startsWith('#') && !ch.startsWith('@') && !ch.startsWith('C') && !ch.startsWith('U')) {
        return `#${ch}`;
      }
      return ch;
    });

    if (normalizedChannels.length === 0) {
      logger.warn('🔍 [Slack Import] Nenhum canal encontrado na integração. Verifique os logs acima para ver a estrutura do objeto.');
    }

    const events = this.mapJotFormEvents(
      jotformSlackIntegration.events || ['form_submit']
    );

    logger.info('🔍 [Slack Import] Resultado da conversão', {
      channels: normalizedChannels,
      events,
      originalType: jotformSlackIntegration.type,
      originalName: jotformSlackIntegration.name
    });

    const result: SlackIntegrationConfig = {
      type: 'slack',
      events,
    };
    if (normalizedChannels.length > 0) {
      result.channels = normalizedChannels;
      result.channel = normalizedChannels[0] as string;
    }
    return result;
  }

  /**
   * Extrair recursivamente todos os valores string de um objeto (para busca de canal)
   */
  private static extractAllStringValues(
    obj: any,
    prefix: string = '',
    results: Array<{ key: string; value: string }> = []
  ): Array<{ key: string; value: string }> {
    if (!obj || typeof obj !== 'object') return results;

    for (const [key, value] of Object.entries(obj)) {
      const fullKey = prefix ? `${prefix}.${key}` : key;
      if (typeof value === 'string' && value.trim()) {
        results.push({ key: fullKey, value: value.trim() });
      } else if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        this.extractAllStringValues(value, fullKey, results);
      }
    }
    return results;
  }

  /**
   * Converter integração Google Sheets do JotForm (se configurada)
   * Nota: OAuth precisará ser reautorizado no JAPFORM
   */
  static convertJotFormGoogleSheets(jotformSheetsIntegration: any): any {
    if (!jotformSheetsIntegration) {
      return null;
    }

    // Extrair spreadsheetId da URL ou do objeto
    let spreadsheetId = '';
    if (jotformSheetsIntegration.spreadsheetUrl) {
      // Formato: https://docs.google.com/spreadsheets/d/SPREADSHEET_ID/edit
      const match = jotformSheetsIntegration.spreadsheetUrl.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
      if (match) {
        spreadsheetId = match[1];
      }
    } else if (jotformSheetsIntegration.spreadsheetId) {
      spreadsheetId = jotformSheetsIntegration.spreadsheetId;
    }

    if (!spreadsheetId) {
      logger.warn('Não foi possível extrair spreadsheetId da integração Google Sheets do JotForm');
      return null;
    }

    return {
      type: 'google_sheets',
      spreadsheetId,
      sheetName: jotformSheetsIntegration.sheetName || 'Sheet1',
      events: ['submission'] // Google Sheets geralmente só recebe submissões
    };
  }
}
