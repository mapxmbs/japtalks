import { Router, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { authenticateToken, AuthRequest } from '../../middleware/auth';
import { requireModuleAccess } from '../../middleware/modulePermission';

const router = Router();
router.use(authenticateToken);
router.use(requireModuleAccess('japdaily'));

router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const { status, severity, search } = req.query as Record<string, string | undefined>;
    const where: any = {};
    if (status && status !== 'all') where.status = status;
    if (severity && severity !== 'all') where.severity = severity;
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const alerts = await prisma.dailyAlert.findMany({
      where,
      include: {
        person: { select: { id: true, name: true } },
        area: { select: { id: true, label: true } },
        silencedBy: { select: { id: true, name: true } },
      },
      orderBy: [{ status: 'asc' }, { severity: 'asc' }, { createdAt: 'desc' }],
    });

    res.json({ success: true, data: alerts });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.patch('/:id/silence', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id']!;
    const alert = await prisma.dailyAlert.update({
      where: { id },
      data: {
        status: 'SILENCIADO',
        silencedById: req.user!.id,
        silencedAt: new Date(),
      },
    });
    res.json({ success: true, data: alert });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.patch('/:id/resolve', async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params['id']!;
    const alert = await prisma.dailyAlert.update({
      where: { id },
      data: {
        status: 'RESOLVIDO',
        resolvedAt: new Date(),
      },
    });
    res.json({ success: true, data: alert });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
