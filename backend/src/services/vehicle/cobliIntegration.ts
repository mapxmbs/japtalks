import prisma from '../../lib/prisma';

interface CobliPosition {
  lat: number;
  lng: number;
  speed: number;
  timestamp: Date;
}

interface CobliVehicleResponse {
  latitude: number;
  longitude: number;
  speed: number;
  timestamp: string;
}

/**
 * Cobli integration — Brazilian telematics platform.
 * Only active when COBLI_API_TOKEN is set in environment.
 * Vehicle mapping stored in SystemSetting key 'cobli_vehicle_mapping' as JSON:
 * { [japfleetVehicleId]: cobliVehicleId }
 */
export class CobliIntegration {
  private static getConfig(): { apiToken: string; baseUrl: string } | null {
    const token = process.env['COBLI_API_TOKEN'];
    if (!token) return null;
    return { apiToken: token, baseUrl: 'https://api.cobli.net' };
  }

  private static async getCobliVehicleId(japfleetVehicleId: string): Promise<string | null> {
    try {
      const setting = await prisma.systemSetting.findUnique({
        where: { key: 'cobli_vehicle_mapping' },
      });
      if (!setting) return null;
      const mapping = setting.value as Record<string, string>;
      return mapping[japfleetVehicleId] ?? null;
    } catch {
      return null;
    }
  }

  /**
   * Fetch the latest position for a vehicle from Cobli API.
   * Falls back to null if Cobli is not configured or unreachable.
   */
  static async getVehiclePosition(japfleetVehicleId: string): Promise<CobliPosition | null> {
    const config = CobliIntegration.getConfig();
    if (!config) return null;

    const cobliVehicleId = await CobliIntegration.getCobliVehicleId(japfleetVehicleId);
    if (!cobliVehicleId) return null;

    try {
      const res = await fetch(`${config.baseUrl}/api/v2/vehicles/${cobliVehicleId}`, {
        headers: { Authorization: `Bearer ${config.apiToken}` },
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) return null;
      const data = await res.json() as CobliVehicleResponse;
      return {
        lat: data.latitude,
        lng: data.longitude,
        speed: data.speed ?? 0,
        timestamp: new Date(data.timestamp),
      };
    } catch {
      return null;
    }
  }
}
