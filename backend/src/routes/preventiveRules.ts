import express, { Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth';
import { PreventiveRuleService } from '../services/vehicle/preventiveRuleService';
import { PreventiveService } from '../services/vehicle/preventiveService';
import {
  CreatePreventiveRuleSchema,
  UpdatePreventiveRuleSchema,
  ApplyPreventiveRuleSchema,
} from '../validation/vehicleSchemas';

const router = express.Router();

router.use(authenticateToken);

router.get('/', async (req: Request, res: Response) => {
  try {
    const activeOnly = req.query['activeOnly'] === 'true';
    const rules = await PreventiveRuleService.listRules(activeOnly);
    return res.json({ success: true, data: rules });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao listar regras' });
  }
});

router.post('/', async (req: Request, res: Response) => {
  try {
    const parsed = CreatePreventiveRuleSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Dados inválidos', errors: parsed.error.flatten() });
    }
    const rule = await PreventiveRuleService.createRule(parsed.data);
    await PreventiveRuleService.syncPlansForRule(rule.id);
    return res.status(201).json({ success: true, data: rule });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao criar regra' });
  }
});

router.put('/:id', async (req: Request, res: Response) => {
  try {
    const id = req.params['id'] as string;
    const parsed = UpdatePreventiveRuleSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Dados inválidos', errors: parsed.error.flatten() });
    }
    const rule = await PreventiveRuleService.updateRule(id, parsed.data);
    return res.json({ success: true, data: rule });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao atualizar regra' });
  }
});

router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const id = req.params['id'] as string;
    await PreventiveRuleService.deleteRule(id);
    return res.json({ success: true });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao excluir regra' });
  }
});

router.post('/:id/apply', async (req: Request, res: Response) => {
  try {
    const id = req.params['id'] as string;
    const parsed = ApplyPreventiveRuleSchema.safeParse(req.body || {});
    const vehicleIds = parsed.success ? parsed.data.vehicleIds : undefined;
    const result = await PreventiveService.createPlansFromRule(id, vehicleIds);
    return res.json({ success: true, data: result });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message || 'Erro ao aplicar regra' });
  }
});

export const preventiveRulesRoutes = router;
