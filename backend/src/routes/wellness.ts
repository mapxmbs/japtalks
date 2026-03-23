import { Router, Request, Response } from 'express';
import { authenticateToken, requireRole } from '../middleware/auth';
import { WellnessService, WellnessError } from '../services/wellness/wellnessService';
import { WellnessCalendarSync } from '../services/wellness/wellnessCalendarSync';
import { getWeekStart } from '../services/wellness/wellnessSlotConfig';

const router = Router();

// GET /wellness/slots?week=2026-W13
router.get('/slots', authenticateToken, async (req: Request, res: Response) => {
  try {
    const weekParam = (req.query['week'] as string) || getCurrentWeekParam();
    const userId = (req as any).user.id;
    const result = await WellnessService.getSlotsForWeek(weekParam, userId);
    res.json({ success: true, data: result });
  } catch (error: any) {
    if (error instanceof WellnessError) {
      return res.status(400).json({ success: false, error: error.code, message: error.message });
    }
    res.status(500).json({ success: false, message: 'Erro ao buscar slots.' });
  }
});

// GET /wellness/my-bookings
router.get('/my-bookings', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const bookings = await WellnessService.getMyBookings(userId);
    res.json({ success: true, data: bookings });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Erro ao buscar agendamentos.' });
  }
});

// POST /wellness/bookings
router.post('/bookings', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const { date, startTime, location } = req.body;

    if (!date || !startTime || !location) {
      return res.status(400).json({
        success: false,
        message: 'Campos obrigatórios: date, startTime, location.',
      });
    }

    const booking = await WellnessService.createBooking(userId, date, startTime, location);

    // Sync com Google Calendar (async — não bloqueia resposta)
    WellnessCalendarSync.syncBookingCreated(booking).catch(() => {});

    res.status(201).json({ success: true, data: booking });
  } catch (error: any) {
    if (error instanceof WellnessError) {
      const statusMap: Record<string, number> = {
        INVALID_SLOT: 400,
        WEEKLY_LIMIT: 409,
        SLOT_TAKEN: 409,
      };
      return res.status(statusMap[error.code] ?? 400).json({
        success: false,
        error: error.code,
        message: error.message,
      });
    }
    res.status(500).json({ success: false, message: 'Erro ao criar agendamento.' });
  }
});

// GET /wellness/admin/bookings
router.get(
  '/admin/bookings',
  authenticateToken,
  requireRole(['admin']),
  async (req: Request, res: Response) => {
    try {
      const { weekStart, status } = req.query;
      const bookings = await WellnessService.getAllBookings({
        weekStart: weekStart as string | undefined,
        status: status as string | undefined,
      });
      res.json({ success: true, data: bookings });
    } catch (error: any) {
      res.status(500).json({ success: false, message: 'Erro ao buscar agendamentos.' });
    }
  }
);

// DELETE /wellness/admin/bookings/:id
router.delete(
  '/admin/bookings/:id',
  authenticateToken,
  requireRole(['admin']),
  async (req: Request, res: Response) => {
    try {
      const adminUserId = (req as any).user.id;
      const booking = await WellnessService.cancelBooking(req.params['id']!, adminUserId);

      // Sync remoção no Google Calendar (async)
      WellnessCalendarSync.syncBookingCancelled(booking).catch(() => {});

      res.json({ success: true, data: booking });
    } catch (error: any) {
      if (error instanceof WellnessError) {
        const statusMap: Record<string, number> = {
          NOT_FOUND: 404,
          ALREADY_CANCELLED: 400,
        };
        return res.status(statusMap[error.code] ?? 400).json({
          success: false,
          error: error.code,
          message: error.message,
        });
      }
      res.status(500).json({ success: false, message: 'Erro ao cancelar agendamento.' });
    }
  }
);

function getCurrentWeekParam(): string {
  const now = new Date();
  const weekStart = getWeekStart(now);
  const year = weekStart.getFullYear();
  const jan4 = new Date(year, 0, 4);
  const dayOfWeek = jan4.getDay() || 7;
  const mondayOfWeek1 = new Date(jan4);
  mondayOfWeek1.setDate(jan4.getDate() - dayOfWeek + 1);
  const diff = weekStart.getTime() - mondayOfWeek1.getTime();
  const weekNum = Math.round(diff / (7 * 24 * 60 * 60 * 1000)) + 1;
  return `${year}-W${String(weekNum).padStart(2, '0')}`;
}

export default router;
