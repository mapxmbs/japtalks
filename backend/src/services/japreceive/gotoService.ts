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

/** UUID da linha GoTo do usuário JAP (mapa + fallback global). Para filtrar histórico por cobrador. */
export function getGoToLineIdForJapUser(japUserId: string): string | undefined {
  return resolveLineIdForJapUser(japUserId);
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

export interface GoToCallHistoryItem {
  callId: string;
  tituloId?: string;
  userId?: string;
  /** Início da ligação (ISO) — alinhado à coluna "Início" da GoTo */
  startedAt?: string;
  /** Fim da ligação (ISO), quando o relatório envia */
  endedAt?: string;
  /** Duração em segundos (callEnded - callCreated) */
  durationSeconds?: number;
  direction?: string;
  status?: string;
  /** Tipo exibido na GoTo (relatório é voz); reservado p/ futuras integrações */
  tipo?: string;
  /** Dígitos do número externo (destino/origem), p/ cruzar com telefone do título quando a API não envia custom.japReceive */
  remoteDigits?: string;
  /** Texto estilo painel GoTo: "Para: +55..." (saída) ou "De: +55..." (entrada) */
  peerLabel?: string;
  /** Ramal/extensão da linha do agente no relatório, quando existir */
  extensionNumber?: string;
  /** Nome do agente na linha (ex.: coluna nome_usuario no Supabase) */
  userName?: string;
  /** MOS ou score 1–5 quando presente em callStates do relatório detalhado */
  qualityScore?: number;
  qualityLabel?: string;
  /** Linha GoTo (agente) — filtro por usuário JAP via mapa lineId */
  lineId?: string;
  /** Entrada | Saída (espelho da coluna Direção da GoTo) */
  directionLabel?: string;
  /** Duração HH:MM:SS como no painel GoTo */
  durationHms?: string;
}

/** Mantém só ligações em que o participante LINE (agente) bate com a linha do cobrador. */
export function filterGoToHistoryByLineId(
  items: GoToCallHistoryItem[],
  lineId: string | undefined,
  limit: number,
): GoToCallHistoryItem[] {
  if (!lineId?.trim()) return [];
  const norm = lineId.trim().toLowerCase();
  return items.filter((i) => (i.lineId ?? '').trim().toLowerCase() === norm).slice(0, limit);
}

function isDefined<T>(value: T | null | undefined): value is T {
  return value !== null && value !== undefined;
}

/** Apenas dígitos (para cruzar telefone título x relatório GoTo). */
export function digitsOnly(telefone: string | null | undefined): string {
  if (!telefone || typeof telefone !== 'string') return '';
  return telefone.replace(/\D/g, '');
}

/**
 * Verifica se o telefone do título corresponde ao número vindo do Call Events Report
 * (tolerância a DDI/DDD: compara sufixos de 8–11 dígitos).
 */
export function tituloDigitsMatchRemote(tituloDigits: string, remoteDigits: string): boolean {
  const t = digitsOnly(tituloDigits);
  const r = digitsOnly(remoteDigits);
  if (!t || !r) return false;
  if (t === r) return true;
  const tail = (s: string, n: number) => s.slice(Math.max(0, s.length - n));
  for (const len of [11, 10, 9, 8]) {
    if (t.length >= len && r.length >= len && tail(t, len) === tail(r, len)) return true;
  }
  return false;
}

function extractDigitsFromUnknown(v: unknown): string | undefined {
  if (typeof v !== 'string' || !/\d/.test(v)) return undefined;
  const d = digitsOnly(v);
  return d.length >= 8 ? d : undefined;
}

/** Percorre participantes do relatório GoTo e obtém dígitos do número externo (PHONE_NUMBER / callee). */
function extractRemoteDigitsFromReportRow(row: Record<string, unknown>): string | undefined {
  const participants = row['participants'];
  if (Array.isArray(participants)) {
    for (const p of participants) {
      if (!p || typeof p !== 'object') continue;
      const po = p as Record<string, unknown>;
      const t = po['type'];
      if (t && typeof t === 'object') {
        const to = t as Record<string, unknown>;
        const kind = String(to['value'] ?? to['name'] ?? '').toUpperCase();
        const n = extractDigitsFromUnknown(to['number']);
        if (n && (kind.includes('PHONE') || kind.includes('NUMBER'))) return n;
        const callee = to['callee'];
        if (callee && typeof callee === 'object') {
          const cn = extractDigitsFromUnknown((callee as Record<string, unknown>)['number']);
          if (cn) return cn;
        }
      }
      const direct = extractDigitsFromUnknown(po['number']);
      if (direct) return direct;
    }
  }
  return undefined;
}

function extractAgentLineIdFromReportRow(row: Record<string, unknown>): string | undefined {
  const participants = row['participants'];
  if (!Array.isArray(participants)) return undefined;
  for (const p of participants) {
    if (!p || typeof p !== 'object') continue;
    const po = p as Record<string, unknown>;
    const t = po['type'];
    if (t && typeof t === 'object') {
      const to = t as Record<string, unknown>;
      const kind = String(to['value'] ?? '').toUpperCase();
      if (kind === 'LINE' && typeof to['lineId'] === 'string') return to['lineId'];
    }
  }
  return undefined;
}

function extractAgentExtensionFromReportRow(row: Record<string, unknown>): string | undefined {
  const participants = row['participants'];
  if (!Array.isArray(participants)) return undefined;
  for (const p of participants) {
    if (!p || typeof p !== 'object') continue;
    const po = p as Record<string, unknown>;
    const t = po['type'];
    if (t && typeof t === 'object') {
      const to = t as Record<string, unknown>;
      const kind = String(to['value'] ?? '').toUpperCase();
      if (kind === 'LINE') {
        const ext = to['extensionNumber'];
        if (typeof ext === 'string' && ext.trim() !== '') return ext.trim();
      }
    }
  }
  return undefined;
}

function computeDurationSeconds(callCreated?: string, callEnded?: string): number | undefined {
  if (!callCreated || !callEnded) return undefined;
  const a = Date.parse(callCreated);
  const b = Date.parse(callEnded);
  if (!Number.isFinite(a) || !Number.isFinite(b) || b < a) return undefined;
  return Math.round((b - a) / 1000);
}

function formatDurationHms(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

function mapDirectionLabelPt(directionRaw: string | undefined): string | undefined {
  const d = (directionRaw ?? '').toUpperCase();
  if (d.includes('OUT')) return 'Saída';
  if (d.includes('IN')) return 'Entrada';
  return undefined;
}

/** Rótulo estilo UI GoTo: "Para:" saída, "De:" entrada. */
function buildPeerLabel(directionRaw: string | undefined, remoteDigits: string | undefined): string | undefined {
  if (!remoteDigits) return undefined;
  const formatted = normalizeDialNumber(remoteDigits);
  const d = (directionRaw ?? '').toUpperCase();
  if (d.includes('OUT')) return `Para: ${formatted}`;
  if (d.includes('IN')) return `De: ${formatted}`;
  return `Contato: ${formatted}`;
}

function deepFindMosScore(obj: unknown, depth: number): number | undefined {
  if (depth > 10) return undefined;
  if (typeof obj === 'number' && obj >= 1 && obj <= 5) return obj;
  if (!obj || typeof obj !== 'object') return undefined;
  if (Array.isArray(obj)) {
    for (const x of obj) {
      const m = deepFindMosScore(x, depth + 1);
      if (m !== undefined) return m;
    }
    return undefined;
  }
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    const kl = k.toLowerCase();
    if (kl.includes('mos') || kl.includes('quality') || kl.includes('score') || kl.includes('opinion')) {
      const m = deepFindMosScore(v, depth + 1);
      if (m !== undefined) return m;
    }
  }
  return undefined;
}

function extractQualityFromReportRow(row: Record<string, unknown>): { qualityScore?: number; qualityLabel?: string } {
  const states = row['callStates'];
  if (!Array.isArray(states)) return {};
  const mos = deepFindMosScore(states, 0);
  if (mos === undefined) return {};
  return {
    qualityScore: mos,
    qualityLabel: mos >= 4 ? 'Boa' : mos >= 3 ? 'Regular' : 'Ruim',
  };
}

function enrichItemFromReportRow(
  row: Record<string, unknown>,
  base: GoToCallHistoryItem,
): GoToCallHistoryItem {
  const callCreated = typeof row['callCreated'] === 'string' ? row['callCreated'] : undefined;
  const callEnded = typeof row['callEnded'] === 'string' ? row['callEnded'] : undefined;
  const direction = typeof row['direction'] === 'string' ? row['direction'] : base.direction;
  const remoteDigits = extractRemoteDigitsFromReportRow(row) ?? base.remoteDigits;
  const lineId = extractAgentLineIdFromReportRow(row) ?? base.lineId;
  const extensionNumber = extractAgentExtensionFromReportRow(row);
  const durationSeconds = computeDurationSeconds(callCreated, callEnded);
  const peerLabel = buildPeerLabel(direction, remoteDigits);
  const quality = extractQualityFromReportRow(row);
  const startedAt = callCreated ?? callEnded ?? base.startedAt;
  const directionLabel = mapDirectionLabelPt(direction);
  const durationHms =
    durationSeconds !== undefined ? formatDurationHms(durationSeconds) : undefined;
  const out: GoToCallHistoryItem = {
    ...base,
    ...(startedAt !== undefined ? { startedAt } : {}),
    ...(callEnded !== undefined ? { endedAt: callEnded } : {}),
    ...(durationSeconds !== undefined ? { durationSeconds } : {}),
    ...(durationHms !== undefined ? { durationHms } : {}),
    ...(direction !== undefined ? { direction } : {}),
    ...(directionLabel !== undefined ? { directionLabel } : {}),
    ...(remoteDigits !== undefined ? { remoteDigits } : {}),
    ...(lineId !== undefined ? { lineId } : {}),
    ...(extensionNumber !== undefined ? { extensionNumber } : {}),
    ...(peerLabel !== undefined ? { peerLabel } : {}),
    tipo: 'VOICE',
    ...(quality.qualityScore !== undefined ? { qualityScore: quality.qualityScore } : {}),
    ...(quality.qualityLabel !== undefined ? { qualityLabel: quality.qualityLabel } : {}),
  };
  return out;
}

export interface IGoToService {
  initiateCall(payload: InitiateCallPayload): Promise<InitiateCallResult>;
  sendMessage(payload: SendMessagePayload): Promise<SendMessageResult>;
  listCallHistory(limit?: number): Promise<GoToCallHistoryItem[]>;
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
  private static cachedHistory: { fetchedAt: number; items: GoToCallHistoryItem[] } | null = null;
  private static inFlightHistory: Promise<GoToCallHistoryItem[]> | null = null;

  constructor() {
    this.http = axios.create({
      timeout: 15_000,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  private getAxiosErrorMeta(err: any): {
    status?: number;
    endpoint?: string;
    providerCode?: string;
    requestId?: string;
    message: string;
  } {
    const status = err?.response?.status;
    const endpoint = err?.config?.url;
    const providerCode = err?.response?.data?.errorCode ?? err?.response?.data?.code;
    const requestId = err?.response?.headers?.['x-request-id'] ?? err?.response?.headers?.['x-correlation-id'];
    const message = err?.response?.data?.message ?? err?.message ?? 'Erro desconhecido';
    return { ...(status ? { status } : {}), ...(endpoint ? { endpoint } : {}), ...(providerCode ? { providerCode } : {}), ...(requestId ? { requestId } : {}), message };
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
      const meta = this.getAxiosErrorMeta(err);
      logger.error('[GoTo] Falha ao iniciar chamada via API', meta);
      return { success: false, error: meta.message };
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
      const meta = this.getAxiosErrorMeta(err);
      logger.error('[GoTo] Falha ao enviar mensagem via API', meta);
      return { success: false, error: meta.message };
    }
  }

  /**
   * Histórico “oficial” quando GET /calls/v2/calls não existe (405) ou vem vazio.
   * Ref.: https://developer.goto.com/guides/GoToConnect/16_CallEventsReport/
   * Requer GOTO_ACCOUNT_KEY e escopo OAuth com cr.v1.read (reautorizar após alterar GOTO_SCOPE).
   */
  private async listCallHistoryFromReportSummaries(token: string, limit: number): Promise<GoToCallHistoryItem[]> {
    const accountKey = process.env['GOTO_ACCOUNT_KEY']?.trim();
    if (!accountKey) {
      logger.info('[GoTo] Call Events Report: GOTO_ACCOUNT_KEY ausente; sem pull do relatório');
      return [];
    }
    const cap = Math.max(50, Math.min(limit, 1000));
    const daysRaw = Number(process.env['GOTO_REPORT_DAYS'] ?? 14);
    const days = Number.isFinite(daysRaw) ? Math.min(90, Math.max(1, daysRaw)) : 14;
    const end = new Date();
    const start = new Date(end.getTime() - days * 86_400_000);
    const pageSize = Math.min(100, Math.max(10, cap));
    const out: GoToCallHistoryItem[] = [];
    let nextPageMarker: string | undefined;

    try {
      do {
        const params: Record<string, string> = {
          accountKey,
          startTime: start.toISOString(),
          endTime: end.toISOString(),
          pageSize: String(pageSize),
        };
        if (nextPageMarker) params['nextPageMarker'] = nextPageMarker;

        const res = await this.http.get('https://api.goto.com/call-events-report/v1/report-summaries', {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
          },
          params,
        });

        const root = res.data as Record<string, unknown>;
        const rawItems = Array.isArray(root['items']) ? (root['items'] as unknown[]) : [];
        const markerRaw = root['nextPageMarker'];
        nextPageMarker = typeof markerRaw === 'string' && markerRaw.trim() !== '' ? markerRaw : undefined;

        for (const item of rawItems) {
          const row = (item ?? {}) as Record<string, unknown>;
          const conversationSpaceId = String(row['conversationSpaceId'] ?? '').trim();
          if (!conversationSpaceId) continue;
          const base: GoToCallHistoryItem =
            typeof row['callEnded'] === 'string'
              ? { callId: `cer-${conversationSpaceId}`, status: 'ENDED' }
              : { callId: `cer-${conversationSpaceId}` };
          out.push(enrichItemFromReportRow(row, base));
          if (out.length >= cap) break;
        }
        if (out.length >= cap) break;
      } while (nextPageMarker);
    } catch (err: any) {
      const meta = this.getAxiosErrorMeta(err);
      if (meta.status === 403) {
        logger.warn(
          '[GoTo] Call Events Report 403 — veja GET /api/japreceive/admin/goto/diagnostico. Causas frequentes: (1) usuário OAuth não é super admin da conta GoTo; (2) GOTO_ACCOUNT_KEY não é o key da conta do token; (3) faltam escopos cr.v1.read + call-events.v1.notifications.manage no client + GOTO_SCOPE + nova autorização.',
          meta,
        );
      } else {
        logger.warn('[GoTo] Falha ao listar Call Events Report (report-summaries)', meta);
      }
      return [];
    }

    if (out.length > 0) {
      logger.info('[GoTo] Histórico preenchido via call-events-report/v1/report-summaries', {
        count: out.length,
        accountKey: `${accountKey.slice(0, 4)}…`,
      });
    }

    const enrichFlag = process.env['GOTO_REPORT_FETCH_FULL']?.trim().toLowerCase();
    const shouldEnrich =
      enrichFlag === undefined || enrichFlag === ''
        ? true
        : enrichFlag === '1' || enrichFlag === 'true' || enrichFlag === 'yes';
    if (shouldEnrich && out.length > 0) {
      const maxRaw = Number(process.env['GOTO_REPORT_ENRICH_MAX'] ?? 120);
      const maxEnrich = Math.min(80, Math.max(1, Number.isFinite(maxRaw) ? maxRaw : 25), out.length);
      let enriched = 0;
      for (const entry of out) {
        if (!entry.callId.startsWith('cer-')) continue;
        const reportKey = entry.callId.slice(4);
        if (!reportKey) continue;
        try {
          const detail = await this.http.get(
            `https://api.goto.com/call-events-report/v1/reports/${encodeURIComponent(reportKey)}`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
                Accept: 'application/json',
              },
            },
          );
          const row = detail.data as Record<string, unknown>;
          const merged = enrichItemFromReportRow(row, { ...entry });
          Object.assign(entry, merged);
          enriched++;
          if (enriched >= maxEnrich) break;
        } catch {
          // ID do relatório pode diferir do conversationSpaceId em algumas contas
        }
      }
      if (enriched > 0) {
        logger.info('[GoTo] Call Events Report: GET /reports/{id} aplicado', { enriched });
      }
    }

    return out;
  }

  async listCallHistory(limit = 300): Promise<GoToCallHistoryItem[]> {
    const itemLimit = Math.max(50, Math.min(limit, 1000));
    const cacheMsRaw = Number(process.env['GOTO_HISTORY_CACHE_MS'] ?? 45_000);
    const cacheMs = Number.isFinite(cacheMsRaw) ? Math.max(5_000, cacheMsRaw) : 45_000;
    const now = Date.now();
    const cached = GoToConnectAdapter.cachedHistory;
    if (cached && now - cached.fetchedAt <= cacheMs) {
      return cached.items.slice(0, itemLimit);
    }
    if (GoToConnectAdapter.inFlightHistory) {
      const shared = await GoToConnectAdapter.inFlightHistory;
      return shared.slice(0, itemLimit);
    }
    try {
      GoToConnectAdapter.inFlightHistory = (async () => {
        const token = await getAccessToken();
        let fromV2: GoToCallHistoryItem[] = [];
        try {
          const res = await this.http.get('https://api.goto.com/calls/v2/calls', {
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: 'application/json',
            },
            params: { limit: itemLimit },
          });

          const root = res.data as Record<string, unknown>;
          const rawItems =
            (Array.isArray(root) ? root : null) ??
            (Array.isArray(root['items']) ? (root['items'] as unknown[]) : null) ??
            (Array.isArray(root['calls']) ? (root['calls'] as unknown[]) : null) ??
            (Array.isArray(root['records']) ? (root['records'] as unknown[]) : null) ??
            [];

          fromV2 = rawItems
            .map((item) => {
              const row = (item ?? {}) as Record<string, any>;
              const custom = (row['custom'] ?? {}) as Record<string, any>;
              const jap = (custom['japReceive'] ?? {}) as Record<string, any>;
              const callId = String(row['id'] ?? row['callId'] ?? row['initiatorId'] ?? '').trim();
              if (!callId) return null;
              const startedAt =
                (typeof row['startTime'] === 'string' ? row['startTime'] : undefined) ??
                (typeof row['createdAt'] === 'string' ? row['createdAt'] : undefined);
              const out: GoToCallHistoryItem = {
                callId,
                ...(typeof jap['tituloId'] === 'string' ? { tituloId: jap['tituloId'] } : {}),
                ...(typeof jap['userId'] === 'string' ? { userId: jap['userId'] } : {}),
                ...(startedAt !== undefined ? { startedAt } : {}),
                ...(typeof row['direction'] === 'string' ? { direction: row['direction'] } : {}),
                ...(typeof row['status'] === 'string' ? { status: row['status'] } : {}),
              };
              return out;
            })
            .filter(isDefined);
        } catch (v2Err: any) {
          const meta = this.getAxiosErrorMeta(v2Err);
          if (meta.status === 405) {
            logger.info('[GoTo] GET calls/v2/calls indisponível (405); tentando Call Events Report', meta);
          } else {
            logger.warn('[GoTo] Falha ao listar calls/v2/calls', meta);
          }
        }

        const full = fromV2.length > 0
          ? fromV2.slice(0, itemLimit)
          : (await this.listCallHistoryFromReportSummaries(token, itemLimit)).slice(0, itemLimit);
        GoToConnectAdapter.cachedHistory = { fetchedAt: Date.now(), items: full };
        return full;
      })();
      const resolved = await GoToConnectAdapter.inFlightHistory;
      return resolved.slice(0, itemLimit);
    } catch (err: any) {
      const meta = this.getAxiosErrorMeta(err);
      logger.warn('[GoTo] Falha ao listar histórico de ligações', meta);
      return [];
    } finally {
      GoToConnectAdapter.inFlightHistory = null;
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

  async listCallHistory(_limit?: number): Promise<GoToCallHistoryItem[]> {
    return [];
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
