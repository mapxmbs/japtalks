/**
 * GoTo (GoTo Connect) — click-to-call e mensagens manuais do cobrador.
 * Stub até contrato e credenciais estarem definidos.
 * Ref.: docs/REGUA_COBRANCA.md §4.4, §5.3
 */

export interface InitiateCallPayload {
  userId: string;   // cobrador
  tituloId: string;
  telefoneDestino: string;
}

export interface InitiateCallResult {
  success: boolean;
  callId?: string;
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

/**
 * Stub: não inicia chamada nem envia mensagem; retorna erro até integração real.
 */
export class GoToServiceStub implements IGoToService {
  async initiateCall(_payload: InitiateCallPayload): Promise<InitiateCallResult> {
    if (!process.env['GOTO_CLIENT_ID']) {
      return { success: false, error: 'GoTo não configurado (stub)' };
    }
    return { success: false, error: 'Integração GoTo click-to-call em implementação' };
  }

  async sendMessage(_payload: SendMessagePayload): Promise<SendMessageResult> {
    if (!process.env['GOTO_MESSAGING_ENABLED']) {
      return { success: false, error: 'GoTo mensagens não configurado (stub)' };
    }
    return { success: false, error: 'Integração GoTo mensagens em implementação' };
  }
}

let _instance: IGoToService | null = null;

export function getGoToService(): IGoToService {
  if (!_instance) _instance = new GoToServiceStub();
  return _instance;
}

export function setGoToService(service: IGoToService): void {
  _instance = service;
}
