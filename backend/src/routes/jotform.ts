import { Router, Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth';
import { logger } from '../utils/logger';
import { prisma } from '../lib/prisma';
import { JotFormImporter } from '../services/jotform/jotformImporter';
import { JotFormApiClient } from '../services/jotform/jotformApiClient';
import { FieldMapper } from '../services/jotform/fieldMapper';
import * as fs from 'fs';
import * as path from 'path';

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

/**
 * GET /api/jotform/imported-forms
 * Lista formulários JAPFORM que foram importados do JotForm (possuem jotformFormId no metadata)
 */
router.get('/imported-forms', authenticateToken, async (_req: Request, res: Response) => {
  try {
    const forms = await prisma.form.findMany({
      select: { id: true, title: true, formSchema: true, isActive: true, isPublished: true }
    });

    const importedForms = forms
      .filter((f: any) => {
        const metadata = (f.formSchema as any)?.metadata;
        return metadata?.jotformFormId;
      })
      .map((f: any) => ({
        id: f.id,
        title: f.title,
        jotformFormId: (f.formSchema as any).metadata.jotformFormId,
        isActive: f.isActive,
        isPublished: f.isPublished
      }));

    return res.json({
      success: true,
      data: importedForms
    });
  } catch (error: any) {
    logger.error('Erro ao listar formulários importados:', error);
    return res.status(500).json({
      success: false,
      error: {
        type: 'INTERNAL_ERROR',
        message: error.message || 'Erro interno do servidor',
        userMessage: 'Erro ao listar formulários importados.',
        statusCode: 500
      }
    });
  }
});

/**
 * POST /api/jotform/update-integrations
 * Atualizar integrações de TODOS os formulários já importados do JotForm
 * Busca integrações (Slack, N8N, Email, Google Sheets) e cria apenas as que não existem
 */
router.post('/update-integrations', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { apiKey, customDomain } = req.body;
    const isAdmin = (req as any).user?.role === 'admin';

    if (!isAdmin) {
      return res.status(403).json({
        success: false,
        error: {
          type: 'FORBIDDEN',
          message: 'Apenas administradores podem atualizar integrações em massa',
          userMessage: 'Você precisa ser administrador para executar esta ação',
          statusCode: 403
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
    const results = await importer.updateAllFormIntegrations();

    const totalCreated = results.reduce((sum, r) => sum + r.created.length, 0);
    const totalSkipped = results.reduce((sum, r) => sum + r.skipped.length, 0);
    const totalErrors = results.reduce((sum, r) => sum + r.errors.length, 0);

    return res.json({
      success: true,
      data: {
        results,
        summary: {
          formsProcessed: results.length,
          integrationsCreated: totalCreated,
          integrationsSkipped: totalSkipped,
          errors: totalErrors
        },
        message: `${results.length} formulário(s) processado(s). ${totalCreated} integração(ões) criada(s), ${totalSkipped} já existente(s).`
      }
    });
  } catch (error: any) {
    logger.error('Erro ao atualizar integrações:', error);
    return res.status(500).json({
      success: false,
      error: {
        type: 'INTERNAL_ERROR',
        message: error.message || 'Erro interno do servidor',
        userMessage: 'Erro ao atualizar integrações. Tente novamente mais tarde.',
        statusCode: 500
      }
    });
  }
});

/**
 * POST /api/jotform/update-integrations/:formId
 * Atualizar integrações de um formulário específico já importado
 */
router.post('/update-integrations/:formId', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { formId } = req.params;
    const { apiKey, customDomain } = req.body;
    const userId = (req as any).user?.id;

    if (!formId) {
      return res.status(400).json({
        success: false,
        error: {
          type: 'MISSING_FORM_ID',
          message: 'ID do formulário JAPFORM é obrigatório',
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

    // Buscar formulário e verificar permissão
    const form = await prisma.form.findUnique({
      where: { id: formId },
      select: { id: true, title: true, formSchema: true, createdBy: true }
    });

    if (!form) {
      return res.status(404).json({
        success: false,
        error: {
          type: 'FORM_NOT_FOUND',
          message: 'Formulário não encontrado',
          userMessage: 'Formulário não encontrado',
          statusCode: 404
        }
      });
    }

    const isCreator = form.createdBy === userId;
    const isAdmin = (req as any).user?.role === 'admin';
    if (!isCreator && !isAdmin) {
      return res.status(403).json({
        success: false,
        error: {
          type: 'FORBIDDEN',
          message: 'Sem permissão para atualizar este formulário',
          userMessage: 'Você não tem permissão para atualizar este formulário',
          statusCode: 403
        }
      });
    }

    const jotformFormId = (form.formSchema as any)?.metadata?.jotformFormId;
    if (!jotformFormId) {
      return res.status(400).json({
        success: false,
        error: {
          type: 'NOT_JOTFORM_IMPORT',
          message: 'Este formulário não foi importado do JotForm',
          userMessage: 'Este formulário não foi importado do JotForm e não pode ter integrações atualizadas por esta rota.',
          statusCode: 400
        }
      });
    }

    const importer = new JotFormImporter(apiKey, customDomain);
    const result = await importer.updateFormIntegrations(jotformFormId, formId);

    return res.json({
      success: true,
      data: {
        formId,
        formTitle: form.title,
        jotformFormId,
        ...result,
        message: `${result.created.length} integração(ões) criada(s), ${result.skipped.length} já existente(s).`
      }
    });
  } catch (error: any) {
    logger.error('Erro ao atualizar integrações do formulário:', error);
    return res.status(500).json({
      success: false,
      error: {
        type: 'INTERNAL_ERROR',
        message: error.message || 'Erro interno do servidor',
        userMessage: 'Erro ao atualizar integrações. Tente novamente mais tarde.',
        statusCode: 500
      }
    });
  }
});

/**
 * GET /api/jotform/debug/:formId
 * Captura o JSON bruto do JotForm para um formulário específico, salva em disco e retorna para análise.
 * Útil para debugar problemas de mapeamento de campos (ex: campo vindo como "InsiraUma").
 */
router.get('/debug/:formId', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { formId } = req.params;
    const apiKey = (req.headers['x-jotform-apikey'] as string) || (req.query['apiKey'] as string);
    const customDomain = (req.headers['x-jotform-domain'] as string) || (req.query['customDomain'] as string) || undefined;

    if (!apiKey) {
      return res.status(400).json({
        success: false,
        error: { message: 'API key do JotForm é obrigatória (header x-jotform-apikey ou query apiKey)' }
      });
    }

    const apiClient = new JotFormApiClient(apiKey, customDomain);
    const fid = formId as string;

    // Buscar todos os dados brutos em paralelo
    const [formRaw, questionsRaw, conditionsRaw, propertiesRaw, integrationsRaw, webhooksRaw] = await Promise.allSettled([
      apiClient.getForm(fid),
      apiClient.getQuestions(fid),
      apiClient.getConditionalLogic(fid),
      apiClient.getFormProperties(fid),
      apiClient.getAllIntegrations(fid),
      apiClient.getWebhooks(fid),
    ]);

    const form     = formRaw.status       === 'fulfilled' ? formRaw.value       : { error: (formRaw as PromiseRejectedResult).reason?.message };
    const questions  = questionsRaw.status  === 'fulfilled' ? questionsRaw.value  : { error: (questionsRaw as PromiseRejectedResult).reason?.message };
    const conditions = conditionsRaw.status === 'fulfilled' ? conditionsRaw.value : { error: (conditionsRaw as PromiseRejectedResult).reason?.message };
    const properties = propertiesRaw.status === 'fulfilled' ? propertiesRaw.value : { error: (propertiesRaw as PromiseRejectedResult).reason?.message };
    const integrations = integrationsRaw.status === 'fulfilled' ? integrationsRaw.value : { error: (integrationsRaw as PromiseRejectedResult).reason?.message };
    const webhooks = webhooksRaw.status === 'fulfilled' ? webhooksRaw.value : { error: (webhooksRaw as PromiseRejectedResult).reason?.message };

    // Análise automática dos campos suspeitos
    const GENERIC_NAME_PREFIXES = [
      'insira', 'digite', 'selecione', 'escolha', 'preencha', 'informe',
      'clique', 'marque', 'indique', 'escreva', 'coloque',
      'enter', 'typea', 'typeyo', 'typehe', 'select', 'choose', 'input',
      'write', 'click', 'pick', 'fill', 'please',
    ];

    const fieldAnalysis: any[] = [];
    if (questionsRaw.status === 'fulfilled') {
      const qs = questionsRaw.value as Record<string, any>;
      for (const [qid, q] of Object.entries(qs)) {
        const nameLower = (q.name || '').toLowerCase()
          .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const isGeneric = GENERIC_NAME_PREFIXES.some(p => nameLower.startsWith(p));
        fieldAnalysis.push({
          qid,
          name: q.name,
          text: q.text,
          type: q.type,
          isGenericName: isGeneric,
          hasText: !!q.text,
          hasLabel: !!q.label,
          order: q.order,
          required: q.required,
          allKeys: Object.keys(q),
        });
      }
      fieldAnalysis.sort((a, b) => Number(a.order || 999) - Number(b.order || 999));
    }

    const suspiciousFields = fieldAnalysis.filter(f => f.isGenericName);

    let convertedFields: any[] = [];
    let conversionWarnings: string[] = [];
    let conversionError: string | undefined;

    if (questionsRaw.status === 'fulfilled') {
      try {
        const result = FieldMapper.convertJotFormFields(questionsRaw.value as Record<string, any>);
        convertedFields = result.fields;
        conversionWarnings = result.warnings;
      } catch (err: any) {
        conversionError = err.message;
      }
    }

    const debugData = {
      capturedAt: new Date().toISOString(),
      formId: fid,
      form,
      questions,
      conditions,
      properties,
      integrations,
      webhooks,
      fieldAnalysis,
      suspiciousFields,
      convertedFields,
      conversionWarnings,
      ...(conversionError ? { conversionError } : {}),
    };

    // Salvar arquivo de debug em disco
    const debugDir = path.resolve(__dirname, '../../debug');
    if (!fs.existsSync(debugDir)) fs.mkdirSync(debugDir, { recursive: true });

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const fileName = `jotform_debug_${fid}_${timestamp}.json`;
    const filePath = path.join(debugDir, fileName);
    fs.writeFileSync(filePath, JSON.stringify(debugData, null, 2), 'utf-8');

    logger.info('Debug JotForm salvo em disco', { formId: fid, filePath, suspiciousFields: suspiciousFields.length });

    return res.json({
      success: true,
      data: {
        message: `JSON bruto salvo em: ${filePath}`,
        formId: fid,
        totalFields: fieldAnalysis.length,
        suspiciousFields,
        convertedFields,
        conversionWarnings,
        raw: debugData,
      }
    });
  } catch (error: any) {
    logger.error('Erro no endpoint de debug do JotForm:', error);
    return res.status(500).json({
      success: false,
      error: { message: error.message || 'Erro interno do servidor' }
    });
  }
});

export default router;
