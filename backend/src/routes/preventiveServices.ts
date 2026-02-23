import express, { Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth';
import { PreventiveCatalogService } from '../services/vehicle/preventiveCatalogService';
import { CreatePreventiveServiceSchema } from '../validation/vehicleSchemas';

const router = express.Router();

router.use(authenticateToken);

router.get('/', async (_req: Request, res: Response) => {
  try {
    const services = await PreventiveCatalogService.listServices();
    return res.json({ success: true, data: services });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao listar serviços' });
  }
});

router.post('/', async (req: Request, res: Response) => {
  try {
    const parsed = CreatePreventiveServiceSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Dados inválidos', errors: parsed.error.flatten() });
    }
    const service = await PreventiveCatalogService.createService(parsed.data);
    return res.status(201).json({ success: true, data: service });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao criar serviço' });
  }
});

router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const id = req.params['id'] as string;
    await PreventiveCatalogService.deleteService(id);
    return res.json({ success: true });
  } catch (error: any) {
    const msg = error.message || 'Erro ao excluir serviço';
    if (msg.includes('em uso')) return res.status(409).json({ success: false, message: msg });
    return res.status(500).json({ success: false, message: msg });
  }
});

export const preventiveServicesRoutes = router;
