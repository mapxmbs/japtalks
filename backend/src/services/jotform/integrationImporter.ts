import { logger } from '../../utils/logger';
import { N8NIntegrationConfig, EmailIntegrationConfig } from '../integrations/integrationService';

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
   */
  static convertJotFormWebhookToN8N(
    jotformWebhook: any,
    fieldNameMap: Map<string, string> // Mapeamento: JotForm QID → Nome Único JAPFORM
  ): N8NIntegrationConfig {
    // Se o webhook do JotForm usa nomes de campos no bodyTemplate,
    // precisamos mapear para os nomes únicos do JAPFORM
    let bodyTemplate = jotformWebhook.bodyTemplate || '{}';

    // Substituir referências de campos do JotForm (q1, q2, etc.) pelos nomes únicos
    fieldNameMap.forEach((uniqueName, jotformQid) => {
      // Substituir ${q1}, ${q2}, etc. pelos nomes únicos
      const regex = new RegExp(`\\$\\{${jotformQid}\\}`, 'g');
      bodyTemplate = bodyTemplate.replace(regex, `\${${uniqueName}}`);
      
      // Também substituir formato alternativo: q1, q2, etc.
      const regex2 = new RegExp(`"${jotformQid}"`, 'g');
      bodyTemplate = bodyTemplate.replace(regex2, `"${uniqueName}"`);
    });

    return {
      type: 'n8n',
      webhookUrl: jotformWebhook.url,
      method: 'POST', // JotForm sempre usa POST
      events: this.mapJotFormEventsForN8N(jotformWebhook.events || ['form_submit']), // N8N não suporta 'reminder'
      bodyTemplate: bodyTemplate !== '{}' ? bodyTemplate : undefined,
      headers: jotformWebhook.headers || {}
    };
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
