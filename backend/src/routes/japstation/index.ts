import { Router, Request, Response } from 'express';
import { japStationDashboardRoutes } from './dashboard.routes';
import { japStationProjectsRoutes } from './projects.routes';
import { japStationMilestonesRoutes } from './milestones.routes';
import { japStationTasksRoutes } from './tasks.routes';
import { japStationTeamRoutes } from './team.routes';
import { japStationReportsRoutes } from './reports.routes';
import { japStationNotificationsRoutes } from './notifications.routes';
import { prisma } from '../../lib/prisma';

const router = Router();

// #region agent log
router.get('/health', async (_req: Request, res: Response) => {
  try {
    const count = await prisma.japProject.count();
    const tasks = await prisma.japTask.count();
    await prisma.$executeRawUnsafe(
      `INSERT INTO jap_activity_logs (id, autor_id, tipo_acao, ref_tipo, ref_id, projeto_id, criado_em)
       VALUES (gen_random_uuid(), '9cb19754-4faf-4986-80b7-67168dd3ae81', 'health_check', 'debug', 'health', 'test-proj-001', NOW())`
    );
    res.json({ ok: true, projects: count, tasks, ts: new Date().toISOString() });
  } catch (e: any) {
    res.status(500).json({ ok: false, error: e?.message });
  }
});
// #endregion

router.use('/dashboard', japStationDashboardRoutes);
router.use('/projects', japStationProjectsRoutes);
router.use('/milestones', japStationMilestonesRoutes);
router.use('/tasks', japStationTasksRoutes);
router.use('/team', japStationTeamRoutes);
router.use('/reports', japStationReportsRoutes);
router.use('/notifications', japStationNotificationsRoutes);

export const japStationRoutes = router;
