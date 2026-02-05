/**
 * Tipos do módulo JAPReceive (Cobrança).
 * Expandir conforme novos endpoints e integrações forem adicionados.
 */

/** Resposta do health check do módulo */
export interface JapReceiveHealthResponse {
  ok: boolean;
  module: string;
  timestamp: string;
  version: string;
  integrations: Record<string, unknown>;
}

/** Configuração do módulo (feature flags, integrações ativas) */
export interface JapReceiveConfigData {
  features: {
    dashboard: boolean;
    cobranca: boolean;
    metas: boolean;
    relatorios: boolean;
  };
  integrations: Record<string, { enabled: boolean; baseUrl?: string }>;
}

export interface JapReceiveConfigResponse {
  success: boolean;
  data: JapReceiveConfigData;
}

/** Placeholders para futuros endpoints (metas, cobrança, integrações) */
// export interface MetaColaborador { ... }
// export interface CobrancaResumo { ... }
// export interface IntegracaoStatus { ... }
