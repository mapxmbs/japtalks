/**
 * GoTo (GoTo Connect) — click-to-call e mensagens manuais do cobrador.
 * Suporta: (1) Webhook externo (n8n) para iniciar chamada/envio, (2) Fallback dial (tel:) para o front.
 * Ref.: docs/REGUA_COBRANCA.md §4.4, §5.3
 */

import axios, { AxiosInstance } from 'axios';
import { randomUUID } from 'crypto';
import fs from 'fs';
import path from 'path';
import { logger } from '../../utils/logger';
import { getAccessToken } from './gotoAuthService';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(s: string): boolean {
  return UUID_RE.test(s);
}

/** Aceita só pares chave/valor UUID (ignora comentários/meta no JSON). */
function parseLineMapObject(obj: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return out;
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    if (!isUuid(k) || typeof v !== 'string' || !isUuid(v)) continue;
    out[k.toLowerCase()] = v;
  }
  return out;
}

let cachedLineMap: Record<string, string> | null = null;

function loadLineMapFromFile(filePath: string): Record<string, string> {
  try {
    if (!fs.existsSync(filePath)) return {};
    const raw = fs.readFileSync(filePath, { encoding: 'utf-8' });
    return parseLineMapObject(JSON.parse(raw) as unknown);
  } catch (e: any) {
    logger.warn('[GoTo] Falha ao ler mapa de linhas', { path: filePath, message: e?.message });
    return {};
  }
}

function loadLineMapFromEnv(): Record<string, string> {
  const raw = process.env['GOTO_LINE_BY_USER_JSON']?.trim();
  if (!raw) return {};
  try {
    return parseLineMapObject(JSON.parse(raw) as unknown);
  } catch (e: any) {
    logger.warn('[GoTo] GOTO_LINE_BY_USER_JSON inválido', { message: e?.message });
    return {};
  }
}

function getLineMap(): Record<string, string> {
  if (cachedLineMap) return cachedLineMap;
  const defaultFile = path.join(__dirname, '../../../data/goto-line-map.json');
  const filePath = process.env['GOTO_LINE_MAP_FILE']?.trim() || defaultFile;
  const fromFile = loadLineMapFromFile(filePath);
  const fromEnv = loadLineMapFromEnv();
  cachedLineMap = { ...fromFile, ...fromEnv };
  return cachedLineMap;
}

/** Zera cache (útil em testes ou após alterar env/arquivo em runtime). */
export function resetGoToLineMapCache(): void {
  cachedLineMap = null;
}

/**
 * lineId para POST /calls/v2/calls: mapa User.id (JAPHub) → lines[].id (GoTo).
 * Depois tenta GOTO_LINE_ID (fallback global).
 */
function resolveLineIdForJapUser(japUserId: string): string | undefined {
  const map = getLineMap();
  const fromMap = map[japUserId.toLowerCase()];
  if (fromMap) return fromMap;
  const fallback = process.env['GOTO_LINE_ID']?.trim();
  return fallback || undefined;
}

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
export function normalizeDialNumber(telefone: string): string {
  const digits = telefone.replace(/\D/g, '');
  // Já com código de país (55) + DDD + número: 12 dígitos (fixo) ou 13 (celular)
  if (digits.length >= 12 && digits.startsWith('55')) return `+${digits}`;
  // DDD + número sem código de país: 10 dígitos (fixo) ou 11 (celular)
  if (digits.length === 10 || digits.length === 11) return `+55${digits}`;
  // Fallback: assume BR
  return `+55${digits}`;
}

/**
 * Adapter real: chama diretamente a API GoTo Connect (calls + messaging).
 * Mantém fallback para discagem manual (tel:) quando a API não estiver disponível.
 */
export class GoToConnectAdapter implements IGoToService {
  private readonly http: AxiosInstance;

  constructor() {
    this.http = axios.create({
      timeout: 15_000,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  async initiateCall(payload: InitiateCallPayload): Promise<InitiateCallResult> {
    const dialNumber = normalizeDialNumber(payload.telefoneDestino);

    try {
      const token = await getAccessToken();
      /** UUID da linha (ramal) — GET /users/v1/users → lines[].id. Não confundir com number (ex. 7193). */
      const lineId = resolveLineIdForJapUser(payload.userId);
      if (!lineId) {
        logger.warn('[GoTo] Sem lineId para o usuário (mapa goto-line-map / GOTO_LINE_BY_USER_JSON / GOTO_LINE_ID); fallback tel:', {
          userId: payload.userId,
        });
        return { success: true, callId: `dial-${randomUUID()}`, dialNumber };
      }

      const res = await this.http.post(
        'https://api.goto.com/calls/v2/calls',
        {
          dialString: dialNumber,
          from: { lineId },
          custom: {
            japReceive: {
              userId: payload.userId,
              tituloId: payload.tituloId,
            },
          },
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
          },
        },
      );

      const data = res.data as { initiatorId?: string; id?: string; callId?: string };
      const callId =
        data?.initiatorId ?? data?.id ?? data?.callId ?? `call-${randomUUID()}`;
      return { success: true, callId: String(callId), dialNumber };
    } catch (err: any) {
      logger.error('[GoTo] Falha ao iniciar chamada via API', { message: err?.message });
      if (process.env['GOTO_CLIENT_ID']) {
        return { success: true, callId: `dial-${randomUUID()}`, dialNumber };
      }
      return { success: false, error: err?.message ?? 'Falha ao iniciar chamada na GoTo' };
    }
  }

  async sendMessage(payload: SendMessagePayload): Promise<SendMessageResult> {
    try {
      const token = await getAccessToken();
      const fromNumber = process.env['GOTO_MESSAGING_FROM'];
      if (!fromNumber) {
        return { success: false, error: 'GOTO_MESSAGING_FROM não configurado' };
      }

      const channel = payload.canal === 'SMS' ? 'sms' : 'whatsapp';
      const body = payload.texto && payload.texto.trim().length > 0 ? payload.texto : undefined;

      const res = await this.http.post(
        'https://api.goto.com/messaging/v1/messages',
        {
          to: payload.destinatario,
          from: fromNumber,
          body,
          channel,
          custom: {
            japReceive: {
              userId: payload.userId,
              tituloId: payload.tituloId,
            },
          },
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const messageId = res.data?.id ?? res.data?.messageId ?? res.data?.message_id ?? `msg-${randomUUID()}`;
      return { success: true, messageId: String(messageId) };
    } catch (err: any) {
      logger.error('[GoTo] Falha ao enviar mensagem via API', { message: err?.message });
      return { success: false, error: err?.message ?? 'Falha ao enviar mensagem na GoTo' };
    }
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
