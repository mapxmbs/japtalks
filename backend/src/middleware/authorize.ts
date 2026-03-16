import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth';
import { authorize, loadAuthorizationContext } from '../services/authorization';

export type ScopeResolver = (req: AuthRequest) => { departmentId?: string | null; resourceId?: string | null };

/**
 * Middleware que exige a permissão indicada (key).
 * Deve ser usado após authenticateToken.
 * Retorna 403 com permissionKey quando negado.
 */
export function requirePermission(permissionKey: string, scopeResolver?: ScopeResolver) {
  return async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Usuário não autenticado',
        code: 'UNAUTHORIZED',
      });
      return;
    }

    try {
      const scope = scopeResolver?.(req);
      const context = await loadAuthorizationContext(
        req.user.id,
        req.user.role,
        scope?.departmentId
      );
      if (scope?.resourceId) context.resourceId = scope.resourceId;

      const result = await authorize(permissionKey, context);

      if (!result.allowed) {
        res.status(403).json({
          success: false,
          message: 'Acesso negado. Permissão insuficiente.',
          code: 'FORBIDDEN',
          permissionKey: result.permissionKey,
        });
        return;
      }

      next();
    } catch (err) {
      res.status(500).json({
        success: false,
        message: 'Erro ao verificar permissão',
        code: 'AUTHZ_ERROR',
      });
    }
  };
}
