import { Router } from 'express';
import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { logger } from '../utils/logger';

const router = Router();

// Select explícito para não depender de colunas novas do model User
// que ainda não existem em alguns bancos locais.
const authUserSelect = {
  id: true,
  email: true,
  passwordHash: true,
  name: true,
  role: true,
  department: true,
  isActive: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
  picture: true,
} as const;

// POST /api/auth/login
router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    
    // Validação básica
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email e senha são obrigatórios'
      });
    }

    // Buscar usuário (apenas colunas necessárias para login; evita erro se DB não tiver slack_user_id/slack_notify)
    const user = await prisma.user.findUnique({
      where: { email },
      select: authUserSelect
    });

    if (!user) {
      logger.warn('Login 401: usuário não encontrado', { email });
      return res.status(401).json({
        success: false,
        message: 'Credenciais inválidas'
      });
    }

    // Verificar se o usuário está ativo
    if (!user.isActive) {
      logger.warn('Login 401: conta desativada', { email });
      return res.status(401).json({
        success: false,
        message: 'Conta desativada'
      });
    }

    // Verificar senha
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      logger.warn('Login 401: senha incorreta', { email });
      return res.status(401).json({
        success: false,
        message: 'Credenciais inválidas'
      });
    }

    // Atualizar último login — não falhar o login se a coluna/DB estiver divergente do Prisma
    try {
      await prisma.$executeRaw`UPDATE users SET last_login_at = NOW() WHERE id = ${user.id}`;
    } catch (e: unknown) {
      try {
        await prisma.user.update({
          where: { id: user.id },
          data: { lastLoginAt: new Date() },
        });
      } catch {
        logger.warn('Login: não foi possível atualizar last_login_at', {
          userId: user.id,
          err: e instanceof Error ? e.message : String(e),
        });
      }
    }

    // Gerar JWT token
    const jwtSecret = process.env['JWT_SECRET'] || 'japhub-jwt-secret-key-2024';
    const token = jwt.sign(
      { 
        id: user.id, 
        email: user.email, 
        role: user.role 
      },
      jwtSecret,
      { expiresIn: '8h' }
    );

    // Gerar refresh token
    const jwtRefreshSecret = process.env['JWT_REFRESH_SECRET'] || 'japhub-refresh-secret-key-2024';
    const refreshToken = jwt.sign(
      { userId: user.id, id: user.id, type: 'refresh' },
      jwtRefreshSecret,
      { expiresIn: '30d' }
    );

    // Dados do usuário para resposta (sem senha)
    const userData = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      department: user.department,
      isActive: user.isActive,
      picture: user.picture ?? null,
      lastLoginAt: new Date().toISOString(),
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString()
    };

    logger.info(`Usuário ${user.email} fez login com sucesso`);

    return res.json({
      success: true,
      data: {
        user: userData,
        token,
        refreshToken
      }
    });
  } catch (error: any) {
    logger.error('Erro no login:', error?.message || error);
    const isDev = process.env['NODE_ENV'] !== 'production';
    return res.status(500).json({
      success: false,
      message: isDev && error?.message ? error.message : 'Erro interno do servidor'
    });
  }
});

// POST /api/auth/logout
router.post('/logout', (_req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'Logout realizado com sucesso'
  });
});

// GET /api/auth/me
router.get('/me', async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Token de acesso necessário'
      });
    }

    const jwtSecret = process.env['JWT_SECRET'] || 'japhub-jwt-secret-key-2024';
    
    try {
      const decoded = jwt.verify(token, jwtSecret) as any;
      
      // Buscar usuário (select explícito para DB sem slack_user_id/slack_notify)
      const user = await prisma.user.findUnique({
        where: { id: decoded.id },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          department: true,
          isActive: true,
          lastLoginAt: true,
          createdAt: true,
          updatedAt: true,
          picture: true,
        }
      });

      if (!user || !user.isActive) {
        return res.status(401).json({
          success: false,
          message: 'Usuário não encontrado ou inativo'
        });
      }

      // Retornar dados do usuário (sem senha)
      const userData = {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        department: user.department,
        isActive: user.isActive,
        picture: user.picture ?? null,
        createdAt: user.createdAt.toISOString(),
        updatedAt: user.updatedAt.toISOString()
      };

      return res.json({
        success: true,
        data: userData
      });
    } catch (jwtError) {
      return res.status(401).json({
        success: false,
        message: 'Token inválido ou expirado'
      });
    }
  } catch (error) {
    logger.error('Erro ao verificar usuário:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

// POST /api/auth/refresh - Renovar access token
router.post('/refresh', async (req: Request, res: Response) => {
  try {
    const { refreshToken } = req.body;
    
    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        message: 'Refresh token é obrigatório'
      });
    }
    
    const jwtRefreshSecret = process.env['JWT_REFRESH_SECRET'] || 'japhub-refresh-secret-key-2024';
    
    try {
      const decoded = jwt.verify(refreshToken, jwtRefreshSecret) as any;
      
      // Buscar usuário no banco de dados
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId || decoded.id },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          department: true,
          isActive: true
        }
      });
      
      if (!user || !user.isActive) {
        return res.status(401).json({
          success: false,
          message: 'Usuário não encontrado ou inativo'
        });
      }
      
      // Gerar novo access token
      const jwtSecret = process.env['JWT_SECRET'] || 'japhub-jwt-secret-key-2024';
      const newAccessToken = jwt.sign(
        {
          id: user.id,
          email: user.email,
          role: user.role
        },
        jwtSecret,
        { expiresIn: '8h' }
      );

      // Rotacionar refresh token para manter sessão ativa indefinidamente
      const newRefreshToken = jwt.sign(
        { userId: user.id, id: user.id, type: 'refresh' },
        jwtRefreshSecret,
        { expiresIn: '30d' }
      );
      
      logger.info(`Token renovado para usuário ${user.email}`);
      
      return res.json({
        success: true,
        accessToken: newAccessToken,
        refreshToken: newRefreshToken
      });
    } catch (jwtError) {
      return res.status(401).json({
        success: false,
        message: 'Refresh token inválido ou expirado'
      });
    }
  } catch (error) {
    logger.error('Erro ao renovar token:', error);
    return res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
});

export { router as authRoutes };
