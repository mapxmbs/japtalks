import axios, { AxiosInstance } from 'axios';
import { logger } from '../../utils/logger';
import { getAccessToken } from './gotoAuthService';

export interface InitiateWebCallPayload {
  userId: string;
  tituloId: string;
  telefoneDestino: string; // E.164
  offerSdp: string; // SDP gerado no navegador (offer)
}

export interface InitiateWebCallResult {
  success: boolean;
  callId?: string;
  answerSdp?: string;
  error?: string;
}

function normalizeDialNumber(telefone: string): string {
  const digits = telefone.replace(/\D/g, '');
  if (digits.length === 10 && digits.startsWith('1')) return `+55${digits}`;
  if (digits.length === 11 && digits.startsWith('1')) return `+55${digits}`;
  if (digits.startsWith('55')) return `+${digits}`;
  return `+55${digits}`;
}

/**
 * GoTo Connect WebRTC calls (web-calls).
 * PoC: usa IDs globais via .env para iniciar a chamada e receber o SDP "answer" da GoTo.
 */
export class GoToWebCallsAdapter {
  private readonly http: AxiosInstance;

  constructor() {
    this.http = axios.create({
      timeout: 30_000,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  async initiateWebCall(payload: InitiateWebCallPayload): Promise<InitiateWebCallResult> {
    try {
      const token = await getAccessToken();

      const deviceId = process.env['GOTO_WEB_DEVICE_ID']?.trim();
      const organizationId = process.env['GOTO_WEB_ORGANIZATION_ID']?.trim();
      const extensionNumber = process.env['GOTO_WEB_EXTENSION_NUMBER']?.trim();
      const inCallChannelId = process.env['GOTO_WEB_IN_CALL_CHANNEL_ID']?.trim();

      if (!deviceId || !organizationId || !extensionNumber || !inCallChannelId) {
        return {
          success: false,
          error:
            'GoTo Web Calls não configurado: defina GOTO_WEB_DEVICE_ID, GOTO_WEB_ORGANIZATION_ID, GOTO_WEB_EXTENSION_NUMBER e GOTO_WEB_IN_CALL_CHANNEL_ID.',
        };
      }

      const dialString = normalizeDialNumber(payload.telefoneDestino);
      const res = await this.http.post(
        'https://api.goto.com/web-calls/v1/calls',
        {
          deviceId,
          organizationId,
          extensionNumber,
          dialString,
          inCallChannelId,
          sdp: payload.offerSdp,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
          },
        },
      );

      const data = res.data as {
        id?: string;
        callId?: string;
        sdp?: string;
        initiatorId?: string;
      };

      const callId = data?.id ?? data?.callId ?? data?.initiatorId;
      const answerSdp = data?.sdp;

      if (!callId || !answerSdp) {
        logger.warn('[GoTo WebCalls] resposta inesperada', { callId, hasAnswerSdp: Boolean(answerSdp) });
      }

      const result: InitiateWebCallResult = { success: true };
      if (callId) result.callId = String(callId);
      if (answerSdp) result.answerSdp = answerSdp;
      return result;
    } catch (err: any) {
      logger.error('[GoTo WebCalls] Falha ao iniciar web call via API', { message: err?.message });
      return { success: false, error: err?.message ?? 'Falha ao iniciar web call na GoTo' };
    }
  }
}

