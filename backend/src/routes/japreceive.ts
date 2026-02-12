import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { authenticateToken } from '../middleware/auth';
import { requireJapReceiveAccess } from '../middleware/modulePermission';
import { ModulePermissionService } from '../services/modulePermissionService';

/**
 * Rotas do módulo JAPReceive (Cobrança).
 * Estrutura preparada para futuras integrações (APIs externas, metas, relatórios, etc.).
 *
 * Padrão de URLs para futuras expansões:
 * - GET  /api/japreceive/health          — status do módulo (este arquivo)
 * - GET  /api/japreceive/config          — config/feature flags (futuro)
 * - GET  /api/japreceive/cobradores       — lista de cobradores (admin / quem vê tela de usuários)
 * - GET  /api/japreceive/metas           — metas por colaborador/período (futuro)
 * - GET  /api/japreceive/cobranca/...    — endpoints de cobrança (futuro)
 * - POST /api/japreceive/integrations/... — integrações com APIs externas (futuro)
 */
const router = Router();
// Referência para satisfazer noUnusedLocals (usados em GET /cobradores)
void [prisma, ModulePermissionService];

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

// GET /api/japreceive/cobradores — lista de cobradores (para admin escolher qual usuário ver)
// Só quem tem canAccessJapReceiveAdmin (ou é admin global) pode listar.
router.get('/cobradores', async (req: Request, res: Response) => {
  try {
    const authReq = req as { user?: { id: string; role: string } };
    const userId = authReq.user?.id;
    const isAdmin = authReq.user?.role === 'admin';
    if (!userId) {
      res.status(401).json({ success: false, message: 'Não autenticado' });
      return;
    }
    const permission = await ModulePermissionService.getUserModulePermissions(userId, 'japfinance');
    const canAccessAdmin = isAdmin || (permission?.canAccessJapReceiveAdmin === true);
    if (!canAccessAdmin) {
      res.status(403).json({ success: false, message: 'Sem permissão para listar cobradores' });
      return;
    }
    const rows = await prisma.modulePermission.findMany({
      where: {
        moduleName: 'japfinance',
        canAccessJapReceive: true,
        user: { isActive: true },
      },
      select: {
        userId: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });
    const cobradores = rows.map((r) => ({
      id: r.user.id,
      name: r.user.name,
      email: r.user.email,
    }));
    res.json({ success: true, data: cobradores });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || 'Erro ao listar cobradores' });
  }
});

export default router;
