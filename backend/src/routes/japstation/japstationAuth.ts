import { Response, NextFunction } from 'express';
import { prisma } from '../../lib/prisma';
import type { AuthRequest } from '../../middleware/auth';

/**
 * Requer que o usuário esteja autenticado e tenha acesso ao módulo JapStation
 * (admin OU app_access com appName 'japstation' e hasAccess true).
 */
export async function requireJapStationAccess(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (!req.user?.id) {
    res.status(401).json({ success: false, message: 'Usuário não autenticado' });
    return;
  }
  if (req.user.role === 'admin') {
    next();
    return;
  }
  const access = await prisma.appAccess.findUnique({
    where: {
      userId_appName: { userId: req.user.id, appName: 'japstation' },
    },
  });
  if (access?.hasAccess) {
    next();
    return;
  }
  res.status(403).json({
    success: false,
    message: 'Acesso negado ao módulo JapStation',
  });
}

/**
 * Apenas admin (para DELETE projeto, etc.).
 */
export function requireJapStationAdmin(req: AuthRequest, res: Response, next: NextFunction): void {
  if (!req.user?.id) {
    res.status(401).json({ success: false, message: 'Usuário não autenticado' });
    return;
  }
  if (req.user.role !== 'admin') {
    res.status(403).json({ success: false, message: 'Apenas administradores podem executar esta ação' });
    return;
  }
  next();
}
