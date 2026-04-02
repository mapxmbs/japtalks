import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';
import { GoogleCalendarUserService } from '../integrations/googleCalendarUserService';

const SERVICE_TYPE_LABELS: Record<string, string> = {
  fisioterapia: 'Fisioterapia',
  relaxamento: 'Relaxamento',
};

/**
 * Sync assíncrono de bookings do Bem Estar com Google Calendar.
 * Cria evento no calendário do colaborador e da profissional.
 * Falhas não revertem o booking no banco.
 */
export class WellnessCalendarSync {
  private static getProfessionalEmail(): string | null {
    return process.env['WELLNESS_PROFESSIONAL_EMAIL'] ?? null;
  }

  /**
   * Cria eventos no Google Calendar após um booking ser confirmado.
   * Chamada assíncrona (fire-and-forget) — não bloqueia a resposta da API.
   */
  static async syncBookingCreated(booking: {
    id: string;
    date: Date;
    startTime: string;
    endTime: string;
    serviceType: string;
    location: string;
    durationMinutes: number;
    user: { id: string; name: string; email: string };
  }): Promise<void> {
    const professionalEmail = this.getProfessionalEmail();
    const serviceLabel = SERVICE_TYPE_LABELS[booking.serviceType] ?? booking.serviceType;
    const dateStr = booking.date.toISOString().split('T')[0];
    const startDateTime = `${dateStr}T${booking.startTime}:00`;
    const endDateTime = `${dateStr}T${booking.endTime}:00`;

    // Evento no calendário do colaborador
    try {
      const userResult = await GoogleCalendarUserService.createEvent({
        userEmail: booking.user.email,
        summary: `${serviceLabel} - Espaço Bem Estar`,
        description: `Agendamento de ${serviceLabel} na unidade ${booking.location}.\nHorário: ${booking.startTime} - ${booking.endTime}`,
        startDateTime,
        endDateTime,
        location: `Unidade ${booking.location}`,
        timeZone: 'America/Sao_Paulo',
      });

      if (userResult.success && userResult.eventId) {
        await prisma.wellnessBooking.update({
          where: { id: booking.id },
          data: { calendarEventId: userResult.eventId },
        });
      }

      logger.info('Wellness: evento criado no calendário do colaborador', {
        bookingId: booking.id,
        userEmail: booking.user.email,
        eventId: userResult.eventId,
      });
    } catch (error: any) {
      logger.error('Wellness: falha ao criar evento no calendário do colaborador', {
        bookingId: booking.id,
        error: error.message,
      });
    }

    // Evento no calendário da profissional
    if (professionalEmail) {
      try {
        logger.info('Wellness: tentando criar evento no calendário da profissional', {
          bookingId: booking.id,
          professionalEmail,
          startDateTime,
          endDateTime,
        });

        const profResult = await GoogleCalendarUserService.createEvent({
          userEmail: professionalEmail,
          summary: `${serviceLabel} - ${booking.user.name}`,
          description: `Sessão de ${serviceLabel} com ${booking.user.name} (${booking.user.email}).\nUnidade ${booking.location}`,
          startDateTime,
          endDateTime,
          location: `Unidade ${booking.location}`,
          timeZone: 'America/Sao_Paulo',
        });

        if (profResult.success && profResult.eventId) {
          await prisma.wellnessBooking.update({
            where: { id: booking.id },
            data: { professionalCalendarEventId: profResult.eventId },
          });
          logger.info('Wellness: evento criado no calendário da profissional', {
            bookingId: booking.id,
            professionalEmail,
            eventId: profResult.eventId,
          });
        } else {
          logger.error('Wellness: Google Calendar retornou falha para profissional', {
            bookingId: booking.id,
            professionalEmail,
            error: profResult.error,
          });
        }
      } catch (error: any) {
        logger.error('Wellness: exceção ao criar evento no calendário da profissional', {
          bookingId: booking.id,
          professionalEmail,
          error: error.message,
          stack: error.stack,
        });
      }
    } else {
      logger.warn('Wellness: WELLNESS_PROFESSIONAL_EMAIL não configurada, pulando sync da profissional', {
        bookingId: booking.id,
      });
    }
  }

  /**
   * Remove eventos do Google Calendar ao cancelar um booking.
   */
  static async syncBookingCancelled(booking: {
    id: string;
    calendarEventId: string | null;
    professionalCalendarEventId: string | null;
    user: { email: string };
  }): Promise<void> {
    const professionalEmail = this.getProfessionalEmail();

    if (booking.calendarEventId) {
      try {
        const { google } = await import('googleapis');
        const credentials = JSON.parse(process.env['GOOGLE_SERVICE_ACCOUNT_KEY'] ?? '{}');
        const auth = new google.auth.JWT({
          email: credentials.client_email,
          key: credentials.private_key,
          scopes: ['https://www.googleapis.com/auth/calendar.events'],
          subject: booking.user.email,
        });
        const calendar = google.calendar({ version: 'v3', auth });
        await calendar.events.delete({
          calendarId: 'primary',
          eventId: booking.calendarEventId,
        });
        logger.info('Wellness: evento removido do calendário do colaborador', {
          bookingId: booking.id,
        });
      } catch (error: any) {
        logger.error('Wellness: falha ao remover evento do calendário do colaborador', {
          bookingId: booking.id,
          error: error.message,
        });
      }
    }

    if (booking.professionalCalendarEventId && professionalEmail) {
      try {
        const { google } = await import('googleapis');
        const credentials = JSON.parse(process.env['GOOGLE_SERVICE_ACCOUNT_KEY'] ?? '{}');
        const auth = new google.auth.JWT({
          email: credentials.client_email,
          key: credentials.private_key,
          scopes: ['https://www.googleapis.com/auth/calendar.events'],
          subject: professionalEmail,
        });
        const calendar = google.calendar({ version: 'v3', auth });
        await calendar.events.delete({
          calendarId: 'primary',
          eventId: booking.professionalCalendarEventId,
        });
        logger.info('Wellness: evento removido do calendário da profissional', {
          bookingId: booking.id,
        });
      } catch (error: any) {
        logger.error('Wellness: falha ao remover evento do calendário da profissional', {
          bookingId: booking.id,
          error: error.message,
        });
      }
    }
  }
}
