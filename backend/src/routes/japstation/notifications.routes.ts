import { Router, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { authenticateToken, AuthRequest } from '../../middleware/auth';
import { requireJapStationAccess } from './japstationAuth';
import { isJapStationTableMissingError, warnJapStationSchemaMissing } from '../../utils/japstationDb';

const router = Router();

router.use(authenticateToken);
router.use(requireJapStationAccess);

// GET /api/japstation/notifications/unread-count — contagem de não lidas (para o badge do sino)
router.get('/unread-count', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const count = await prisma.japNotification.count({
      where: { userId, lida: false },
    });
    return res.json({ success: true, data: { count } });
  } catch (e: any) {
    if (isJapStationTableMissingError(e)) {
      warnJapStationSchemaMissing('GET /japstation/notifications/unread-count');
      res.setHeader('X-JapStation-Db', 'schema-missing');
      return res.json({ success: true, data: { count: 0 } });
    }
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao obter contagem' });
  }
});

// GET /api/japstation/notifications — listar (query: page, tipo)
router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const page = Math.max(1, parseInt(String(req.query['page']), 10) || 1);
    const limit = 20;
    const tipo = req.query['tipo'] as string | undefined;
    const where: any = { userId };
    if (tipo) where.tipo = tipo;
    const [items, total] = await Promise.all([
      prisma.japNotification.findMany({
        where,
        orderBy: { criadoEm: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.japNotification.count({ where }),
    ]);
    return res.json({
      success: true,
      data: items,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (e: any) {
    if (isJapStationTableMissingError(e)) {
      warnJapStationSchemaMissing('GET /japstation/notifications');
      res.setHeader('X-JapStation-Db', 'schema-missing');
      return res.json({
        success: true,
        data: [],
        pagination: { page: 1, limit: 20, total: 0, pages: 0 },
      });
    }
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao listar notificações' });
  }
});

// PATCH /api/japstation/notifications/read-all — marcar todas como lidas (deve vir antes de /:id/read)
router.patch('/read-all', async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    await prisma.japNotification.updateMany({
      where: { userId, lida: false },
      data: { lida: true },
    });
    return res.json({ success: true, message: 'Todas marcadas como lidas' });
  } catch (e: any) {
    if (isJapStationTableMissingError(e)) {
      warnJapStationSchemaMissing('PATCH /japstation/notifications/read-all');
      res.setHeader('X-JapStation-Db', 'schema-missing');
      return res.json({ success: true, message: 'Nenhuma notificação (schema JapStation incompleto)' });
    }
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao atualizar' });
  }
});

// PATCH /api/japstation/notifications/:id/read — marcar como lida
router.patch('/:id/read', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id'];
    if (!id) return res.status(400).json({ success: false, message: 'id obrigatório' });
    const userId = req.user!.id;
    const notif = await prisma.japNotification.findFirst({
      where: { id, userId },
    });
    if (!notif) {
      return res.status(404).json({ success: false, message: 'Notificação não encontrada' });
    }
    await prisma.japNotification.update({
      where: { id },
      data: { lida: true },
    });
    return res.json({ success: true, message: 'Marcada como lida' });
  } catch (e: any) {
    return res.status(500).json({ success: false, message: e?.message || 'Erro ao atualizar' });
  }
});

export const japStationNotificationsRoutes = router;
