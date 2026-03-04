import { Router, Request, Response } from 'express';
import multer from 'multer';
import { authenticateToken } from '../middleware/auth';
import { requireModuleAccess, requireRoutePermission, ModulePermissionRequest } from '../middleware/modulePermission';
import { logger } from '../utils/logger';
import { SubscriptionService, CreateSubscriptionInput, CreateCardInput } from '../services/subscriptionService';
import { ModulePermissionService } from '../services/modulePermissionService';
import { getCurrentUsdBrlRate } from '../services/exchangeRateService';
import { FileService } from '../services/fileService';
import { SubscriptionError, SUBSCRIPTION_ERROR_CODES } from '../errors/subscriptionErrors';
import { z } from 'zod';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

const router = Router();

const isDev = process.env['NODE_ENV'] !== 'production';

/** Converte Decimal (Prisma) e BigInt para valores serializáveis em JSON */
function serializeForJson(obj: unknown): unknown {
  if (obj === null || obj === undefined) return obj;
  if (typeof obj === 'bigint') return obj.toString();
  if (typeof obj === 'object' && obj !== null && 'toNumber' in obj && typeof (obj as { toNumber: () => number }).toNumber === 'function') {
    return (obj as { toNumber: () => number }).toNumber();
  }
  if (Array.isArray(obj)) return obj.map(serializeForJson);
  if (typeof obj === 'object' && obj !== null && !(obj instanceof Date)) {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(obj)) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        out[key] = serializeForJson((obj as Record<string, unknown>)[key]);
      }
    }
    return out;
  }
  return obj;
}

/** Retorna payload de erro para resposta 500 (em dev inclui detalhes para debug) */
function error500Payload(message: string, error: unknown): { success: false; message: string; error?: string; stack?: string; code?: string } {
  const err = error as { message?: string; stack?: string; code?: string };
  const payload: { success: false; message: string; error?: string; stack?: string; code?: string } = {
    success: false,
    message,
  };
  if (isDev) {
    payload.error = err?.message ?? String(error);
    if (err?.stack) payload.stack = err.stack;
    if (err?.code) payload.code = err.code;
  }
  return payload;
}

/** Se for erro de tabela/coluna inexistente (Prisma), retorna mensagem orientando a rodar a migration. */
function getPrismaMigrationHint(error: any): string | null {
  const code = error?.code;
  const msg = (error?.message || '').toLowerCase();
  if (code === 'P2021' || code === 'P2010' || msg.includes('does not exist') || msg.includes('não existe') || msg.includes('relation')) {
    return 'Tabelas de assinaturas não encontradas no banco. Execute a migration: backend/prisma/MIGRATION_COMPLETA_ASSINATURAS.sql no Supabase (SQL Editor).';
  }
  return null;
}

// Schemas de validação
const CreateCardSchema = z.object({
  name: z.string().min(1, 'Nome do cartão é obrigatório'),
  lastDigits: z.string().length(4, 'Últimos 4 dígitos devem ter exatamente 4 caracteres').regex(/^\d+$/, 'Últimos dígitos devem ser numéricos'),
});

const UpdateCardSchema = z.object({
  name: z.string().min(1).optional(),
  isActive: z.boolean().optional(),
});

const ALLOWED_SECTORS = [
  'Inovação',
  'Financeiro',
  'Fiscal',
  'Comercial',
  'CallCenter',
  'RH',
  'DP',
  'Logística',
  'Licitação',
  'TI',
  'Infraestrutura',
  'Marketing',
  'Importação',
] as const;

// Converter para array mutável para uso com z.enum
const ALLOWED_SECTORS_ARRAY = [...ALLOWED_SECTORS] as [string, ...string[]];

const CreateSubscriptionSchema = z.object({
  serviceName: z.string().min(1, 'Nome do serviço é obrigatório'),
  amount: z.number().positive('Valor deve ser positivo'),
  amountUSD: z.number().positive().optional(),
  exchangeRate: z.number().positive().optional(),
  responsibleName: z.string().optional(),
  startDate: z.string().optional().refine(
    (val) => !val || !isNaN(Date.parse(val)),
    { message: 'Data de início inválida' }
  ),
  purpose: z.string().optional(),
  dueDay: z.number().int().min(1).max(31, 'Dia do vencimento deve estar entre 1 e 31'),
  cardId: z.string().uuid('ID do cartão inválido'),
  sector: z.enum(ALLOWED_SECTORS_ARRAY, {
    errorMap: () => ({ message: `Setor inválido. Setores permitidos: ${ALLOWED_SECTORS.join(', ')}` }),
  }),
  departmentId: z.string().uuid().optional().nullable(),
});

const UpdateSubscriptionSchema = z.object({
  serviceName: z.string().min(1).optional(),
  amount: z.number().positive().optional(),
  amountUSD: z.number().positive().optional().nullable(),
  exchangeRate: z.number().positive().optional().nullable(),
  responsibleName: z.string().optional().nullable(),
  startDate: z.string().optional().nullable().refine(
    (val) => !val || !isNaN(Date.parse(val)),
    { message: 'Data de início inválida' }
  ),
  endDate: z.string().optional().nullable().refine(
    (val) => !val || !isNaN(Date.parse(val)),
    { message: 'Data de fim inválida' }
  ),
  purpose: z.string().optional().nullable(),
  dueDay: z.number().int().min(1).max(31).optional(),
  cardId: z.string().uuid().optional(),
  sector: z.enum(ALLOWED_SECTORS_ARRAY).optional(),
  departmentId: z.string().uuid().optional().nullable(),
  status: z.enum(['ACTIVE', 'CANCELED']).optional(),
});

const CreateRenewalSchema = z.object({
  renewalDate: z.string().min(1, 'Data da renovação é obrigatória').refine(
    (val) => !isNaN(Date.parse(val)),
    { message: 'Data da renovação inválida' }
  ),
  amount: z.union([z.number().positive(), z.string()]).transform((v) => (typeof v === 'string' ? parseFloat(v) : v)).pipe(z.number().positive('Valor deve ser positivo')),
  amountUSD: z.union([z.number().positive(), z.string()]).optional().transform((v) => {
    if (v === '' || v === undefined) return undefined;
    const n = typeof v === 'string' ? parseFloat(v) : v;
    return Number.isNaN(n) ? undefined : n;
  }),
  exchangeRate: z.union([z.number().positive(), z.string()]).optional().transform((v) => {
    if (v === '' || v === undefined) return undefined;
    const n = typeof v === 'string' ? parseFloat(v) : v;
    return Number.isNaN(n) ? undefined : n;
  }),
});

router.use(authenticateToken);

// ===== COTAÇÃO USD/BRL (rota antes de requireModuleAccess para garantir que seja encontrada) =====
// GET /api/subscriptions/exchange-rate - Cotação atual do dólar (DolarApi/AwesomeAPI)
router.get('/exchange-rate', async (_req: Request, res: Response) => {
  try {
    const data = await getCurrentUsdBrlRate();
    return res.json({ success: true, data });
  } catch (err) {
    logger.error('Erro ao buscar cotação em /api/subscriptions/exchange-rate', { error: (err as Error).message });
    return res.status(503).json({
      success: false,
      message: (err as Error).message || 'Não foi possível obter a cotação do dólar.',
    });
  }
});

router.use(requireModuleAccess('jappay'));
// Exigir permissão de Gestão de Assinaturas para todas as rotas abaixo (exceto /exchange-rate)
router.use(requireRoutePermission('jappay', 'canAccessSubscriptions'));

// ===== CARDS =====

// GET /api/subscriptions/cards - Listar cartões visíveis ao usuário (próprios + dos departamentos que pode ver)
router.get('/cards', async (req: Request, res: Response) => {
  const authReq = req as ModulePermissionRequest;
  try {
    const userId = authReq.user?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado',
      });
    }

    const includeInactive = req.query['includeInactive'] === 'true';
    const permission = await ModulePermissionService.getUserModulePermissions(userId, 'jappay');
    const allowedDepts = await ModulePermissionService.getAllowedDepartmentIdsForSubscriptions(
      userId,
      'jappay',
      permission,
      authReq.user?.role
    );
    const cards = await SubscriptionService.listCards(userId, includeInactive, allowedDepts);

    return res.json({
      success: true,
      data: serializeForJson(cards),
    });
  } catch (error: any) {
    logger.error('Erro ao listar cartões:', error);
    const prismaMsg = getPrismaMigrationHint(error);
    return res.status(500).json(error500Payload(prismaMsg || 'Erro ao listar cartões', error));
  }
});

// GET /api/subscriptions/cards/:id - Buscar cartão por ID (visível se for dono ou se cartão está em assinaturas que pode ver)
router.get('/cards/:id', async (req: Request, res: Response) => {
  const authReq = req as ModulePermissionRequest;
  try {
    const userId = authReq.user?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado',
      });
    }

    const cardId = req.params['id'];
    if (!cardId) {
      return res.status(400).json({
        success: false,
        message: 'ID do cartão é obrigatório',
      });
    }
    const permission = await ModulePermissionService.getUserModulePermissions(userId, 'jappay');
    const allowedDepts = await ModulePermissionService.getAllowedDepartmentIdsForSubscriptions(
      userId,
      'jappay',
      permission,
      authReq.user?.role
    );
    const card = await SubscriptionService.getCardById(cardId, userId, allowedDepts);

    return res.json({
      success: true,
      data: serializeForJson(card),
    });
  } catch (error: any) {
    if (error.message === 'Cartão não encontrado') {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }
    logger.error('Erro ao buscar cartão:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro ao buscar cartão',
      error: process.env['NODE_ENV'] === 'development' ? error.message : undefined,
    });
  }
});

// POST /api/subscriptions/cards - Criar cartão
router.post('/cards', async (req: Request, res: Response) => {
  const authReq = req as ModulePermissionRequest;
  try {
    const userId = authReq.user?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado',
      });
    }

    const parseResult = CreateCardSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Dados inválidos',
        errors: parseResult.error.errors,
      });
    }

    const data: CreateCardInput = {
      ...parseResult.data,
      userId,
    };

    const card = await SubscriptionService.createCard(data);

    return res.status(201).json({
      success: true,
      data: serializeForJson(card),
    });
  } catch (error: any) {
    if (error.message?.includes('já existe')) {
      return res.status(409).json({
        success: false,
        message: error.message,
      });
    }
    logger.error('Erro ao criar cartão:', error);
    const prismaMsg = getPrismaMigrationHint(error);
    return res.status(500).json({
      success: false,
      message: prismaMsg || 'Erro ao criar cartão',
      error: isDev ? error?.message : undefined,
    });
  }
});

// PUT /api/subscriptions/cards/:id - Atualizar cartão
router.put('/cards/:id', async (req: Request, res: Response) => {
  const authReq = req as ModulePermissionRequest;
  try {
    const userId = authReq.user?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado',
      });
    }

    const parseResult = UpdateCardSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Dados inválidos',
        errors: parseResult.error.errors,
      });
    }

    const cardId = req.params['id'];
    if (!cardId) {
      return res.status(400).json({
        success: false,
        message: 'ID do cartão é obrigatório',
      });
    }
    const card = await SubscriptionService.updateCard(cardId, userId, parseResult.data);

    return res.json({
      success: true,
      data: serializeForJson(card),
    });
  } catch (error: any) {
    if (error.message === 'Cartão não encontrado') {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }
    logger.error('Erro ao atualizar cartão:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro ao atualizar cartão',
      error: process.env['NODE_ENV'] === 'development' ? error.message : undefined,
    });
  }
});

// DELETE /api/subscriptions/cards/:id - Deletar cartão
router.delete('/cards/:id', async (req: Request, res: Response) => {
  const authReq = req as ModulePermissionRequest;
  try {
    const userId = authReq.user?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado',
      });
    }

    const cardId = req.params['id'];
    if (!cardId) {
      return res.status(400).json({
        success: false,
        message: 'ID do cartão é obrigatório',
      });
    }
    await SubscriptionService.deleteCard(cardId, userId);

    return res.json({
      success: true,
      message: 'Cartão deletado com sucesso',
    });
  } catch (error: any) {
    if (error.message === 'Cartão não encontrado') {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }
    if (error.message.includes('assinaturas ativas')) {
      return res.status(409).json({
        success: false,
        message: error.message,
      });
    }
    logger.error('Erro ao deletar cartão:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro ao deletar cartão',
      error: process.env['NODE_ENV'] === 'development' ? error.message : undefined,
    });
  }
});

// ===== SUBSCRIPTIONS =====

// POST /api/subscriptions/process-renewals - Processar renovações automáticas (assinaturas que vencem hoje). Idempotente; evita side-effect em GET.
router.post('/process-renewals', async (req: Request, res: Response) => {
  const authReq = req as ModulePermissionRequest;
  try {
    const userId = authReq.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Usuário não autenticado' });
    }
    const permission = await ModulePermissionService.getUserModulePermissions(userId, 'jappay');
    const allowedDepts = await ModulePermissionService.getAllowedDepartmentIdsForSubscriptions(
      userId,
      'jappay',
      permission,
      authReq.user?.role
    );
    const result = await SubscriptionService.processDueRenewals(userId, allowedDepts);
    return res.json({ success: true, data: { processed: result.processed } });
  } catch (error: any) {
    logger.error('Erro ao processar renovações automáticas:', error);
    return res.status(500).json(error500Payload('Erro ao processar renovações automáticas', error));
  }
});

// GET /api/subscriptions - Listar assinaturas do usuário (agrupadas por cartão)
router.get('/', async (req: Request, res: Response) => {
  const authReq = req as ModulePermissionRequest;
  try {
    const userId = authReq.user?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado',
      });
    }

    const includeCanceled = req.query['includeCanceled'] === 'true';
    const grouped = req.query['grouped'] === 'true';

    const permission = await ModulePermissionService.getUserModulePermissions(userId, 'jappay');
    const allowedDepts = await ModulePermissionService.getAllowedDepartmentIdsForSubscriptions(
      userId,
      'jappay',
      permission,
      authReq.user?.role
    );

    if (grouped) {
      const groupedData = await SubscriptionService.getSubscriptionsGroupedByCard(
        userId, 
        includeCanceled,
        allowedDepts
      );
      return res.json({
        success: true,
        data: serializeForJson(groupedData),
      });
    } else {
      const subscriptions = await SubscriptionService.listSubscriptions(
        userId, 
        includeCanceled,
        allowedDepts
      );
      return res.json({
        success: true,
        data: serializeForJson(subscriptions),
      });
    }
  } catch (error: any) {
    logger.error('Erro ao listar assinaturas:', error);
    const prismaMsg = getPrismaMigrationHint(error);
    return res.status(500).json(error500Payload(prismaMsg || 'Erro ao listar assinaturas', error));
  }
});

// POST /api/subscriptions/renewals/:renewalId/receipt - Anexar comprovante a uma renovação existente
router.post('/renewals/:renewalId/receipt', upload.single('file'), async (req: Request, res: Response) => {
  const authReq = req as ModulePermissionRequest;
  try {
    const userId = authReq.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Usuário não autenticado' });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Nenhum arquivo enviado' });
    }
    const renewalId = req.params['renewalId'];
    if (!renewalId) {
      return res.status(400).json({ success: false, message: 'ID da renovação é obrigatório' });
    }
    const permission = await ModulePermissionService.getUserModulePermissions(userId, 'jappay');
    const allowedDepts = await ModulePermissionService.getAllowedDepartmentIdsForSubscriptions(
      userId,
      'jappay',
      permission,
      authReq.user?.role
    );
    await SubscriptionService.getRenewalWithSubscription(renewalId, userId, allowedDepts);
    const result = await FileService.uploadFile(req.file, userId, { subscriptionRenewalId: renewalId });
    return res.status(201).json({ success: true, data: serializeForJson(result) });
  } catch (error: any) {
    if (error.message === 'Renovação não encontrada') {
      return res.status(404).json({ success: false, message: error.message });
    }
    logger.error('Erro ao anexar comprovante à renovação:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Erro ao anexar comprovante',
      error: isDev ? error?.message : undefined,
    });
  }
});

// POST /api/subscriptions/:subscriptionId/renewals/quick - Renovação com um clique (data = vencimento do mês; cotação só aqui)
router.post('/:subscriptionId/renewals/quick', async (req: Request, res: Response) => {
  const authReq = req as ModulePermissionRequest;
  try {
    const userId = authReq.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Usuário não autenticado' });
    }
    const subscriptionId = req.params['subscriptionId'];
    if (!subscriptionId) {
      return res.status(400).json({ success: false, message: 'ID da assinatura é obrigatório' });
    }
    const permission = await ModulePermissionService.getUserModulePermissions(userId, 'jappay');
    const allowedDepts = await ModulePermissionService.getAllowedDepartmentIdsForSubscriptions(
      userId,
      'jappay',
      permission,
      authReq.user?.role
    );
    const result = await SubscriptionService.quickRenew(subscriptionId, userId, allowedDepts);
    return res.status(201).json({
      success: true,
      data: serializeForJson(result.renewal),
      amountBRL: result.amountBRL,
      amountUSD: result.amountUSD,
      exchangeRate: result.exchangeRate,
      message: result.exchangeRate
        ? `Renovação registrada. Valor: R$ ${result.amountBRL.toFixed(2).replace('.', ',')} (cotação ${result.exchangeRate.toFixed(4)}).`
        : `Renovação registrada. Valor: R$ ${result.amountBRL.toFixed(2).replace('.', ',')}.`,
    });
  } catch (error: any) {
    if (error instanceof SubscriptionError) {
      const status = error.code === 'NOT_FOUND' || error.code === 'CARD_NOT_FOUND' || error.code === 'RENEWAL_NOT_FOUND' ? 404 : 400;
      return res.status(status).json({ success: false, message: error.message, code: error.code });
    }
    if (error?.code === SUBSCRIPTION_ERROR_CODES.NOT_FOUND || error?.code === SUBSCRIPTION_ERROR_CODES.NOT_ACTIVE || error?.code === SUBSCRIPTION_ERROR_CODES.ALREADY_RENEWED) {
      return res.status(400).json({ success: false, message: error.message, code: error.code });
    }
    logger.error('Erro na renovação rápida:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Erro ao registrar renovação',
      error: isDev ? error?.message : undefined,
    });
  }
});

// POST /api/subscriptions/:subscriptionId/renewals - Registrar renovação (com opcional comprovante)
router.post('/:subscriptionId/renewals', upload.single('receipt'), async (req: Request, res: Response) => {
  const authReq = req as ModulePermissionRequest;
  try {
    const userId = authReq.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Usuário não autenticado' });
    }
    const subscriptionId = req.params['subscriptionId'];
    if (!subscriptionId) {
      return res.status(400).json({ success: false, message: 'ID da assinatura é obrigatório' });
    }
    const parseResult = CreateRenewalSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Dados inválidos',
        errors: parseResult.error.errors,
      });
    }
    const { renewalDate, amount, amountUSD, exchangeRate } = parseResult.data;
    const permission = await ModulePermissionService.getUserModulePermissions(userId, 'jappay');
    const allowedDepts = await ModulePermissionService.getAllowedDepartmentIdsForSubscriptions(
      userId,
      'jappay',
      permission,
      authReq.user?.role
    );
    const renewalData: {
      renewalDate: Date;
      amount: number;
      amountUSD?: number;
      exchangeRate?: number;
    } = {
      renewalDate: new Date(renewalDate),
      amount,
    };
    if (amountUSD !== undefined) renewalData.amountUSD = amountUSD;
    if (exchangeRate !== undefined) renewalData.exchangeRate = exchangeRate;

    const renewal = await SubscriptionService.recordRenewal(
      subscriptionId,
      userId,
      renewalData,
      allowedDepts
    );
    if (req.file) {
      await FileService.uploadFile(req.file, userId, { subscriptionRenewalId: renewal.id });
    }
    return res.status(201).json({
      success: true,
      data: serializeForJson(renewal),
    });
  } catch (error: any) {
    if (error.message === 'Assinatura não encontrada') {
      return res.status(404).json({ success: false, message: error.message });
    }
    logger.error('Erro ao registrar renovação:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Erro ao registrar renovação',
      error: isDev ? error?.message : undefined,
    });
  }
});

// IMPORTANTE: Rotas mais específicas devem vir ANTES das rotas genéricas
// GET /api/subscriptions/:id/details - Buscar detalhes completos da assinatura
router.get('/:id/details', async (req: Request, res: Response) => {
  const authReq = req as ModulePermissionRequest;
  try {
    const userId = authReq.user?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado',
      });
    }

    const subscriptionId = req.params['id'];
    if (!subscriptionId) {
      return res.status(400).json({
        success: false,
        message: 'ID da assinatura é obrigatório',
      });
    }

    const permission = await ModulePermissionService.getUserModulePermissions(userId, 'jappay');
    const allowedDepts = await ModulePermissionService.getAllowedDepartmentIdsForSubscriptions(
      userId,
      'jappay',
      permission,
      authReq.user?.role
    );

    const details = await SubscriptionService.getSubscriptionDetails(
      subscriptionId,
      userId,
      allowedDepts
    );

    return res.json({
      success: true,
      data: serializeForJson(details),
    });
  } catch (error: any) {
    if (error.message === 'Assinatura não encontrada') {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }
    logger.error('Erro ao buscar detalhes da assinatura:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro ao buscar detalhes da assinatura',
      error: process.env['NODE_ENV'] === 'development' ? error.message : undefined,
    });
  }
});

// GET /api/subscriptions/:id - Buscar assinatura por ID
router.get('/:id', async (req: Request, res: Response) => {
  const authReq = req as ModulePermissionRequest;
  try {
    const userId = authReq.user?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado',
      });
    }

    const subscriptionId = req.params['id'];
    if (!subscriptionId) {
      return res.status(400).json({
        success: false,
        message: 'ID da assinatura é obrigatório',
      });
    }

    const permission = await ModulePermissionService.getUserModulePermissions(userId, 'jappay');
    const allowedDepts = await ModulePermissionService.getAllowedDepartmentIdsForSubscriptions(
      userId,
      'jappay',
      permission,
      authReq.user?.role
    );

    const subscription = await SubscriptionService.getSubscriptionById(
      subscriptionId,
      userId,
      allowedDepts
    );

    return res.json({
      success: true,
      data: serializeForJson(subscription),
    });
  } catch (error: any) {
    if (error.message === 'Assinatura não encontrada') {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }
    logger.error('Erro ao buscar assinatura:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro ao buscar assinatura',
      error: process.env['NODE_ENV'] === 'development' ? error.message : undefined,
    });
  }
});

// POST /api/subscriptions - Criar assinatura (aceita JSON ou multipart com comprovante opcional)
router.post('/', upload.single('comprovante'), async (req: Request, res: Response) => {
  const authReq = req as ModulePermissionRequest;
  try {
    const userId = authReq.user?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado',
      });
    }

    // Normalizar body (multipart envia strings; JSON já vem tipado)
    const raw = req.body as Record<string, unknown>;
    const bodyForValidation = {
      ...raw,
      amount: raw['amount'] != null ? Number(raw['amount']) : undefined,
      amountUSD: raw['amountUSD'] != null && raw['amountUSD'] !== '' ? Number(raw['amountUSD']) : undefined,
      exchangeRate: raw['exchangeRate'] != null && raw['exchangeRate'] !== '' ? Number(raw['exchangeRate']) : undefined,
      dueDay: raw['dueDay'] != null ? Number(raw['dueDay']) : undefined,
      departmentId: raw['departmentId'] === '' || raw['departmentId'] == null ? undefined : raw['departmentId'],
    };

    const parseResult = CreateSubscriptionSchema.safeParse(bodyForValidation);
    if (!parseResult.success) {
      logger.warn('Erro de validação ao criar assinatura:', {
        errors: parseResult.error.errors,
        body: req.body,
      });
      return res.status(400).json({
        success: false,
        message: 'Dados inválidos',
        errors: parseResult.error.errors,
      });
    }

    const data: CreateSubscriptionInput = {
      ...parseResult.data,
      userId,
    };

    const subscription = await SubscriptionService.createSubscription(data);

    // Se veio comprovante no multipart, fazer upload e vincular à assinatura
    const file = req.file as Express.Multer.File | undefined;
    if (file && subscription?.id) {
      try {
        await FileService.uploadFile(file, userId, { subscriptionId: subscription.id });
      } catch (uploadErr: any) {
        logger.warn('Assinatura criada mas falha ao anexar comprovante:', { subscriptionId: subscription.id, error: uploadErr?.message });
      }
    }

    // Devolver assinatura com creationProof se existir
    const subscriptionWithProof = await SubscriptionService.getSubscriptionById(
      subscription.id,
      userId,
      'all'
    ).catch(() => subscription);
    const toSerialize = subscriptionWithProof ?? subscription;

    return res.status(201).json({
      success: true,
      data: serializeForJson(toSerialize),
    });
  } catch (error: any) {
    if (error.message?.includes('não encontrado') || error.message?.includes('não pertence')) {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }
    logger.error('Erro ao criar assinatura:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro ao criar assinatura',
      error: process.env['NODE_ENV'] === 'development' ? error.message : undefined,
    });
  }
});

// PUT /api/subscriptions/:id - Atualizar assinatura
router.put('/:id', async (req: Request, res: Response) => {
  const authReq = req as ModulePermissionRequest;
  try {
    const userId = authReq.user?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado',
      });
    }

    const parseResult = UpdateSubscriptionSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Dados inválidos',
        errors: parseResult.error.errors,
      });
    }

    const subscriptionId = req.params['id'];
    if (!subscriptionId) {
      return res.status(400).json({
        success: false,
        message: 'ID da assinatura é obrigatório',
      });
    }

    const permission = await ModulePermissionService.getUserModulePermissions(userId, 'jappay');
    const allowedDepts = await ModulePermissionService.getAllowedDepartmentIdsForSubscriptions(
      userId,
      'jappay',
      permission,
      authReq.user?.role
    );

    const updateData = {
      ...parseResult.data,
      amountUSD: parseResult.data.amountUSD ?? undefined,
      exchangeRate: parseResult.data.exchangeRate ?? undefined,
      responsibleName: parseResult.data.responsibleName ?? undefined,
      startDate: parseResult.data.startDate ?? undefined,
      endDate: parseResult.data.endDate ?? undefined,
      purpose: parseResult.data.purpose ?? undefined,
    };

    const subscription = await SubscriptionService.updateSubscription(
      subscriptionId,
      userId,
      updateData,
      allowedDepts
    );

    return res.json({
      success: true,
      data: serializeForJson(subscription),
    });
  } catch (error: any) {
    if (error.message === 'Assinatura não encontrada' || error.message.includes('não pertence')) {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }
    logger.error('Erro ao atualizar assinatura:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro ao atualizar assinatura',
      error: process.env['NODE_ENV'] === 'development' ? error.message : undefined,
    });
  }
});

// DELETE /api/subscriptions/:id - Cancelar assinatura
router.delete('/:id', async (req: Request, res: Response) => {
  const authReq = req as ModulePermissionRequest;
  try {
    const userId = authReq.user?.id;
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado',
      });
    }

    const subscriptionId = req.params['id'];
    if (!subscriptionId) {
      return res.status(400).json({
        success: false,
        message: 'ID da assinatura é obrigatório',
      });
    }

    const permission = await ModulePermissionService.getUserModulePermissions(userId, 'jappay');
    const allowedDepts = await ModulePermissionService.getAllowedDepartmentIdsForSubscriptions(
      userId,
      'jappay',
      permission,
      authReq.user?.role
    );

    const subscription = await SubscriptionService.deleteSubscription(
      subscriptionId,
      userId,
      allowedDepts
    );

    return res.json({
      success: true,
      data: serializeForJson(subscription),
      message: 'Assinatura cancelada com sucesso',
    });
  } catch (error: any) {
    if (error.message === 'Assinatura não encontrada') {
      return res.status(404).json({
        success: false,
        message: error.message,
      });
    }
    logger.error('Erro ao cancelar assinatura:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro ao cancelar assinatura',
      error: process.env['NODE_ENV'] === 'development' ? error.message : undefined,
    });
  }
});

export default router;
