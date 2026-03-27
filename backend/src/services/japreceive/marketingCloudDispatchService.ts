/**
 * Salesforce Marketing Cloud — disparo automático (e-mail e WhatsApp).
 * Suporta webhook externo (n8n) para delegar envio ao MC; senão stub.
 * Ref.: docs/REGUA_COBRANCA.md §4.3, §5.2
 */

import axios, { AxiosInstance } from 'axios';
import { logger } from '../../utils/logger';

export interface DispatchPayload {
  tituloId: string;
  etapaCode: string;
  idempotencyKey: string;
  canal: 'EMAIL' | 'WHATSAPP';
  destinatario: string;
  templateId?: string;
  variaveis?: Record<string, string>;
}

export interface DispatchResult {
  success: boolean;
  providerMessageId?: string;
  error?: string;
}

export interface IMarketingCloudDispatchService {
  sendEmail(payload: DispatchPayload): Promise<DispatchResult>;
  sendWhatsApp(payload: DispatchPayload): Promise<DispatchResult>;
}

/**
 * Adapter que envia payload para um webhook (n8n / MC proxy); o webhook chama a API do MC.
 * Variáveis: MARKETING_CLOUD_DISPATCH_WEBHOOK_URL, MARKETING_CLOUD_ACCESS_TOKEN (opcional).
 */
export class MarketingCloudDispatchAdapter implements IMarketingCloudDispatchService {
  private readonly webhookUrl: string;
  private readonly http: AxiosInstance;

  constructor() {
    const url =
      process.env['MARKETING_CLOUD_DISPATCH_WEBHOOK_URL'] ||
      process.env['MC_DISPATCH_WEBHOOK_URL'];
    if (!url) throw new Error('MARKETING_CLOUD_DISPATCH_WEBHOOK_URL não configurado');
    this.webhookUrl = url;
    this.http = axios.create({
      timeout: 20_000,
      headers: { 'Content-Type': 'application/json' },
    });
    const token =
      process.env['MARKETING_CLOUD_ACCESS_TOKEN'] ||
      process.env['MC_WEBHOOK_SECRET'];
    if (token) this.http.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  }

  private async dispatch(payload: DispatchPayload, tipo: 'EMAIL' | 'WHATSAPP'): Promise<DispatchResult> {
    try {
      const res = await this.http.post(this.webhookUrl, {
        ...payload,
        tipo,
      });
      const providerMessageId =
        res.data?.providerMessageId ??
        res.data?.provider_message_id ??
        res.data?.messageId ??
        res.data?.message_id;
      return {
        success: true,
        ...(providerMessageId ? { providerMessageId: String(providerMessageId) } : {}),
      };
    } catch (err: any) {
      logger.warn('[Marketing Cloud] Dispatch falhou', {
        etapaCode: payload.etapaCode,
        canal: payload.canal,
        err: err?.message,
      });
      return { success: false, error: err?.message ?? 'Falha ao disparar' };
    }
  }

  async sendEmail(payload: DispatchPayload): Promise<DispatchResult> {
    return this.dispatch({ ...payload, canal: 'EMAIL' }, 'EMAIL');
  }

  async sendWhatsApp(payload: DispatchPayload): Promise<DispatchResult> {
    return this.dispatch({ ...payload, canal: 'WHATSAPP' }, 'WHATSAPP');
  }
}

/**
 * Stub: não envia; retorna success false até webhook ou integração real.
 */
export class MarketingCloudDispatchStub implements IMarketingCloudDispatchService {
  async sendEmail(_payload: DispatchPayload): Promise<DispatchResult> {
    if (!process.env['MARKETING_CLOUD_CLIENT_ID']) {
      return { success: false, error: 'Marketing Cloud não configurado (stub)' };
    }
    return { success: false, error: 'Configure MARKETING_CLOUD_DISPATCH_WEBHOOK_URL para disparos' };
  }

  async sendWhatsApp(_payload: DispatchPayload): Promise<DispatchResult> {
    if (!process.env['MARKETING_CLOUD_WHATSAPP_ENABLED']) {
      return { success: false, error: 'WhatsApp via Marketing Cloud não configurado (stub)' };
    }
    return { success: false, error: 'Configure MARKETING_CLOUD_DISPATCH_WEBHOOK_URL para disparos' };
  }
}

let _instance: IMarketingCloudDispatchService | null = null;

/**
 * Factory: Resend tem prioridade (Fase 1). Se RESEND_API_KEY estiver presente,
 * usa ResendDispatchAdapter; senão, tenta MC webhook; senão, stub.
 */
export function getMarketingCloudDispatch(): IMarketingCloudDispatchService {
  if (!_instance) {
    const resendKey = process.env['RESEND_API_KEY'];
    if (resendKey) {
      try {
        const { ResendDispatchAdapter } = require('./resendDispatchService');
        _instance = new ResendDispatchAdapter();
        logger.info('[Dispatch] Usando ResendDispatchAdapter (Fase 1)');
      } catch (err: any) {
        logger.warn('[Dispatch] Falha ao iniciar Resend, caindo para MC/stub', { err: err?.message });
        _instance = null;
      }
    }
    if (!_instance) {
      const url =
        process.env['MARKETING_CLOUD_DISPATCH_WEBHOOK_URL'] ||
        process.env['MC_DISPATCH_WEBHOOK_URL'];
      try {
        _instance = url ? new MarketingCloudDispatchAdapter() : new MarketingCloudDispatchStub();
      } catch {
        _instance = new MarketingCloudDispatchStub();
      }
    }
  }
  return _instance;
}

export function setMarketingCloudDispatch(service: IMarketingCloudDispatchService): void {
  _instance = service;
}
