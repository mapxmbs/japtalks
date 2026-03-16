import axios from 'axios';
import { logger } from '../../utils/logger';

/**
 * Gerenciador de token da API Veloe Go.
 *
 * Cada API Veloe tem sua própria URL base e endpoint de login.
 * Os tokens têm validade de 120 minutos. Este manager faz re-login
 * automático 5 minutos antes do vencimento — sem interação humana.
 *
 * Uso:
 *   const token = await VeloeTokenManager.getToken('fuel-supply-data');
 */

export type VeloeApiType = 'fuel-supply-data' | 'account-transactions' | 'partner-card' | 'vehicle';

const BASE_URLS: Record<VeloeApiType, string> = {
  'fuel-supply-data':      'https://api.alelo.com.br/alelo/prd/auto/partner/api/fuel-supply-data',
  'account-transactions':  'https://api.alelo.com.br/alelo/prd/auto/partner/api/account-transactions',
  'partner-card':          'https://api.alelo.com.br/alelo/prd/partner-cards',
  'vehicle':               'https://api.alelo.com.br/alelo/prd/auto/partner/api/vehicle',
};

const LOGIN_PATHS: Record<VeloeApiType, string> = {
  'fuel-supply-data':     '/login',
  'account-transactions': '/v1/login',
  'partner-card':         '/v1/login',
  'vehicle':              '/login',
};

// 5 minutos de margem antes de expirar
const RENEWAL_MARGIN_MS = 5 * 60 * 1000;
// Tokens duram 120 minutos
const TOKEN_DURATION_MS = 120 * 60 * 1000;

interface TokenCache {
  accessToken: string;
  expiresAt: number;
}

export class VeloeTokenManager {
  private static cache: Partial<Record<VeloeApiType, TokenCache>> = {};

  static get clientId(): string {
    return process.env['VELOE_CLIENT_ID'] ?? '';
  }

  static get clientSecret(): string {
    return process.env['VELOE_CLIENT_SECRET'] ?? '';
  }

  static get contract(): string {
    return process.env['VELOE_CONTRACT_ID'] ?? '';
  }

  static isConfigured(): boolean {
    return Boolean(this.clientId && this.clientSecret && this.contract);
  }

  /**
   * Retorna token válido para a API solicitada.
   * Re-autentica automaticamente quando necessário.
   */
  static async getToken(api: VeloeApiType): Promise<string> {
    if (!this.isConfigured()) {
      throw new Error(
        'Credenciais Veloe não configuradas. Defina VELOE_CLIENT_ID, VELOE_CLIENT_SECRET e VELOE_CONTRACT_ID no .env',
      );
    }

    const cached = this.cache[api];
    if (cached && Date.now() < cached.expiresAt - RENEWAL_MARGIN_MS) {
      return cached.accessToken;
    }

    return await this.login(api);
  }

  /**
   * Faz login na API Veloe e armazena o token em cache.
   */
  private static async login(api: VeloeApiType): Promise<string> {
    const url = `${BASE_URLS[api]}${LOGIN_PATHS[api]}`;

    logger.info(`VeloeTokenManager: fazendo login na API ${api}`);

    try {
      const response = await axios.post(
        url,
        {},
        {
          headers: api === 'partner-card'
            ? {
                'client_id':     this.clientId,
                'client_secret': this.clientSecret,
                'Content-Type':  'application/json',
              }
            : {
                'x-ibm-client-id':     this.clientId,
                'x-ibm-client-secret': this.clientSecret,
                'ClientId':            this.clientId,
                'Content-Type':        'application/json',
              },
          timeout: 10_000,
        },
      );

      // A resposta pode estar em response.data diretamente ou em response.data.body
      const data = response.data?.body ?? response.data;
      const accessToken: string = data?.accessToken ?? data?.access_token;

      if (!accessToken) {
        throw new Error(`Login Veloe (${api}): accessToken não encontrado na resposta`);
      }

      this.cache[api] = {
        accessToken,
        expiresAt: Date.now() + TOKEN_DURATION_MS,
      };

      logger.info(`VeloeTokenManager: login OK para API ${api}`);
      return accessToken;
    } catch (error: any) {
      const status = error?.response?.status;
      const msg    = error?.response?.data?.message ?? error?.message ?? 'Erro desconhecido';
      logger.error(`VeloeTokenManager: falha no login (${api}) — HTTP ${status}: ${msg}`);
      throw new Error(`Falha na autenticação Veloe (${api}): ${msg}`);
    }
  }

  /**
   * Retorna headers comuns para chamadas autenticadas.
   */
  static async getHeaders(api: VeloeApiType): Promise<Record<string, string>> {
    const token = await this.getToken(api);

    if (api === 'partner-card') {
      return {
        'client_id':     this.clientId,
        'client_secret': this.clientSecret,
        'authorization': `Bearer ${token}`,
        'Content-Type':  'application/json',
        'contract':      this.contract,
      };
    }

    return {
      'x-ibm-client-id':     this.clientId,
      'x-ibm-client-secret': this.clientSecret,
      'ClientId':            this.clientId,
      'Authorization':       `Bearer ${token}`,
      'Content-Type':        'application/json',
      'contract':            this.contract,
    };
  }

  /** Invalida o cache (útil para testes ou após 401) */
  static invalidate(api?: VeloeApiType) {
    if (api) {
      delete this.cache[api];
    } else {
      this.cache = {};
    }
  }

  /** URL base de cada API */
  static baseUrl(api: VeloeApiType): string {
    return BASE_URLS[api];
  }
}
