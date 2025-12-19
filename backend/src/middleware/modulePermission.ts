import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';
import { ModulePermissionService } from '../services/modulePermissionService';
import { AuthRequest } from './auth';

export interface ModulePermissionRequest extends AuthRequest {
  modulePermissions?: {
    canAccess: boolean;
    canCreateRequests: boolean;
    canViewAllCostCenters: boolean;
    canViewAllRequests: boolean;
    canApprove: boolean;
    canExecutePayments: boolean;
    departmentIds: string[];
  };
}

/**
 * Middleware para verificar se o usuário tem acesso ao módulo
 * Otimizado para fazer apenas 1 query ao banco em vez de 6-7
 */
export const requireModuleAccess = (moduleName: 'japfinance' | 'jappay') => {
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
      authReq.modulePermissions = {
        canAccess: isAdmin || (permission?.canAccess === true),
        // CORREÇÃO: Verificar isAdmin primeiro
        canCreateRequests: isAdmin || (permission?.canCreateRequests === true),
        canViewAllCostCenters: isAdmin || (permission?.canViewAllCostCenters === true),
        canViewAllRequests: (permission?.canViewAllRequests === true) || isAdmin || (permission?.canApprove === true) || (permission?.canExecutePayments === true),
        canApprove: isAdmin || (permission?.canApprove === true),
        canExecutePayments: isAdmin || (permission?.canExecutePayments === true),
        departmentIds: permission?.departmentIds || [],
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
  moduleName: 'japfinance' | 'jappay',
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
          // CORREÇÃO: Verificar isAdmin primeiro, depois verificar explicitamente se é true
          hasPermission = isAdmin || (permission?.canCreateRequests === true);
          logger.info('✅ DEBUG canCreateRequests check', {
            userId: authReq.user.id,
            moduleName,
            isAdmin,
            permissionCanCreateRequests: permission?.canCreateRequests,
            hasPermission,
            permissionExists: !!permission,
          });
          break;
        case 'canViewAllCostCenters':
          hasPermission = isAdmin || (permission?.canViewAllCostCenters === true);
          break;
        case 'canViewAllRequests':
          hasPermission = (permission?.canViewAllRequests === true) || isAdmin || (permission?.canApprove === true) || (permission?.canExecutePayments === true);
          break;
        case 'canApprove':
          hasPermission = isAdmin || (permission?.canApprove === true);
          break;
        case 'canExecutePayments':
          hasPermission = isAdmin || (permission?.canExecutePayments === true);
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
      authReq.modulePermissions = {
        canAccess,
        // CORREÇÃO: Verificar isAdmin primeiro
        canCreateRequests: isAdmin || (permission?.canCreateRequests === true),
        canViewAllCostCenters: isAdmin || (permission?.canViewAllCostCenters === true),
        canViewAllRequests: (permission?.canViewAllRequests === true) || isAdmin || (permission?.canApprove === true) || (permission?.canExecutePayments === true),
        canApprove: isAdmin || (permission?.canApprove === true),
        canExecutePayments: isAdmin || (permission?.canExecutePayments === true),
        departmentIds: permission?.departmentIds || [],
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

