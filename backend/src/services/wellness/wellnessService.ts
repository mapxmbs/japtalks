import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';
import {
  getSlotsForDayOfWeek,
  getWeekStart,
  getWeekDates,
  type SlotDefinition,
} from './wellnessSlotConfig';

/** Agendamentos disponíveis somente a partir desta data */
const MIN_BOOKING_DATE = new Date(2026, 4, 1); // 01/05/2026

export interface SlotWithStatus extends SlotDefinition {
  date: string; // YYYY-MM-DD
  dayOfWeek: number;
  status: 'available' | 'booked' | 'booked_by_user' | 'unavailable';
  booking?: {
    id: string;
    userName: string;
    userId: string;
  };
}

export interface WeekSlotsResponse {
  weekStart: string;
  weekEnd: string;
  days: {
    date: string;
    dayOfWeek: number;
    dayLabel: string;
    slots: SlotWithStatus[];
  }[];
}

const DAY_LABELS: Record<number, string> = {
  1: 'Segunda',
  2: 'Terça',
  3: 'Quarta',
  4: 'Quinta',
  5: 'Sexta',
};

export class WellnessService {
  /**
   * Retorna a grade de slots de uma semana com status de disponibilidade.
   */
  static async getSlotsForWeek(
    weekParam: string,
    currentUserId: string
  ): Promise<WeekSlotsResponse> {
    const weekStart = this.parseWeekParam(weekParam);
    const dates = getWeekDates(weekStart);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 4);

    const bookings = await prisma.wellnessBooking.findMany({
      where: {
        date: { gte: weekStart, lte: weekEnd },
        status: 'confirmed',
      },
      include: { user: { select: { id: true, name: true } } },
    });

    const bookingMap = new Map<string, (typeof bookings)[number]>();
    for (const b of bookings) {
      const key = `${this.formatDate(b.date)}_${b.startTime}_${b.location}`;
      bookingMap.set(key, b);
    }

    const days = dates
      .map((date) => {
        const dayOfWeek = date.getDay();
        const configSlots = getSlotsForDayOfWeek(dayOfWeek);
        if (configSlots.length === 0) return null;

        const dateStr = this.formatDate(date);
        const slots: SlotWithStatus[] = configSlots.map((slot) => {
          const key = `${dateStr}_${slot.startTime}_${slot.location}`;
          const booking = bookingMap.get(key);

          // Slots anteriores a 01/05/2026 ficam indisponíveis
          if (date < MIN_BOOKING_DATE) {
            return {
              ...slot,
              date: dateStr,
              dayOfWeek,
              status: 'unavailable' as const,
            };
          }

          if (booking) {
            const isCurrentUser = booking.user.id === currentUserId;
            return {
              ...slot,
              date: dateStr,
              dayOfWeek,
              status: isCurrentUser ? 'booked_by_user' : 'booked',
              booking: {
                id: booking.id,
                userName: booking.user.name,
                userId: booking.user.id,
              },
            } as SlotWithStatus;
          }

          return {
            ...slot,
            date: dateStr,
            dayOfWeek,
            status: 'available' as const,
          };
        });

        return {
          date: dateStr,
          dayOfWeek,
          dayLabel: DAY_LABELS[dayOfWeek] ?? `Dia ${dayOfWeek}`,
          slots,
        };
      })
      .filter(Boolean) as WeekSlotsResponse['days'];

    return {
      weekStart: this.formatDate(weekStart),
      weekEnd: this.formatDate(weekEnd),
      days,
    };
  }

  /**
   * Cria um agendamento com verificação de conflito via transação.
   */
  static async createBooking(
    userId: string,
    date: string,
    startTime: string,
    location: string
  ) {
    const bookingDate = new Date(date + 'T00:00:00');

    if (bookingDate < MIN_BOOKING_DATE) {
      throw new WellnessError(
        'BOOKINGS_NOT_OPEN',
        'Os agendamentos do Espaço Bem Estar estão disponíveis apenas a partir de 01/05/2026.'
      );
    }

    const dayOfWeek = bookingDate.getDay();

    const configSlots = getSlotsForDayOfWeek(dayOfWeek);
    const slotConfig = configSlots.find(
      (s) => s.startTime === startTime && s.location === location
    );

    if (!slotConfig) {
      throw new WellnessError('INVALID_SLOT', 'Horário não disponível na grade.');
    }

    const weekStart = getWeekStart(bookingDate);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);

    return prisma.$transaction(async (tx) => {
      const existingUserBooking = await tx.wellnessBooking.findFirst({
        where: {
          userId,
          date: { gte: weekStart, lte: weekEnd },
          status: 'confirmed',
        },
      });

      if (existingUserBooking) {
        throw new WellnessError(
          'WEEKLY_LIMIT',
          'Você já possui um agendamento nesta semana. Limite: 1 por semana.'
        );
      }

      const conflicting = await tx.wellnessBooking.findFirst({
        where: {
          date: bookingDate,
          startTime,
          location,
          status: 'confirmed',
        },
      });

      if (conflicting) {
        throw new WellnessError('SLOT_TAKEN', 'Este horário já foi reservado por outro colaborador.');
      }

      const booking = await tx.wellnessBooking.create({
        data: {
          date: bookingDate,
          startTime,
          endTime: slotConfig.endTime,
          serviceType: slotConfig.serviceType,
          location: slotConfig.location,
          durationMinutes: slotConfig.durationMinutes,
          userId,
        },
        include: { user: { select: { id: true, name: true, email: true } } },
      });

      logger.info('Wellness booking criado', {
        bookingId: booking.id,
        userId,
        date,
        startTime,
        location,
      });

      return booking;
    });
  }

  /**
   * Cancela o próprio agendamento (colaborador).
   * Só permite cancelar se a sessão ainda não ocorreu.
   */
  static async cancelOwnBooking(bookingId: string, userId: string) {
    const booking = await prisma.wellnessBooking.findUnique({
      where: { id: bookingId },
      include: { user: { select: { id: true, name: true, email: true } } },
    });

    if (!booking) {
      throw new WellnessError('NOT_FOUND', 'Agendamento não encontrado.');
    }

    if (booking.userId !== userId) {
      throw new WellnessError('NOT_OWNER', 'Você só pode cancelar seus próprios agendamentos.');
    }

    if (booking.status === 'cancelled') {
      throw new WellnessError('ALREADY_CANCELLED', 'Agendamento já foi cancelado.');
    }

    const now = new Date();
    const sessionDateTime = new Date(
      `${this.formatDate(booking.date)}T${booking.startTime}:00`
    );
    if (now >= sessionDateTime) {
      throw new WellnessError('TOO_LATE', 'Não é possível cancelar uma sessão que já iniciou.');
    }

    const updated = await prisma.wellnessBooking.update({
      where: { id: bookingId },
      data: {
        status: 'cancelled',
        cancelledAt: new Date(),
        cancelledBy: userId,
      },
      include: { user: { select: { id: true, name: true, email: true } } },
    });

    logger.info('Wellness booking cancelado pelo próprio colaborador', {
      bookingId,
      userId,
    });

    return updated;
  }

  /**
   * Cancela um agendamento (somente admin).
   */
  static async cancelBooking(bookingId: string, adminUserId: string) {
    const booking = await prisma.wellnessBooking.findUnique({
      where: { id: bookingId },
      include: { user: { select: { id: true, name: true, email: true } } },
    });

    if (!booking) {
      throw new WellnessError('NOT_FOUND', 'Agendamento não encontrado.');
    }

    if (booking.status === 'cancelled') {
      throw new WellnessError('ALREADY_CANCELLED', 'Agendamento já foi cancelado.');
    }

    const updated = await prisma.wellnessBooking.update({
      where: { id: bookingId },
      data: {
        status: 'cancelled',
        cancelledAt: new Date(),
        cancelledBy: adminUserId,
      },
      include: { user: { select: { id: true, name: true, email: true } } },
    });

    logger.info('Wellness booking cancelado', {
      bookingId,
      cancelledBy: adminUserId,
    });

    return updated;
  }

  /**
   * Retorna os agendamentos ativos do usuário.
   */
  static async getMyBookings(userId: string) {
    return prisma.wellnessBooking.findMany({
      where: { userId, status: 'confirmed' },
      orderBy: { date: 'asc' },
    });
  }

  /**
   * Retorna todos os agendamentos com filtros (admin).
   */
  static async getAllBookings(filters?: {
    weekStart?: string;
    status?: string;
  }) {
    const where: Record<string, unknown> = {};

    if (filters?.status) {
      where['status'] = filters.status;
    }

    if (filters?.weekStart) {
      const start = new Date(filters.weekStart + 'T00:00:00');
      const end = new Date(start);
      end.setDate(end.getDate() + 6);
      where['date'] = { gte: start, lte: end };
    }

    return prisma.wellnessBooking.findMany({
      where,
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    });
  }

  /**
   * Conta bookings sem sync no calendário.
   */
  static async getBookingsMissingCalendarSync() {
    const totalConfirmed = await prisma.wellnessBooking.count({
      where: { status: 'confirmed' },
    });
    const professional = await prisma.wellnessBooking.count({
      where: { status: 'confirmed', professionalCalendarEventId: null },
    });
    const user = await prisma.wellnessBooking.count({
      where: { status: 'confirmed', calendarEventId: null },
    });
    return { totalConfirmed, professional, user };
  }

  /**
   * Retorna bookings confirmados sem evento no calendário da profissional.
   */
  static async getConfirmedBookingsWithoutProfessionalSync() {
    return prisma.wellnessBooking.findMany({
      where: {
        status: 'confirmed',
        professionalCalendarEventId: null,
      },
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: { date: 'asc' },
    });
  }

  private static parseWeekParam(weekParam: string): Date {
    // Formato: YYYY-WXX (ex: 2026-W13)
    const match = weekParam.match(/^(\d{4})-W(\d{1,2})$/);
    if (match) {
      const year = parseInt(match[1]!, 10);
      const week = parseInt(match[2]!, 10);
      const jan4 = new Date(year, 0, 4);
      const dayOfWeek = jan4.getDay() || 7;
      const mondayOfWeek1 = new Date(jan4);
      mondayOfWeek1.setDate(jan4.getDate() - dayOfWeek + 1);
      const result = new Date(mondayOfWeek1);
      result.setDate(result.getDate() + (week - 1) * 7);
      result.setHours(0, 0, 0, 0);
      return result;
    }

    // Fallback: aceitar YYYY-MM-DD e calcular segunda-feira
    const date = new Date(weekParam + 'T00:00:00');
    if (isNaN(date.getTime())) {
      throw new WellnessError('INVALID_WEEK', 'Formato de semana inválido. Use YYYY-WXX.');
    }
    return getWeekStart(date);
  }

  private static formatDate(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}

export class WellnessError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
    this.name = 'WellnessError';
  }
}
