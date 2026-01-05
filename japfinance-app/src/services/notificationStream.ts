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
    console.log('🔌 [NotificationStream] connect() chamado', {
      currentReadyState: this.eventSource?.readyState,
      isConnecting: this.isConnecting,
      reconnectAttempts: this.reconnectAttempts,
      timestamp: new Date().toISOString()
    });
    
    // Se já está conectado e aberto, não fazer nada
    if (this.eventSource?.readyState === EventSource.OPEN) {
      console.log('📡 [NotificationStream] Stream SSE já está conectado (OPEN)');
      return;
    }

    // Se está conectando, não tentar novamente
    if (this.isConnecting) {
      console.log('📡 [NotificationStream] Conexão SSE já está em andamento');
      return;
    }

    // Se está em estado CLOSED ou CONNECTING por muito tempo, fechar e reconectar
    if (this.eventSource) {
      const readyState = this.eventSource.readyState;
      if (readyState === EventSource.CLOSED || (readyState === EventSource.CONNECTING && this.reconnectAttempts > 0)) {
        console.log('📡 [NotificationStream] Fechando conexão SSE antiga antes de reconectar', {
          readyState,
          reconnectAttempts: this.reconnectAttempts
        });
        this.disconnect();
      }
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
      const fullUrl = `${streamUrl}?token=${encodeURIComponent(token)}`;
      console.log('🔌 [DEBUG] Tentando conectar SSE:', {
        url: fullUrl.replace(token, '***'),
        streamUrl,
        apiUrl,
        hasToken: !!token,
        tokenLength: token?.length
      });
      
      this.eventSource = new EventSource(fullUrl);

      this.eventSource.onopen = () => {
        console.log('✅ [NotificationStream] onopen disparado - Conexão SSE estabelecida', {
          readyState: this.eventSource?.readyState,
          url: this.eventSource?.url,
          timestamp: new Date().toISOString()
        });
        this.isConnecting = false;
        this.reconnectAttempts = 0;
        console.log('✅ [NotificationStream] Estado atualizado: isConnecting=false, reconnectAttempts=0');
      };

      this.eventSource.onerror = (error) => {
        const readyState = this.eventSource?.readyState;
        console.error('❌ [DEBUG] Erro na conexão SSE:', {
          error,
          readyState,
          readyStateText: readyState === EventSource.CONNECTING ? 'CONNECTING' : readyState === EventSource.OPEN ? 'OPEN' : readyState === EventSource.CLOSED ? 'CLOSED' : 'UNKNOWN',
          url: this.eventSource?.url,
          reconnectAttempts: this.reconnectAttempts,
          withCredentials: (this.eventSource as any)?.withCredentials
        });
        
        // Se readyState é CLOSED, significa que a conexão foi fechada pelo servidor ou falhou
        if (readyState === EventSource.CLOSED) {
          console.error('❌ [DEBUG] Conexão SSE foi fechada. Verifique se o servidor está respondendo corretamente.');
        }
        
        this.isConnecting = false;
        this.handleReconnect();
      };

      // Escutar eventos customizados
      this.eventSource.addEventListener('connected', (event: any) => {
        console.log('✅ [DEBUG] Evento "connected" recebido:', event);
        try {
          const data = JSON.parse(event.data);
          console.log('✅ [DEBUG] Dados do evento connected:', data);
          this.emit('connected', data);
        } catch (error) {
          console.error('❌ [DEBUG] Erro ao fazer parse do evento connected:', error, event.data);
        }
      });

      this.eventSource.addEventListener('initial-data', (event: any) => {
        const data = JSON.parse(event.data);
        this.emit('initial-data', data);
      });

      this.eventSource.addEventListener('notification', (event: any) => {
        console.log('🔔 [NotificationStream] EventSource recebeu evento "notification"', {
          hasData: !!event.data,
          dataLength: event.data?.length,
          eventType: event.type,
          timestamp: new Date().toISOString()
        });
        
        try {
          const data = JSON.parse(event.data);
          console.log('✅ [NotificationStream] Dados parseados:', {
            notificationId: data.id,
            title: data.title,
            type: data.type,
            userId: data.userId
          });
          this.emit('notification', data);
        } catch (error) {
          console.error('❌ [NotificationStream] Erro ao fazer parse:', error, event.data);
        }
      });

      this.eventSource.addEventListener('unread-count', (event: any) => {
        const data = JSON.parse(event.data);
        this.emit('unread-count', data);
      });

      this.eventSource.addEventListener('ping', (event: any) => {
        try {
          const data = JSON.parse(event.data);
          this.emit('ping', data);
        } catch (error) {
          // Ping pode vir como comentário simples, ignorar erro de parse
          // O importante é que a conexão está viva
        }
      });
      
      // Escutar comentários SSE (usados para ping)
      // EventSource não tem evento específico para comentários, mas eles mantêm a conexão viva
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
    
    // LOG DE DEBUG
    console.log(`📡 [NotificationStream] emit(${eventType})`, {
      eventType,
      hasData: !!data,
      listenersCount: listeners?.size || 0,
      notificationId: data?.id,
      timestamp: new Date().toISOString()
    });
    
    if (listeners) {
      listeners.forEach((callback) => {
        try {
          console.log(`📡 [NotificationStream] Executando listener para ${eventType}`);
          callback(data);
          console.log(`✅ [NotificationStream] Listener executado com sucesso`);
        } catch (error) {
          console.error(`❌ [NotificationStream] Erro ao executar listener:`, error);
        }
      });
    } else {
      console.warn(`⚠️ [NotificationStream] NENHUM LISTENER registrado para ${eventType}!`);
    }
  }

  /**
   * Verificar se está conectado
   */
  isConnected(): boolean {
    const isConnected = this.eventSource?.readyState === EventSource.OPEN;
    if (!isConnected && this.eventSource) {
      console.log('🔍 [DEBUG] SSE não conectado - readyState:', {
        readyState: this.eventSource.readyState,
        CONNECTING: EventSource.CONNECTING,
        OPEN: EventSource.OPEN,
        CLOSED: EventSource.CLOSED,
        url: this.eventSource.url
      });
    }
    return isConnected;
  }
}

// Singleton
export const notificationStream = new NotificationStream();

