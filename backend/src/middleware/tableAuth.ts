/**
 * Middleware de autorização para Tabela V2
 * Resolve o role efetivo do usuário (admin global → ACL → share token)
 * e bloqueia acesso insuficiente.
 */

import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { prisma } from '../lib/prisma';
import { logger } from '../utils/logger';

const db = prisma as any;
import { AuthRequest } from './auth';

// ============================================================================
// Types
// ============================================================================

export type TableRole = 'viewer' | 'editor' | 'admin';

const ROLE_LEVEL: Record<TableRole, number> = {
  viewer: 1,
  editor: 2,
  admin: 3,
};

export interface TableAuthRequest extends AuthRequest {
  tableRole?: TableRole;
  tableFormId?: string;
}

// ============================================================================
// Helpers
// ============================================================================

/** Gera token aleatório seguro (hex, 32 bytes = 64 chars) */
export function generateShareToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

/** Hash SHA-256 do token para armazenar no banco */
export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

// ============================================================================
// Middleware: resolve role
// ============================================================================

/**
 * Resolve o role efetivo do usuário para um formId.
 * Deve ser usado DEPOIS de authenticateToken.
 *
 * Fontes (ordem de prioridade):
 *  1. Admin global (user.role === 'admin') → admin
 *  2. ACL direta (FormTableAccess) → role da ACL
 *  3. Share token (header X-Table-Share-Token) → role do link
 *  4. Criador do form → admin
 *  5. Sem acesso
 */
export const resolveTableRole = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const authReq = req as TableAuthRequest;

  try {
    const formId = req.params['formId'];
    if (!formId) {
      res.status(400).json({ success: false, message: 'formId é obrigatório' });
      return;
    }

    if (!authReq.user?.id) {
      res.status(401).json({ success: false, message: 'Usuário não autenticado' });
      return;
    }

    authReq.tableFormId = formId;

    // 1. Admin global
    if (authReq.user.role === 'admin') {
      authReq.tableRole = 'admin';
      next();
      return;
    }

    // 2. ACL direta
    const acl = await db.formTableAccess.findUnique({
      where: { formId_userId: { formId, userId: authReq.user.id } },
    });

    if (acl) {
      authReq.tableRole = acl.role as TableRole;
      next();
      return;
    }

    // 3. Share token
    const shareToken = req.headers['x-table-share-token'] as string | undefined;
    if (shareToken) {
      const tokenHash = hashToken(shareToken);
      const link = await db.formTableShareLink.findFirst({
        where: {
          tokenHash,
          formId,
          revokedAt: null,
        },
      });

      if (link) {
        // Verificar expiração
        if (link.expiresAt && new Date(link.expiresAt) < new Date()) {
          res.status(403).json({ success: false, message: 'Link expirado' });
          return;
        }

        authReq.tableRole = link.role as TableRole;
        next();
        return;
      }
    }

    // 4. Criador do form
    const form = await prisma.form.findUnique({
      where: { id: formId },
      select: { createdBy: true },
    });

    if (form && form.createdBy === authReq.user.id) {
      authReq.tableRole = 'admin';
      next();
      return;
    }

    // 5. Sem acesso explícito → bloquear
    res.status(403).json({ success: false, message: 'Você não tem acesso a esta tabela. Solicite acesso ao responsável.' });
    return;
  } catch (error: any) {
    logger.error('Erro ao resolver role da tabela:', { error: error?.message });
    res.status(500).json({ success: false, message: 'Erro ao verificar permissão' });
  }
};

// ============================================================================
// Middleware: require minimum role
// ============================================================================

/**
 * Guard que exige um role mínimo. Deve ser usado DEPOIS de resolveTableRole.
 */
export const requireTableRole = (minRole: TableRole) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const authReq = req as TableAuthRequest;

    if (!authReq.tableRole) {
      res.status(403).json({ success: false, message: 'Sem acesso a esta tabela' });
      return;
    }

    if (ROLE_LEVEL[authReq.tableRole] < ROLE_LEVEL[minRole]) {
      res.status(403).json({
        success: false,
        message: `Permissão insuficiente. Requer: ${minRole}, possui: ${authReq.tableRole}`,
      });
      return;
    }

    next();
  };
};
