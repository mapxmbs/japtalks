import { Response, NextFunction } from 'express';
import { prisma } from '../../lib/prisma';
import type { AuthRequest } from '../../middleware/auth';

/** Roles de plataforma com poderes elevados no JapStation (listar tudo, excluir projeto, etc.). */
const JAPSTATION_ELEVATED_ROLES = new Set(['admin', 'head']);

/**
 * Indica se o `User.role` da plataforma é admin ou head (case-insensitive).
 */
export function isJapStationElevatedRole(role: string | null | undefined): boolean {
  const r = (role ?? '').toLowerCase().trim();
  return JAPSTATION_ELEVATED_ROLES.has(r);
}

/**
 * Requer que o usuário esteja autenticado e tenha acesso ao módulo JapStation
 * (admin/head OU app_access com appName 'japstation' e hasAccess true).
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
  if (isJapStationElevatedRole(req.user.role)) {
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
 * Admin ou Head (plataforma OU JapStation japRole) — exclusão e ações destrutivas.
 * Aceita: User.role admin/head OU appAccess.japRole HEAD/DIRETORA com gerencia_plataforma.
 */
export async function requireJapStationElevated(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  if (!req.user?.id) {
    res.status(401).json({ success: false, message: 'Usuário não autenticado' });
    return;
  }
  if (isJapStationElevatedRole(req.user.role)) {
    next();
    return;
  }
  const access = await prisma.appAccess.findUnique({
    where: { userId_appName: { userId: req.user.id, appName: 'japstation' } },
  });
  const japRole = (access?.japRole ?? '').toUpperCase();
  if (japRole === 'HEAD' || japRole === 'DIRETORA') {
    next();
    return;
  }
  res.status(403).json({
    success: false,
    message: 'Apenas administradores ou heads podem executar esta ação',
  });
}

/** @deprecated Use `requireJapStationElevated` — mantido para compatibilidade. */
export const requireJapStationAdmin = requireJapStationElevated;
