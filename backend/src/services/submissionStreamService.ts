/**
 * Serviço SSE para transmitir mudanças em submissões (form_submissions) em tempo real.
 * O backend escuta o Supabase Realtime e repassa os eventos para clientes SSE
 * filtrados por formId, respeitando autenticação JWT existente.
 */

import { Response } from 'express';
import { logger } from '../utils/logger';
import { supabase } from '../lib/supabase';
import type { RealtimeChannel } from '@supabase/supabase-js';

interface StreamClient {
  userId: string;
  formId: string;
  response: Response;
  lastPing: Date;
}

class SubmissionStreamService {
  private clients: Map<string, StreamClient[]> = new Map();
  private channels: Map<string, RealtimeChannel> = new Map();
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
    this.ensureRealtimeChannel(formId);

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

    if (list.length === 0) {
      this.clients.delete(formId);
      this.teardownRealtimeChannel(formId);
    }
  }

  /**
   * Garante que existe um canal Supabase Realtime escutando a tabela para este formId.
   * Só cria o canal se houver pelo menos 1 cliente conectado.
   */
  private ensureRealtimeChannel(formId: string): void {
    if (this.channels.has(formId) || !supabase) return;

    const channel = supabase
      .channel(`submissions-${formId}`)
      .on(
        'postgres_changes' as any,
        {
          event: '*',
          schema: 'public',
          table: 'form_submissions',
          filter: `form_id=eq.${formId}`,
        },
        (payload: any) => {
          this.handleRealtimeEvent(formId, payload);
        }
      )
      .subscribe((status: string) => {
        logger.info(`Supabase Realtime [${formId}]: ${status}`);
      });

    this.channels.set(formId, channel);
  }

  private teardownRealtimeChannel(formId: string): void {
    const channel = this.channels.get(formId);
    if (channel && supabase) {
      supabase.removeChannel(channel);
      this.channels.delete(formId);
      logger.info(`Supabase Realtime canal removido: ${formId}`);
    }
  }

  private handleRealtimeEvent(formId: string, payload: any): void {
    const eventType = payload.eventType; // INSERT | UPDATE | DELETE
    const newRecord = payload.new;
    const oldRecord = payload.old;

    const sseEvent =
      eventType === 'INSERT' ? 'submission:new' :
      eventType === 'UPDATE' ? 'submission:updated' :
      eventType === 'DELETE' ? 'submission:deleted' : null;

    if (!sseEvent) return;

    const data: any = { eventType };

    if (eventType === 'DELETE') {
      data.id = oldRecord?.id;
    } else {
      data.id = newRecord?.id;
      data.status = newRecord?.status;
      data.source = newRecord?.source;
      data.submittedBy = newRecord?.submitted_by;
      data.submissionData = newRecord?.submission_data;
      data.createdAt = newRecord?.created_at;
      data.updatedAt = newRecord?.updated_at;
      data.isApproved = newRecord?.is_approved;
      data.approvedBy = newRecord?.approved_by;
      data.approvedAt = newRecord?.approved_at;
      data.rejectedBy = newRecord?.rejected_by;
      data.rejectedAt = newRecord?.rejected_at;
    }

    this.broadcast(formId, sseEvent, data);
  }

  private broadcast(formId: string, event: string, data: any): void {
    const list = this.clients.get(formId);
    if (!list || list.length === 0) return;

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
    return { totalClients, activeChannels: this.channels.size };
  }

  clearAll(): void {
    this.channels.forEach((ch) => { if (supabase) supabase.removeChannel(ch); });
    this.channels.clear();
    this.clients.clear();
    if (this.pingInterval) { clearInterval(this.pingInterval); this.pingInterval = null; }
  }
}

export const submissionStreamService = new SubmissionStreamService();
