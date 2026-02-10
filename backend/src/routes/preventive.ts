import express, { Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth';
import { CreatePreventivePlanInput, UpdatePreventivePlanInput, PreventiveService } from '../services/vehicle/preventiveService';

const router = express.Router();

router.use(authenticateToken);

router.get('/', async (req: Request, res: Response) => {
  try {
    const vehicleId = typeof req.query['vehicleId'] === 'string' ? req.query['vehicleId'] : undefined;
    const plans = await PreventiveService.list(vehicleId);
    return res.json({ success: true, data: plans });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao listar planos preventivos' });
  }
});

router.get('/next-due', async (req: Request, res: Response) => {
  try {
    const vehicleId = typeof req.query['vehicleId'] === 'string' ? req.query['vehicleId'] : undefined;
    const due = await PreventiveService.getNextDue(vehicleId);
    return res.json({ success: true, data: due });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao buscar próximas revisões' });
  }
});

router.post('/', async (req: Request, res: Response) => {
  try {
    const { vehicleId, description, intervalKm, intervalMonths, lastKm, lastDate, nextDueKm, nextDueDate } = req.body;
    if (!vehicleId || !description) {
      return res.status(400).json({ success: false, message: 'vehicleId e description são obrigatórios' });
    }
    const input: CreatePreventivePlanInput = { vehicleId, description };
    if (intervalKm != null) input.intervalKm = Number(intervalKm);
    if (intervalMonths != null) input.intervalMonths = Number(intervalMonths);
    if (lastKm != null) input.lastKm = Number(lastKm);
    if (lastDate) input.lastDate = new Date(lastDate);
    if (nextDueKm != null) input.nextDueKm = Number(nextDueKm);
    if (nextDueDate) input.nextDueDate = new Date(nextDueDate);
    const plan = await PreventiveService.create(input);
    return res.status(201).json({ success: true, data: plan });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao criar plano preventivo' });
  }
});

router.put('/:id', async (req: Request, res: Response) => {
  try {
    const { description, intervalKm, intervalMonths, lastKm, lastDate, nextDueKm, nextDueDate, isActive } = req.body;
    const id = req.params['id'] as string;
    const updates: UpdatePreventivePlanInput = {};
    if (description !== undefined) updates.description = description;
    if (intervalKm != null) updates.intervalKm = intervalKm;
    if (intervalMonths != null) updates.intervalMonths = intervalMonths;
    if (lastKm != null) updates.lastKm = lastKm;
    if (lastDate !== undefined) updates.lastDate = lastDate ? new Date(lastDate) : null;
    if (nextDueKm != null) updates.nextDueKm = nextDueKm;
    if (nextDueDate !== undefined) updates.nextDueDate = nextDueDate ? new Date(nextDueDate) : null;
    if (isActive !== undefined) updates.isActive = isActive;
    const plan = await PreventiveService.update(id, updates);
    return res.json({ success: true, data: plan });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao atualizar plano' });
  }
});

router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const id = req.params['id'] as string;
    await PreventiveService.delete(id);
    return res.json({ success: true });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao remover plano' });
  }
});

export const preventiveRoutes = router;
