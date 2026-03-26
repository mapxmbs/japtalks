import express from 'express';
import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { authenticateToken, requireRole } from '../middleware/auth';
import { logger } from '../utils/logger';

const router = express.Router();

// Cache em memória para GET /user/:userId/apps (reduz chamadas repetidas do frontend)
const APPS_CACHE_TTL_MS = 60 * 1000; // 1 minuto
const appsCache = new Map<string, { data: object; expiresAt: number }>();

function getCachedApps(userId: string): object | null {
  const entry = appsCache.get(userId);
  if (!entry || Date.now() > entry.expiresAt) {
    if (entry) appsCache.delete(userId);
    return null;
  }
  return entry.data;
}

function setCachedApps(userId: string, data: object): void {
  appsCache.set(userId, { data, expiresAt: Date.now() + APPS_CACHE_TTL_MS });
}

// GET /api/permissions/user/:userId/apps - Listar apps acessíveis
// OTIMIZADO: Usa select específico e verifica role antes de buscar appAccess
router.get('/user/:userId/apps', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    
    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'userId é obrigatório'
      });
    }
    
    const userIdString = userId as string;
    
    // Retorno do cache para reduzir carga e logs repetidos
    const cached = getCachedApps(userIdString);
    if (cached) {
      return res.json({ success: true, data: cached });
    }
    
    logger.info('🔐 [BACKEND] Verificando permissões para userId:', { userId: userIdString });
    
    // OTIMIZAÇÃO: Buscar apenas role primeiro (query mais leve)
    const user = await prisma.user.findUnique({
      where: { id: userIdString },
      select: { 
        id: true,
        role: true 
      }
    });
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Usuário não encontrado'
      });
    }
    
    // Admin tem acesso total - retornar imediatamente sem buscar appAccess
    if (user.role === 'admin') {
      const access = {
        frontend: true,
        dashboard: true,
        submission: true,
        japfinance: true,
        vehicle: true,
        japstation: true
      };
      setCachedApps(userIdString, access);
      logger.info('✅ [BACKEND] Usuário admin detectado, concedendo acesso total');
      return res.json({
        success: true,
        data: access
      });
    }
    
    // OTIMIZAÇÃO: Buscar apenas appAccess necessário (query mais leve)
    const appAccess = await prisma.appAccess.findMany({
      where: { 
        userId: userIdString,
        hasAccess: true
      },
      select: {
        appName: true
      }
    });
    
    // Criar mapa de acesso para busca O(1)
    const accessMap = new Set(appAccess.map(a => a.appName));
    
    const access = {
      frontend: accessMap.has('frontend'),
      dashboard: accessMap.has('dashboard'),
      submission: accessMap.has('submission'),
      japfinance: accessMap.has('japfinance'),
      vehicle: accessMap.has('vehicle'),
      japstation: accessMap.has('japstation')
    };
    
    setCachedApps(userIdString, access);
    return res.json({ success: true, data: access });
  } catch (error) {
    logger.error('Erro ao buscar permissões de apps:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// GET /api/permissions/user/:userId/details - Detalhes de todas as permissões (apenas admin)
router.get('/user/:userId/details', authenticateToken, requireRole(['admin']), async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    
    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'userId é obrigatório'
      });
    }
    
    const userIdString = userId as string;
    
    // Buscar usuário
    const user = await prisma.user.findUnique({
      where: { id: userIdString },
      include: {
        appAccess: true,
      }
    });
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Usuário não encontrado'
      });
    }
    
    // Admin tem acesso total
    if (user.role === 'admin') {
      return res.json({
        success: true,
        data: {
          apps: {
            frontend: true,
            dashboard: true,
            submission: true,
            japfinance: true,
            vehicle: true,
            japstation: true
          }
        }
      });
    }
    
    // Buscar permissões do usuário
    const appAccess = (user as any).appAccess || [];
    const apps = {
      frontend: appAccess.some((a: any) => a.appName === 'frontend' && a.hasAccess),
      dashboard: appAccess.some((a: any) => a.appName === 'dashboard' && a.hasAccess),
      submission: appAccess.some((a: any) => a.appName === 'submission' && a.hasAccess),
      japfinance: appAccess.some((a: any) => a.appName === 'japfinance' && a.hasAccess),
      vehicle: appAccess.some((a: any) => a.appName === 'vehicle' && a.hasAccess),
      japstation: appAccess.some((a: any) => a.appName === 'japstation' && a.hasAccess)
    };
    
    return res.json({
      success: true,
      data: { apps }
    });
  } catch (error) {
    logger.error('Erro ao buscar detalhes de permissões:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// POST /api/permissions/batch - Atribuir múltiplas permissões
router.post('/batch', authenticateToken, requireRole(['admin']), async (req: Request, res: Response) => {
  try {
    const { userId, apps } = req.body;
    
    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'userId é obrigatório'
      });
    }
    
    // Atribuir permissões de apps
    if (apps) {
      // Remover permissões antigas do usuário
      await prisma.appAccess.deleteMany({
        where: { userId }
      });
      
      // Adicionar novas permissões
      if (apps.frontend) {
        await prisma.appAccess.upsert({
          where: {
            userId_appName: {
              userId,
              appName: 'frontend'
            }
          },
          update: { hasAccess: true },
          create: {
            userId,
            appName: 'frontend',
            hasAccess: true
          }
        });
      }
      
      if (apps.dashboard) {
        await prisma.appAccess.upsert({
          where: {
            userId_appName: {
              userId,
              appName: 'dashboard'
            }
          },
          update: { hasAccess: true },
          create: {
            userId,
            appName: 'dashboard',
            hasAccess: true
          }
        });
      }
      
      if (apps.submission) {
        await prisma.appAccess.upsert({
          where: {
            userId_appName: {
              userId,
              appName: 'submission'
            }
          },
          update: { hasAccess: true },
          create: {
            userId,
            appName: 'submission',
            hasAccess: true
          }
        });
      }

      if (apps.japfinance) {
        await prisma.appAccess.upsert({
          where: {
            userId_appName: {
              userId,
              appName: 'japfinance'
            }
          },
          update: { hasAccess: true },
          create: {
            userId,
            appName: 'japfinance',
            hasAccess: true
          }
        });
      }

      if (apps.vehicle) {
        await prisma.appAccess.upsert({
          where: {
            userId_appName: {
              userId,
              appName: 'vehicle'
            }
          },
          update: { hasAccess: true },
          create: {
            userId,
            appName: 'vehicle',
            hasAccess: true
          }
        });
      }

      if (apps.japstation) {
        await prisma.appAccess.upsert({
          where: {
            userId_appName: {
              userId,
              appName: 'japstation'
            }
          },
          update: { hasAccess: true },
          create: {
            userId,
            appName: 'japstation',
            hasAccess: true
          }
        });
      }
    }
    
    return res.json({
      success: true,
      message: 'Permissões atribuídas com sucesso'
    });
  } catch (error) {
    logger.error('Erro ao atribuir permissões:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

export default router;

