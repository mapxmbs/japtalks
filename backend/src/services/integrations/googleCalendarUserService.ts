import { google } from 'googleapis';
import { logger } from '../../utils/logger';

interface CalendarEventParams {
  userEmail: string;
  summary: string;
  description?: string | undefined;
  startDateTime: string;
  endDateTime: string;
  location?: string | undefined;
  timeZone?: string | undefined;
}

/**
 * Service Account com Domain-Wide Delegation para criar eventos
 * no Google Calendar de qualquer usuário do Workspace.
 */
export class GoogleCalendarUserService {
  private static getServiceAccountCredentials() {
    const keyJson = process.env['GOOGLE_SERVICE_ACCOUNT_KEY'];
    if (!keyJson) {
      throw new Error('GOOGLE_SERVICE_ACCOUNT_KEY não configurada');
    }

    try {
      return JSON.parse(keyJson);
    } catch {
      throw new Error('GOOGLE_SERVICE_ACCOUNT_KEY contém JSON inválido');
    }
  }

  private static getAuthClient(userEmail: string) {
    const credentials = this.getServiceAccountCredentials();

    return new google.auth.JWT({
      email: credentials.client_email,
      key: credentials.private_key,
      scopes: ['https://www.googleapis.com/auth/calendar.events'],
      subject: userEmail,
    });
  }

  /**
   * Criar evento no calendário do usuário via Domain-Wide Delegation.
   */
  static async createEvent(params: CalendarEventParams): Promise<{ success: boolean; eventId?: string; error?: string }> {
    const { userEmail, summary, description, startDateTime, endDateTime, location, timeZone = 'America/Sao_Paulo' } = params;

    try {
      const auth = this.getAuthClient(userEmail);
      const calendar = google.calendar({ version: 'v3', auth });

      const requestBody: Record<string, any> = {
        summary,
        start: {
          dateTime: new Date(startDateTime).toISOString(),
          timeZone,
        },
        end: {
          dateTime: new Date(endDateTime).toISOString(),
          timeZone,
        },
        reminders: {
          useDefault: false,
          overrides: [
            { method: 'popup', minutes: 15 },
          ],
        },
      };

      if (description) requestBody['description'] = description;
      if (location) requestBody['location'] = location;

      const response = await calendar.events.insert({
        calendarId: 'primary',
        requestBody,
      });

      const eventId = response.data?.id;

      logger.info('Evento criado no calendário do usuário via Service Account', {
        userEmail,
        eventId,
        summary,
      });

      const returnVal: { success: boolean; eventId?: string; error?: string } = { success: true };
      if (eventId) returnVal.eventId = eventId;
      return returnVal;
    } catch (error: any) {
      const msg = error.message || 'Erro desconhecido';
      logger.error('Erro ao criar evento via Domain-Wide Delegation:', {
        userEmail,
        error: msg,
        code: error.code,
        details: error.errors,
      });
      return { success: false, error: msg };
    }
  }

  /**
   * Remove evento do calendário primary do usuário (mesmo padrão do Wellness / delegação de domínio).
   */
  static async deleteEvent(userEmail: string, eventId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const auth = this.getAuthClient(userEmail);
      const calendar = google.calendar({ version: 'v3', auth });
      await calendar.events.delete({
        calendarId: 'primary',
        eventId,
      });
      logger.info('Google Calendar: evento removido', { userEmail, eventId });
      return { success: true };
    } catch (error: any) {
      const msg = error.message || 'Erro desconhecido';
      logger.error('Google Calendar: falha ao remover evento', {
        userEmail,
        eventId,
        error: msg,
        code: error.code,
      });
      return { success: false, error: msg };
    }
  }

  /**
   * Executar integração Google Calendar no modo "user_calendar".
   * Extrai campos mapeados do formulário e cria o evento no calendário do respondente.
   */
  static async executeUserCalendarIntegration(
    config: {
      mode: 'user_calendar';
      fieldMapping: {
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
    },
    event: 'submission' | 'approval' | 'rejection',
    data: any
  ): Promise<boolean> {
    const { submission, form, submitter } = data;

    if (!submitter?.email) {
      logger.warn('Google Calendar (user_calendar): email do respondente não disponível');
      return false;
    }

    const submissionData = submission.submissionData as Record<string, any>;
    if (!submissionData) {
      logger.warn('Google Calendar (user_calendar): dados de submissão vazios');
      return false;
    }

    const { fieldMapping, defaultDuration = 60, eventTitleTemplate, eventDescriptionTemplate, timeZone } = config;

    // Extrair data de início do campo mapeado
    const startDateValue = submissionData[fieldMapping.startDateField];
    if (!startDateValue) {
      logger.warn('Google Calendar (user_calendar): campo de data início não encontrado na submissão', {
        field: fieldMapping.startDateField,
        availableKeys: Object.keys(submissionData),
      });
      return false;
    }

    const startDate = new Date(startDateValue);
    if (isNaN(startDate.getTime())) {
      logger.warn('Google Calendar (user_calendar): valor de data início inválido', {
        field: fieldMapping.startDateField,
        value: startDateValue,
      });
      return false;
    }

    // Calcular data de fim
    let endDate: Date;
    if (fieldMapping.endDateField) {
      const endDateValue = submissionData[fieldMapping.endDateField];
      if (endDateValue) {
        endDate = new Date(endDateValue);
        if (isNaN(endDate.getTime())) {
          endDate = new Date(startDate.getTime() + defaultDuration * 60 * 1000);
        }
      } else {
        endDate = new Date(startDate.getTime() + defaultDuration * 60 * 1000);
      }
    } else {
      endDate = new Date(startDate.getTime() + defaultDuration * 60 * 1000);
    }

    // Montar título
    let summary: string;
    if (fieldMapping.titleField && submissionData[fieldMapping.titleField]) {
      summary = String(submissionData[fieldMapping.titleField]);
    } else if (eventTitleTemplate) {
      summary = this.applyTemplate(eventTitleTemplate, submissionData, form, submitter);
    } else {
      summary = `${form?.title || 'Formulário'} - ${submitter?.name || 'Submissão'}`;
    }

    // Montar descrição
    let description: string | undefined;
    if (fieldMapping.descriptionField && submissionData[fieldMapping.descriptionField]) {
      description = String(submissionData[fieldMapping.descriptionField]);
    } else if (eventDescriptionTemplate) {
      description = this.applyTemplate(eventDescriptionTemplate, submissionData, form, submitter);
    } else {
      description = `Submissão do formulário "${form?.title || 'Formulário'}" por ${submitter?.name || 'Usuário'}`;
    }

    // Montar localização
    let location: string | undefined;
    if (fieldMapping.locationField && submissionData[fieldMapping.locationField]) {
      location = String(submissionData[fieldMapping.locationField]);
    }

    const eventParams: CalendarEventParams = {
      userEmail: submitter.email,
      summary,
      startDateTime: startDate.toISOString(),
      endDateTime: endDate.toISOString(),
    };
    if (description) eventParams.description = description;
    if (location) eventParams.location = location;
    if (timeZone) eventParams.timeZone = timeZone;

    const result = await this.createEvent(eventParams);

    if (!result.success) {
      logger.error('Falha ao criar evento no calendário do respondente', {
        userEmail: submitter.email,
        error: result.error,
        event,
      });
    }

    return result.success;
  }

  /**
   * Substituir placeholders em templates de texto.
   * Suporta: {{form.title}}, {{submitter.name}}, {{submitter.email}}, {{field.nomeUnico}}
   */
  private static applyTemplate(
    template: string,
    submissionData: Record<string, any>,
    form: any,
    submitter: any
  ): string {
    let result = template;
    result = result.replace(/\{\{form\.title\}\}/g, form?.title || 'Formulário');
    result = result.replace(/\{\{submitter\.name\}\}/g, submitter?.name || 'Usuário');
    result = result.replace(/\{\{submitter\.email\}\}/g, submitter?.email || '');

    // Substituir campos do formulário: {{field.nomeDoField}}
    result = result.replace(/\{\{field\.([^}]+)\}\}/g, (_match, fieldKey) => {
      return submissionData[fieldKey] != null ? String(submissionData[fieldKey]) : '';
    });

    return result;
  }

  /**
   * Testar conexão: cria e remove um evento de teste no calendário do usuário.
   */
  static async testConnection(testEmail: string): Promise<{ success: boolean; error?: string }> {
    try {
      const auth = this.getAuthClient(testEmail);
      const calendar = google.calendar({ version: 'v3', auth });

      const testEvent = {
        summary: '[TESTE] JAPForm - Evento de teste',
        description: 'Este evento foi criado automaticamente para testar a integração. Será removido em seguida.',
        start: {
          dateTime: new Date(Date.now() + 86400000).toISOString(), // amanhã
          timeZone: 'America/Sao_Paulo',
        },
        end: {
          dateTime: new Date(Date.now() + 86400000 + 1800000).toISOString(), // amanhã + 30min
          timeZone: 'America/Sao_Paulo',
        },
      };

      const created = await calendar.events.insert({
        calendarId: 'primary',
        requestBody: testEvent,
      });

      const testEventId = created.data?.id;
      if (testEventId) {
        await calendar.events.delete({
          calendarId: 'primary',
          eventId: testEventId,
        });
      }

      logger.info('Teste de conexão Google Calendar (user_calendar) bem-sucedido', { testEmail });
      return { success: true };
    } catch (error: any) {
      const msg = error.message || 'Erro desconhecido';
      logger.error('Teste de conexão Google Calendar (user_calendar) falhou:', {
        testEmail,
        error: msg,
        code: error.code,
      });
      return { success: false, error: msg };
    }
  }
}
