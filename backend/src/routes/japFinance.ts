import { Router, Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth';
import { requireModuleAccess, requireModulePermission, requireRoutePermission, ModulePermissionRequest } from '../middleware/modulePermission';
import { logger } from '../utils/logger';
import {
  CreatePaymentRequestSchema,
  UpdatePaymentRequestSchema,
  ListPaymentRequestsSchema,
  BudgetEvaluationSchema,
  ComplianceReviewSchema,
  SchedulePaymentSchema,
  ExecutePaymentSchema,
  UpdatePaymentSchema,
  UpdateInstallmentSchema,
  StatusTransitionSchema,
  DashboardFiltersSchema
} from '../validation/japFinanceSchemas';
import { JAPFinanceService } from '../services/japfinance';
import { getDashboardMetricsOptimized } from '../services/japfinance/optimizedMetrics';
import { invalidatePaymentRequestCache } from '../utils/cache';


const formatZodError = (error: any) => {
  return error.issues?.map((issue: any) => ({
    path: issue.path.join('.'),
    message: issue.message
  })) ?? [{ message: 'Payload inválido' }];
};

// Helper para converter BigInt para string antes de serializar JSON
const serializeBigInt = (obj: any): any => {
  if (obj === null || obj === undefined) {
    return obj;
  }
  
  if (typeof obj === 'bigint') {
    return obj.toString();
  }
  
  if (Array.isArray(obj)) {
    return obj.map(serializeBigInt);
  }
  
  if (typeof obj === 'object') {
    const result: any = {};
    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        result[key] = serializeBigInt(obj[key]);
      }
    }
    return result;
  }
  
  return obj;
};

const router = Router();

router.use(authenticateToken);

// GET /api/japfinance/requests
router.get('/requests', requireModuleAccess('jappay'), async (req: Request, res: Response) => {
  const authReq = req as ModulePermissionRequest;
  try {
    // Preservar strings de data originais antes do Zod converter para Date
    // Isso evita problemas de timezone quando Zod converte "2026-01-15" para Date
    const originalDateStrings: { 
      createdStart?: string; 
      createdEnd?: string;
      dueStart?: string;
      dueEnd?: string;
      paidStart?: string;
      paidEnd?: string;
    } = {};
    if (req.query['createdStart'] && typeof req.query['createdStart'] === 'string') {
      originalDateStrings['createdStart'] = req.query['createdStart'];
    }
    if (req.query['createdEnd'] && typeof req.query['createdEnd'] === 'string') {
      originalDateStrings['createdEnd'] = req.query['createdEnd'];
    }
    if (req.query['dueStart'] && typeof req.query['dueStart'] === 'string') {
      originalDateStrings['dueStart'] = req.query['dueStart'];
    }
    if (req.query['dueEnd'] && typeof req.query['dueEnd'] === 'string') {
      originalDateStrings['dueEnd'] = req.query['dueEnd'];
    }
    if (req.query['paidStart'] && typeof req.query['paidStart'] === 'string') {
      originalDateStrings['paidStart'] = req.query['paidStart'];
    }
    if (req.query['paidEnd'] && typeof req.query['paidEnd'] === 'string') {
      originalDateStrings['paidEnd'] = req.query['paidEnd'];
    }

    const parseResult = ListPaymentRequestsSchema.safeParse(req.query);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Parâmetros inválidos',
        errors: formatZodError(parseResult.error)
      });
    }

    // Substituir Dates por strings originais se disponíveis (para evitar problemas de timezone)
    const filters = { ...parseResult.data };
    if (originalDateStrings['createdStart']) {
      (filters as any).createdStart = originalDateStrings['createdStart'];
    }
    if (originalDateStrings['createdEnd']) {
      (filters as any).createdEnd = originalDateStrings['createdEnd'];
    }
    if (originalDateStrings['dueStart']) {
      (filters as any).dueStart = originalDateStrings['dueStart'];
    }
    if (originalDateStrings['dueEnd']) {
      (filters as any).dueEnd = originalDateStrings['dueEnd'];
    }
    if (originalDateStrings['paidStart']) {
      (filters as any).paidStart = originalDateStrings['paidStart'];
    }
    if (originalDateStrings['paidEnd']) {
      (filters as any).paidEnd = originalDateStrings['paidEnd'];
    }

    const userId = authReq.user?.id;
    const canViewAllRequests = authReq.modulePermissions?.canViewAllRequests ?? false;
    const canViewAllCostCenters = authReq.modulePermissions?.canViewAllCostCenters ?? false;

    // Excluir despesas de cartão das listagens normais (a menos que seja explicitamente solicitado)
    const excludeCardExpenses = !parseResult.data.paymentMethod && !parseResult.data.excludePaymentMethod;
    
    const result = await JAPFinanceService.listPaymentRequests(
      filters,
      userId,
      canViewAllRequests,
      excludeCardExpenses,
      canViewAllCostCenters,
      'jappay' // Módulo JAPPay (solicitações são do módulo JAPPay, não japfinance)
    );

    return res.json({
      success: true,
      data: serializeBigInt(result.data),
      pagination: serializeBigInt(result.pagination)
    });
  } catch (error: any) {
    logger.error('Erro ao listar solicitações JAPFinance:', {
      error: error?.message,
      stack: error?.stack,
      code: error?.code,
      meta: error?.meta,
      query: req.query
    });
    const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido';
    return res.status(500).json({
      success: false,
      message: 'Erro interno ao listar solicitações',
      error: process.env['NODE_ENV'] === 'development' ? errorMessage : undefined,
      details: process.env['NODE_ENV'] === 'development' ? error?.meta : undefined
    });
  }
});

// GET /api/japfinance/requests/summary (deve vir ANTES de /:id para não conflitar)
router.get('/requests/summary', requireModuleAccess('jappay'), async (req: Request, res: Response) => {
  const authReq = req as ModulePermissionRequest;
  try {
    // Reutilizar mesma validação de filtros do /requests
    const parseResult = ListPaymentRequestsSchema.safeParse(req.query);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Parâmetros inválidos',
        errors: formatZodError(parseResult.error)
      });
    }

    const filters = parseResult.data;
    const userId = authReq.user?.id;
    const canViewAllRequests = authReq.modulePermissions?.canViewAllRequests ?? false;
    const canViewAllCostCenters = authReq.modulePermissions?.canViewAllCostCenters ?? false;
    const excludeCardExpenses = !parseResult.data.paymentMethod && !parseResult.data.excludePaymentMethod;

    // Usar cache com TTL de 30s para resumos (evita picos de requisições)
    const { requestsCache, withCache, generateCacheKey } = await import('../utils/cache');
    const cacheKey = generateCacheKey('requests-summary', {
      filters,
      userId,
      canViewAllRequests,
      canViewAllCostCenters,
      excludeCardExpenses
    });

    const summary = await withCache(
      requestsCache,
      cacheKey,
      () => JAPFinanceService.getPaymentRequestsSummary(
        filters,
        userId,
        canViewAllRequests,
        excludeCardExpenses,
        canViewAllCostCenters,
        'jappay'
      )
    );

    return res.json({
      success: true,
      data: serializeBigInt(summary)
    });
  } catch (error: any) {
    logger.error('Erro ao buscar resumo de solicitações:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno ao buscar resumo',
      error: process.env['NODE_ENV'] === 'development' ? error?.message : undefined
    });
  }
});

// GET /api/japfinance/requests/:id
router.get('/requests/:id', requireModuleAccess('jappay'), async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { view } = req.query; // Suporte a view=modal ou view=full

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID da solicitação é obrigatório'
      });
    }

    const authReq = req as ModulePermissionRequest;
    const viewMode = view === 'modal' ? 'modal' : 'full';
    const request = await JAPFinanceService.getPaymentRequestById(id, viewMode);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Solicitação não encontrada'
      });
    }

    // Rascunhos só podem ser visualizados pelo criador (ou admin)
    if (request.status === 'DRAFT') {
      const userId = authReq.user?.id;
      const userRole = authReq.user?.role;
      if (request.requesterId !== userId && userRole !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Você não tem permissão para visualizar este rascunho.'
        });
      }
    }

    return res.json({
      success: true,
      data: serializeBigInt(request)
    });
  } catch (error) {
    logger.error('Erro ao buscar solicitação JAPFinance:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno ao buscar solicitação'
    });
  }
});

// PUT /api/japfinance/requests/:id
router.put('/requests/:id', requireModuleAccess('jappay'), async (req: Request, res: Response) => {
  const authReq = req as ModulePermissionRequest;
  try {
    if (!authReq.user?.id) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado'
      });
    }

    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID da solicitação é obrigatório'
      });
    }

    const parseResult = UpdatePaymentRequestSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Dados inválidos para atualização da solicitação',
        errors: formatZodError(parseResult.error)
      });
    }

    const result = await JAPFinanceService.updatePaymentRequest(id, parseResult.data, authReq.user.id);

    // Invalidar cache de métricas e listagens
    invalidatePaymentRequestCache(id);

    return res.json({
      success: true,
      data: serializeBigInt(result)
    });
  } catch (error: any) {
    logger.error('Erro ao atualizar solicitação:', error);
    const message = error?.message ?? 'Erro interno ao atualizar solicitação';
    return res.status(message.includes('não encontrada') || message.includes('não é possível') ? 400 : 500).json({
      success: false,
      message
    });
  }
});

// POST /api/japfinance/requests
router.post('/requests', requireModulePermission('jappay', 'canCreateRequests'), async (req: Request, res: Response) => {
  const authReq = req as ModulePermissionRequest;
  try {
    if (!authReq.user?.id) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado'
      });
    }

    const parseResult = CreatePaymentRequestSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Dados inválidos para criação da solicitação',
        errors: formatZodError(parseResult.error)
      });
    }

    const request = await JAPFinanceService.createPaymentRequest(parseResult.data, authReq.user.id);

    // Invalidar cache de métricas e listagens
    invalidatePaymentRequestCache();

    return res.status(201).json({
      success: true,
      data: serializeBigInt(request)
    });
  } catch (error: any) {
    logger.error('Erro ao criar solicitação JAPFinance:', error);
    
    // Determinar status code e mensagem baseado no tipo de erro
    let statusCode = 500;
    let message = 'Erro interno ao criar solicitação';
    let errorDetails: any = null;
    
    // Erro de duplicidade
    if (error?.message?.includes('duplicada') || error?.message?.includes('duplicado') || error?.message?.includes('Já existe')) {
      statusCode = 409; // Conflict
      message = error.message;
    }
    // Erro de validação orçamentária
    else if (error?.message?.includes('orçamento') || error?.message?.includes('orçamentária')) {
      statusCode = 400;
      message = error.message;
    }
    // Erro de centro de custo não encontrado
    else if (error?.message?.includes('centro de custo') || error?.message?.includes('não encontrado')) {
      statusCode = 404;
      message = error.message;
    }
    // Erro de validação de negócio
    else if (error?.message && !error?.message.includes('Erro interno')) {
      statusCode = 400;
      message = error.message;
    }
    // Erro do Prisma (banco de dados)
    else if (error?.code && error.code.startsWith('P')) {
      statusCode = 400;
      message = 'Erro ao processar dados no banco de dados. Verifique os dados informados.';
      if (process.env['NODE_ENV'] === 'development') {
        errorDetails = { prismaCode: error.code, prismaMessage: error.meta };
      }
    }
    // Outros erros
    else if (error?.message) {
      statusCode = 400;
      message = error.message;
    }

    return res.status(statusCode).json({
      success: false,
      message,
      ...(errorDetails ? { details: errorDetails } : {}),
      ...(process.env['NODE_ENV'] === 'development' && error?.stack ? { stack: error.stack } : {})
    });
  }
});

// POST /api/japfinance/requests/:id/budget
router.post('/requests/:id/budget', requireModuleAccess('jappay'), async (req: Request, res: Response) => {
  const authReq = req as ModulePermissionRequest;
  try {
    if (!authReq.user?.id) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado'
      });
    }

    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID da solicitação é obrigatório'
      });
    }

    const userId = authReq.user.id;

    const parseResult = BudgetEvaluationSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Dados inválidos para validação orçamentária',
        errors: formatZodError(parseResult.error)
      });
    }

    const result = await JAPFinanceService.recordBudgetEvaluation(id, parseResult.data, userId);

    return res.json({
      success: true,
      data: serializeBigInt(result.request),
      budget: serializeBigInt(result.budget)
    });
  } catch (error: any) {
    logger.error('Erro ao registrar validação orçamentária:', error);
    const message = error?.message ?? 'Erro interno ao registrar validação orçamentária';
    return res.status(message.includes('não encontrada') ? 404 : 500).json({
      success: false,
      message
    });
  }
});

// POST /api/japfinance/requests/:id/compliance
router.post('/requests/:id/compliance', requireModulePermission('jappay', 'canApprove'), async (req: Request, res: Response) => {
  const authReq = req as ModulePermissionRequest;
  try {
    if (!authReq.user?.id) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado'
      });
    }

    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID da solicitação é obrigatório'
      });
    }

    const userId = authReq.user.id;

    const parseResult = ComplianceReviewSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Dados inválidos para revisão de compliance',
        errors: formatZodError(parseResult.error)
      });
    }

    const result = await JAPFinanceService.recordComplianceReview(id, parseResult.data, userId);

    return res.json({
      success: true,
      data: serializeBigInt(result.request),
      review: serializeBigInt(result.review)
    });
  } catch (error: any) {
    logger.error('Erro ao registrar revisão de compliance:', error);
    const message = error?.message ?? 'Erro interno ao registrar revisão de compliance';
    return res.status(message.includes('não encontrada') ? 404 : 500).json({
      success: false,
      message
    });
  }
});

// POST /api/japfinance/requests/:id/schedule
router.post('/requests/:id/schedule', requireModulePermission('jappay', 'canExecutePayments'), async (req: Request, res: Response) => {
  const authReq = req as ModulePermissionRequest;
  try {
    if (!authReq.user?.id) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado'
      });
    }

    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID da solicitação é obrigatório'
      });
    }

    const userId = authReq.user.id;

    const parseResult = SchedulePaymentSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Dados inválidos para programação de pagamento',
        errors: formatZodError(parseResult.error)
      });
    }

    const result = await (JAPFinanceService as any).schedulePayment(id, parseResult.data, userId);

    // Invalidar cache de métricas e listagens
    invalidatePaymentRequestCache(id);

    if (!result) {
      return res.status(500).json({
        success: false,
        message: 'Erro ao programar pagamento: resultado não retornado'
      });
    }

    // Verificar se result é um array (caso de múltiplos schedules) ou um objeto
    if (Array.isArray(result)) {
      return res.json({
        success: true,
        data: serializeBigInt(result[0]?.request),
        schedule: serializeBigInt(result[0]?.schedule),
        schedules: serializeBigInt(result)
      });
    }

    return res.json({
      success: true,
      data: serializeBigInt(result.request),
      schedule: serializeBigInt(result.schedule)
    });
  } catch (error: any) {
    logger.error('Erro ao programar pagamento:', {
      message: error?.message,
      code: error?.code,
      meta: error?.meta,
      requestId: req.params['id'],
      stack: error?.stack?.substring(0, 500),
    });

    let message = error?.message ?? 'Erro interno ao programar pagamento';
    let statusCode = 500;

    if (message.includes('não encontrada')) {
      statusCode = 404;
    } else if (message.includes('já foram pagas') || message.includes('Faltam dados')) {
      statusCode = 400;
    } else if (error?.code === 'P2028' || message.includes('Transaction')) {
      message = 'Erro de timeout ao programar pagamento. Por favor, tente novamente.';
    } else if (error?.code?.startsWith('P')) {
      message = `Erro ao salvar dados do pagamento (${error.code}). Por favor, tente novamente.`;
    }

    return res.status(statusCode).json({
      success: false,
      message
    });
  }
});

// PATCH /api/japfinance/requests/:id/cancel
// POST /api/japfinance/requests/:id/submit-draft - Submeter rascunho
router.post('/requests/:id/submit-draft', requireModulePermission('jappay', 'canCreateRequests'), async (req: Request, res: Response) => {
  const authReq = req as ModulePermissionRequest;
  try {
    if (!authReq.user?.id) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado'
      });
    }

    const { id } = req.params;
    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID da solicitação é obrigatório'
      });
    }

    const result = await JAPFinanceService.submitDraft(id, authReq.user.id);

    // Invalidar cache de métricas e listagens
    invalidatePaymentRequestCache(id);

    return res.json({
      success: true,
      data: serializeBigInt(result)
    });
  } catch (error: any) {
    logger.error('Erro ao submeter rascunho:', error);
    const message = error?.message ?? 'Erro interno ao submeter rascunho';
    const statusCode = message.includes('não encontrad') ? 404 : message.includes('não é um rascunho') ? 400 : 500;
    return res.status(statusCode).json({
      success: false,
      message
    });
  }
});

// DELETE /api/japfinance/requests/:id/draft - Excluir rascunho
router.delete('/requests/:id/draft', requireModuleAccess('jappay'), async (req: Request, res: Response) => {
  const authReq = req as ModulePermissionRequest;
  try {
    if (!authReq.user?.id) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado'
      });
    }

    const { id } = req.params;
    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID da solicitação é obrigatório'
      });
    }

    await JAPFinanceService.deleteDraft(id, authReq.user.id);

    // Invalidar cache
    invalidatePaymentRequestCache(id);

    return res.json({
      success: true,
      message: 'Rascunho excluído com sucesso'
    });
  } catch (error: any) {
    logger.error('Erro ao excluir rascunho:', error);
    const message = error?.message ?? 'Erro interno ao excluir rascunho';
    return res.status(message.includes('não encontrad') ? 404 : 500).json({
      success: false,
      message
    });
  }
});

router.patch('/requests/:id/cancel', requireModuleAccess('jappay'), async (req: Request, res: Response) => {
  const authReq = req as ModulePermissionRequest;
  try {
    if (!authReq.user?.id) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado'
      });
    }

    const { id } = req.params;
    const { reason } = req.body;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID da solicitação é obrigatório'
      });
    }

    if (!reason || reason.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Motivo do cancelamento é obrigatório'
      });
    }

    const userId = authReq.user.id;
    const isAdmin = authReq.user.role === 'admin';
    const result = await (JAPFinanceService as any).cancelRequest(id, reason, userId, isAdmin);

    // Invalidar cache de métricas e listagens
    invalidatePaymentRequestCache(id);

    return res.json({
      success: true,
      data: serializeBigInt(result)
    });
  } catch (error: any) {
    logger.error('Erro ao cancelar solicitação:', error);
    const message = error?.message ?? 'Erro interno ao cancelar solicitação';
    return res.status(message.includes('não encontrada') ? 404 : 500).json({
      success: false,
      message
    });
  }
});

// POST /api/japfinance/schedules/:scheduleId/execute
router.post('/schedules/:scheduleId/execute', requireModulePermission('jappay', 'canExecutePayments'), async (req: Request, res: Response) => {
  const authReq = req as ModulePermissionRequest;
  try {
    if (!authReq.user?.id) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado'
      });
    }

    const { scheduleId } = req.params;

    if (!scheduleId) {
      return res.status(400).json({
        success: false,
        message: 'ID da programação é obrigatório'
      });
    }

    const userId = authReq.user.id;

    const parseResult = ExecutePaymentSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Dados inválidos para execução de pagamento',
        errors: formatZodError(parseResult.error)
      });
    }

    const result = await (JAPFinanceService as any).executePayment(scheduleId, parseResult.data, userId);

    return res.json({
      success: true,
      data: result.request,
      schedule: result.schedule
    });
  } catch (error: any) {
    logger.error('Erro ao executar pagamento:', error);
    const message = error?.message ?? 'Erro interno ao executar pagamento';
    return res.status(message.includes('não encontrada') ? 404 : 500).json({
      success: false,
      message
    });
  }
});

// PATCH /api/japfinance/schedules/:scheduleId
router.patch('/schedules/:scheduleId', requireModuleAccess('jappay'), async (req: Request, res: Response) => {
  const authReq = req as ModulePermissionRequest;
  try {
    if (!authReq.user?.id) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado'
      });
    }

    const { scheduleId } = req.params;

    if (!scheduleId) {
      return res.status(400).json({
        success: false,
        message: 'ID da programação é obrigatório'
      });
    }

    const userId = authReq.user.id;
    const isAdmin = authReq.user.role === 'admin';

    const parseResult = UpdatePaymentSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Dados inválidos para atualização de pagamento',
        errors: formatZodError(parseResult.error)
      });
    }

    const result = await (JAPFinanceService as any).updatePayment(scheduleId, parseResult.data, userId, isAdmin);

    // Invalidar cache
    invalidatePaymentRequestCache(result.request.id);

    return res.json({
      success: true,
      data: serializeBigInt(result.request),
      schedule: serializeBigInt(result.schedule)
    });
  } catch (error: any) {
    logger.error('Erro ao atualizar pagamento:', error);
    const message = error?.message ?? 'Erro interno ao atualizar pagamento';
    return res.status(message.includes('não encontrada') ? 404 : 500).json({
      success: false,
      message
    });
  }
});

// PATCH /api/japfinance/installments/:installmentId
router.patch('/installments/:installmentId', requireModuleAccess('jappay'), async (req: Request, res: Response) => {
  const authReq = req as ModulePermissionRequest;
  try {
    if (!authReq.user?.id) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado'
      });
    }

    const { installmentId } = req.params;

    if (!installmentId) {
      return res.status(400).json({
        success: false,
        message: 'ID da parcela é obrigatório'
      });
    }

    const userId = authReq.user.id;
    const isAdmin = authReq.user.role === 'admin';

    const parseResult = UpdateInstallmentSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Dados inválidos para atualização de parcela',
        errors: formatZodError(parseResult.error)
      });
    }

    const result = await (JAPFinanceService as any).updateInstallment(installmentId, parseResult.data, userId, isAdmin);

    // Invalidar cache
    invalidatePaymentRequestCache(result.request.id);

    return res.json({
      success: true,
      data: serializeBigInt(result.request),
      installment: serializeBigInt(result.installment)
    });
  } catch (error: any) {
    logger.error('Erro ao atualizar parcela:', error);
    const message = error?.message ?? 'Erro interno ao atualizar parcela';
    return res.status(message.includes('não encontrada') ? 404 : 500).json({
      success: false,
      message
    });
  }
});

// PATCH /api/japfinance/card-invoices/:dueDate/mark-paid
router.patch('/card-invoices/:dueDate/mark-paid', requireModuleAccess('jappay'), async (req: Request, res: Response) => {
  const authReq = req as ModulePermissionRequest;
  try {
    if (!authReq.user?.id) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado'
      });
    }

    let { dueDate } = req.params;

    if (!dueDate) {
      return res.status(400).json({
        success: false,
        message: 'Data de vencimento é obrigatória'
      });
    }

    // Decodificar dueDate caso tenha sido codificado na URL
    dueDate = decodeURIComponent(dueDate);

    const userId = authReq.user.id;
    const paymentDate = req.body?.paymentDate ? new Date(req.body.paymentDate) : new Date();
    const { cardLastDigits } = req.body || {};

    const result = await (JAPFinanceService as any).markCardInvoiceAsPaid(dueDate, userId, paymentDate, cardLastDigits);

    // Invalidar cache de métricas e listagens para todas as despesas atualizadas
    result.forEach((expense: any) => {
      invalidatePaymentRequestCache(expense.id);
    });

    return res.json({
      success: true,
      data: serializeBigInt(result)
    });
  } catch (error: any) {
    logger.error('Erro ao marcar fatura de cartão como paga:', error);
    const message = error?.message ?? 'Erro interno ao marcar fatura como paga';
    return res.status(message.includes('não encontrada') || message.includes('já foi') || message.includes('Nenhuma') ? 400 : 500).json({
      success: false,
      message
    });
  }
});

// PATCH /api/japfinance/requests/:id/status
router.patch('/requests/:id/status', requireModuleAccess('jappay'), async (req: Request, res: Response) => {
  const authReq = req as ModulePermissionRequest;
  try {
    if (!authReq.user?.id) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado'
      });
    }

    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID da solicitação é obrigatório'
      });
    }

    const userId = authReq.user.id;
    const isAdmin = authReq.user.role === 'admin';

    const parseResult = StatusTransitionSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Dados inválidos para atualização de status',
        errors: formatZodError(parseResult.error)
      });
    }

    const result = await (JAPFinanceService as any).updateStatus(id, parseResult.data, userId, isAdmin);

    // Invalidar cache de métricas e listagens
    invalidatePaymentRequestCache(id);

    return res.json({
      success: true,
      data: serializeBigInt(result)
    });
  } catch (error: any) {
    logger.error('Erro ao atualizar status da solicitação:', error);
    const message = error?.message ?? 'Erro interno ao atualizar status';
    return res.status(message.includes('não encontrada') ? 404 : 500).json({
      success: false,
      message
    });
  }
});

// GET /api/japfinance/dashboard/metrics
router.get('/dashboard/metrics', requireRoutePermission('jappay', 'canAccessDashboard'), async (req: Request, res: Response) => {
  const authReq = req as ModulePermissionRequest;
  try {
    // Preservar strings de data originais antes do Zod converter para Date
    // Isso evita problemas de timezone quando Zod converte "2026-01-15" para Date
    const originalDateStrings: { startDate?: string; endDate?: string } = {};
    if (req.query['startDate'] && typeof req.query['startDate'] === 'string') {
      originalDateStrings['startDate'] = req.query['startDate'];
    }
    if (req.query['endDate'] && typeof req.query['endDate'] === 'string') {
      originalDateStrings['endDate'] = req.query['endDate'];
    }

    // Parse com valores padrão se não fornecido
    const parseResult = DashboardFiltersSchema.safeParse(req.query);
    
    if (!parseResult.success) {
      logger.warn('⚠️ Erro ao parsear filtros do dashboard', {
        errors: parseResult.error.errors,
        query: req.query
      });
    }
    
    // Substituir Dates por strings originais se disponíveis (para evitar problemas de timezone)
    const filters = parseResult.success ? { ...parseResult.data } : {};
    if (originalDateStrings['startDate']) {
      (filters as any).startDate = originalDateStrings['startDate'];
    }
    if (originalDateStrings['endDate']) {
      (filters as any).endDate = originalDateStrings['endDate'];
    }

    // Logs de debug apenas quando necessário (não poluem logs em produção)
    logger.debug('📥 Dashboard metrics request', {
      startDate: req.query['startDate'],
      endDate: req.query['endDate'],
    });

    logger.debug('✅ Filtros parseados', {
      startDate: filters.startDate,
      endDate: filters.endDate,
      status: filters.status,
      requestType: filters.requestType,
    });

    const userId = authReq.user?.id;
    const canViewAllRequests = authReq.modulePermissions?.canViewAllRequests ?? false;
    const canViewAllCostCenters = authReq.modulePermissions?.canViewAllCostCenters ?? false;
    
    // Buscar departmentIds se necessário (quando canViewAllRequests = true mas canViewAllCostCenters = false)
    let departmentIds: string[] | undefined;
    if (userId && canViewAllRequests && !canViewAllCostCenters) {
      const { ModulePermissionService } = await import('../services/modulePermissionService');
      departmentIds = await ModulePermissionService.getUserDepartmentIds(userId, 'jappay'); // Dashboard é do módulo JAPPay
    }

    // Usar versão otimizada com cache e raw SQL
    const metrics = await getDashboardMetricsOptimized(filters, userId, canViewAllRequests, canViewAllCostCenters, departmentIds);

    return res.json({
      success: true,
      data: serializeBigInt(metrics)
    });
  } catch (error: any) {
    logger.error('Erro ao carregar métricas do JAPFinance:', error);
    logger.error('Stack trace:', error?.stack);
    return res.status(500).json({
      success: false,
      message: 'Erro interno ao carregar métricas',
      error: process.env['NODE_ENV'] === 'development' ? error?.message : undefined
    });
  }
});

// GET /api/japfinance/dashboard/pipeline
router.get('/dashboard/pipeline', requireRoutePermission('jappay', 'canAccessDashboard'), async (req: Request, res: Response) => {
  try {
    const startDate = req.query['startDate'] ? new Date(req.query['startDate'] as string) : new Date(Date.now() - 90 * 24 * 60 * 60 * 1000); // Últimos 90 dias
    const endDate = req.query['endDate'] ? new Date(req.query['endDate'] as string) : new Date();

    const pipeline = await (JAPFinanceService as any).getPipelineData(startDate, endDate);

    return res.json({
      success: true,
      data: serializeBigInt(pipeline)
    });
  } catch (error) {
    logger.error('Erro ao carregar dados de pipeline:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno ao carregar dados de pipeline'
    });
  }
});

// GET /api/japfinance/dashboard/consumption
router.get('/dashboard/consumption', requireRoutePermission('jappay', 'canAccessDashboard'), async (req: Request, res: Response) => {
  try {
    const costCenterId = req.query['costCenterId'] as string | undefined;
    const departmentId = req.query['departmentId'] as string | undefined;
    const year = req.query['year'] ? Number(req.query['year']) : new Date().getFullYear();

    const consumption = await (JAPFinanceService as any).getConsumptionData(costCenterId, departmentId, year);

    return res.json({
      success: true,
      data: serializeBigInt(consumption)
    });
  } catch (error) {
    logger.error('Erro ao carregar dados de consumo:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno ao carregar dados de consumo'
    });
  }
});

// GET /api/japfinance/dashboard/timeline
router.get('/dashboard/timeline', requireRoutePermission('jappay', 'canAccessDashboard'), async (req: Request, res: Response) => {
  const authReq = req as ModulePermissionRequest;
  try {
    const parseResult = DashboardFiltersSchema.safeParse(req.query);
    const filters = parseResult.success ? parseResult.data : {};

    const userId = authReq.user?.id;
    const canViewAllRequests = authReq.modulePermissions?.canViewAllRequests ?? false;
    const canViewAllCostCenters = authReq.modulePermissions?.canViewAllCostCenters ?? false;
    
    // Buscar departmentIds se necessário (quando canViewAllRequests = true mas canViewAllCostCenters = false)
    let departmentIds: string[] | undefined;
    if (userId && canViewAllRequests && !canViewAllCostCenters) {
      const { ModulePermissionService } = await import('../services/modulePermissionService');
      departmentIds = await ModulePermissionService.getUserDepartmentIds(userId, 'japfinance');
    }
    
    const timelineData = await (JAPFinanceService as any).getTimelineData(filters, userId, canViewAllRequests, canViewAllCostCenters, departmentIds);

    return res.json({
      success: true,
      data: serializeBigInt(timelineData)
    });
  } catch (error: any) {
    logger.error('Erro ao carregar dados de timeline:', error);
    logger.error('Stack trace:', error?.stack);
    return res.status(500).json({
      success: false,
      message: 'Erro interno ao carregar dados de timeline',
      error: process.env['NODE_ENV'] === 'development' ? error?.message : undefined
    });
  }
});

// POST /api/japfinance/requests/:id/compliance/view
router.post('/requests/:id/compliance/view', requireRoutePermission('jappay', 'canAccessCompliance'), async (req: Request, res: Response) => {
  const authReq = req as ModulePermissionRequest;
  try {
    if (!authReq.user?.id) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado'
      });
    }

    const { id } = req.params;
    const userId = authReq.user.id;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID da solicitação é obrigatório'
      });
    }

    const result = await (JAPFinanceService as any).markComplianceAsViewed(id, userId);

    return res.json({
      success: true,
      data: result
    });
  } catch (error: any) {
    logger.error('Erro ao marcar compliance como visualizado:', error);
    const message = error?.message ?? 'Erro interno ao marcar como visualizado';
    return res.status(message.includes('não encontrada') ? 404 : 500).json({
      success: false,
      message
    });
  }
});

export default router;

