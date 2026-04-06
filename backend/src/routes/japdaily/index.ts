import { Router } from 'express';
import tasksRoutes from './tasks.routes';
import areasRoutes from './areas.routes';
import meetingsRoutes from './meetings.routes';

import alertsRoutes from './alerts.routes';
import scoresRoutes from './scores.routes';
import dashboardRoutes from './dashboard.routes';
import organizerRoutes from './organizer.routes';
import recurringChecklistRoutes from './recurringChecklist.routes';
import slackRoutes from './slack.routes';

const router = Router();

router.use('/tasks', tasksRoutes);
router.use('/areas', areasRoutes);
router.use('/meetings', meetingsRoutes);

router.use('/alerts', alertsRoutes);
router.use('/scores', scoresRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/organizer/recurring-checklists', recurringChecklistRoutes);
router.use('/organizer', organizerRoutes);
router.use('/slack', slackRoutes);

export const japDailyRoutes = router;
