/**
 * Serviço para gerenciar conexões Server-Sent Events (SSE) de notificações
 * Permite notificações em tempo real para os usuários
 */

import { Response } from 'express';
import { logger } from '../utils/logger';

interface ClientConnection {
  userId: string;
  response: Response;
  lastPing: Date;
}

class NotificationStreamService {
  private clients: Map<string, ClientConnection[]> = new Map();
  private pingInterval: NodeJS.Timeout | null = null;

  constructor() {
    // Iniciar ping para manter conexões vivas
    this.startPingInterval();
  }

  /**
   * Adicionar cliente SSE
   */
  addClient(userId: string, res: Response): void {
    const clientId = `${userId}-${Date.now()}-${Math.random()}`;
    
    // Configurar headers SSE
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no'); // Desabilitar buffering no nginx
    
    // Permitir CORS se necessário
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', 'Cache-Control');

    const connection: ClientConnection = {
      userId,
      response: res,
      lastPing: new Date(),
    };

    // Adicionar ao mapa de clientes
    if (!this.clients.has(userId)) {
      this.clients.set(userId, []);
    }
    this.clients.get(userId)!.push(connection);

    logger.info('📡 Cliente SSE conectado', {
      userId,
      clientId,
      totalClients: this.clients.get(userId)!.length,
    });

    // Enviar mensagem inicial
    this.sendToClient(connection, 'connected', { message: 'Conectado ao stream de notificações' });

    // Carregar e enviar dados iniciais de forma assíncrona
    this.loadAndSendInitialData(connection, userId);

    // Gerenciar desconexão
    res.on('close', () => {
      this.removeClient(userId, connection);
      logger.info('📡 Cliente SSE desconectado', { userId, clientId });
    });

    // Gerenciar erro
    res.on('error', (error) => {
      logger.error('Erro na conexão SSE:', { userId, error: error.message });
      this.removeClient(userId, connection);
    });
  }

  /**
   * Remover cliente
   */
  private removeClient(userId: string, connection: ClientConnection): void {
    const userClients = this.clients.get(userId);
    if (userClients) {
      const index = userClients.indexOf(connection);
      if (index > -1) {
        userClients.splice(index, 1);
        if (userClients.length === 0) {
          this.clients.delete(userId);
        }
      }
    }
  }

  /**
   * Enviar notificação para um usuário específico
   */
  sendNotification(userId: string, notification: any): void {
    const userClients = this.clients.get(userId);
    if (!userClients || userClients.length === 0) {
      return; // Nenhum cliente conectado para este usuário
    }

    logger.info('📤 Enviando notificação via SSE', {
      userId,
      notificationId: notification.id,
      clients: userClients.length,
    });

    // Enviar para todos os clientes do usuário
    userClients.forEach((client) => {
      try {
        this.sendToClient(client, 'notification', notification);
      } catch (error: any) {
        logger.error('Erro ao enviar notificação via SSE:', {
          userId,
          error: error.message,
        });
        // Remover cliente com erro
        this.removeClient(userId, client);
      }
    });
  }

  /**
   * Enviar atualização de contador de não lidas
   */
  sendUnreadCountUpdate(userId: string, count: number): void {
    const userClients = this.clients.get(userId);
    if (!userClients || userClients.length === 0) {
      return;
    }

    userClients.forEach((client) => {
      try {
        this.sendToClient(client, 'unread-count', { count });
      } catch (error: any) {
        logger.error('Erro ao enviar atualização de contador:', {
          userId,
          error: error.message,
        });
        this.removeClient(userId, client);
      }
    });
  }

  /**
   * Carregar e enviar dados iniciais
   */
  private async loadAndSendInitialData(connection: ClientConnection, userId: string): Promise<void> {
    try {
      const { NotificationService } = await import('./notificationService');
      const [notifications, unreadCount] = await Promise.all([
        NotificationService.getUserNotifications(userId, { limit: 50 }),
        NotificationService.getUnreadCount(userId),
      ]);

      this.sendToClient(connection, 'initial-data', { notifications, unreadCount });
    } catch (error: any) {
      logger.error('Erro ao carregar dados iniciais para SSE:', {
        userId,
        error: error?.message,
      });
    }
  }

  /**
   * Enviar mensagem para um cliente específico
   */
  private sendToClient(client: ClientConnection, event: string, data: any): void {
    try {
      const message = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
      client.response.write(message);
      client.lastPing = new Date();
    } catch (error: any) {
      logger.error('Erro ao escrever no stream SSE:', {
        userId: client.userId,
        error: error.message,
      });
      throw error;
    }
  }

  /**
   * Iniciar intervalo de ping para manter conexões vivas
   */
  private startPingInterval(): void {
    this.pingInterval = setInterval(() => {
      const now = new Date();
      const clientsToRemove: Array<{ userId: string; connection: ClientConnection }> = [];

      // Enviar ping para todos os clientes e verificar conexões mortas
      this.clients.forEach((userClients, userId) => {
        userClients.forEach((client) => {
          try {
            // Enviar ping
            this.sendToClient(client, 'ping', { timestamp: now.toISOString() });
            
            // Verificar se a conexão está muito antiga (mais de 5 minutos sem ping)
            const timeSinceLastPing = now.getTime() - client.lastPing.getTime();
            if (timeSinceLastPing > 5 * 60 * 1000) {
              clientsToRemove.push({ userId, connection: client });
            }
          } catch (error) {
            // Cliente desconectado, remover
            clientsToRemove.push({ userId, connection: client });
          }
        });
      });

      // Remover clientes mortos
      clientsToRemove.forEach(({ userId, connection }) => {
        this.removeClient(userId, connection);
      });
    }, 30000); // Ping a cada 30 segundos
  }

  /**
   * Obter número de clientes conectados
   */
  getConnectedClientsCount(): number {
    let total = 0;
    this.clients.forEach((userClients) => {
      total += userClients.length;
    });
    return total;
  }

  /**
   * Limpar todas as conexões (útil para testes)
   */
  clearAll(): void {
    this.clients.clear();
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
  }
}

// Singleton
export const notificationStreamService = new NotificationStreamService();

