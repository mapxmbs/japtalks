import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';
import { ModulePermissionService, type SupportedModuleName } from '../services/modulePermissionService';
import { AuthRequest } from './auth';

export interface ModulePermissionRequest extends AuthRequest {
  modulePermissions?: {
    canAccess: boolean;
    canCreateRequests: boolean;
    canViewAllCostCenters: boolean;
    canViewAllRequests: boolean;
    canApprove: boolean;
    canExecutePayments: boolean;
    canAccessDashboard: boolean;
    canAccessCompliance: boolean;
    canAccessScheduling: boolean;
    canAccessAccountsPayable: boolean;
    canAccessAccountsPaid: boolean;
    canAccessCardExpenses: boolean;
    canAccessSubscriptions: boolean;
    departmentIds: string[];
    allowedSectors: string[]; // Setores permitidos para ver assinaturas
  };
}

/**
 * Middleware para verificar se o usuário tem acesso ao módulo
 * Otimizado para fazer apenas 1 query ao banco em vez de 6-7
 */
export const requireModuleAccess = (moduleName: SupportedModuleName) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const authReq = req as ModulePermissionRequest;
    try {
      if (!authReq.user?.id) {
        res.status(401).json({
          success: false,
          message: 'Usuário não autenticado',
        });
        return;
      }

      // Buscar todas as permissões de uma vez (com cache)
      const permission = await ModulePermissionService.getUserModulePermissions(authReq.user.id, moduleName);
      const isAdmin = authReq.user.role === 'admin';

      // Se não há permissões explícitas e não é admin, negar acesso
      if (!permission && !isAdmin) {
        logger.warn('Acesso negado ao módulo', {
          userId: authReq.user.id,
          moduleName,
          endpoint: req.path,
        });
        
        // DEBUG TEMPORÁRIO: Adicionar informações de debug em produção
        // TODO: Remover após resolver o problema de acesso restrito
        const debugInfo = process.env['NODE_ENV'] === 'production' ? {
          userId: authReq.user.id,
          moduleName,
          userRole: authReq.user.role,
          isAdmin,
          hasPermissionRecord: false,
          reason: 'No permission record found and user is not admin',
          endpoint: req.path,
          timestamp: new Date().toISOString(),
        } : undefined;
        
        res.status(403).json({
          success: false,
          message: `Acesso negado ao módulo ${moduleName}`,
          ...(debugInfo && { _debug: debugInfo }),
        });
        return;
      }

      // Verificar canAccess
      const canAccess = permission?.canAccess ?? isAdmin;
      if (!canAccess) {
        logger.warn('Acesso negado ao módulo', {
          userId: authReq.user.id,
          moduleName,
          endpoint: req.path,
        });
        
        // DEBUG TEMPORÁRIO: Adicionar informações de debug em produção
        // TODO: Remover após resolver o problema de acesso restrito
        const debugInfo = process.env['NODE_ENV'] === 'production' ? {
          userId: authReq.user.id,
          moduleName,
          userRole: authReq.user.role,
          isAdmin,
          hasPermissionRecord: !!permission,
          permissionCanAccess: permission?.canAccess,
          calculatedCanAccess: canAccess,
          reason: 'canAccess is false and user is not admin',
          endpoint: req.path,
          timestamp: new Date().toISOString(),
        } : undefined;
        
        res.status(403).json({
          success: false,
          message: `Acesso negado ao módulo ${moduleName}`,
          ...(debugInfo && { _debug: debugInfo }),
        });
        return;
      }

      // Calcular todas as permissões de uma vez (sem queries adicionais)
      // Inferir permissões funcionais a partir das rotas
      const canAccessCompliance = isAdmin || (permission?.canAccessCompliance === true);
      const canAccessScheduling = isAdmin || (permission?.canAccessScheduling === true);
      const canAccessAccountsPayable = isAdmin || (permission?.canAccessAccountsPayable === true);
      const canAccessAccountsPaid = isAdmin || (permission?.canAccessAccountsPaid === true);
      
      // canViewAllRequests: usar valor explícito do banco se disponível, senão inferir das rotas
      // Isso permite que usuários vejam solicitações de departamentos específicos mesmo sem acesso a rotas específicas
      const explicitCanViewAllRequests = permission?.canViewAllRequests;
      const inferredCanViewAllRequests = isAdmin || canAccessCompliance || canAccessScheduling || canAccessAccountsPayable || canAccessAccountsPaid;
      const canViewAllRequests = explicitCanViewAllRequests !== undefined 
        ? (isAdmin || explicitCanViewAllRequests) 
        : inferredCanViewAllRequests;
      
      authReq.modulePermissions = {
        canAccess: isAdmin || (permission?.canAccess === true),
        // Inferir permissões funcionais a partir das rotas
        canCreateRequests: isAdmin || (permission?.canAccess === true), // Se tem acesso ao módulo, pode criar
        canViewAllCostCenters: isAdmin || (permission?.canViewAllCostCenters === true),
        canViewAllRequests, // Usar a variável calculada acima (verifica permissão explícita do banco)
        canApprove: canAccessCompliance, // Se tem acesso à Compliance, pode aprovar
        canExecutePayments: canAccessScheduling || canAccessAccountsPayable || canAccessAccountsPaid, // Se tem acesso a qualquer uma dessas rotas, pode executar
        canAccessDashboard: isAdmin || (permission?.canAccessDashboard === true),
        canAccessCompliance,
        canAccessScheduling,
        canAccessAccountsPayable,
        canAccessAccountsPaid,
        canAccessCardExpenses: isAdmin || (permission?.canAccessCardExpenses === true),
        canAccessSubscriptions: isAdmin || (permission?.canAccessSubscriptions === true),
        departmentIds: permission?.departmentIds || [],
        allowedSectors: isAdmin ? [] : (permission?.allowedSectors || []), // Admin pode ver todos ([]), outros veem apenas os permitidos
      };

      next();
    } catch (error: any) {
      logger.error('Erro ao verificar permissões de módulo:', {
        error: error?.message,
        moduleName,
        userId: authReq.user?.id,
      });
      res.status(500).json({
        success: false,
        message: 'Erro ao verificar permissões',
      });
      return;
    }
  };
};

/**
 * Middleware para verificar permissão específica do módulo
 */
export const requireModulePermission = (
  moduleName: SupportedModuleName,
  permissionKey: 'canAccess' | 'canCreateRequests' | 'canViewAllCostCenters' | 'canViewAllRequests' | 'canApprove' | 'canExecutePayments'
) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const authReq = req as ModulePermissionRequest;
    try {
      if (!authReq.user?.id) {
        res.status(401).json({
          success: false,
          message: 'Usuário não autenticado',
        });
        return;
      }

      // Buscar todas as permissões de uma vez (com cache)
      const permission = await ModulePermissionService.getUserModulePermissions(authReq.user.id, moduleName);
      const isAdmin = authReq.user.role === 'admin';

      // LOG DETALHADO PARA DEBUG
      logger.info('🔍 DEBUG requireModulePermission', {
        userId: authReq.user.id,
        moduleName,
        permissionKey,
        isAdmin,
        permissionExists: !!permission,
        permissionData: permission ? {
          canAccess: permission.canAccess,
          canCreateRequests: permission.canCreateRequests,
          canViewAllCostCenters: permission.canViewAllCostCenters,
          canViewAllRequests: permission.canViewAllRequests,
          canApprove: permission.canApprove,
          canExecutePayments: permission.canExecutePayments,
        } : null,
      });

      // Verificar acesso ao módulo
      // CORREÇÃO: Se o usuário tem qualquer permissão específica, considerar que tem acesso
      const hasAnySpecificPermission = permission && (
        permission.canCreateRequests === true ||
        permission.canViewAllCostCenters === true ||
        permission.canViewAllRequests === true ||
        permission.canApprove === true ||
        permission.canExecutePayments === true
      );
      const canAccess = isAdmin || (permission?.canAccess === true) || hasAnySpecificPermission;
      
      if (!canAccess) {
        logger.warn('❌ Acesso negado ao módulo (bloqueando antes de verificar permissão específica)', {
          userId: authReq.user.id,
          moduleName,
          permissionKey,
          isAdmin,
          permissionCanAccess: permission?.canAccess,
          hasAnySpecificPermission,
          calculatedCanAccess: canAccess,
        });
        res.status(403).json({
          success: false,
          message: `Acesso negado ao módulo ${moduleName}`,
        });
        return;
      }

      // Verificar permissão específica (sem queries adicionais)
      let hasPermission = false;

      switch (permissionKey) {
        case 'canAccess':
          hasPermission = canAccess;
          break;
        case 'canCreateRequests':
          // Se tem acesso ao módulo, pode criar (rota /jappay/requests é sempre acessível)
          hasPermission = isAdmin || (permission?.canAccess === true);
          break;
        case 'canViewAllCostCenters':
          hasPermission = isAdmin || (permission?.canViewAllCostCenters === true);
          break;
        case 'canViewAllRequests':
          // Usar valor explícito do banco se disponível, senão inferir das rotas
          if (permission?.canViewAllRequests !== undefined) {
            hasPermission = isAdmin || (permission.canViewAllRequests === true);
          } else {
            // Inferir: se tem acesso a Compliance, Scheduling, Accounts Payable ou Accounts Paid, pode ver todas
            hasPermission = isAdmin ||
              (permission?.canAccessCompliance === true) ||
              (permission?.canAccessScheduling === true) ||
              (permission?.canAccessAccountsPayable === true) ||
              (permission?.canAccessAccountsPaid === true) ||
              false;
          }
          break;
        case 'canApprove':
          // Se tem acesso à Compliance, pode aprovar
          hasPermission = isAdmin || (permission?.canAccessCompliance === true);
          break;
        case 'canExecutePayments':
          // Se tem acesso a Scheduling, Accounts Payable ou Accounts Paid, pode executar
          hasPermission = isAdmin ||
            (permission?.canAccessScheduling === true) ||
            (permission?.canAccessAccountsPayable === true) ||
            (permission?.canAccessAccountsPaid === true) ||
            false;
          break;
      }

      if (!hasPermission) {
        logger.warn('❌ Permissão negada', {
          userId: authReq.user.id,
          moduleName,
          permission: permissionKey,
          endpoint: req.path,
          isAdmin,
          permissionExists: !!permission,
          permissionData: permission,
          calculatedHasPermission: hasPermission,
        });
        res.status(403).json({
          success: false,
          message: `Permissão ${permissionKey} negada para o módulo ${moduleName}`,
        });
        return;
      }

      // Calcular todas as permissões de uma vez (sem queries adicionais)
      // Inferir permissões funcionais a partir das rotas
      const canAccessCompliance = isAdmin || (permission?.canAccessCompliance === true);
      const canAccessScheduling = isAdmin || (permission?.canAccessScheduling === true);
      const canAccessAccountsPayable = isAdmin || (permission?.canAccessAccountsPayable === true);
      const canAccessAccountsPaid = isAdmin || (permission?.canAccessAccountsPaid === true);
      
      // canViewAllRequests: usar valor explícito do banco se disponível, senão inferir das rotas
      const explicitCanViewAllRequests = permission?.canViewAllRequests;
      const inferredCanViewAllRequests = isAdmin || canAccessCompliance || canAccessScheduling || canAccessAccountsPayable || canAccessAccountsPaid;
      const canViewAllRequests = explicitCanViewAllRequests !== undefined 
        ? (isAdmin || explicitCanViewAllRequests) 
        : inferredCanViewAllRequests;
      
      authReq.modulePermissions = {
        canAccess,
        // Inferir permissões funcionais a partir das rotas
        canCreateRequests: isAdmin || (permission?.canAccess === true), // Se tem acesso ao módulo, pode criar
        canViewAllCostCenters: isAdmin || (permission?.canViewAllCostCenters === true),
        canViewAllRequests,
        canApprove: canAccessCompliance, // Se tem acesso à Compliance, pode aprovar
        canExecutePayments: canAccessScheduling || canAccessAccountsPayable || canAccessAccountsPaid, // Se tem acesso a qualquer uma dessas rotas, pode executar
        canAccessDashboard: isAdmin || (permission?.canAccessDashboard === true),
        canAccessCompliance,
        canAccessScheduling,
        canAccessAccountsPayable,
        canAccessAccountsPaid,
        canAccessCardExpenses: isAdmin || (permission?.canAccessCardExpenses === true),
        canAccessSubscriptions: isAdmin || (permission?.canAccessSubscriptions === true),
        departmentIds: permission?.departmentIds || [],
        allowedSectors: isAdmin ? [] : (permission?.allowedSectors || []), // Admin pode ver todos ([]), outros veem apenas os permitidos
      };

      next();
    } catch (error: any) {
      logger.error('Erro ao verificar permissão de módulo:', {
        error: error?.message,
        moduleName,
        permission: permissionKey,
        userId: authReq.user?.id,
      });
      res.status(500).json({
        success: false,
        message: 'Erro ao verificar permissão',
      });
      return;
    }
  };
};

/**
 * Middleware para verificar permissão específica de rota do JAPPAY
 */
export const requireRoutePermission = (
  moduleName: 'japfinance' | 'jappay',
  routePermission: 'canAccessDashboard' | 'canAccessCompliance' | 'canAccessScheduling' | 
                   'canAccessAccountsPayable' | 'canAccessAccountsPaid' | 'canAccessCardExpenses' | 'canAccessSubscriptions'
) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const authReq = req as ModulePermissionRequest;
    try {
      if (!authReq.user?.id) {
        res.status(401).json({
          success: false,
          message: 'Usuário não autenticado',
        });
        return;
      }

      // Buscar permissões (com cache)
      const permission = await ModulePermissionService.getUserModulePermissions(authReq.user.id, moduleName);
      const isAdmin = authReq.user.role === 'admin';

      // Verificar permissão específica da rota
      let hasPermission = false;
      
      if (isAdmin) {
        hasPermission = true;
      } else {
        switch (routePermission) {
          case 'canAccessDashboard':
            hasPermission = permission?.canAccessDashboard || false;
            break;
          case 'canAccessCompliance':
            hasPermission = permission?.canAccessCompliance || false;
            break;
          case 'canAccessScheduling':
            hasPermission = permission?.canAccessScheduling || false;
            break;
          case 'canAccessAccountsPayable':
            hasPermission = permission?.canAccessAccountsPayable || false;
            break;
          case 'canAccessAccountsPaid':
            hasPermission = permission?.canAccessAccountsPaid || false;
            break;
          case 'canAccessCardExpenses':
            hasPermission = permission?.canAccessCardExpenses || false;
            break;
          case 'canAccessSubscriptions':
            hasPermission = permission?.canAccessSubscriptions || false;
            break;
        }
      }

      if (!hasPermission) {
        logger.warn('❌ Acesso negado à rota', {
          userId: authReq.user.id,
          moduleName,
          routePermission,
          endpoint: req.path,
          isAdmin,
        });
        res.status(403).json({
          success: false,
          message: `Acesso negado à rota: ${routePermission}`,
        });
        return;
      }

      // Adicionar permissões ao request para uso posterior
      authReq.modulePermissions = {
        canAccess: isAdmin || (permission?.canAccess === true),
        canCreateRequests: isAdmin || (permission?.canCreateRequests === true),
        canViewAllCostCenters: isAdmin || (permission?.canViewAllCostCenters === true),
        canViewAllRequests: (permission?.canViewAllRequests === true) || isAdmin || (permission?.canApprove === true) || (permission?.canExecutePayments === true),
        canApprove: isAdmin || (permission?.canApprove === true),
        canExecutePayments: isAdmin || (permission?.canExecutePayments === true),
        canAccessDashboard: isAdmin || (permission?.canAccessDashboard === true),
        canAccessCompliance: isAdmin || (permission?.canAccessCompliance === true),
        canAccessScheduling: isAdmin || (permission?.canAccessScheduling === true),
        canAccessAccountsPayable: isAdmin || (permission?.canAccessAccountsPayable === true),
        canAccessAccountsPaid: isAdmin || (permission?.canAccessAccountsPaid === true),
        canAccessCardExpenses: isAdmin || (permission?.canAccessCardExpenses === true),
        canAccessSubscriptions: isAdmin || (permission?.canAccessSubscriptions === true),
        departmentIds: permission?.departmentIds || [],
        allowedSectors: isAdmin ? [] : (permission?.allowedSectors || []), // Admin pode ver todos ([]), outros veem apenas os permitidos
      };

      next();
    } catch (error: any) {
      logger.error('Erro ao verificar permissão de rota:', {
        error: error?.message,
        moduleName,
        routePermission,
        userId: authReq.user?.id,
      });
      res.status(500).json({
        success: false,
        message: 'Erro ao verificar permissão de rota',
      });
      return;
    }
  };
};

/**
 * Middleware para verificar acesso ao módulo JAPReceive.
 * Libera com acesso principal (canAccessJapReceive/canAccessJapReceiveAdmin)
 * ou com qualquer permissão de rota do JAPReceive.
 */
export const requireJapReceiveAccess = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const authReq = req as ModulePermissionRequest;
  try {
    if (!authReq.user?.id) {
      res.status(401).json({ success: false, message: 'Usuário não autenticado' });
      return;
    }
    const isAdmin = authReq.user.role === 'admin';
    const permission = await ModulePermissionService.getUserModulePermissions(authReq.user.id, 'japreceive');
    const hasAnyJapReceiveRouteAccess =
      (permission?.canAccessJapReceiveDashboard === true) ||
      (permission?.canAccessJapReceiveTitulos === true) ||
      (permission?.canAccessJapReceiveRecebiveis === true) ||
      (permission?.canAccessJapReceiveConciliacao === true) ||
      (permission?.canAccessJapReceiveBaixas === true) ||
      (permission?.canAccessJapReceiveSerasa === true) ||
      (permission?.canAccessJapReceiveJuridico === true) ||
      (permission?.canAccessJapReceiveAuditoria === true);
    const canAccessJapReceive =
      isAdmin ||
      (permission?.canAccessJapReceive === true) ||
      (permission?.canAccessJapReceiveAdmin === true) ||
      hasAnyJapReceiveRouteAccess;
    if (!canAccessJapReceive) {
      logger.warn('Acesso negado ao JAPReceive', { userId: authReq.user.id, endpoint: req.path });
      res.status(403).json({ success: false, message: 'Acesso negado ao módulo JAPReceive' });
      return;
    }
    next();
  } catch (error: any) {
    logger.error('Erro ao verificar acesso JAPReceive', { error: error?.message, userId: authReq.user?.id });
    res.status(500).json({ success: false, message: 'Erro ao verificar permissões' });
  }
};

