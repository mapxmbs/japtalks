/**
 * Configuração de integrações do JAPReceive (frontend).
 *
 * Use para feature flags e nomes de integrações que o backend expõe em /config.
 * Chaves e URLs sensíveis devem vir apenas do backend; aqui apenas identificadores.
 */

export const JAPRECEIVE_INTEGRATION_IDS = {
  /** Futuro: integração com gateway de cobrança */
  // COBRANCA_GATEWAY: 'cobranca_gateway',
  /** Futuro: integração com ERP */
  // ERP: 'erp',
} as const;

export type JapReceiveIntegrationId = (typeof JAPRECEIVE_INTEGRATION_IDS)[keyof typeof JAPRECEIVE_INTEGRATION_IDS];

/** Habilitar quando houver integrações que precisem de toggle no frontend */
export const JAPRECEIVE_INTEGRATION_FEATURES: Record<string, boolean> = {
  // [JAPRECEIVE_INTEGRATION_IDS.COBRANCA_GATEWAY]: false,
};
