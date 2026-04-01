import { Router } from 'express';
import { japStationDashboardRoutes } from './dashboard.routes';
import { japStationProjectsRoutes } from './projects.routes';
import { japStationMilestonesRoutes } from './milestones.routes';
import { japStationTasksRoutes } from './tasks.routes';
import { japStationTeamRoutes } from './team.routes';
import { japStationReportsRoutes } from './reports.routes';
import { japStationNotificationsRoutes } from './notifications.routes';
import { japStationPermissionsRoutes } from './permissions.routes';
import { japStationTrainingsRoutes } from './trainings.routes';
import { japStationKnowledgeRoutes } from './knowledge.routes';

const router = Router();

router.use('/dashboard', japStationDashboardRoutes);
router.use('/projects', japStationProjectsRoutes);
router.use('/milestones', japStationMilestonesRoutes);
router.use('/tasks', japStationTasksRoutes);
router.use('/team', japStationTeamRoutes);
router.use('/reports', japStationReportsRoutes);
router.use('/notifications', japStationNotificationsRoutes);
router.use('/permissions', japStationPermissionsRoutes);
router.use('/trainings', japStationTrainingsRoutes);
router.use('/knowledge', japStationKnowledgeRoutes);

export const japStationRoutes = router;
