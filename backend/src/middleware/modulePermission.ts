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
        canAccess: permission?.canAccess ?? isAdmin,
        canCreateRequests: permission?.canCreateRequests ?? isAdmin,
        canViewAllCostCenters: permission?.canViewAllCostCenters ?? isAdmin,
        canViewAllRequests: permission?.canViewAllRequests ?? (isAdmin || permission?.canApprove || permission?.canExecutePayments),
        canApprove: permission?.canApprove ?? isAdmin,
        canExecutePayments: permission?.canExecutePayments ?? isAdmin,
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

      // Verificar acesso ao módulo
      const canAccess = permission?.canAccess ?? isAdmin;
      if (!canAccess) {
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
          hasPermission = permission?.canCreateRequests ?? isAdmin;
          break;
        case 'canViewAllCostCenters':
          hasPermission = permission?.canViewAllCostCenters ?? isAdmin;
          break;
        case 'canViewAllRequests':
          hasPermission = permission?.canViewAllRequests ?? (isAdmin || permission?.canApprove || permission?.canExecutePayments);
          break;
        case 'canApprove':
          hasPermission = permission?.canApprove ?? isAdmin;
          break;
        case 'canExecutePayments':
          hasPermission = permission?.canExecutePayments ?? isAdmin;
          break;
      }

      if (!hasPermission) {
        logger.warn('Permissão negada', {
          userId: authReq.user.id,
          moduleName,
          permission: permissionKey,
          endpoint: req.path,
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
        canCreateRequests: permission?.canCreateRequests ?? isAdmin,
        canViewAllCostCenters: permission?.canViewAllCostCenters ?? isAdmin,
        canViewAllRequests: permission?.canViewAllRequests ?? (isAdmin || permission?.canApprove || permission?.canExecutePayments),
        canApprove: permission?.canApprove ?? isAdmin,
        canExecutePayments: permission?.canExecutePayments ?? isAdmin,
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

