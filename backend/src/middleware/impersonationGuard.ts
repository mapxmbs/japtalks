import { Request, Response, NextFunction } from 'express';

/**
 * Middleware que bloqueia operações de escrita durante impersonação.
 * Quando o JWT contém `isImpersonation: true`, apenas GET/HEAD/OPTIONS são permitidos.
 */
export const impersonationReadOnly = (req: Request, res: Response, next: NextFunction) => {
  const user = (req as any).user;
  if (!user?.isImpersonation) return next();

  const readMethods = ['GET', 'HEAD', 'OPTIONS'];
  if (readMethods.includes(req.method)) return next();

  return res.status(403).json({
    success: false,
    message: 'Modo visualização: alterações não são permitidas durante a impersonação.',
  });
};
