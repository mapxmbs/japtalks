import { Router, Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth';
import { requireModuleAccess, requireModulePermission, ModulePermissionRequest } from '../middleware/modulePermission';
import { logger } from '../utils/logger';
import {
  CreatePaymentRequestSchema,
  UpdatePaymentRequestSchema,
  ListPaymentRequestsSchema,
  BudgetEvaluationSchema,
  ComplianceReviewSchema,
  SchedulePaymentSchema,
  ExecutePaymentSchema,
  StatusTransitionSchema,
  DashboardFiltersSchema
} from '../validation/japFinanceSchemas';
import { JAPFinanceService } from '../services/japfinance';
import { getDashboardMetricsOptimized } from '../services/japfinance/optimizedMetrics';
import { invalidatePaymentRequestCache } from '../utils/cache';

// Função utilitária para converter BigInt recursivamente
const convertBigIntToString = (obj: any): any => {
  if (obj === null || obj === undefined) {
    return obj;
  }
  
  if (typeof obj === 'bigint') {
    return Number(obj);
  }
  
  if (Array.isArray(obj)) {
    return obj.map(convertBigIntToString);
  }
  
  if (typeof obj === 'object') {
    const converted: any = {};
    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        converted[key] = convertBigIntToString(obj[key]);
      }
    }
    return converted;
  }
  
  return obj;
};


const formatZodError = (error: any) => {
  return error.issues?.map((issue: any) => ({
    path: issue.path.join('.'),
    message: issue.message
  })) ?? [{ message: 'Payload inválido' }];
};

const router = Router();

router.use(authenticateToken);

// GET /api/japfinance/requests
router.get('/requests', requireModuleAccess('jappay'), async (req: Request, res: Response) => {
  const authReq = req as ModulePermissionRequest;
  try {
    const parseResult = ListPaymentRequestsSchema.safeParse(req.query);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Parâmetros inválidos',
        errors: formatZodError(parseResult.error)
      });
    }

    const userId = authReq.user?.id;
    const canViewAllRequests = authReq.modulePermissions?.canViewAllRequests ?? false;

    // Excluir despesas de cartão das listagens normais (a menos que seja explicitamente solicitado)
    const excludeCardExpenses = !parseResult.data.paymentMethod && !parseResult.data.excludePaymentMethod;
    
    const result = await JAPFinanceService.listPaymentRequests(
      parseResult.data,
      userId,
      canViewAllRequests,
      excludeCardExpenses
    );

    // Converter BigInt antes de serializar (camada extra de segurança)
    const sanitizedData = convertBigIntToString(result.data);

    return res.json({
      success: true,
      data: sanitizedData,
      pagination: result.pagination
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

// GET /api/japfinance/requests/:id
router.get('/requests/:id', requireModuleAccess('jappay'), async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID da solicitação é obrigatório'
      });
    }

    const request = await JAPFinanceService.getPaymentRequestById(id);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Solicitação não encontrada'
      });
    }

    // Converter BigInt antes de serializar
    const sanitizedRequest = convertBigIntToString(request);

    return res.json({
      success: true,
      data: sanitizedRequest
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
      data: result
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
      data: request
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
      data: result.request,
      budget: result.budget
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
      data: result.request,
      review: result.review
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
      const formattedErrors = formatZodError(parseResult.error);
      logger.warn('Erro de validação ao programar pagamento:', {
        requestId: id,
        userId,
        errors: formattedErrors,
        body: req.body
      });
      return res.status(400).json({
        success: false,
        message: 'Dados inválidos para programação de pagamento',
        errors: formattedErrors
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
        data: result[0]?.request,
        schedule: result[0]?.schedule,
        schedules: result
      });
    }

    return res.json({
      success: true,
      data: result.request,
      schedule: result.schedule
    });
  } catch (error: any) {
    logger.error('Erro ao programar pagamento:', error);
    const message = error?.message ?? 'Erro interno ao programar pagamento';
    return res.status(message.includes('não encontrada') ? 404 : 500).json({
      success: false,
      message
    });
  }
});

// PATCH /api/japfinance/requests/:id/cancel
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
    const result = await (JAPFinanceService as any).cancelRequest(id, reason, userId);

    // Invalidar cache de métricas e listagens
    invalidatePaymentRequestCache(id);

    return res.json({
      success: true,
      data: result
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

    // Invalidar cache de métricas e listagens após executar pagamento
    // Isso garante que o dashboard seja atualizado quando parcelas são pagas
    if (result?.request?.id) {
      logger.info('🔄 Invalidando cache após execução de pagamento', {
        requestId: result.request.id,
        scheduleId
      });
      invalidatePaymentRequestCache(result.request.id);
      // Também invalidar cache geral de métricas para garantir atualização do dashboard
      invalidatePaymentRequestCache();
    } else {
      // Se não tem requestId, invalidar tudo mesmo assim
      logger.info('🔄 Invalidando todos os caches após execução de pagamento (sem requestId)');
      invalidatePaymentRequestCache();
    }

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

    const { dueDate } = req.params;

    if (!dueDate) {
      return res.status(400).json({
        success: false,
        message: 'Data de vencimento é obrigatória'
      });
    }

    const userId = authReq.user.id;
    const paymentDate = req.body?.paymentDate ? new Date(req.body.paymentDate) : new Date();

    const result = await (JAPFinanceService as any).markCardInvoiceAsPaid(dueDate, userId, paymentDate);

    // Invalidar cache de métricas e listagens para todas as despesas atualizadas
    result.forEach((expense: any) => {
      invalidatePaymentRequestCache(expense.id);
    });

    return res.json({
      success: true,
      data: result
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

    const parseResult = StatusTransitionSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Dados inválidos para atualização de status',
        errors: formatZodError(parseResult.error)
      });
    }

    const result = await (JAPFinanceService as any).updateStatus(id, parseResult.data, userId);

    // Invalidar cache de métricas e listagens
    invalidatePaymentRequestCache(id);

    return res.json({
      success: true,
      data: result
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
router.get('/dashboard/metrics', requireModuleAccess('japfinance'), async (req: Request, res: Response) => {
  const authReq = req as ModulePermissionRequest;
  try {
    // Parse com valores padrão se não fornecido
    const parseResult = DashboardFiltersSchema.safeParse(req.query);
    const filters = parseResult.success ? parseResult.data : {};

    const userId = authReq.user?.id;
    // O middleware já calcula canViewAllRequests considerando canApprove e canExecutePayments
    // Ver: backend/src/middleware/modulePermission.ts linha 72
    const canViewAllRequests = authReq.modulePermissions?.canViewAllRequests ?? false;

    // Usar versão otimizada com cache e raw SQL
    const metrics = await getDashboardMetricsOptimized(filters, userId, canViewAllRequests);

    return res.json({
      success: true,
      data: metrics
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
router.get('/dashboard/pipeline', requireModuleAccess('japfinance'), async (req: Request, res: Response) => {
  try {
    const startDate = req.query['startDate'] ? new Date(req.query['startDate'] as string) : new Date(Date.now() - 90 * 24 * 60 * 60 * 1000); // Últimos 90 dias
    const endDate = req.query['endDate'] ? new Date(req.query['endDate'] as string) : new Date();

    const pipeline = await (JAPFinanceService as any).getPipelineData(startDate, endDate);

    return res.json({
      success: true,
      data: pipeline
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
router.get('/dashboard/consumption', requireModuleAccess('japfinance'), async (req: Request, res: Response) => {
  try {
    const costCenterId = req.query['costCenterId'] as string | undefined;
    const departmentId = req.query['departmentId'] as string | undefined;
    const year = req.query['year'] ? Number(req.query['year']) : new Date().getFullYear();

    const consumption = await (JAPFinanceService as any).getConsumptionData(costCenterId, departmentId, year);

    return res.json({
      success: true,
      data: consumption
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
router.get('/dashboard/timeline', requireModuleAccess('japfinance'), async (req: Request, res: Response) => {
  const authReq = req as ModulePermissionRequest;
  try {
    const parseResult = DashboardFiltersSchema.safeParse(req.query);
    const filters = parseResult.success ? parseResult.data : {};

    const userId = authReq.user?.id;
    const canViewAllRequests = authReq.modulePermissions?.canViewAllRequests ?? false;

    const timelineData = await (JAPFinanceService as any).getTimelineData(filters, userId, canViewAllRequests);

    return res.json({
      success: true,
      data: timelineData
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

export default router;

