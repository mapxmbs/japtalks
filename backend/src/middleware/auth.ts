import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma';
import { logger } from '../utils/logger';

// Cache simples em memória para dados de usuário (evita queries repetidas)
const userCache = new Map<string, { data: any; timestamp: number }>();
const USER_CACHE_TTL = 2 * 60 * 1000; // 2 minutos

function getCachedUser(userId: string) {
  const cached = userCache.get(userId);
  if (!cached) return null;
  if (Date.now() - cached.timestamp > USER_CACHE_TTL) {
    userCache.delete(userId);
    return null;
  }
  return cached.data;
}

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    name?: string;
    role: string;
    permissions?: Permission[];
  };
}

// Definição de permissões
export enum Permission {
  // Formulários
  VIEW_FORMS = 'view_forms',
  CREATE_FORMS = 'create_forms',
  EDIT_FORMS = 'edit_forms',
  DELETE_FORMS = 'delete_forms',
  PUBLISH_FORMS = 'publish_forms',
  
  // Submissões
  VIEW_SUBMISSIONS = 'view_submissions',
  EDIT_SUBMISSIONS = 'edit_submissions',
  DELETE_SUBMISSIONS = 'delete_submissions',
  APPROVE_SUBMISSIONS = 'approve_submissions',
  REJECT_SUBMISSIONS = 'reject_submissions',
  
  // Relatórios
  VIEW_REPORTS = 'view_reports',
  EXPORT_REPORTS = 'export_reports',
  CREATE_REPORTS = 'create_reports',
  
  // Usuários
  VIEW_USERS = 'view_users',
  CREATE_USERS = 'create_users',
  EDIT_USERS = 'edit_users',
  DELETE_USERS = 'delete_users',
  MANAGE_PERMISSIONS = 'manage_permissions',
  
  // Sistema
  VIEW_SYSTEM_LOGS = 'view_system_logs',
  MANAGE_SETTINGS = 'manage_settings',
  BACKUP_DATA = 'backup_data',
}

export const authenticateToken = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    // Verificar todas as variações possíveis do header Authorization
    // Express pode retornar string | string[], então precisamos normalizar
    const authHeaderRaw = req.headers['authorization'] || req.headers['Authorization'] || req.headers['AUTHORIZATION'];
    const authHeader = Array.isArray(authHeaderRaw) ? authHeaderRaw[0] : authHeaderRaw;
    const token = authHeader?.split(' ')[1];
    
    if (!token) {
      logger.warn('❌ [Auth Middleware] Token não fornecido', {
        endpoint: req.path,
        method: req.method,
        headersKeys: Object.keys(req.headers).filter(h => h.toLowerCase().includes('auth'))
      });
      res.status(401).json({ 
        success: false, 
        message: 'Token não fornecido',
        code: 'NO_TOKEN'
      });
      return;
    }
    
    const jwtSecret = process.env['JWT_SECRET'] || 'japhub-jwt-secret-key-2024';
    let decoded: any;
    
    try {
      decoded = jwt.verify(token, jwtSecret) as any;
    } catch (jwtError) {
      if (jwtError instanceof jwt.TokenExpiredError) {
        logger.warn('❌ [Auth Middleware] Token expirado');
      res.status(401).json({ 
        success: false, 
        message: 'Token expirado',
          code: 'TOKEN_EXPIRED'
      });
      return;
    }
    
      if (jwtError instanceof jwt.JsonWebTokenError) {
        logger.warn('❌ [Auth Middleware] Token inválido:', jwtError.message);
        res.status(403).json({ 
          success: false, 
          message: 'Token inválido',
          code: 'INVALID_TOKEN'
        });
        return;
      }
      
      throw jwtError;
    }
    
    // Verificar expiração explicitamente
    const now = Math.floor(Date.now() / 1000);
    if (decoded.exp && decoded.exp < now) {
      logger.warn('❌ [Auth Middleware] Token expirado (verificação manual)');
      res.status(401).json({ 
        success: false, 
        message: 'Token expirado',
        code: 'TOKEN_EXPIRED'
      });
      return;
    }
    
    // Extrair ID do usuário do token
    const userId = decoded.userId || decoded.id;
    
    if (!userId) {
      logger.error('❌ [Auth Middleware] Token não contém ID do usuário');
      res.status(403).json({ 
        success: false, 
        message: 'Token inválido: ID do usuário não encontrado',
        code: 'INVALID_TOKEN'
      });
      return;
    }
    
    // ✅ VERIFICAR USUÁRIO NO BANCO DE DADOS (Supabase/Prisma)
    // OTIMIZAÇÃO: Usar cache para evitar queries repetidas
    try {
      let user = getCachedUser(userId);
      
      if (!user) {
        user = await prisma.user.findUnique({
          where: { id: userId },
          select: { 
            id: true, 
            email: true, 
            role: true, 
            isActive: true,
            name: true
          }
        });
        
        // Armazenar no cache se encontrado
        if (user) {
          userCache.set(userId, { data: user, timestamp: Date.now() });
        }
      }
      
      if (!user) {
        logger.warn('❌ [Auth Middleware] Usuário não encontrado no banco:', { userId });
        res.status(401).json({ 
          success: false, 
          message: 'Usuário não encontrado',
          code: 'USER_NOT_FOUND'
        });
        return;
      }
      
      if (!user.isActive) {
        logger.warn('❌ [Auth Middleware] Usuário inativo:', { userId, email: user.email });
        res.status(401).json({ 
          success: false, 
          message: 'Usuário inativo',
          code: 'USER_INACTIVE'
        });
        return;
      }
      
      // ✅ USAR DADOS DO BANCO (mais confiável que o token)
      // Permissões agora são configuradas nas páginas de Permissões
      // Não mapear permissões automaticamente do role
      req.user = {
        id: user.id,
        email: user.email,
        role: user.role,
        permissions: [] // Permissões devem ser configuradas manualmente
      };
      
      next();
    } catch (dbError) {
      logger.error('❌ [Auth Middleware] Erro ao verificar usuário no banco:', dbError);
      res.status(500).json({ 
        success: false, 
        message: 'Erro ao verificar autenticação',
        code: 'AUTH_DB_ERROR'
      });
      return;
    }
  } catch (error) {
    logger.error('❌ [Auth Middleware] Erro inesperado:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Erro ao validar token',
      code: 'AUTH_ERROR'
    });
    return;
  }
};

export const requireRole = (roles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado'
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Acesso negado. Permissão insuficiente.'
      });
    }

    return next();
  };
};

