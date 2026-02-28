/**
 * GoTo (GoTo Connect) — click-to-call e mensagens manuais do cobrador.
 * Suporta: (1) Webhook externo (n8n) para iniciar chamada/envio, (2) Fallback dial (tel:) para o front.
 * Ref.: docs/REGUA_COBRANCA.md §4.4, §5.3
 */

import axios, { AxiosInstance } from 'axios';
import { randomUUID } from 'crypto';
import { logger } from '../../utils/logger';

export interface InitiateCallPayload {
  userId: string;
  tituloId: string;
  telefoneDestino: string;
}

export interface InitiateCallResult {
  success: boolean;
  callId?: string;
  dialNumber?: string;
  error?: string;
}

export interface SendMessagePayload {
  userId: string;
  tituloId: string;
  canal: 'WHATSAPP' | 'SMS';
  destinatario: string;
  texto?: string;
  templateId?: string;
}

export interface SendMessageResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

export interface IGoToService {
  initiateCall(payload: InitiateCallPayload): Promise<InitiateCallResult>;
  sendMessage(payload: SendMessagePayload): Promise<SendMessageResult>;
}

/** Normaliza número para E.164 (ex.: 11999999999 -> +5511999999999). */
function normalizeDialNumber(telefone: string): string {
  const digits = telefone.replace(/\D/g, '');
  if (digits.length === 10 && digits.startsWith('1')) return `+55${digits}`;
  if (digits.length === 11 && digits.startsWith('1')) return `+55${digits}`;
  if (digits.startsWith('55')) return `+${digits}`;
  return `+55${digits}`;
}

/**
 * Adapter real: chama webhook externo (n8n) para click-to-call ou retorna número para discagem (tel:).
 * Variáveis: GOTO_CLICK_TO_CALL_WEBHOOK_URL, GOTO_SEND_MESSAGE_WEBHOOK_URL, GOTO_ACCESS_TOKEN (opcional para auth do webhook).
 */
export class GoToConnectAdapter implements IGoToService {
  private readonly clickToCallUrl: string | undefined;
  private readonly sendMessageUrl: string | undefined;
  private readonly http: AxiosInstance;

  constructor() {
    this.clickToCallUrl = process.env['GOTO_CLICK_TO_CALL_WEBHOOK_URL'] || process.env['GOTO_WEBHOOK_CALL_URL'];
    this.sendMessageUrl = process.env['GOTO_SEND_MESSAGE_WEBHOOK_URL'] || process.env['GOTO_WEBHOOK_MESSAGE_URL'];
    this.http = axios.create({
      timeout: 15_000,
      headers: { 'Content-Type': 'application/json' },
    });
    const token = process.env['GOTO_ACCESS_TOKEN'] || process.env['GOTO_WEBHOOK_SECRET'];
    if (token) this.http.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  }

  async initiateCall(payload: InitiateCallPayload): Promise<InitiateCallResult> {
    const dialNumber = normalizeDialNumber(payload.telefoneDestino);

    if (this.clickToCallUrl) {
      try {
        const res = await this.http.post(this.clickToCallUrl, {
          userId: payload.userId,
          tituloId: payload.tituloId,
          telefoneDestino: dialNumber,
        });
        const callId = res.data?.callId ?? res.data?.call_id ?? res.data?.id;
        if (callId) {
          return { success: true, callId: String(callId), dialNumber };
        }
        return { success: true, callId: `webhook-${randomUUID()}`, dialNumber };
      } catch (err: any) {
        logger.warn('[GoTo] Webhook click-to-call falhou', { url: this.clickToCallUrl, err: err?.message });
        return { success: true, callId: `dial-${randomUUID()}`, dialNumber };
      }
    }

    if (process.env['GOTO_CLIENT_ID']) {
      return { success: true, callId: `dial-${randomUUID()}`, dialNumber };
    }

    return { success: false, error: 'GoTo não configurado (configure GOTO_CLICK_TO_CALL_WEBHOOK_URL ou GOTO_CLIENT_ID)' };
  }

  async sendMessage(payload: SendMessagePayload): Promise<SendMessageResult> {
    if (this.sendMessageUrl) {
      try {
        const res = await this.http.post(this.sendMessageUrl, {
          userId: payload.userId,
          tituloId: payload.tituloId,
          canal: payload.canal,
          destinatario: payload.destinatario,
          texto: payload.texto,
          templateId: payload.templateId,
        });
        const messageId = res.data?.messageId ?? res.data?.message_id ?? res.data?.id;
        if (messageId) return { success: true, messageId: String(messageId) };
        return { success: true, messageId: `msg-${randomUUID()}` };
      } catch (err: any) {
        logger.warn('[GoTo] Webhook send-message falhou', { url: this.sendMessageUrl, err: err?.message });
        return { success: false, error: err?.message ?? 'Falha ao enviar mensagem' };
      }
    }

    if (process.env['GOTO_MESSAGING_ENABLED']) {
      return { success: false, error: 'Configure GOTO_SEND_MESSAGE_WEBHOOK_URL para envio de mensagens' };
    }
    return { success: false, error: 'GoTo mensagens não configurado' };
  }
}

/** Stub: retorna erro quando nada está configurado. */
export class GoToServiceStub implements IGoToService {
  async initiateCall(_payload: InitiateCallPayload): Promise<InitiateCallResult> {
    return { success: false, error: 'GoTo não configurado (stub)' };
  }

  async sendMessage(_payload: SendMessagePayload): Promise<SendMessageResult> {
    return { success: false, error: 'GoTo mensagens não configurado (stub)' };
  }
}

let _instance: IGoToService | null = null;

export function getGoToService(): IGoToService {
  if (!_instance) {
    const hasConfig =
      process.env['GOTO_CLIENT_ID'] ||
      process.env['GOTO_CLICK_TO_CALL_WEBHOOK_URL'] ||
      process.env['GOTO_WEBHOOK_CALL_URL'];
    _instance = hasConfig ? new GoToConnectAdapter() : new GoToServiceStub();
  }
  return _instance;
}

export function setGoToService(service: IGoToService): void {
  _instance = service;
}
