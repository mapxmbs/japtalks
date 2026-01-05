import { Router, Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { NotificationService } from '../services/notificationService';
import { notificationStreamService } from '../services/notificationStreamService';
import { logger } from '../utils/logger';

const router = Router();

/**
 * GET /api/notifications
 * Listar notificações do usuário autenticado
 */
router.get('/', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const isReadParam = req.query['isRead'];
    const isRead = isReadParam === 'true' ? true : isReadParam === 'false' ? false : undefined;
    const type = req.query['type'] as string | undefined;
    const limitParam = req.query['limit'];
    const limit = limitParam ? parseInt(String(limitParam)) : 50;
    const offsetParam = req.query['offset'];
    const offset = offsetParam ? parseInt(String(offsetParam)) : 0;

    const filters: { isRead?: boolean; type?: string; limit?: number; offset?: number } = {
      limit,
      offset,
    };
    
    if (isRead !== undefined) {
      filters.isRead = isRead;
    }
    
    if (type) {
      filters.type = type;
    }

    const notifications = await NotificationService.getUserNotifications(userId, filters);

    res.json({
      success: true,
      data: notifications,
    });
  } catch (error: any) {
    logger.error('Erro ao listar notificações:', {
      error: error?.message,
      userId: req.user?.id,
    });
    res.status(500).json({
      success: false,
      message: 'Erro ao buscar notificações',
    });
  }
});

/**
 * GET /api/notifications/unread-count
 * Contar notificações não lidas
 */
router.get('/unread-count', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const count = await NotificationService.getUnreadCount(userId);

    res.json({
      success: true,
      count,
    });
  } catch (error: any) {
    logger.error('Erro ao contar notificações não lidas:', {
      error: error?.message,
      userId: req.user?.id,
    });
    res.status(500).json({
      success: false,
      message: 'Erro ao contar notificações',
    });
  }
});

/**
 * PATCH /api/notifications/:id/read
 * Marcar notificação como lida
 */
router.patch('/:id/read', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const notificationId = req.params['id'];

    if (!notificationId) {
      res.status(400).json({
        success: false,
        message: 'ID da notificação é obrigatório',
      });
      return;
    }

    await NotificationService.markAsRead(notificationId, userId);

    res.json({
      success: true,
      message: 'Notificação marcada como lida',
    });
  } catch (error: any) {
    logger.error('Erro ao marcar notificação como lida:', {
      error: error?.message,
      notificationId: req.params['id'],
      userId: req.user?.id,
    });
    res.status(400).json({
      success: false,
      message: error?.message || 'Erro ao marcar notificação como lida',
    });
  }
});

/**
 * PATCH /api/notifications/read-all
 * Marcar todas as notificações como lidas
 */
router.patch('/read-all', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    await NotificationService.markAllAsRead(userId);

    res.json({
      success: true,
      message: 'Todas as notificações foram marcadas como lidas',
    });
  } catch (error: any) {
    logger.error('Erro ao marcar todas as notificações como lidas:', {
      error: error?.message,
      userId: req.user?.id,
    });
    res.status(500).json({
      success: false,
      message: 'Erro ao marcar notificações como lidas',
    });
  }
});

/**
 * GET /api/notifications/stream
 * Stream de notificações em tempo real (Server-Sent Events)
 * Aceita token via header Authorization ou query param (para EventSource)
 */
router.get('/stream', async (req: AuthRequest, res: Response) => {
  logger.info('📡 Requisição SSE recebida', {
    hasQueryToken: !!req.query['token'],
    hasAuthHeader: !!req.headers.authorization,
  });

  // EventSource não suporta headers customizados, então aceitamos token via query param
  const tokenFromQuery = req.query['token'] as string | undefined;
  const tokenFromHeader = req.headers.authorization?.replace('Bearer ', '');
  const token = tokenFromHeader || tokenFromQuery;

  if (!token) {
      logger.warn('❌ Token não fornecido na requisição SSE');
    res.status(401).json({
      success: false,
      message: 'Token não fornecido',
    });
    return;
  }

  // Autenticar manualmente (mesma lógica do middleware auth)
  try {
    const jwt = require('jsonwebtoken');
    const JWT_SECRET = process.env['JWT_SECRET'];
    
    if (!JWT_SECRET) {
      logger.error('JWT_SECRET não configurado');
      res.status(500).json({
        success: false,
        message: 'Erro de configuração do servidor',
      });
      return;
    }
    
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    
    // O token pode ter 'id' (auth normal) ou 'userId' (Google Auth)
    const decodedUserId = decoded.id || decoded.userId;
    
    logger.info('✅ Token válido, autenticando usuário', {
      userId: decodedUserId,
      email: decoded.email,
      role: decoded.role,
    });
    
    // Adicionar user ao request
    req.user = {
      id: decodedUserId,
      email: decoded.email,
      role: decoded.role,
    };

    // Continuar com o handler
    const userId = req.user.id;
    
    logger.info('📡 Cliente conectando ao SSE', {
      userId: req.user.id,
      email: req.user.email,
      role: req.user.role,
    });
    
    // Adicionar cliente ao stream
    notificationStreamService.addClient(userId, res);

    logger.info('✅ Cliente adicionado ao stream SSE com sucesso', { 
      userId,
      email: req.user.email 
    });

    // Manter conexão aberta
    // A conexão será fechada quando o cliente desconectar ou houver erro
  } catch (error: any) {
    logger.error('❌ Erro ao estabelecer stream SSE:', {
      error: error?.message,
      stack: error?.stack,
      userId: req.user?.id,
    });
    if (!res.headersSent) {
      res.status(401).json({
        success: false,
        message: 'Token inválido',
      });
    }
  }
});

/**
 * DELETE /api/notifications/:id
 * Deletar notificação
 */
router.delete('/:id', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const notificationId = req.params['id'];

    if (!notificationId) {
      res.status(400).json({
        success: false,
        message: 'ID da notificação é obrigatório',
      });
      return;
    }

    await NotificationService.deleteNotification(notificationId, userId);

    res.json({
      success: true,
      message: 'Notificação deletada',
    });
  } catch (error: any) {
    logger.error('Erro ao deletar notificação:', {
      error: error?.message,
      notificationId: req.params['id'],
      userId: req.user?.id,
    });
    res.status(400).json({
      success: false,
      message: error?.message || 'Erro ao deletar notificação',
    });
  }
});

export default router;

