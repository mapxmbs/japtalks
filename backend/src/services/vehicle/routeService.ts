import { v4 as uuidv4 } from 'uuid';
import { prisma } from '../../lib/prisma';

interface StopCoords {
  id: string;
  lat: number;
  lng: number;
}

interface OptimizeLeg {
  distanceKm: number;
  durationMin: number;
}

interface OptimizeResult {
  orderedIds: string[];
  legs: OptimizeLeg[];
}

interface NavigationStop {
  lat: number;
  lng: number;
  address: string;
}

// ─── OSRM ────────────────────────────────────────────────────────────────────

interface OsrmTrip {
  legs: Array<{ distance: number; duration: number }>;
  distance: number;
  duration: number;
}

interface OsrmTripResponse {
  code: string;
  trips?: OsrmTrip[];
  waypoints?: Array<{ waypoint_index: number; trips_index: number }>;
}

// ─── Google Directions ───────────────────────────────────────────────────────

interface GoogleDirectionsResponse {
  status: string;
  routes: Array<{
    legs: Array<{
      distance: { value: number };
      duration: { value: number };
    }>;
    waypoint_order: number[];
  }>;
}

export class RouteService {
  /**
   * Optimize stop order using OSRM (free, no key needed).
   * Falls back to Google Directions API if GOOGLE_MAPS_API_KEY is set.
   * Returns orderedIds and per-leg distance/duration.
   */
  static async optimizeStops(stops: StopCoords[]): Promise<OptimizeResult> {
    if (stops.length <= 1) {
      return { orderedIds: stops.map((s) => s.id), legs: [] };
    }

    const googleKey = process.env['GOOGLE_MAPS_API_KEY'];

    if (googleKey) {
      return RouteService.optimizeWithGoogle(stops, googleKey);
    }
    return RouteService.optimizeWithOsrm(stops);
  }

  private static async optimizeWithOsrm(stops: StopCoords[]): Promise<OptimizeResult> {
    try {
      const coords = stops.map((s) => `${s.lng},${s.lat}`).join(';');
      const url = `https://router.project-osrm.org/trip/v1/driving/${coords}?roundtrip=false&source=first&destination=last&steps=false`;
      const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
      if (!res.ok) throw new Error('OSRM error');
      const data = await res.json() as OsrmTripResponse;
      if (data.code !== 'Ok' || !data.trips || !data.waypoints) throw new Error('OSRM invalid response');

      // Build ordered IDs from waypoint_index
      const waypointOrder = data.waypoints
        .sort((a, b) => a.waypoint_index - b.waypoint_index)
        .map((wp) => stops[wp.waypoint_index]?.id)
        .filter((id): id is string => id !== undefined);

      const trip = data.trips[0];
      const legs: OptimizeLeg[] = trip
        ? trip.legs.map((leg) => ({
            distanceKm: Math.round((leg.distance / 1000) * 100) / 100,
            durationMin: Math.round(leg.duration / 60),
          }))
        : [];

      return { orderedIds: waypointOrder, legs };
    } catch {
      // Fallback: return original order with no leg data
      return { orderedIds: stops.map((s) => s.id), legs: [] };
    }
  }

  private static async optimizeWithGoogle(stops: StopCoords[], apiKey: string): Promise<OptimizeResult> {
    try {
      const origin = `${stops[0]!.lat},${stops[0]!.lng}`;
      const destination = `${stops[stops.length - 1]!.lat},${stops[stops.length - 1]!.lng}`;
      const waypoints = stops
        .slice(1, -1)
        .map((s) => `${s.lat},${s.lng}`)
        .join('|');

      const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${origin}&destination=${destination}${waypoints ? `&waypoints=optimize:true|${waypoints}` : ''}&key=${apiKey}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
      if (!res.ok) throw new Error('Google Directions error');
      const data = await res.json() as GoogleDirectionsResponse;
      if (data.status !== 'OK' || !data.routes[0]) throw new Error('Google Directions no route');

      const route = data.routes[0];
      const waypointOrder: number[] = route.waypoint_order ?? [];

      // Reconstruct full order: first stop + optimized middle + last stop
      const orderedMiddle = waypointOrder.map((i) => stops[i + 1]!.id);
      const orderedIds = [stops[0]!.id, ...orderedMiddle, stops[stops.length - 1]!.id];

      const legs: OptimizeLeg[] = route.legs.map((leg) => ({
        distanceKm: Math.round((leg.distance.value / 1000) * 100) / 100,
        durationMin: Math.round(leg.duration.value / 60),
      }));

      return { orderedIds, legs };
    } catch {
      return RouteService.optimizeWithOsrm(stops);
    }
  }

  /**
   * Build a Google Maps URL to navigate through all stops in sequence.
   * No API key required — opens in browser/app.
   */
  static buildGoogleMapsUrl(stops: NavigationStop[]): string {
    if (stops.length === 0) return 'https://www.google.com/maps';
    if (stops.length === 1) {
      const s = stops[0]!;
      return `https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}&travelmode=driving`;
    }

    const first = stops[0]!;
    const last = stops[stops.length - 1]!;
    const middle = stops.slice(1, -1);

    const origin = `${first.lat},${first.lng}`;
    const destination = `${last.lat},${last.lng}`;
    const waypoints = middle.map((s) => `${s.lat},${s.lng}`).join('|');

    let url = `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}&travelmode=driving`;
    if (waypoints) url += `&waypoints=${encodeURIComponent(waypoints)}`;
    return url;
  }

  /**
   * Build a Waze deep link for navigating to a single point.
   */
  static buildWazeUrl(lat: number, lng: number): string {
    return `https://waze.com/ul?ll=${lat},${lng}&navigate=yes`;
  }

  /**
   * Generate a share token for a route.
   * Token expires at plannedDate + 24 hours.
   */
  static generateShareToken(plannedDate: Date): { token: string; expiresAt: Date } {
    const token = uuidv4();
    const expiresAt = new Date(plannedDate.getTime() + 24 * 60 * 60 * 1000);
    return { token, expiresAt };
  }

  /**
   * Verify a share token is valid (exists and not expired).
   * Returns the route or null.
   */
  static async verifyShareToken(token: string) {
    const route = await prisma.route.findUnique({
      where: { shareToken: token },
      include: {
        stops: { orderBy: { sequence: 'asc' } },
        vehicle: { select: { id: true, plate: true, brand: true, model: true } },
        driver: { select: { id: true, name: true, phone: true } },
      },
    });
    if (!route) return null;
    if (!route.shareExpiresAt || route.shareExpiresAt < new Date()) return null;
    return route;
  }
}
