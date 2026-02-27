/**
 * Salesforce Marketing Cloud — disparo automático (e-mail e WhatsApp).
 * Stub até contrato e credenciais estarem definidos.
 * Ref.: docs/REGUA_COBRANCA.md §4.3, §5.2
 */

export interface DispatchPayload {
  tituloId: string;
  etapaCode: string;
  idempotencyKey: string;
  canal: 'EMAIL' | 'WHATSAPP';
  destinatario: string; // email ou telefone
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
 * Stub: não envia; retorna success false com mensagem até integração real.
 */
export class MarketingCloudDispatchStub implements IMarketingCloudDispatchService {
  async sendEmail(_payload: DispatchPayload): Promise<DispatchResult> {
    if (!process.env['MARKETING_CLOUD_CLIENT_ID']) {
      return { success: false, error: 'Marketing Cloud não configurado (stub)' };
    }
    // TODO: chamar API MC (Triggered Send / Journey)
    return { success: false, error: 'Integração Marketing Cloud em implementação' };
  }

  async sendWhatsApp(_payload: DispatchPayload): Promise<DispatchResult> {
    if (!process.env['MARKETING_CLOUD_WHATSAPP_ENABLED']) {
      return { success: false, error: 'WhatsApp via Marketing Cloud não configurado (stub)' };
    }
    // TODO: chamar API MC (WhatsApp)
    return { success: false, error: 'Integração WhatsApp em implementação' };
  }
}

let _instance: IMarketingCloudDispatchService | null = null;

export function getMarketingCloudDispatch(): IMarketingCloudDispatchService {
  if (!_instance) _instance = new MarketingCloudDispatchStub();
  return _instance;
}

export function setMarketingCloudDispatch(service: IMarketingCloudDispatchService): void {
  _instance = service;
}
