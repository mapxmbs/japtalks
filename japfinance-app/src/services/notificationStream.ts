/**
 * Serviço para gerenciar conexão Server-Sent Events (SSE) de notificações
 */

import { getToken, APP_CONFIG } from '@japhub/shared';
import { Notification } from './notificationApi';

export type NotificationEventType = 
  | 'connected' 
  | 'initial-data' 
  | 'notification' 
  | 'unread-count' 
  | 'ping';

export interface NotificationEvent {
  type: NotificationEventType;
  data: any;
}

export class NotificationStream {
  private eventSource: EventSource | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 3000; // 3 segundos
  private listeners: Map<NotificationEventType, Set<(data: any) => void>> = new Map();
  private isConnecting = false;

  constructor() {
    // Inicializar mapas de listeners para cada tipo de evento
    ['connected', 'initial-data', 'notification', 'unread-count', 'ping'].forEach(
      (type) => {
        this.listeners.set(type as NotificationEventType, new Set());
      }
    );
  }

  /**
   * Conectar ao stream SSE
   */
  connect(): void {
    if (this.eventSource?.readyState === EventSource.OPEN) {
      console.log('📡 Stream SSE já está conectado');
      return;
    }

    if (this.isConnecting) {
      console.log('📡 Conexão SSE já está em andamento');
      return;
    }

    this.isConnecting = true;
    const token = getToken();
    
    if (!token) {
      console.error('❌ Token não encontrado, não é possível conectar ao SSE');
      this.isConnecting = false;
      return;
    }

    // Usar a mesma lógica do notificationApi.ts
    const API_BASE_URL = APP_CONFIG.IS_DEVELOPMENT 
      ? undefined 
      : (import.meta.env.VITE_API_BASE_URL ?? APP_CONFIG.API_BASE_URL);
    const apiUrl = API_BASE_URL || 'http://localhost:3001';
    const streamUrl = `${apiUrl}/api/notifications/stream`;

    try {
      // Criar EventSource com token no header (via query param, já que EventSource não suporta headers customizados)
      // Alternativa: usar fetch com stream ou implementar autenticação via cookie
      this.eventSource = new EventSource(`${streamUrl}?token=${encodeURIComponent(token)}`);

      this.eventSource.onopen = () => {
        console.log('✅ Conexão SSE estabelecida');
        this.isConnecting = false;
        this.reconnectAttempts = 0;
      };

      this.eventSource.onerror = (error) => {
        console.error('❌ Erro na conexão SSE:', error);
        this.isConnecting = false;
        this.handleReconnect();
      };

      // Escutar eventos customizados
      this.eventSource.addEventListener('connected', (event: any) => {
        const data = JSON.parse(event.data);
        this.emit('connected', data);
      });

      this.eventSource.addEventListener('initial-data', (event: any) => {
        const data = JSON.parse(event.data);
        this.emit('initial-data', data);
      });

      this.eventSource.addEventListener('notification', (event: any) => {
        const data = JSON.parse(event.data);
        this.emit('notification', data);
      });

      this.eventSource.addEventListener('unread-count', (event: any) => {
        const data = JSON.parse(event.data);
        this.emit('unread-count', data);
      });

      this.eventSource.addEventListener('ping', (event: any) => {
        const data = JSON.parse(event.data);
        this.emit('ping', data);
      });
    } catch (error) {
      console.error('❌ Erro ao criar conexão SSE:', error);
      this.isConnecting = false;
      this.handleReconnect();
    }
  }

  /**
   * Desconectar do stream
   */
  disconnect(): void {
    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
      this.isConnecting = false;
      this.reconnectAttempts = 0;
      console.log('📡 Conexão SSE desconectada');
    }
  }

  /**
   * Tentar reconectar
   */
  private handleReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('❌ Máximo de tentativas de reconexão atingido');
      return;
    }

    this.reconnectAttempts++;
    const delay = this.reconnectDelay * this.reconnectAttempts; // Backoff exponencial

    console.log(`🔄 Tentando reconectar SSE em ${delay}ms (tentativa ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);

    setTimeout(() => {
      this.disconnect();
      this.connect();
    }, delay);
  }

  /**
   * Adicionar listener para um tipo de evento
   */
  on(eventType: NotificationEventType, callback: (data: any) => void): () => void {
    const listeners = this.listeners.get(eventType);
    if (listeners) {
      listeners.add(callback);
      
      // Retornar função para remover listener
      return () => {
        listeners.delete(callback);
      };
    }
    return () => {};
  }

  /**
   * Emitir evento para listeners
   */
  private emit(eventType: NotificationEventType, data: any): void {
    const listeners = this.listeners.get(eventType);
    if (listeners) {
      listeners.forEach((callback) => {
        try {
          callback(data);
        } catch (error) {
          console.error(`Erro ao executar listener para ${eventType}:`, error);
        }
      });
    }
  }

  /**
   * Verificar se está conectado
   */
  isConnected(): boolean {
    return this.eventSource?.readyState === EventSource.OPEN;
  }
}

// Singleton
export const notificationStream = new NotificationStream();

