import express, { Request, Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { requirePermission } from '../middleware/authorize';
import { TyreService } from '../services/vehicle/tyreService';
import {
  CreateTyreSchema,
  UpdateTyreSchema,
  InstallTyreSchema,
  RotateTyreSchema,
  RetireTyreSchema,
  ListTyresSchema,
  ListRotationsSchema,
} from '../validation/tyreSchemas';

const router = express.Router();
router.use(authenticateToken);

// GET /api/tyres/dashboard
router.get('/dashboard', requirePermission('vehicle.tyres.view'), async (req: Request, res: Response) => {
  try {
    const vehicleId = req.query['vehicleId'] as string | undefined;
    const data = await TyreService.getDashboardKpis(vehicleId);
    return res.json({ success: true, data });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Erro ao buscar KPIs';
    return res.status(500).json({ success: false, message: msg });
  }
});

// GET /api/tyres/needs-replacement
router.get('/needs-replacement', requirePermission('vehicle.tyres.view'), async (req: Request, res: Response) => {
  try {
    const vehicleId = req.query['vehicleId'] as string | undefined;
    const data = await TyreService.getTypesNeedingReplacement(vehicleId);
    return res.json({ success: true, data });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Erro ao buscar pneus';
    return res.status(500).json({ success: false, message: msg });
  }
});

// GET /api/tyres/rotations
router.get('/rotations', requirePermission('vehicle.tyres.view'), async (req: Request, res: Response) => {
  try {
    const parsed = ListRotationsSchema.safeParse(req.query);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Parâmetros inválidos', errors: parsed.error.flatten() });
    }
    const data = await TyreService.listRotations(parsed.data);
    return res.json({ success: true, data });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Erro ao listar rotações';
    return res.status(500).json({ success: false, message: msg });
  }
});

// POST /api/tyres/generate-alerts
router.post('/generate-alerts', requirePermission('vehicle.tyres.manage'), async (_req: Request, res: Response) => {
  try {
    const data = await TyreService.generateTyreAlerts();
    return res.json({ success: true, data });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Erro ao gerar alertas';
    return res.status(500).json({ success: false, message: msg });
  }
});

// GET /api/tyres
router.get('/', requirePermission('vehicle.tyres.view'), async (req: Request, res: Response) => {
  try {
    const parsed = ListTyresSchema.safeParse(req.query);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Parâmetros inválidos', errors: parsed.error.flatten() });
    }
    const { data, total } = await TyreService.listTyres(parsed.data);
    return res.json({ success: true, data, total });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Erro ao listar pneus';
    return res.status(500).json({ success: false, message: msg });
  }
});

// GET /api/tyres/:id
router.get('/:id', requirePermission('vehicle.tyres.view'), async (req: Request, res: Response) => {
  try {
    const id = req.params['id'] as string;
    const data = await TyreService.getTyre(id);
    return res.json({ success: true, data });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Erro ao buscar pneu';
    const status = msg === 'Pneu não encontrado' ? 404 : 500;
    return res.status(status).json({ success: false, message: msg });
  }
});

// POST /api/tyres
router.post('/', requirePermission('vehicle.tyres.manage'), async (req: Request, res: Response) => {
  try {
    const userId = (req as AuthRequest).user?.id;
    if (!userId) return res.status(401).json({ success: false, message: 'Não autenticado' });

    const parsed = CreateTyreSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Dados inválidos', errors: parsed.error.flatten() });
    }
    const data = await TyreService.createTyre(parsed.data, userId);
    return res.status(201).json({ success: true, data });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Erro ao criar pneu';
    return res.status(500).json({ success: false, message: msg });
  }
});

// PUT /api/tyres/:id
router.put('/:id', requirePermission('vehicle.tyres.manage'), async (req: Request, res: Response) => {
  try {
    const id = req.params['id'] as string;
    const parsed = UpdateTyreSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Dados inválidos', errors: parsed.error.flatten() });
    }
    const data = await TyreService.updateTyre(id, parsed.data);
    return res.json({ success: true, data });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Erro ao atualizar pneu';
    return res.status(500).json({ success: false, message: msg });
  }
});

// DELETE /api/tyres/:id
router.delete('/:id', requirePermission('vehicle.tyres.manage'), async (req: Request, res: Response) => {
  try {
    const id = req.params['id'] as string;
    await TyreService.deleteTyre(id);
    return res.json({ success: true });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Erro ao excluir pneu';
    return res.status(500).json({ success: false, message: msg });
  }
});

// POST /api/tyres/:id/install
router.post('/:id/install', requirePermission('vehicle.tyres.manage'), async (req: Request, res: Response) => {
  try {
    const id = req.params['id'] as string;
    const userId = (req as AuthRequest).user?.id;
    if (!userId) return res.status(401).json({ success: false, message: 'Não autenticado' });

    const parsed = InstallTyreSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Dados inválidos', errors: parsed.error.flatten() });
    }
    const data = await TyreService.installTyre(id, parsed.data, userId);
    return res.json({ success: true, data });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Erro ao instalar pneu';
    const status = msg === 'Pneu não encontrado' ? 404 : 500;
    return res.status(status).json({ success: false, message: msg });
  }
});

// POST /api/tyres/:id/rotate
router.post('/:id/rotate', requirePermission('vehicle.tyres.manage'), async (req: Request, res: Response) => {
  try {
    const id = req.params['id'] as string;
    const userId = (req as AuthRequest).user?.id;
    if (!userId) return res.status(401).json({ success: false, message: 'Não autenticado' });

    const parsed = RotateTyreSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Dados inválidos', errors: parsed.error.flatten() });
    }
    const data = await TyreService.rotateTyre(id, parsed.data, userId);
    return res.json({ success: true, data });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Erro ao registrar rotação';
    const status = msg.includes('não encontrado') || msg.includes('não está instalado') ? 400 : 500;
    return res.status(status).json({ success: false, message: msg });
  }
});

// POST /api/tyres/:id/retire
router.post('/:id/retire', requirePermission('vehicle.tyres.manage'), async (req: Request, res: Response) => {
  try {
    const id = req.params['id'] as string;
    const parsed = RetireTyreSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Dados inválidos', errors: parsed.error.flatten() });
    }
    const data = await TyreService.retireTyre(id, parsed.data);
    return res.json({ success: true, data });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Erro ao aposentar pneu';
    const status = msg === 'Pneu não encontrado' ? 404 : 500;
    return res.status(status).json({ success: false, message: msg });
  }
});

export const tyreRoutes = router;
