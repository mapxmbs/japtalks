import express, { Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth';
import { PreventiveService } from '../services/vehicle/preventiveService';
import { CreatePreventivePlanSchema, UpdatePreventivePlanSchema } from '../validation/vehicleSchemas';

const router = express.Router();

router.use(authenticateToken);

router.get('/', async (req: Request, res: Response) => {
  try {
    const vehicleId = typeof req.query['vehicleId'] === 'string' ? req.query['vehicleId'] : undefined;
    const search = typeof req.query['search'] === 'string' ? req.query['search'] : undefined;
    const plans = await PreventiveService.list(vehicleId, search);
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
    const parsed = CreatePreventivePlanSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Dados inválidos', errors: parsed.error.flatten() });
    }
    const plan = await PreventiveService.create(parsed.data);
    return res.status(201).json({ success: true, data: plan });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao criar plano preventivo' });
  }
});

router.put('/:id', async (req: Request, res: Response) => {
  try {
    const id = req.params['id'] as string;
    const parsed = UpdatePreventivePlanSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Dados inválidos', errors: parsed.error.flatten() });
    }
    const plan = await PreventiveService.update(id, parsed.data);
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
