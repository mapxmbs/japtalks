/**
 * Serviço SSE para transmitir mudanças em submissões em tempo real.
 * O backend chama notify() diretamente quando uma submissão é criada/editada/deletada,
 * e o serviço repassa o evento para todos os clientes SSE conectados naquele formId.
 */

import { Response } from 'express';
import { logger } from '../utils/logger';

interface StreamClient {
  userId: string;
  formId: string;
  response: Response;
  lastPing: Date;
}

export type SubmissionEventType = 'submission:new' | 'submission:updated' | 'submission:deleted';

class SubmissionStreamService {
  private clients: Map<string, StreamClient[]> = new Map();
  private pingInterval: NodeJS.Timeout | null = null;

  constructor() {
    this.startPingInterval();
  }

  addClient(userId: string, formId: string, res: Response): void {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', 'Cache-Control');

    const client: StreamClient = { userId, formId, response: res, lastPing: new Date() };

    if (!this.clients.has(formId)) {
      this.clients.set(formId, []);
    }
    this.clients.get(formId)!.push(client);

    try {
      res.write(': connected\n\n');
      if (typeof (res as any).flush === 'function') (res as any).flush();
    } catch (err: any) {
      logger.error('Erro ao enviar handshake SSE (submissions):', { formId, error: err.message });
    }

    this.sendToClient(client, 'connected', { message: 'Stream de submissões ativo' });

    res.on('close', () => this.removeClient(formId, client));
    res.on('error', () => this.removeClient(formId, client));

    logger.info('SSE submission stream: cliente conectado', {
      userId,
      formId,
      totalInForm: this.clients.get(formId)!.length,
    });
  }

  private removeClient(formId: string, client: StreamClient): void {
    const list = this.clients.get(formId);
    if (!list) return;
    const idx = list.indexOf(client);
    if (idx > -1) list.splice(idx, 1);
    if (list.length === 0) this.clients.delete(formId);
  }

  /**
   * Notifica todos os clientes SSE conectados a um formulário.
   * Chamado diretamente pelas rotas de submissão (criar, editar, aprovar, deletar).
   */
  notify(formId: string, event: SubmissionEventType, data: Record<string, any>): void {
    const list = this.clients.get(formId);
    if (!list || list.length === 0) return;

    logger.info('SSE broadcast:', { formId, event, clients: list.length, submissionId: data['id'] });

    const dead: StreamClient[] = [];
    for (const client of list) {
      try {
        this.sendToClient(client, event, data);
      } catch {
        dead.push(client);
      }
    }
    for (const c of dead) this.removeClient(formId, c);
  }

  private sendToClient(client: StreamClient, event: string, data: any): void {
    const msg = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    client.response.write(msg);
    if (typeof (client.response as any).flush === 'function') {
      (client.response as any).flush();
    }
    client.lastPing = new Date();
  }

  private startPingInterval(): void {
    this.pingInterval = setInterval(() => {
      const now = new Date();
      const dead: Array<{ formId: string; client: StreamClient }> = [];

      this.clients.forEach((list, formId) => {
        for (const client of list) {
          try {
            client.response.write(`: ping ${now.toISOString()}\n\n`);
            if (typeof (client.response as any).flush === 'function') {
              (client.response as any).flush();
            }
            if (now.getTime() - client.lastPing.getTime() > 2 * 60 * 1000) {
              dead.push({ formId, client });
            }
          } catch {
            dead.push({ formId, client });
          }
        }
      });

      for (const { formId, client } of dead) this.removeClient(formId, client);
    }, 20_000);
  }

  getStats() {
    let totalClients = 0;
    this.clients.forEach((list) => { totalClients += list.length; });
    return { totalClients, activeFormIds: Array.from(this.clients.keys()) };
  }

  clearAll(): void {
    this.clients.clear();
    if (this.pingInterval) { clearInterval(this.pingInterval); this.pingInterval = null; }
  }
}

export const submissionStreamService = new SubmissionStreamService();
