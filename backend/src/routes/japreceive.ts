import { Router, Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth';
import { requireJapReceiveAccess } from '../middleware/modulePermission';

/**
 * Rotas do módulo JAPReceive (Cobrança).
 * Estrutura preparada para futuras integrações (APIs externas, metas, relatórios, etc.).
 *
 * Padrão de URLs para futuras expansões:
 * - GET  /api/japreceive/health          — status do módulo (este arquivo)
 * - GET  /api/japreceive/config          — config/feature flags (futuro)
 * - GET  /api/japreceive/metas           — metas por colaborador/período (futuro)
 * - GET  /api/japreceive/cobranca/...    — endpoints de cobrança (futuro)
 * - POST /api/japreceive/integrations/... — integrações com APIs externas (futuro)
 */
const router = Router();

router.use(authenticateToken);
router.use(requireJapReceiveAccess);

// GET /api/japreceive/health — health check do módulo (útil para integrações e monitoramento)
router.get('/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    module: 'japreceive',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    // Futuro: status de integrações (ex.: apiExterna: 'connected')
    integrations: {},
  });
});

// GET /api/japreceive/config — configuração do módulo (feature flags, URLs de APIs externas sem segredos)
// Futuro: retornar quais integrações estão ativas, limites, etc.
router.get('/config', (_req: Request, res: Response) => {
  res.json({
    success: true,
    data: {
      features: {
        dashboard: true,
        cobranca: true,
        metas: true,
        relatorios: true,
      },
      // Placeholder para quando houver APIs externas (ex.: baseUrl sem token)
      integrations: {} as Record<string, { enabled: boolean; baseUrl?: string }>,
    },
  });
});

export default router;
