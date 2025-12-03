import { Router, Request, Response } from 'express';
import { authenticateToken, requireRole } from '../middleware/auth';
import { logger } from '../utils/logger';
import {
  GovernanceService,
  CreateGovernanceAuditInput,
  CreateLiquidityPolicyInput,
  UpdateLiquidityPolicyInput,
  CreateGovernanceRequestInput,
} from '../services/governance/governanceService';
import { z } from 'zod';

interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: string;
  };
}

const router = Router();

router.use(authenticateToken);

// ===== AUDIT LOGS =====

// GET /api/governance/audit
router.get('/audit', requireRole(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const filters: {
      userId?: string | undefined;
      resourceType?: string | undefined;
      resourceId?: string | undefined;
      action?: string | undefined;
      startDate?: Date | undefined;
      endDate?: Date | undefined;
      page?: number | undefined;
      limit?: number | undefined;
    } = {};

    if (req.query['userId']) filters.userId = req.query['userId'] as string;
    if (req.query['resourceType']) filters.resourceType = req.query['resourceType'] as string;
    if (req.query['resourceId']) filters.resourceId = req.query['resourceId'] as string;
    if (req.query['action']) filters.action = req.query['action'] as string;
    if (req.query['startDate']) filters.startDate = new Date(req.query['startDate'] as string);
    if (req.query['endDate']) filters.endDate = new Date(req.query['endDate'] as string);
    if (req.query['page']) filters.page = Number(req.query['page']);
    if (req.query['limit']) filters.limit = Number(req.query['limit']);

    const result = await GovernanceService.listAuditLogs(filters);

    return res.json({
      success: true,
      ...result,
    });
  } catch (error) {
    logger.error('Erro ao listar logs de auditoria:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno ao listar logs de auditoria',
    });
  }
});

// POST /api/governance/audit
router.post('/audit', requireRole(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user?.id) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado',
      });
    }

    const schema = z.object({
      action: z.string(),
      resourceType: z.string(),
      resourceId: z.string().optional(),
      before: z.any().optional(),
      after: z.any().optional(),
      justification: z.string().optional(),
    });

    const parseResult = schema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Dados inválidos',
        errors: parseResult.error.errors,
      });
    }

    const auditInput: CreateGovernanceAuditInput = {
      userId: req.user.id,
      action: parseResult.data.action,
      resourceType: parseResult.data.resourceType,
    };
    if (parseResult.data.resourceId) auditInput.resourceId = parseResult.data.resourceId;
    if (parseResult.data.before) auditInput.before = parseResult.data.before;
    if (parseResult.data.after) auditInput.after = parseResult.data.after;
    if (parseResult.data.justification) auditInput.justification = parseResult.data.justification;
    if (req.ip) auditInput.ipAddress = req.ip;
    const userAgent = req.get('user-agent');
    if (userAgent) auditInput.userAgent = userAgent;

    const audit = await GovernanceService.createAuditLog(auditInput);

    return res.status(201).json({
      success: true,
      data: audit,
    });
  } catch (error) {
    logger.error('Erro ao criar log de auditoria:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno ao criar log de auditoria',
    });
  }
});

// ===== BUDGET ALERTS =====

// GET /api/governance/alerts
router.get('/alerts', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const filters: {
      costCenterId?: string | undefined;
      departmentId?: string | undefined;
      alertType?: string | undefined;
      severity?: string | undefined;
      isResolved?: boolean | undefined;
      page?: number | undefined;
      limit?: number | undefined;
    } = {};

    if (req.query['costCenterId']) filters.costCenterId = req.query['costCenterId'] as string;
    if (req.query['departmentId']) filters.departmentId = req.query['departmentId'] as string;
    if (req.query['alertType']) filters.alertType = req.query['alertType'] as string;
    if (req.query['severity']) filters.severity = req.query['severity'] as string;
    if (req.query['isResolved'] === 'true') filters.isResolved = true;
    if (req.query['isResolved'] === 'false') filters.isResolved = false;
    if (req.query['page']) filters.page = Number(req.query['page']);
    if (req.query['limit']) filters.limit = Number(req.query['limit']);

    const result = await GovernanceService.listBudgetAlerts(filters);

    return res.json({
      success: true,
      ...result,
    });
  } catch (error) {
    logger.error('Erro ao listar alertas:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno ao listar alertas',
    });
  }
});

// POST /api/governance/alerts/check
router.post('/alerts/check', requireRole(['admin']), async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const result = await GovernanceService.checkAndCreateAlerts();

    return res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    logger.error('Erro ao verificar alertas:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno ao verificar alertas',
    });
  }
});

// PATCH /api/governance/alerts/:id/resolve
router.patch('/alerts/:id/resolve', requireRole(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user?.id) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado',
      });
    }

    const { id } = req.params;
    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID do alerta é obrigatório',
      });
    }

    const alert = await GovernanceService.resolveAlert(id, req.user.id);

    return res.json({
      success: true,
      data: alert,
    });
  } catch (error: any) {
    logger.error('Erro ao resolver alerta:', error);
    const message = error?.message ?? 'Erro interno ao resolver alerta';
    return res.status(message.includes('não encontrado') ? 404 : 500).json({
      success: false,
      message,
    });
  }
});

// ===== LIQUIDITY POLICIES =====

// GET /api/governance/liquidity-policies
router.get('/liquidity-policies', requireRole(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const includeInactive = req.query['includeInactive'] === 'true';
    const policies = await GovernanceService.listLiquidityPolicies(includeInactive);

    return res.json({
      success: true,
      data: policies,
    });
  } catch (error) {
    logger.error('Erro ao listar políticas de liquidez:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno ao listar políticas de liquidez',
    });
  }
});

// POST /api/governance/liquidity-policies
router.post('/liquidity-policies', requireRole(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user?.id) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado',
      });
    }

    const schema = z.object({
      name: z.string(),
      description: z.string().optional(),
      minCashReserve: z.number().optional(),
      maxPaymentDelay: z.number().int().optional(),
      priorityRules: z.any().optional(),
      autoApprovalRules: z.any().optional(),
    });

    const parseResult = schema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Dados inválidos',
        errors: parseResult.error.errors,
      });
    }

    const policyInput: CreateLiquidityPolicyInput = {
      name: parseResult.data.name,
      createdBy: req.user.id,
    };
    if (parseResult.data.description) policyInput.description = parseResult.data.description;
    if (parseResult.data.minCashReserve !== undefined) policyInput.minCashReserve = parseResult.data.minCashReserve;
    if (parseResult.data.maxPaymentDelay !== undefined) policyInput.maxPaymentDelay = parseResult.data.maxPaymentDelay;
    if (parseResult.data.priorityRules) policyInput.priorityRules = parseResult.data.priorityRules;
    if (parseResult.data.autoApprovalRules) policyInput.autoApprovalRules = parseResult.data.autoApprovalRules;

    const policy = await GovernanceService.createLiquidityPolicy(policyInput);

    // Criar log de auditoria
    const auditInput: CreateGovernanceAuditInput = {
      userId: req.user.id,
      action: 'liquidity_policy_created',
      resourceType: 'liquidity_policy',
      resourceId: policy.id,
      after: policy,
      justification: `Política de liquidez "${policy.name}" criada`,
    };
    if (req.ip) auditInput.ipAddress = req.ip;
    const userAgent = req.get('user-agent');
    if (userAgent) auditInput.userAgent = userAgent;
    await GovernanceService.createAuditLog(auditInput);

    return res.status(201).json({
      success: true,
      data: policy,
    });
  } catch (error: any) {
    logger.error('Erro ao criar política de liquidez:', error);
    const message = error?.message ?? 'Erro interno ao criar política de liquidez';
    return res.status(message.includes('Unique constraint') ? 409 : 500).json({
      success: false,
      message,
    });
  }
});

// PUT /api/governance/liquidity-policies/:id
router.put('/liquidity-policies/:id', requireRole(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user?.id) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado',
      });
    }

    const { id } = req.params;
    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID da política é obrigatório',
      });
    }

    const schema = z.object({
      name: z.string().optional(),
      description: z.string().optional(),
      minCashReserve: z.number().optional(),
      maxPaymentDelay: z.number().int().optional(),
      priorityRules: z.any().optional(),
      autoApprovalRules: z.any().optional(),
      isActive: z.boolean().optional(),
    });

    const parseResult = schema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Dados inválidos',
        errors: parseResult.error.errors,
      });
    }

    // Buscar política atual para auditoria
    const { GovernanceService: GS } = await import('../services/governance/governanceService');
    const currentPolicy = await GS.listLiquidityPolicies(true);
    const before = currentPolicy.find((p: any) => p.id === id);

    const updateInput: UpdateLiquidityPolicyInput = {
      updatedBy: req.user.id,
    };
    if (parseResult.data.name) updateInput.name = parseResult.data.name;
    if (parseResult.data.description !== undefined) updateInput.description = parseResult.data.description;
    if (parseResult.data.minCashReserve !== undefined) updateInput.minCashReserve = parseResult.data.minCashReserve;
    if (parseResult.data.maxPaymentDelay !== undefined) updateInput.maxPaymentDelay = parseResult.data.maxPaymentDelay;
    if (parseResult.data.priorityRules) updateInput.priorityRules = parseResult.data.priorityRules;
    if (parseResult.data.autoApprovalRules) updateInput.autoApprovalRules = parseResult.data.autoApprovalRules;
    if (parseResult.data.isActive !== undefined) updateInput.isActive = parseResult.data.isActive;

    const policy = await GovernanceService.updateLiquidityPolicy(id, updateInput);

    // Criar log de auditoria
    const auditInput: CreateGovernanceAuditInput = {
      userId: req.user.id,
      action: 'liquidity_policy_updated',
      resourceType: 'liquidity_policy',
      resourceId: policy.id,
      after: { ...policy, minCashReserve: policy.minCashReserve ? Number(policy.minCashReserve) : null },
      justification: `Política de liquidez "${policy.name}" atualizada`,
    };
    if (before) {
      auditInput.before = { ...before, minCashReserve: before.minCashReserve ? Number(before.minCashReserve) : null };
    }
    if (req.ip) auditInput.ipAddress = req.ip;
    const userAgent = req.get('user-agent');
    if (userAgent) auditInput.userAgent = userAgent;
    await GovernanceService.createAuditLog(auditInput);

    return res.json({
      success: true,
      data: policy,
    });
  } catch (error: any) {
    logger.error('Erro ao atualizar política de liquidez:', error);
    const message = error?.message ?? 'Erro interno ao atualizar política de liquidez';
    return res.status(message.includes('não encontrado') ? 404 : 500).json({
      success: false,
      message,
    });
  }
});

// ===== GOVERNANCE REQUESTS =====

// GET /api/governance/requests
router.get('/requests', requireRole(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const filters: {
      status?: string | undefined;
      requestType?: string | undefined;
      requestedBy?: string | undefined;
      page?: number | undefined;
      limit?: number | undefined;
    } = {};

    if (req.query['status']) filters.status = req.query['status'] as string;
    if (req.query['requestType']) filters.requestType = req.query['requestType'] as string;
    if (req.query['requestedBy']) filters.requestedBy = req.query['requestedBy'] as string;
    if (req.query['page']) filters.page = Number(req.query['page']);
    if (req.query['limit']) filters.limit = Number(req.query['limit']);

    const result = await GovernanceService.listGovernanceRequests(filters);

    return res.json({
      success: true,
      ...result,
    });
  } catch (error) {
    logger.error('Erro ao listar solicitações de governança:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno ao listar solicitações de governança',
    });
  }
});

// POST /api/governance/requests
router.post('/requests', requireRole(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user?.id) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado',
      });
    }

    const schema = z.object({
      requestType: z.string(),
      resourceType: z.string(),
      resourceId: z.string().optional(),
      requestedData: z.any(),
      justification: z.string().optional(),
    });

    const parseResult = schema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Dados inválidos',
        errors: parseResult.error.errors,
      });
    }

    const requestInput: CreateGovernanceRequestInput = {
      requestType: parseResult.data.requestType,
      resourceType: parseResult.data.resourceType,
      requestedBy: req.user.id,
      requestedData: parseResult.data.requestedData,
    };
    if (parseResult.data.resourceId) requestInput.resourceId = parseResult.data.resourceId;
    if (parseResult.data.justification) requestInput.justification = parseResult.data.justification;

    const request = await GovernanceService.createGovernanceRequest(requestInput);

    return res.status(201).json({
      success: true,
      data: request,
    });
  } catch (error) {
    logger.error('Erro ao criar solicitação de governança:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno ao criar solicitação de governança',
    });
  }
});

// POST /api/governance/requests/:id/approve
router.post('/requests/:id/approve', requireRole(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user?.id) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado',
      });
    }

    const { id } = req.params;
    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID da solicitação é obrigatório',
      });
    }

    const request = await GovernanceService.approveGovernanceRequest(id, req.user.id);

    return res.json({
      success: true,
      data: request,
    });
  } catch (error: any) {
    logger.error('Erro ao aprovar solicitação de governança:', error);
    const message = error?.message ?? 'Erro interno ao aprovar solicitação de governança';
    return res.status(message.includes('não encontrada') || message.includes('já foi') ? 400 : 500).json({
      success: false,
      message,
    });
  }
});

// POST /api/governance/requests/:id/reject
router.post('/requests/:id/reject', requireRole(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user?.id) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado',
      });
    }

    const { id } = req.params;
    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'ID da solicitação é obrigatório',
      });
    }

    const schema = z.object({
      rejectionReason: z.string(),
    });

    const parseResult = schema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Dados inválidos',
        errors: parseResult.error.errors,
      });
    }

    const request = await GovernanceService.rejectGovernanceRequest(
      id,
      req.user.id,
      parseResult.data.rejectionReason
    );

    return res.json({
      success: true,
      data: request,
    });
  } catch (error: any) {
    logger.error('Erro ao rejeitar solicitação de governança:', error);
    const message = error?.message ?? 'Erro interno ao rejeitar solicitação de governança';
    return res.status(message.includes('não encontrada') ? 404 : 500).json({
      success: false,
      message,
    });
  }
});

export default router;

