import { Router, Request, Response } from 'express';
import { authenticateToken, requireRole } from '../middleware/auth';
import { logger } from '../utils/logger';
import * as fs from 'fs';
import * as path from 'path';

const router = Router();

const ESTADOS_BR: { id: string; name: string }[] = [
  { id: 'AC', name: 'Acre' },
  { id: 'AL', name: 'Alagoas' },
  { id: 'AP', name: 'Amapá' },
  { id: 'AM', name: 'Amazonas' },
  { id: 'BA', name: 'Bahia' },
  { id: 'CE', name: 'Ceará' },
  { id: 'DF', name: 'Distrito Federal' },
  { id: 'ES', name: 'Espírito Santo' },
  { id: 'GO', name: 'Goiás' },
  { id: 'MA', name: 'Maranhão' },
  { id: 'MT', name: 'Mato Grosso' },
  { id: 'MS', name: 'Mato Grosso do Sul' },
  { id: 'MG', name: 'Minas Gerais' },
  { id: 'PA', name: 'Pará' },
  { id: 'PB', name: 'Paraíba' },
  { id: 'PR', name: 'Paraná' },
  { id: 'PE', name: 'Pernambuco' },
  { id: 'PI', name: 'Piauí' },
  { id: 'RJ', name: 'Rio de Janeiro' },
  { id: 'RN', name: 'Rio Grande do Norte' },
  { id: 'RS', name: 'Rio Grande do Sul' },
  { id: 'RO', name: 'Rondônia' },
  { id: 'RR', name: 'Roraima' },
  { id: 'SC', name: 'Santa Catarina' },
  { id: 'SP', name: 'São Paulo' },
  { id: 'SE', name: 'Sergipe' },
  { id: 'TO', name: 'Tocantins' },
];

const CONFIG_PATH = path.resolve(__dirname, '../../config/active-states.json');

function readActiveStates(): string[] {
  try {
    const raw = fs.readFileSync(CONFIG_PATH, 'utf-8');
    const ids = JSON.parse(raw);
    if (Array.isArray(ids)) return ids;
    return [];
  } catch {
    return ['AC', 'AP', 'AM', 'PA', 'RO', 'RR'];
  }
}

function writeActiveStates(ids: string[]): void {
  const valid = ids.filter((id) => ESTADOS_BR.some((e) => e.id === id));
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(valid, null, 2) + '\n', 'utf-8');
}

/**
 * GET /api/states — retorna todos os 27 estados com flag isActive
 */
router.get('/', authenticateToken, requireRole(['admin']), async (_req: Request, res: Response) => {
  try {
    const activeIds = readActiveStates();
    const data = ESTADOS_BR.map((e) => ({
      ...e,
      isActive: activeIds.includes(e.id),
    }));
    return res.json({ success: true, data });
  } catch (error: any) {
    logger.error('Erro ao buscar estados:', error);
    return res.status(500).json({ success: false, message: 'Erro interno do servidor' });
  }
});

/**
 * PUT /api/states — recebe array de IDs ativos e sobrescreve config
 */
router.put('/', authenticateToken, requireRole(['admin']), async (req: Request, res: Response) => {
  try {
    const { stateIds } = req.body;
    if (!Array.isArray(stateIds)) {
      return res.status(400).json({ success: false, message: 'stateIds deve ser um array de strings' });
    }
    writeActiveStates(stateIds);
    logger.info('Estados ativos atualizados', { stateIds, userId: (req as any).user?.id });
    const activeIds = readActiveStates();
    const data = ESTADOS_BR.map((e) => ({
      ...e,
      isActive: activeIds.includes(e.id),
    }));
    return res.json({ success: true, data, message: 'Estados atualizados com sucesso' });
  } catch (error: any) {
    logger.error('Erro ao atualizar estados:', error);
    return res.status(500).json({ success: false, message: 'Erro interno do servidor' });
  }
});

export { ESTADOS_BR, readActiveStates };
export default router;
