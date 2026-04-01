import { Router, Request, Response } from 'express';
import { authenticateToken, requireRole } from '../middleware/auth';
import { logger } from '../utils/logger';
import { ModulePermissionService } from '../services/modulePermissionService';
import { z } from 'zod';

interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: string;
  };
}

const router = Router();

// GET /api/module-permissions - Listar todas as permissões (Admin do Sistema pode usar para editar/dar permissões)
router.get('/', authenticateToken, requireRole(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const moduleName = req.query['moduleName'] as 'japfinance' | 'jappay' | 'japreceive' | 'japdaily' | undefined;

    const permissions = await ModulePermissionService.listModulePermissions(moduleName);

    return res.json({
      success: true,
      data: permissions,
    });
  } catch (error) {
    logger.error('Erro ao listar permissões de módulo:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno ao listar permissões',
    });
  }
});

// GET /api/module-permissions/user/:userId - Obter permissões de um usuário
// Query opcional: moduleName (japfinance | jappay | japreceive). Se omitido, retorna permissões de todos os módulos financeiros.
router.get('/user/:userId', authenticateToken, requireRole(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { userId } = req.params;
    const moduleName = req.query['moduleName'] as 'japfinance' | 'jappay' | 'japreceive' | 'japdaily' | undefined;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'ID do usuário é obrigatório',
      });
    }

    if (moduleName) {
      // Módulo específico
      const permission = await ModulePermissionService.getUserModulePermissions(userId, moduleName);
      logger.info('📤 DEBUG: Retornando permissão para frontend', {
        userId,
        moduleName,
        permission,
        canViewAllRequests: permission?.canViewAllRequests,
      });
      return res.json({
        success: true,
        data: permission || null,
      });
    }

    // Sem moduleName: retornar permissões de todos os módulos financeiros em uma chamada
    const permissions = await ModulePermissionService.getUsersModulePermissions(userId);
    return res.json({
      success: true,
      data: {
        japfinance: permissions.japfinance || null,
        jappay: permissions.jappay || null,
        japreceive: permissions.japreceive || null,
        japdaily: permissions.japdaily || null,
      },
    });
  } catch (error) {
    logger.error('Erro ao buscar permissão de módulo:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno ao buscar permissão',
    });
  }
});

// POST /api/module-permissions - Criar ou atualizar permissão (Admin do Sistema)
router.post('/', authenticateToken, requireRole(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const schema = z.object({
      userId: z.string().uuid('ID do usuário inválido'),
      moduleName: z.enum(['japfinance', 'jappay', 'japreceive', 'japdaily'], {
        errorMap: () => ({ message: 'Nome do módulo deve ser "japfinance", "jappay", "japreceive" ou "japdaily"' }),
      }),
      canAccess: z.boolean().optional(),
      canCreateRequests: z.boolean().optional(),
      canViewAllCostCenters: z.boolean().optional(),
      canViewAllRequests: z.boolean().optional(),
      canApprove: z.boolean().optional(),
      canExecutePayments: z.boolean().optional(),
      canAccessDashboard: z.boolean().optional(),
      canAccessCompliance: z.boolean().optional(),
      canAccessScheduling: z.boolean().optional(),
      canAccessAccountsPayable: z.boolean().optional(),
      canAccessAccountsPaid: z.boolean().optional(),
      canAccessCardExpenses: z.boolean().optional(),
      canAccessSubscriptions: z.boolean().optional(),
      canViewAllSubscriptions: z.boolean().optional(),
      departmentIds: z.array(z.string().uuid()).optional(),

      // Campos JAPReceive
      canAccessJapReceive: z.boolean().optional(),
      canAccessJapReceiveAdmin: z.boolean().optional(),
      canAccessJapReceiveDashboard: z.boolean().optional(),
      canAccessJapReceiveTitulos: z.boolean().optional(),
      canAccessJapReceiveRecebiveis: z.boolean().optional(),
      canAccessJapReceiveConciliacao: z.boolean().optional(),
      canAccessJapReceiveBaixas: z.boolean().optional(),
      canAccessJapReceiveSerasa: z.boolean().optional(),
      canAccessJapReceiveJuridico: z.boolean().optional(),
      canAccessJapReceiveAuditoria: z.boolean().optional(),

      canAccessJapDailyExecutive: z.boolean().optional(),
      canAccessJapDailyTeam: z.boolean().optional(),
      canAccessJapDailyMeetings: z.boolean().optional(),
      canAccessJapDailyBoard: z.boolean().optional(),

      // Campos de escopo assinaturas / tabelas
      allowedSectors: z.array(z.string()).optional(),
      allowedDepartmentIds: z.array(z.string().uuid()).optional(),
    });

    const parseResult = schema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Dados inválidos',
        errors: parseResult.error.errors,
      });
    }

    logger.info('💾 DEBUG: Salvando permissão de módulo', {
      userId: parseResult.data.userId,
      moduleName: parseResult.data.moduleName,
      canViewAllRequests: parseResult.data.canViewAllRequests,
      body: req.body,
    });

    const { permission, warning } = await ModulePermissionService.upsertModulePermission({
      userId: parseResult.data.userId,
      moduleName: parseResult.data.moduleName,
      canAccess: parseResult.data.canAccess ?? false,
      canCreateRequests: parseResult.data.canCreateRequests ?? false,
      canViewAllCostCenters: parseResult.data.canViewAllCostCenters ?? false,
      canViewAllRequests: parseResult.data.canViewAllRequests ?? false,
      canApprove: parseResult.data.canApprove ?? false,
      canExecutePayments: parseResult.data.canExecutePayments ?? false,
      canAccessDashboard: parseResult.data.canAccessDashboard ?? false,
      canAccessCompliance: parseResult.data.canAccessCompliance ?? false,
      canAccessScheduling: parseResult.data.canAccessScheduling ?? false,
      canAccessAccountsPayable: parseResult.data.canAccessAccountsPayable ?? false,
      canAccessAccountsPaid: parseResult.data.canAccessAccountsPaid ?? false,
      canAccessCardExpenses: parseResult.data.canAccessCardExpenses ?? false,
      canAccessSubscriptions: parseResult.data.canAccessSubscriptions ?? false,
      canViewAllSubscriptions: parseResult.data.canViewAllSubscriptions ?? false,
      departmentIds: parseResult.data.departmentIds ?? [],

      // JAPReceive
      canAccessJapReceive: parseResult.data.canAccessJapReceive ?? false,
      canAccessJapReceiveAdmin: parseResult.data.canAccessJapReceiveAdmin ?? false,
      canAccessJapReceiveDashboard: parseResult.data.canAccessJapReceiveDashboard ?? false,
      canAccessJapReceiveTitulos: parseResult.data.canAccessJapReceiveTitulos ?? false,
      canAccessJapReceiveRecebiveis: parseResult.data.canAccessJapReceiveRecebiveis ?? false,
      canAccessJapReceiveConciliacao: parseResult.data.canAccessJapReceiveConciliacao ?? false,
      canAccessJapReceiveBaixas: parseResult.data.canAccessJapReceiveBaixas ?? false,
      canAccessJapReceiveSerasa: parseResult.data.canAccessJapReceiveSerasa ?? false,
      canAccessJapReceiveJuridico: parseResult.data.canAccessJapReceiveJuridico ?? false,
      canAccessJapReceiveAuditoria: parseResult.data.canAccessJapReceiveAuditoria ?? false,

      canAccessJapDailyExecutive: parseResult.data.canAccessJapDailyExecutive ?? false,
      canAccessJapDailyTeam: parseResult.data.canAccessJapDailyTeam ?? false,
      canAccessJapDailyMeetings: parseResult.data.canAccessJapDailyMeetings ?? false,
      canAccessJapDailyBoard: parseResult.data.canAccessJapDailyBoard ?? false,

      // Escopo de assinaturas / tabelas
      allowedSectors: parseResult.data.allowedSectors ?? [],
      allowedDepartmentIds: parseResult.data.allowedDepartmentIds ?? [],
    });

    return res.json({
      success: true,
      message: 'Permissão atualizada com sucesso',
      data: permission,
      ...(warning && { warning }),
    });
  } catch (error: any) {
    logger.error('Erro ao criar/atualizar permissão de módulo:', error);
    const code = error?.code as string | undefined;
    const meta = error?.meta as { column?: string } | undefined;
    let message = error?.message ?? 'Erro interno ao salvar permissão';
    if (code === 'MIGRATION_REQUIRED') {
      return res.status(503).json({ success: false, message });
    }
    if (code === 'P2022' && (meta?.column === 'can_access_jap_receive_admin' || String(error?.message || '').includes('can_access_jap_receive_admin'))) {
      message = 'A coluna can_access_jap_receive_admin não existe no banco. Execute no SQL (ex.: Supabase): ALTER TABLE module_permissions ADD COLUMN IF NOT EXISTS can_access_jap_receive_admin BOOLEAN NOT NULL DEFAULT false;';
    }
    return res.status(500).json({
      success: false,
      message,
    });
  }
});

// DELETE /api/module-permissions/user/:userId/module/:moduleName - Deletar permissão
router.delete('/user/:userId/module/:moduleName', authenticateToken, requireRole(['admin']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { userId, moduleName } = req.params;

    if (!userId || !moduleName) {
      return res.status(400).json({
        success: false,
        message: 'ID do usuário e nome do módulo são obrigatórios',
      });
    }

    if (moduleName !== 'japfinance' && moduleName !== 'jappay' && moduleName !== 'japreceive' && moduleName !== 'japdaily') {
      return res.status(400).json({
        success: false,
        message: 'Nome do módulo inválido',
      });
    }

    const { deleted } = await ModulePermissionService.deleteModulePermission(userId, moduleName as 'japfinance' | 'jappay' | 'japreceive' | 'japdaily');

    return res.json({
      success: true,
      message: deleted ? 'Permissão deletada com sucesso' : 'Permissão já estava ausente',
      data: { deleted },
    });
  } catch (error: any) {
    logger.error('Erro ao deletar permissão de módulo:', error);
    return res.status(500).json({
      success: false,
      message: error?.message ?? 'Erro interno ao deletar permissão',
    });
  }
});

// GET /api/module-permissions/check/:moduleName - Verificar permissões do usuário atual
// OTIMIZADO: Faz apenas 1-2 queries em vez de 7 sequenciais
router.get('/check/:moduleName', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { moduleName } = req.params;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado',
      });
    }

    if (moduleName !== 'japfinance' && moduleName !== 'jappay' && moduleName !== 'japreceive' && moduleName !== 'japdaily') {
      return res.status(400).json({
        success: false,
        message: 'Nome do módulo inválido',
      });
    }

    logger.info('🔍 DEBUG: Verificando permissões de módulo', { 
      userId, 
      moduleName,
      userRole: req.user?.role,
      userEmail: req.user?.email 
    });
    
    // OTIMIZAÇÃO: Buscar permissão primeiro, depois departmentIds com os dados já em cache
    const isAdmin = req.user?.role === 'admin';
    logger.info('👤 DEBUG: Verificando role do usuário', { 
      isAdmin, 
      role: req.user?.role,
      userId 
    });
    
    const permission = await ModulePermissionService.getUserModulePermissions(userId, moduleName as 'japfinance' | 'jappay' | 'japreceive' | 'japdaily');
    logger.info('📋 DEBUG: Permissão do banco de dados', { 
      permission,
      hasPermission: !!permission 
    });
    
    // Passar permission e role para evitar queries duplicadas
    const departmentIds = await ModulePermissionService.getUserDepartmentIds(
      userId, 
      moduleName as 'japfinance' | 'jappay' | 'japreceive' | 'japdaily',
      permission,
      req.user?.role
    );

    // Calcular todas as permissões de uma vez (sem queries adicionais)
    // Para admin, sempre conceder todas as permissões
    const canAccessJapReceive = isAdmin || (permission && 'canAccessJapReceive' in permission ? (permission as { canAccessJapReceive?: boolean }).canAccessJapReceive : false) || false;
    const canAccessJapReceiveAdmin = isAdmin || (permission && 'canAccessJapReceiveAdmin' in permission ? (permission as { canAccessJapReceiveAdmin?: boolean }).canAccessJapReceiveAdmin : false) || false;
    const perm = permission as Record<string, boolean | undefined> | null;
    const canAccessJapReceiveDashboard = isAdmin || perm?.['canAccessJapReceiveDashboard'] || false;
    const canAccessJapReceiveTitulos = isAdmin || perm?.['canAccessJapReceiveTitulos'] || false;
    const canAccessJapReceiveRecebiveis = isAdmin || perm?.['canAccessJapReceiveRecebiveis'] || false;
    const canAccessJapReceiveConciliacao = isAdmin || perm?.['canAccessJapReceiveConciliacao'] || false;
    const canAccessJapReceiveBaixas = isAdmin || perm?.['canAccessJapReceiveBaixas'] || false;
    const canAccessJapReceiveSerasa = isAdmin || perm?.['canAccessJapReceiveSerasa'] || false;
    const canAccessJapReceiveJuridico = isAdmin || perm?.['canAccessJapReceiveJuridico'] || false;
    const canAccessJapReceiveAuditoria = isAdmin || perm?.['canAccessJapReceiveAuditoria'] || false;
    const hasAnyJapReceiveRouteAccess =
      canAccessJapReceiveDashboard ||
      canAccessJapReceiveTitulos ||
      canAccessJapReceiveRecebiveis ||
      canAccessJapReceiveConciliacao ||
      canAccessJapReceiveBaixas ||
      canAccessJapReceiveSerasa ||
      canAccessJapReceiveJuridico ||
      canAccessJapReceiveAuditoria;
    const canAccessJapDailyExecutive = isAdmin || perm?.['canAccessJapDailyExecutive'] || false;
    const canAccessJapDailyTeam = isAdmin || perm?.['canAccessJapDailyTeam'] || false;
    const canAccessJapDailyMeetings = isAdmin || perm?.['canAccessJapDailyMeetings'] || false;
    const canAccessJapDailyBoard = isAdmin || perm?.['canAccessJapDailyBoard'] || false;
    const hasAnyJapDailyFlag =
      canAccessJapDailyExecutive || canAccessJapDailyTeam || canAccessJapDailyMeetings || canAccessJapDailyBoard;
    const canAccess =
      moduleName === 'japreceive'
        ? isAdmin || permission?.canAccess || canAccessJapReceive || canAccessJapReceiveAdmin || hasAnyJapReceiveRouteAccess
        : moduleName === 'japdaily'
          ? isAdmin || permission?.canAccess === true || hasAnyJapDailyFlag
          : isAdmin || permission?.canAccess || false;

    // Permissões por rota
    const canAccessDashboard = isAdmin || permission?.canAccessDashboard || false;
    const canAccessCompliance = isAdmin || permission?.canAccessCompliance || false;
    const canAccessScheduling = isAdmin || permission?.canAccessScheduling || false;
    const canAccessAccountsPayable = isAdmin || permission?.canAccessAccountsPayable || false;
    const canAccessAccountsPaid = isAdmin || permission?.canAccessAccountsPaid || false;
    const canAccessCardExpenses = isAdmin || permission?.canAccessCardExpenses || false;
    // "Pode ver todas as assinaturas" implica em ter acesso ao módulo de assinaturas (para ver a lista)
    const canAccessSubscriptions = isAdmin || permission?.canAccessSubscriptions || (permission as { canViewAllSubscriptions?: boolean })?.canViewAllSubscriptions || false;
    
    // Inferir permissões funcionais a partir das rotas
    const canCreateRequests = canAccess; // Se tem acesso ao módulo, pode criar
    const canViewAllCostCenters = isAdmin || permission?.canViewAllCostCenters || false;
    
    // canViewAllRequests: usar valor explícito do banco se disponível, senão inferir das rotas
    const explicitCanViewAllRequests = permission?.canViewAllRequests;
    const inferredCanViewAllRequests = isAdmin || canAccessCompliance || canAccessScheduling || canAccessAccountsPayable || canAccessAccountsPaid;
    const canViewAllRequests = explicitCanViewAllRequests !== undefined 
      ? (isAdmin || explicitCanViewAllRequests) 
      : inferredCanViewAllRequests;
    
    const canApprove = canAccessCompliance; // Se tem acesso à Compliance, pode aprovar
    const canExecutePayments = canAccessScheduling || canAccessAccountsPayable || canAccessAccountsPaid; // Se tem acesso a qualquer uma dessas rotas, pode executar

    logger.info('✅ DEBUG: Permissões calculadas', {
      canAccess,
      canCreateRequests,
      canViewAllCostCenters,
      canViewAllRequests,
      canApprove,
      canExecutePayments,
      canAccessDashboard,
      canAccessCompliance,
      canAccessScheduling,
      canAccessAccountsPayable,
      canAccessAccountsPaid,
      canAccessCardExpenses,
      canAccessSubscriptions,
      isAdmin,
      permissionFromDB: {
        canAccess: permission?.canAccess,
        canCreateRequests: permission?.canCreateRequests,
      }
    });

    // Obter setores permitidos para relatórios/assinaturas
    const allowedSectors = await ModulePermissionService.getAllowedSectors(
      userId,
      moduleName as 'japfinance' | 'jappay' | 'japreceive' | 'japdaily',
      permission,
      req.user?.role
    );
    const responseData = {
      canAccess,
      canAccessJapReceive: moduleName === 'japreceive' ? canAccessJapReceive : undefined,
      canAccessJapReceiveAdmin: moduleName === 'japreceive' ? canAccessJapReceiveAdmin : undefined,
      canAccessJapReceiveDashboard: moduleName === 'japreceive' ? canAccessJapReceiveDashboard : undefined,
      canAccessJapReceiveTitulos: moduleName === 'japreceive' ? canAccessJapReceiveTitulos : undefined,
      canAccessJapReceiveRecebiveis: moduleName === 'japreceive' ? canAccessJapReceiveRecebiveis : undefined,
      canAccessJapReceiveConciliacao: moduleName === 'japreceive' ? canAccessJapReceiveConciliacao : undefined,
      canAccessJapReceiveBaixas: moduleName === 'japreceive' ? canAccessJapReceiveBaixas : undefined,
      canAccessJapReceiveSerasa: moduleName === 'japreceive' ? canAccessJapReceiveSerasa : undefined,
      canAccessJapReceiveJuridico: moduleName === 'japreceive' ? canAccessJapReceiveJuridico : undefined,
      canAccessJapReceiveAuditoria: moduleName === 'japreceive' ? canAccessJapReceiveAuditoria : undefined,
      canAccessJapDailyExecutive: moduleName === 'japdaily' ? canAccessJapDailyExecutive : undefined,
      canAccessJapDailyTeam: moduleName === 'japdaily' ? canAccessJapDailyTeam : undefined,
      canAccessJapDailyMeetings: moduleName === 'japdaily' ? canAccessJapDailyMeetings : undefined,
      canAccessJapDailyBoard: moduleName === 'japdaily' ? canAccessJapDailyBoard : undefined,
      canCreateRequests,
      canViewAllCostCenters,
      canViewAllRequests,
      canApprove,
      canExecutePayments,
      canAccessDashboard,
      canAccessCompliance,
      canAccessScheduling,
      canAccessAccountsPayable,
      canAccessAccountsPaid,
      canAccessCardExpenses,
      canAccessSubscriptions,
      departmentIds,
      userRole: req.user?.role ?? 'user',
      allowedSectors,
    };

    logger.info('Permissões retornadas', { userId, moduleName, ...responseData });

    // DEBUG TEMPORÁRIO: Adicionar informações de debug apenas em produção
    // TODO: Remover após resolver o problema de acesso restrito
    const debugInfo = process.env['NODE_ENV'] === 'production' ? {
      userId,
      moduleName,
      userRole: req.user?.role,
      isAdmin,
      hasPermissionRecord: !!permission,
      permissionFromDB: permission ? {
        canAccess: permission.canAccess,
        canCreateRequests: permission.canCreateRequests,
        canViewAllCostCenters: permission.canViewAllCostCenters,
        canViewAllRequests: permission.canViewAllRequests,
        canApprove: permission.canApprove,
        canExecutePayments: permission.canExecutePayments,
        canAccessDashboard: permission.canAccessDashboard,
        canAccessCompliance: permission.canAccessCompliance,
        canAccessScheduling: permission.canAccessScheduling,
        canAccessAccountsPayable: permission.canAccessAccountsPayable,
        canAccessAccountsPaid: permission.canAccessAccountsPaid,
        canAccessCardExpenses: permission.canAccessCardExpenses,
        canAccessSubscriptions: permission.canAccessSubscriptions,
      } : null,
      calculatedCanAccess: canAccess,
      timestamp: new Date().toISOString(),
    } : undefined;

    return res.json({
      success: true,
      data: responseData,
      // DEBUG: Informações temporárias para debug em produção
      ...(debugInfo && { _debug: debugInfo }),
    });
  } catch (error: any) {
    logger.error('Erro ao verificar permissões:', error);
    logger.error('Stack trace:', error?.stack);
    logger.error('Error details:', {
      message: error?.message,
      name: error?.name,
      code: error?.code,
    });
    
    // DEBUG TEMPORÁRIO: Adicionar informações de erro em produção
    // TODO: Remover após resolver o problema de acesso restrito
    const debugError = process.env['NODE_ENV'] === 'production' ? {
      userId: req.user?.id,
      moduleName: req.params['moduleName'],
      errorMessage: error?.message,
      errorName: error?.name,
      errorCode: error?.code,
      timestamp: new Date().toISOString(),
    } : undefined;
    
    return res.status(500).json({
      success: false,
      message: 'Erro interno ao verificar permissões',
      error: process.env['NODE_ENV'] === 'development' ? error?.message : undefined,
      // DEBUG: Informações temporárias de erro para debug em produção
      ...(debugError && { _debug: debugError }),
    });
  }
});

export default router;

