import { Router, Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth';
import { logger } from '../utils/logger';
import { prisma } from '../lib/prisma';
import { JotFormImporter } from '../services/jotform/jotformImporter';

const router = Router();

/**
 * POST /api/jotform/connect
 * Testar conexão com a API do JotForm
 */
router.post('/connect', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { apiKey, customDomain } = req.body;

    if (!apiKey) {
      return res.status(400).json({
        success: false,
        error: {
          type: 'MISSING_API_KEY',
          message: 'API key do JotForm é obrigatória',
          userMessage: 'Por favor, forneça a API key do JotForm',
          statusCode: 400
        }
      });
    }

    const importer = new JotFormImporter(apiKey, customDomain);
    
    try {
      const isConnected = await importer.testConnection();

      if (!isConnected) {
        // Verificar se foi erro 404 (URL incorreta) ou 401 (API key inválida)
        // Como não temos acesso direto ao status aqui, retornar mensagem genérica
        return res.status(401).json({
          success: false,
          error: {
            type: 'CONNECTION_FAILED',
            message: 'Falha ao conectar com JotForm',
            userMessage: 'Não foi possível conectar com o JotForm. Verifique:\n' +
              '1. Se a API key está correta\n' +
              '2. Se o domínio customizado está correto (se aplicável)\n' +
              '3. Se sua conta JotForm tem acesso à API',
            statusCode: 401
          }
        });
      }
    } catch (error: any) {
      logger.error('Erro ao testar conexão com JotForm na rota:', error);
      
      // Se for erro 404, pode ser problema com URL
      if (error.response?.status === 404) {
        return res.status(400).json({
          success: false,
          error: {
            type: 'INVALID_DOMAIN',
            message: 'URL da API do JotForm não encontrada (404)',
            userMessage: 'O domínio do JotForm pode estar incorreto. Verifique se o domínio customizado está correto ou deixe em branco para usar a API padrão.',
            statusCode: 400
          }
        });
      }
      
      // Se for erro 401, API key inválida
      if (error.response?.status === 401) {
        return res.status(401).json({
          success: false,
          error: {
            type: 'INVALID_API_KEY',
            message: 'API key inválida ou expirada',
            userMessage: 'A API key fornecida não é válida. Verifique e tente novamente.',
            statusCode: 401
          }
        });
      }
      
      // Outros erros
      throw error;
    }

    return res.json({
      success: true,
      data: {
        connected: true,
        message: 'Conexão com JotForm estabelecida com sucesso'
      }
    });
  } catch (error: any) {
    logger.error('Erro ao conectar com JotForm:', error);
    return res.status(500).json({
      success: false,
      error: {
        type: 'INTERNAL_ERROR',
        message: error.message || 'Erro interno do servidor',
        userMessage: 'Erro ao conectar com JotForm. Tente novamente mais tarde.',
        statusCode: 500
      }
    });
  }
});

/**
 * GET /api/jotform/forms
 * Listar formulários disponíveis no JotForm
 */
router.get('/forms', authenticateToken, async (req: Request, res: Response) => {
  try {
    const apiKey = (req.headers['x-jotform-apikey'] as string) || (req.query['apiKey'] as string);
    const customDomain = (req.headers['x-jotform-domain'] as string) || (req.query['customDomain'] as string) || undefined;

    if (!apiKey) {
      return res.status(400).json({
        success: false,
        error: {
          type: 'MISSING_API_KEY',
          message: 'API key do JotForm é obrigatória',
          userMessage: 'Por favor, forneça a API key do JotForm',
          statusCode: 400
        }
      });
    }

    const importer = new JotFormImporter(apiKey, customDomain);

    // Buscar formulários e labels em paralelo
    const [forms, labelsMap] = await Promise.all([
      importer.listForms(),
      importer.getLabels().catch(() => new Map())
    ]);

    return res.json({
      success: true,
      data: forms.map(form => ({
        id: form.id,
        title: form.title,
        status: form.status,
        createdAt: form.created_at,
        updatedAt: form.updated_at,
        url: form.url,
        count: form.count || 0,
        labels: labelsMap.get(String(form.id)) || []
      }))
    });
  } catch (error: any) {
    logger.error('Erro ao listar formulários do JotForm:', error);
    return res.status(500).json({
      success: false,
      error: {
        type: 'INTERNAL_ERROR',
        message: error.message || 'Erro interno do servidor',
        userMessage: 'Erro ao listar formulários. Tente novamente mais tarde.',
        statusCode: 500
      }
    });
  }
});

/**
 * GET /api/jotform/forms/:id
 * Obter detalhes de um formulário do JotForm (sem importar)
 */
router.get('/forms/:id', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const apiKey = (req.headers['x-jotform-apikey'] as string) || (req.query['apiKey'] as string);
    const customDomain = (req.headers['x-jotform-domain'] as string) || (req.query['customDomain'] as string) || undefined;

    if (!id) {
      return res.status(400).json({
        success: false,
        error: {
          type: 'MISSING_FORM_ID',
          message: 'ID do formulário é obrigatório',
          userMessage: 'Por favor, forneça o ID do formulário',
          statusCode: 400
        }
      });
    }

    if (!apiKey) {
      return res.status(400).json({
        success: false,
        error: {
          type: 'MISSING_API_KEY',
          message: 'API key do JotForm é obrigatória',
          userMessage: 'Por favor, forneça a API key do JotForm',
          statusCode: 400
        }
      });
    }

    const importer = new JotFormImporter(apiKey, customDomain);
    const details = await importer.getFormDetails(id);

    return res.json({
      success: true,
      data: details
    });
  } catch (error: any) {
    logger.error('Erro ao obter detalhes do formulário JotForm:', error);
    return res.status(500).json({
      success: false,
      error: {
        type: 'INTERNAL_ERROR',
        message: error.message || 'Erro interno do servidor',
        userMessage: 'Erro ao obter detalhes do formulário. Tente novamente mais tarde.',
        statusCode: 500
      }
    });
  }
});

/**
 * POST /api/jotform/import/:formId
 * Importar um formulário específico do JotForm
 */
router.post('/import/:formId', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { formId } = req.params;
    const { apiKey, customDomain, options } = req.body;
    const userId = (req as any).user?.id;

    if (!formId) {
      return res.status(400).json({
        success: false,
        error: {
          type: 'MISSING_FORM_ID',
          message: 'ID do formulário é obrigatório',
          userMessage: 'Por favor, forneça o ID do formulário',
          statusCode: 400
        }
      });
    }

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: {
          type: 'UNAUTHORIZED',
          message: 'Usuário não autenticado',
          userMessage: 'Você precisa estar autenticado para importar formulários',
          statusCode: 401
        }
      });
    }

    if (!apiKey) {
      return res.status(400).json({
        success: false,
        error: {
          type: 'MISSING_API_KEY',
          message: 'API key do JotForm é obrigatória',
          userMessage: 'Por favor, forneça a API key do JotForm',
          statusCode: 400
        }
      });
    }

    const importer = new JotFormImporter(apiKey, customDomain);

    // Se receber labelName, buscar ou criar setor correspondente
    const importOptions = { ...options };
    if (options?.labelName && !options?.sectorId) {
      try {
        let sector = await prisma.sector.findFirst({
          where: { name: { equals: options.labelName, mode: 'insensitive' } }
        });
        if (!sector) {
          sector = await prisma.sector.create({
            data: {
              name: options.labelName,
              color: options.labelColor || '#3B82F6',
              isActive: true
            }
          });
          logger.info('Setor criado automaticamente a partir da label do JotForm', {
            sectorId: sector.id,
            name: sector.name
          });
        }
        importOptions.sectorId = sector.id;
      } catch (err: any) {
        logger.warn('Erro ao criar/buscar setor para label, importando sem setor', {
          labelName: options.labelName,
          error: err.message
        });
      }
    }

    // Retry com backoff para lidar com erros intermitentes da API do JotForm
    const maxRetries = 2;
    let lastError: any;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        if (attempt > 0) {
          const delay = attempt * 3000;
          logger.info(`Retry ${attempt}/${maxRetries} para formulário ${formId}, aguardando ${delay}ms`);
          await new Promise(resolve => setTimeout(resolve, delay));
        }

        const result = await importer.importForm(formId, userId, importOptions);

        return res.status(201).json({
          success: true,
          data: {
            form: result.form,
            integrations: result.integrations,
            warnings: result.warnings,
            errors: result.errors,
            message: 'Formulário importado com sucesso'
          }
        });
      } catch (err: any) {
        lastError = err;
        const status = err.response?.status;

        // Não fazer retry para erros que não vão mudar (404, 401, 403)
        if (status && [401, 403, 404].includes(status)) break;

        if (attempt < maxRetries) {
          logger.warn(`Tentativa ${attempt + 1} falhou para formulário ${formId}`, {
            error: err.message,
            status
          });
        }
      }
    }

    logger.error('Erro ao importar formulário do JotForm (todas as tentativas falharam):', {
      formId,
      error: lastError?.message,
      status: lastError?.response?.status,
      stack: lastError?.stack?.substring(0, 500)
    });

    const jotformStatus = lastError?.response?.status;
    const isJotformError = jotformStatus && jotformStatus >= 400;

    return res.status(isJotformError ? 502 : 500).json({
      success: false,
      error: {
        type: isJotformError ? 'JOTFORM_API_ERROR' : 'INTERNAL_ERROR',
        message: lastError?.message || 'Erro interno do servidor',
        userMessage: isJotformError
          ? `A API do JotForm retornou erro ${jotformStatus} para este formulário. Ele pode estar corrompido ou indisponível.`
          : 'Erro ao importar formulário. Tente novamente mais tarde.',
        statusCode: isJotformError ? 502 : 500,
        formId
      }
    });
  } catch (error: any) {
    logger.error('Erro inesperado na rota de importação:', error);
    return res.status(500).json({
      success: false,
      error: {
        type: 'INTERNAL_ERROR',
        message: error.message || 'Erro interno do servidor',
        userMessage: 'Erro inesperado ao importar formulário. Tente novamente mais tarde.',
        statusCode: 500
      }
    });
  }
});

/**
 * POST /api/jotform/import/batch
 * Importar múltiplos formulários do JotForm
 */
router.post('/import/batch', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { apiKey, formIds, customDomain } = req.body;
    const userId = (req as any).user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: {
          type: 'UNAUTHORIZED',
          message: 'Usuário não autenticado',
          userMessage: 'Você precisa estar autenticado para importar formulários',
          statusCode: 401
        }
      });
    }

    if (!apiKey) {
      return res.status(400).json({
        success: false,
        error: {
          type: 'MISSING_API_KEY',
          message: 'API key do JotForm é obrigatória',
          userMessage: 'Por favor, forneça a API key do JotForm',
          statusCode: 400
        }
      });
    }

    if (!formIds || !Array.isArray(formIds) || formIds.length === 0) {
      return res.status(400).json({
        success: false,
        error: {
          type: 'INVALID_FORM_IDS',
          message: 'Lista de IDs de formulários é obrigatória',
          userMessage: 'Por favor, forneça uma lista de IDs de formulários para importar',
          statusCode: 400
        }
      });
    }

    const importer = new JotFormImporter(apiKey, customDomain);
    const results = await importer.importForms(formIds, userId);

    const successCount = results.filter(r => r.form && r.errors.length === 0).length;
    const errorCount = results.filter(r => !r.form || r.errors.length > 0).length;

    return res.status(201).json({
      success: true,
      data: {
        results,
        summary: {
          total: results.length,
          success: successCount,
          errors: errorCount
        },
        message: `${successCount} formulário(s) importado(s) com sucesso`
      }
    });
  } catch (error: any) {
    logger.error('Erro ao importar formulários em lote do JotForm:', error);
    return res.status(500).json({
      success: false,
      error: {
        type: 'INTERNAL_ERROR',
        message: error.message || 'Erro interno do servidor',
        userMessage: 'Erro ao importar formulários. Tente novamente mais tarde.',
        statusCode: 500
      }
    });
  }
});

export default router;
