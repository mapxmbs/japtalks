import { Router } from 'express';
import tasksRoutes from './tasks.routes';
import areasRoutes from './areas.routes';
import meetingsRoutes from './meetings.routes';
import deliberationsRoutes from './deliberations.routes';
import alertsRoutes from './alerts.routes';
import scoresRoutes from './scores.routes';
import dashboardRoutes from './dashboard.routes';
import organizerRoutes from './organizer.routes';

const router = Router();

router.use('/tasks', tasksRoutes);
router.use('/areas', areasRoutes);
router.use('/meetings', meetingsRoutes);
router.use('/deliberations', deliberationsRoutes);
router.use('/alerts', alertsRoutes);
router.use('/scores', scoresRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/organizer', organizerRoutes);

export const japDailyRoutes = router;
