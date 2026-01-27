import { logger } from '../../utils/logger';
import { GoogleOAuthService } from './googleOAuthService';
import { GoogleCalendarIntegrationConfig } from './integrationService';

export class GoogleCalendarService {
  /**
   * Criar evento no Google Calendar
   */
  static async createEvent(
    config: GoogleCalendarIntegrationConfig,
    event: 'submission' | 'approval' | 'rejection',
    data: any
  ): Promise<boolean> {
    try {
      const { calendarId, accessToken, refreshToken, tokenExpiry } = config;

      if (!calendarId) {
        logger.warn('Google Calendar calendarId não configurado');
        return false;
      }

      // Converter tokenExpiry para number (timestamp) se necessário
      let expiryTimestamp: number | undefined;
      if (tokenExpiry) {
        if (typeof tokenExpiry === 'number') {
          expiryTimestamp = tokenExpiry;
        } else if (tokenExpiry instanceof Date) {
          expiryTimestamp = tokenExpiry.getTime();
        } else if (typeof tokenExpiry === 'string') {
          expiryTimestamp = new Date(tokenExpiry).getTime();
        }
      }

      // Obter access token válido
      const validToken = await GoogleOAuthService.getValidAccessToken(
        accessToken,
        refreshToken,
        expiryTimestamp
      );

      const { submission, form, submitter } = data;

      // Criar evento apenas para submissões (opcional: criar para aprovações também)
      if (event !== 'submission') {
        logger.info('Google Calendar: criando eventos apenas para submissões', { event });
        return true;
      }

      // Preparar evento
      const calendarEvent = {
        summary: `Nova Submissão: ${form?.title || 'Formulário'}`,
        description: `Submissão ID: ${submission.id}\nSubmetido por: ${submitter?.name || 'Usuário'}\nStatus: ${submission.status}`,
        start: {
          dateTime: new Date(submission.createdAt).toISOString(),
          timeZone: 'America/Sao_Paulo'
        },
        end: {
          dateTime: new Date(new Date(submission.createdAt).getTime() + 30 * 60 * 1000).toISOString(), // 30 minutos
          timeZone: 'America/Sao_Paulo'
        },
        reminders: {
          useDefault: false,
          overrides: [
            { method: 'email', minutes: 15 },
            { method: 'popup', minutes: 10 }
          ]
        }
      };

      // Criar evento no calendário
      const url = `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events`;

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${validToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(calendarEvent)
      });

      if (!response.ok) {
        const error = await response.text();
        logger.error('Erro ao criar evento no Google Calendar:', {
          status: response.status,
          error
        });
        return false;
      }

      logger.info('Evento criado no Google Calendar com sucesso', {
        calendarId,
        event: 'submission'
      });

      return true;
    } catch (error: any) {
      logger.error('Erro ao criar evento no Google Calendar:', {
        error: error.message,
        calendarId: config.calendarId
      });
      return false;
    }
  }
}
