import { Router } from 'express';
import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { authenticateToken } from '../middleware/auth';
import { logger } from '../utils/logger';
import { GoogleOAuthService } from '../services/integrations/googleOAuthService';

const router = Router();

// GET /api/integrations/oauth/google/authorize/:integrationId
// Iniciar fluxo OAuth do Google para uma integração
router.get('/google/authorize/:integrationId', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { integrationId } = req.params;
    const userId = (req as any).user?.id;

    if (!integrationId) {
      return res.status(400).json({
        success: false,
        message: 'integrationId é obrigatório'
      });
    }

    const integration = await prisma.formIntegration.findUnique({
      where: { id: integrationId },
      include: {
        form: {
          select: {
            createdBy: true
          }
        }
      }
    });

    if (!integration) {
      return res.status(404).json({
        success: false,
        message: 'Integração não encontrada'
      });
    }

    // Verificar permissão
    const isCreator = integration.form.createdBy === userId;
    const isAdmin = (req as any).user?.role === 'admin';

    if (!isCreator && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Você não tem permissão para autorizar esta integração'
      });
    }

    // Determinar scopes baseado no tipo
    let scopes: string[] = [];
    switch (integration.type) {
      case 'google_drive':
        scopes = GoogleOAuthService.getScopesForService('drive');
        break;
      case 'google_sheets':
        scopes = GoogleOAuthService.getScopesForService('sheets');
        break;
      case 'google_calendar':
        scopes = GoogleOAuthService.getScopesForService('calendar');
        break;
      default:
        return res.status(400).json({
          success: false,
          message: 'Tipo de integração não suporta OAuth'
        });
    }

    // Gerar URL de autorização
    const state = `${integrationId}:${userId}`; // Incluir integrationId e userId no state
    const authUrl = GoogleOAuthService.getAuthUrl(scopes, state);

    return res.json({
      success: true,
      authUrl,
      message: 'Redirecione o usuário para esta URL para autorizar'
    });
  } catch (error: any) {
    logger.error('Erro ao gerar URL de autorização Google:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Erro interno do servidor'
    });
  }
});

// GET /api/integrations/oauth/google/callback
// Callback OAuth do Google (após autorização)
router.get('/google/callback', async (req: Request, res: Response) => {
  try {
    const { code, state } = req.query;

    if (!code) {
      return res.status(400).json({
        success: false,
        message: 'Código de autorização não fornecido'
      });
    }

    if (!state) {
      return res.status(400).json({
        success: false,
        message: 'State não fornecido'
      });
    }

    // Extrair integrationId e userId do state
    const [integrationId, userId] = (state as string).split(':');

    if (!integrationId) {
      return res.status(400).json({
        success: false,
        message: 'ID da integração não encontrado no state'
      });
    }

    // Obter tokens
    const tokens = await GoogleOAuthService.getTokens(code as string);

    // Atualizar integração com tokens
    const integration = await prisma.formIntegration.findUnique({
      where: { id: integrationId }
    });

    if (!integration) {
      return res.status(404).json({
        success: false,
        message: 'Integração não encontrada'
      });
    }

    const config = integration.config as any;
    const updatedConfig = {
      ...config,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      tokenExpiry: tokens.expiryDate
    };

    await prisma.formIntegration.update({
      where: { id: integrationId },
      data: {
        config: updatedConfig
      }
    });

    logger.info('Tokens OAuth do Google salvos', {
      integrationId,
      userId
    });

    // Redirecionar para página de sucesso
    const frontendUrl = process.env['FRONTEND_URL'] || 'http://localhost:3000';
    return res.redirect(`${frontendUrl}/dashboard/forms?integration_authorized=true`);
  } catch (error: any) {
    logger.error('Erro no callback OAuth do Google:', error);
    const frontendUrl = process.env['FRONTEND_URL'] || 'http://localhost:3000';
    return res.redirect(`${frontendUrl}/dashboard/forms?integration_error=${encodeURIComponent(error.message)}`);
  }
});

// ===== SLACK OAUTH =====

// GET /api/integrations/oauth/slack/authorize
// Iniciar fluxo OAuth do Slack (autorização global por workspace)
router.get('/slack/authorize', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    const returnUrl = req.query['returnUrl'] as string | undefined;

    // Importar serviço OAuth do Slack
    const { SlackOAuthService } = await import('../services/integrations/slackOAuthService');

    // Gerar state com userId e returnUrl (base64) para redirect correto após callback
    const returnUrlEncoded = returnUrl ? Buffer.from(returnUrl).toString('base64url') : '';
    const state = `global:${userId}:${returnUrlEncoded}`;

    // Obter redirect URI (usar o do ambiente ou construir baseado na requisição)
    // Para Slack, sempre usar HTTPS se BACKEND_URL estiver configurado, senão usar o protocolo da requisição
    let baseUrl = process.env['BACKEND_URL'];
    if (!baseUrl) {
      // Se não tiver BACKEND_URL, usar o protocolo da requisição
      baseUrl = `${req.protocol}://${req.get('host')}`;
    } else {
      // Se BACKEND_URL estiver configurado, garantir HTTPS para Slack
      baseUrl = baseUrl.replace(/^http:\/\//, 'https://');
    }
    const redirectUri = `${baseUrl}/api/integrations/oauth/slack/callback`;

    // Obter URL de autorização (usando app único do JAPFORM)
    const authUrl = SlackOAuthService.getAuthUrl(redirectUri, state);

    logger.info('URL de autorização Slack gerada (global)', {
      userId
    });

    return res.json({
      success: true,
      data: {
        authUrl
      }
    });
  } catch (error: any) {
    logger.error('Erro ao gerar URL de autorização Slack:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Erro interno do servidor'
    });
  }
});

// GET /api/integrations/oauth/slack/callback
// Callback OAuth do Slack (após autorização)
router.get('/slack/callback', async (req: Request, res: Response) => {
  try {
    const { code, state } = req.query;

    if (!code) {
      return res.status(400).json({
        success: false,
        message: 'Código de autorização não fornecido'
      });
    }

    if (!state) {
      return res.status(400).json({
        success: false,
        message: 'State não fornecido'
      });
    }

    // Extrair tipo, userId e returnUrl do state
    const stateParts = (state as string).split(':');
    const stateType = stateParts[0];
    const userId = stateParts[1];
    const returnUrlEncoded = stateParts.slice(2).join(':');

    if (!stateType || !userId) {
      return res.status(400).json({
        success: false,
        message: 'State inválido'
      });
    }

    // Decodificar returnUrl se presente
    let returnUrl = '';
    if (returnUrlEncoded) {
      try {
        returnUrl = Buffer.from(returnUrlEncoded, 'base64url').toString('utf-8');
      } catch {
        returnUrl = '';
      }
    }

    // Importar serviço OAuth do Slack
    const { SlackOAuthService } = await import('../services/integrations/slackOAuthService');

    // Obter redirect URI
    const baseUrl = process.env['BACKEND_URL'] || `${req.protocol}://${req.get('host')}`;
    const redirectUri = `${baseUrl}/api/integrations/oauth/slack/callback`;

    // Obter tokens (usando app único do JAPFORM)
    const tokens = await SlackOAuthService.getTokens(code as string, redirectUri);
    
    if (!tokens.teamId) {
      return res.status(400).json({
        success: false,
        message: 'Team ID não retornado pelo Slack'
      });
    }

    // Buscar todas as integrações Slack OAuth do mesmo workspace que ainda não têm token
    const slackIntegrations = await prisma.formIntegration.findMany({
      where: {
        type: 'slack'
      }
    });

    // Filtrar integrações que pertencem ao mesmo workspace ou não têm token
    const integrationsToUpdate = slackIntegrations.filter(integration => {
      const config = integration.config as any;
      const existingTeamId = config.teamId;
      
      // Se não tem teamId ou é do mesmo workspace, atualizar
      return !existingTeamId || existingTeamId === tokens.teamId;
    });

    // Atualizar todas as integrações do mesmo workspace com o token
    const updatePromises = integrationsToUpdate.map(integration => {
      const config = integration.config as any;
      const updatedConfig = {
        ...config,
        botToken: tokens.accessToken,
        teamId: tokens.teamId,
        teamName: tokens.teamName,
        userId: tokens.userId,
        botUserId: tokens.botUserId,
        scope: tokens.scope,
        ...(tokens.refreshToken && { refreshToken: tokens.refreshToken })
      };

      return prisma.formIntegration.update({
        where: { id: integration.id },
        data: {
          config: updatedConfig
        }
      });
    });

    await Promise.all(updatePromises);

    // Salvar autorização global no SystemSetting para persistir independente de FormIntegrations
    const slackOAuthData = {
      botToken: tokens.accessToken,
      teamId: tokens.teamId,
      teamName: tokens.teamName,
      userId: tokens.userId,
      botUserId: tokens.botUserId,
      scope: tokens.scope,
      ...(tokens.refreshToken && { refreshToken: tokens.refreshToken }),
      authorizedAt: new Date().toISOString()
    };

    await prisma.systemSetting.upsert({
      where: { key: 'slack_oauth' },
      update: { value: slackOAuthData },
      create: {
        key: 'slack_oauth',
        value: slackOAuthData,
        description: 'Tokens OAuth do Slack para o workspace'
      }
    });

    logger.info('Tokens OAuth do Slack salvos (global por workspace)', {
      userId,
      teamId: tokens.teamId,
      teamName: tokens.teamName,
      integrationsUpdated: integrationsToUpdate.length
    });

    // Redirecionar para a URL de retorno ou fallback
    if (returnUrl) {
      const separator = returnUrl.includes('?') ? '&' : '?';
      return res.redirect(`${returnUrl}${separator}integration_authorized=slack`);
    }
    const dashboardUrl = process.env['DASHBOARD_APP_URL'] || process.env['FRONTEND_URL'] || 'http://localhost:5173';
    return res.redirect(`${dashboardUrl}/forms?integration_authorized=slack`);
  } catch (error: any) {
    logger.error('Erro ao processar callback OAuth do Slack:', error);
    const dashboardUrl = process.env['DASHBOARD_APP_URL'] || process.env['FRONTEND_URL'] || 'http://localhost:5173';
    return res.redirect(`${dashboardUrl}/forms?integration_error=${encodeURIComponent(error.message)}`);
  }
});

export { router as integrationOAuthRoutes };
