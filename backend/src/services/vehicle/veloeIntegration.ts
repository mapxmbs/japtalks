import { logger } from '../../utils/logger';

/**
 * Stub de integração com Veloe.
 * Quando a API da Veloe estiver disponível, implementar os métodos abaixo
 * para sincronizar abastecimentos automaticamente.
 */
export class VeloeIntegration {
  /**
   * Sincroniza abastecimentos do cartão Veloe com o sistema.
   * Stub — retorna indicando que a integração ainda não está configurada.
   */
  static async syncFuelEntries(_veloeCardId: string): Promise<{
    synced: number;
    status: 'unavailable' | 'success' | 'error';
    message: string;
  }> {
    logger.info('VeloeIntegration.syncFuelEntries chamado (stub)');
    return {
      synced: 0,
      status: 'unavailable',
      message: 'Integração Veloe ainda não configurada. Configure as credenciais da API Veloe para habilitar.',
    };
  }

  /**
   * Consulta o status de um cartão Veloe.
   * Stub — retorna placeholder.
   */
  static async getCardStatus(_veloeCardId: string): Promise<{
    status: 'unavailable' | 'active' | 'blocked' | 'cancelled';
    balance?: number;
    message: string;
  }> {
    logger.info('VeloeIntegration.getCardStatus chamado (stub)');
    return {
      status: 'unavailable',
      message: 'Integração Veloe ainda não configurada.',
    };
  }
}
