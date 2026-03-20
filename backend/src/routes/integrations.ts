import { Router } from 'express';
import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { authenticateToken } from '../middleware/auth';
import { logger } from '../utils/logger';
import { emailService } from '../services/emailService';
import { IntegrationType } from '../services/integrations/integrationService';

const router = Router();

// GET /api/integrations/slack/status - Verificar se Slack já está autorizado
router.get('/slack/status', authenticateToken, async (_req: Request, res: Response) => {
  try {
    // Verificar autorização global no SystemSetting (fonte principal)
    const slackOAuth = await prisma.systemSetting.findUnique({
      where: { key: 'slack_oauth' }
    });

    if (slackOAuth) {
      const oauthData = slackOAuth.value as any;
      if (oauthData.botToken && oauthData.teamId) {
        return res.json({
          success: true,
          data: {
            authorized: true,
            teamId: oauthData.teamId,
            teamName: oauthData.teamName || null
          }
        });
      }
    }

    // Fallback: verificar em FormIntegrations existentes
    const slackIntegration = await prisma.formIntegration.findFirst({
      where: { type: 'slack' }
    });

    if (slackIntegration) {
      const config = slackIntegration.config as any;
      if (config.botToken && config.teamId) {
        return res.json({
          success: true,
          data: {
            authorized: true,
            teamId: config.teamId,
            teamName: config.teamName || null
          }
        });
      }
    }

    return res.json({
      success: true,
      data: {
        authorized: false,
        teamId: null,
        teamName: null
      }
    });
  } catch (error) {
    logger.error('Erro ao verificar status do Slack:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// GET /api/integrations/:formId - Listar integrações de um formulário
// Qualquer usuário autenticado pode ver integrações dos formulários
router.get('/:formId', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { formId } = req.params;

    if (!formId) {
      return res.status(400).json({
        success: false,
        error: {
          type: 'VALIDATION_ERROR',
          message: 'formId é obrigatório',
          userMessage: 'formId é obrigatório',
          statusCode: 400
        }
      });
    }

    const integrations = await prisma.formIntegration.findMany({
      where: { formId },
      orderBy: { createdAt: 'desc' }
    });

    return res.json({
      success: true,
      data: integrations
    });
  } catch (error) {
    logger.error('Erro ao buscar integrações:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// POST /api/integrations - Criar nova integração
router.post('/', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { formId, type, config } = req.body;
    const userId = (req as any).user?.id;
    const userRole = (req as any).user?.role;

    if (!formId || !type || !config) {
      return res.status(400).json({
        success: false,
        error: {
          type: 'VALIDATION_ERROR',
          message: 'formId, type e config são obrigatórios',
          userMessage: 'formId, type e config são obrigatórios',
          statusCode: 400
        }
      });
    }

    // Verificar se formulário existe e se usuário pode gerenciar
    const form = await prisma.form.findUnique({
      where: { id: formId },
      select: {
        id: true,
        createdBy: true
      }
    });

    if (!form) {
      return res.status(404).json({
        success: false,
        message: 'Formulário não encontrado'
      });
    }

    // Verificar permissão: admin ou criador do formulário
    const isAdmin = userRole === 'admin';
    const isCreator = form.createdBy === userId;

    if (!isAdmin && !isCreator) {
      return res.status(403).json({
        success: false,
        message: 'Você não tem permissão para criar integrações neste formulário'
      });
    }

    // Se for integração Slack, buscar tokens globais do SystemSetting ou de integração existente
    let finalConfig = config;
    if (type === 'slack') {
      // Primeiro: tentar SystemSetting (fonte global)
      const slackOAuth = await prisma.systemSetting.findUnique({
        where: { key: 'slack_oauth' }
      });

      if (slackOAuth) {
        const oauthData = slackOAuth.value as any;
        if (oauthData.botToken && oauthData.teamId) {
          finalConfig = {
            ...config,
            botToken: oauthData.botToken,
            teamId: oauthData.teamId,
            teamName: oauthData.teamName,
            userId: oauthData.userId,
            botUserId: oauthData.botUserId,
            scope: oauthData.scope,
            refreshToken: oauthData.refreshToken
          };
          logger.info('Token Slack reutilizado de SystemSetting (global)', { formId, teamId: oauthData.teamId });
        }
      } else {
        // Fallback: buscar de integração existente
        const existingSlackIntegration = await prisma.formIntegration.findFirst({
          where: { type: 'slack' }
        });

        if (existingSlackIntegration) {
          const existingConfig = existingSlackIntegration.config as any;
          if (existingConfig.botToken && existingConfig.teamId) {
            finalConfig = {
              ...config,
              botToken: existingConfig.botToken,
              teamId: existingConfig.teamId,
              teamName: existingConfig.teamName,
              userId: existingConfig.userId,
              botUserId: existingConfig.botUserId,
              scope: existingConfig.scope,
              refreshToken: existingConfig.refreshToken
            };
            logger.info('Token Slack reutilizado de integração existente', { formId, teamId: existingConfig.teamId });
          }
        }
      }
    }

    const integration = await prisma.formIntegration.create({
      data: {
        formId,
        type,
        config: finalConfig,
        isActive: true
      }
    });

    logger.info('Integração criada', {
      integrationId: integration.id,
      formId,
      type
    });

    return res.status(201).json({
      success: true,
      data: integration,
      message: 'Integração criada com sucesso'
    });
  } catch (error) {
    logger.error('Erro ao criar integração:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// PUT /api/integrations/:id - Atualizar integração
router.put('/:id', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { config, isActive } = req.body;
    const userId = (req as any).user?.id;
    const userRole = (req as any).user?.role;

    if (!id) {
      return res.status(400).json({
        success: false,
        error: {
          type: 'VALIDATION_ERROR',
          message: 'ID é obrigatório',
          userMessage: 'ID é obrigatório',
          statusCode: 400
        }
      });
    }

    const integration = await prisma.formIntegration.findUnique({
      where: { id },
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

    // Verificar permissão: admin ou criador do formulário
    const isAdmin = userRole === 'admin';
    const isCreator = integration.form.createdBy === userId;

    if (!isAdmin && !isCreator) {
      return res.status(403).json({
        success: false,
        message: 'Você não tem permissão para atualizar esta integração'
      });
    }

    const updatedIntegration = await prisma.formIntegration.update({
      where: { id },
      data: {
        ...(config && { config }),
        ...(isActive !== undefined && { isActive }),
        updatedAt: new Date()
      }
    });

    return res.json({
      success: true,
      data: updatedIntegration,
      message: 'Integração atualizada com sucesso'
    });
  } catch (error) {
    logger.error('Erro ao atualizar integração:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// DELETE /api/integrations/:id - Deletar integração
router.delete('/:id', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const userId = (req as any).user?.id;
    const userRole = (req as any).user?.role;

    if (!id) {
      return res.status(400).json({
        success: false,
        error: {
          type: 'VALIDATION_ERROR',
          message: 'ID é obrigatório',
          userMessage: 'ID é obrigatório',
          statusCode: 400
        }
      });
    }

    const integration = await prisma.formIntegration.findUnique({
      where: { id },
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

    // Verificar permissão: admin ou criador do formulário
    const isAdmin = userRole === 'admin';
    const isCreator = integration.form.createdBy === userId;

    if (!isAdmin && !isCreator) {
      return res.status(403).json({
        success: false,
        message: 'Você não tem permissão para deletar esta integração'
      });
    }

    await prisma.formIntegration.delete({
      where: { id }
    });

    return res.json({
      success: true,
      message: 'Integração deletada com sucesso'
    });
  } catch (error) {
    logger.error('Erro ao deletar integração:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// POST /api/integrations/:id/test - Testar integração
router.post('/:id/test', authenticateToken, async (req: Request, res: Response) => {
  // Flag para garantir que só enviamos uma resposta
  let responseSent = false;
  
  const sendResponse = (status: number, data: any) => {
    if (responseSent || res.headersSent) {
      logger.warn('Tentativa de enviar resposta duplicada', { 
        status, 
        path: req.path,
        alreadySent: responseSent,
        headersSent: res.headersSent,
        currentStatusCode: res.statusCode
      });
      return;
    }
    responseSent = true;
    // Garantir que o Content-Type está correto
    res.setHeader('Content-Type', 'application/json');
    logger.info('Enviando resposta de teste', { 
      status, 
      path: req.path,
      dataKeys: Object.keys(data || {})
    });
    return res.status(status).json(data);
  };

  try {
    logger.info('Rota de teste chamada', { 
      path: req.path,
      method: req.method,
      headersSent: res.headersSent,
      statusCode: res.statusCode
    });
    
    const id = req.params['id'];
    logger.info('Iniciando teste de integração', { 
      id,
      path: req.path 
    });
    const userId = (req as any).user?.id;
    const userRole = (req as any).user?.role;

    if (!id) {
      return sendResponse(400, {
        success: false,
        error: {
          type: 'VALIDATION_ERROR',
          message: 'ID é obrigatório',
          userMessage: 'ID é obrigatório',
          statusCode: 400
        }
      });
    }

    logger.info('Buscando integração no banco', { id });
    
    try {
      const integration = await prisma.formIntegration.findUnique({
        where: { id },
        include: {
          form: {
            select: {
              id: true,
              title: true,
              description: true,
              createdBy: true,
              formSchema: true
            }
          }
        }
      });

      logger.info('Integração encontrada', { 
        found: !!integration,
        type: integration?.type 
      });

      if (!integration) {
        return sendResponse(404, {
          success: false,
          error: {
            type: 'NOT_FOUND',
            message: 'Integração não encontrada',
            userMessage: 'Integração não encontrada',
            statusCode: 404
          }
        });
      }

      // Verificar permissão: admin ou criador do formulário
      const isAdmin = userRole === 'admin';
      const isCreator = integration.form.createdBy === userId;

      if (!isAdmin && !isCreator) {
        return sendResponse(403, {
          success: false,
          error: {
            type: 'PERMISSION_ERROR',
            message: 'Você não tem permissão para testar esta integração',
            userMessage: 'Você não tem permissão para testar esta integração',
            statusCode: 403
          }
        });
      }

      const config = integration.config as any;
      const integrationType = integration.type as IntegrationType;

      logger.info('Iniciando teste baseado no tipo', { 
        type: integrationType,
        hasConfig: !!config
      });

      // Testar baseado no tipo
      switch (integrationType) {
      case 'email':
        // Testar conexão SMTP
        const smtpConnected = await emailService.verifyConnection();
        if (!smtpConnected) {
          return sendResponse(400, {
            success: false,
            error: {
              type: 'CONNECTION_ERROR',
              message: 'Falha ao conectar com servidor SMTP',
              userMessage: 'Falha ao conectar com servidor SMTP',
              statusCode: 400
            }
          });
        }

        // Enviar email de teste
        if (config.recipients && config.recipients.length > 0) {
          const testSent = await emailService.sendEmail({
            to: config.recipients[0],
            subject: `[TESTE] Integração Email - ${integration.form?.title || 'Formulário'}`,
            html: `
              <h1>Email de Teste</h1>
              <p>Esta é uma mensagem de teste da integração de email do JAPForm.</p>
              <p>Se você recebeu este email, a integração está funcionando corretamente!</p>
            `
          });

          if (!testSent) {
            return sendResponse(400, {
              success: false,
              error: {
                type: 'SEND_ERROR',
                message: 'Falha ao enviar email de teste',
                userMessage: 'Falha ao enviar email de teste',
                statusCode: 400
              }
            });
          }

          return sendResponse(200, {
            success: true,
            data: {
              message: 'Email de teste enviado com sucesso',
              tested: true
            }
          });
        } else {
          return sendResponse(400, {
            success: false,
            error: {
              type: 'VALIDATION_ERROR',
              message: 'Nenhum destinatário configurado para teste',
              userMessage: 'Nenhum destinatário configurado para teste',
              statusCode: 400
            }
          });
        }

      case 'n8n':
        // Testar conexão N8N
        try {
          const { N8NService } = await import('../services/integrations/n8nService');
          
          if (!config.webhookUrl) {
            return sendResponse(400, {
              success: false,
              error: {
                type: 'VALIDATION_ERROR',
                message: 'Webhook URL não configurado',
                userMessage: 'Webhook URL não configurado',
                statusCode: 400
              }
            });
          }

          const n8nConnected = await N8NService.testConnection(
            config.webhookUrl,
            config.method || 'POST'
          );
          
          if (!n8nConnected) {
            return sendResponse(400, {
              success: false,
              error: {
                type: 'CONNECTION_ERROR',
                message: 'Falha ao conectar com webhook N8N',
                userMessage: 'Falha ao conectar com webhook N8N',
                statusCode: 400
              }
            });
          }
          
          return sendResponse(200, {
            success: true,
            data: {
              message: 'Integração N8N testada com sucesso',
              tested: true
            }
          });
        } catch (n8nError: any) {
          logger.error('Erro ao testar integração N8N:', n8nError);
          return sendResponse(400, {
            success: false,
            error: {
              type: 'TEST_ERROR',
              message: `Erro ao testar webhook N8N: ${n8nError.message || 'Erro desconhecido'}`,
              userMessage: `Erro ao testar webhook N8N: ${n8nError.message || 'Erro desconhecido'}`,
              statusCode: 400
            }
          });
        }

      case 'slack':
        // Testar conexão Slack (webhook ou OAuth)
        try {
          const { SlackService } = await import('../services/integrations/slackService');
          const slackConfig = config as any;
          
          // Obter canais/usuários para teste
          const channels = slackConfig.channels && slackConfig.channels.length > 0
            ? slackConfig.channels
            : (slackConfig.channel ? [slackConfig.channel] : []);

          // Obter formSchema e selectedFields para gerar mensagem de teste formatada
          const formSchema = integration.form?.formSchema as any;
          const selectedFields = slackConfig.selectedFields;
          const formTitle = integration.form?.title;

          logger.info('Testando conexão Slack', {
            hasBotToken: !!slackConfig.botToken,
            channelsCount: channels.length,
            hasFormSchema: !!formSchema,
            selectedFieldsCount: selectedFields?.length || 0
          });

          // Garantir token: fallback para SystemSetting global
          let effectiveBotToken = slackConfig.botToken;
          if (!effectiveBotToken) {
            const slackOAuth = await prisma.systemSetting.findUnique({
              where: { key: 'slack_oauth' }
            });
            if (slackOAuth) {
              const oauthData = slackOAuth.value as any;
              effectiveBotToken = oauthData.botToken;
            }
          }

          if (!effectiveBotToken) {
            return sendResponse(400, {
              success: false,
              error: {
                type: 'VALIDATION_ERROR',
                message: 'Bot Token não configurado. É necessário autorizar o Slack primeiro.',
                userMessage: 'Bot Token não configurado. É necessário autorizar o Slack primeiro.',
                statusCode: 400
              }
            });
          }

          const slackConnected = await SlackService.testConnection(
            effectiveBotToken,
            channels,
            formSchema,
            selectedFields,
            formTitle
          );
          
          logger.info('Resultado do teste Slack', {
            connected: slackConnected
          });
          
          if (!slackConnected) {
            const errorMessage = channels.length > 0
              ? 'Falha ao enviar mensagem de teste. Verifique se: (1) os canais/usuários existem, (2) para canais privados, o bot foi convidado com /invite @JAPFORM, (3) o ID do canal está correto.'
              : 'Falha ao conectar com Slack. Verifique se o bot token é válido.';
            
            return sendResponse(400, {
              success: false,
              error: {
                type: 'CONNECTION_ERROR',
                message: errorMessage,
                userMessage: errorMessage,
                statusCode: 400
              }
            });
          }
          
          const successMessage = channels.length > 0
            ? `Integração Slack testada com sucesso! Mensagem de teste enviada para ${channels.length} destinatário(s).`
            : 'Integração Slack testada com sucesso';
          
          return sendResponse(200, {
            success: true,
            data: {
              message: successMessage,
              tested: true
            }
          });
        } catch (slackError: any) {
          logger.error('Erro ao testar integração Slack:', slackError);
          return sendResponse(400, {
            success: false,
            error: {
              type: 'TEST_ERROR',
              message: `Erro ao testar Slack: ${slackError.message || 'Erro desconhecido'}`,
              userMessage: `Erro ao testar Slack: ${slackError.message || 'Erro desconhecido'}`,
              statusCode: 400
            }
          });
        }

      case 'google_drive':
      case 'google_sheets':
        {
          const googleConfig = config as any;
          if (!googleConfig.accessToken || !googleConfig.refreshToken) {
            return sendResponse(400, {
              success: false,
              error: {
                type: 'AUTH_ERROR',
                message: 'Tokens OAuth do Google não configurados. É necessário autorizar a integração primeiro.',
                userMessage: 'Tokens OAuth do Google não configurados. É necessário autorizar a integração primeiro.',
                statusCode: 400
              }
            });
          }
          return sendResponse(200, {
            success: true,
            data: {
              message: 'Integração Google Apps configurada. Teste completo será feito na primeira execução.',
              tested: true
            }
          });
        }

      case 'google_calendar':
        {
          const calConfig = config as any;
          if (calConfig.mode === 'user_calendar') {
            try {
              const { GoogleCalendarUserService } = await import('../services/integrations/googleCalendarUserService');
              const userEmail = (req as any).user?.email;
              if (!userEmail) {
                return sendResponse(400, {
                  success: false,
                  error: {
                    type: 'AUTH_ERROR',
                    message: 'Email do usuário não disponível para teste.',
                    userMessage: 'Email do usuário não disponível para teste.',
                    statusCode: 400
                  }
                });
              }
              const testResult = await GoogleCalendarUserService.testConnection(userEmail);
              if (!testResult.success) {
                return sendResponse(400, {
                  success: false,
                  error: {
                    type: 'CONNECTION_ERROR',
                    message: `Falha no teste: ${testResult.error}`,
                    userMessage: `Falha no teste de conexão com Google Calendar: ${testResult.error}`,
                    statusCode: 400
                  }
                });
              }
              return sendResponse(200, {
                success: true,
                data: {
                  message: 'Integração Google Calendar (calendário do respondente) testada com sucesso! Evento de teste criado e removido.',
                  tested: true
                }
              });
            } catch (calError: any) {
              logger.error('Erro ao testar Google Calendar (user_calendar):', calError);
              return sendResponse(400, {
                success: false,
                error: {
                  type: 'TEST_ERROR',
                  message: `Erro ao testar: ${calError.message || 'Erro desconhecido'}`,
                  userMessage: `Erro ao testar Google Calendar: ${calError.message || 'Erro desconhecido'}`,
                  statusCode: 400
                }
              });
            }
          } else {
            if (!calConfig.accessToken || !calConfig.refreshToken) {
              return sendResponse(400, {
                success: false,
                error: {
                  type: 'AUTH_ERROR',
                  message: 'Tokens OAuth do Google não configurados. É necessário autorizar a integração primeiro.',
                  userMessage: 'Tokens OAuth do Google não configurados. É necessário autorizar a integração primeiro.',
                  statusCode: 400
                }
              });
            }
            return sendResponse(200, {
              success: true,
              data: {
                message: 'Integração Google Calendar (admin) configurada. Teste completo será feito na primeira execução.',
                tested: true
              }
            });
          }
        }

      default:
        return sendResponse(400, {
          success: false,
          error: {
            type: 'VALIDATION_ERROR',
            message: 'Tipo de integração não suportado para teste',
            userMessage: 'Tipo de integração não suportado para teste',
            statusCode: 400
          }
        });
      }
    } catch (dbError: any) {
      logger.error('Erro ao buscar integração no banco:', dbError);
      return sendResponse(500, {
        success: false,
        error: {
          type: 'DATABASE_ERROR',
          message: 'Erro ao buscar integração no banco de dados',
          userMessage: 'Erro ao buscar integração no banco de dados',
          statusCode: 500
        }
      });
    }
  } catch (error: any) {
    logger.error('Erro ao testar integração:', error);
    return sendResponse(500, {
      success: false,
      error: {
        type: 'INTERNAL_ERROR',
        message: error.message || 'Erro interno do servidor',
        userMessage: error.message || 'Erro interno do servidor',
        statusCode: 500
      }
    });
  }
});

export { router as integrationRoutes };
