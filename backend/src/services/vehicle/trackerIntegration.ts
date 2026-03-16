import { LocationService } from './locationService';
import { logger } from '../../utils/logger';

/**
 * Stub de integração com rastreadores GPS.
 * Recebe webhooks de dispositivos de rastreamento e persiste as localizações.
 */
export class TrackerIntegration {
  /**
   * Processa payload recebido de um rastreador GPS via webhook.
   * O formato esperado é genérico e pode ser adaptado ao fornecedor.
   */
  static async receiveWebhook(payload: {
    vehicleId: string;
    lat: number;
    lng: number;
    recordedAt?: string;
    speed?: number;
    ignition?: boolean;
  }): Promise<{ success: boolean; message: string }> {
    try {
      if (!payload.vehicleId || payload.lat == null || payload.lng == null) {
        return { success: false, message: 'vehicleId, lat e lng são obrigatórios' };
      }

      await LocationService.createOne({
        vehicleId: payload.vehicleId,
        lat: payload.lat,
        lng: payload.lng,
        recordedAt: payload.recordedAt ? new Date(payload.recordedAt) : new Date(),
        source: 'tracker',
      });

      logger.info('Localização recebida via tracker webhook', {
        vehicleId: payload.vehicleId,
        lat: payload.lat,
        lng: payload.lng,
      });

      return { success: true, message: 'Localização registrada com sucesso' };
    } catch (error: any) {
      logger.error('Erro ao processar webhook do tracker:', error);
      return { success: false, message: error.message || 'Erro ao processar webhook' };
    }
  }
}
