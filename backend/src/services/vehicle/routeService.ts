import { v4 as uuidv4 } from 'uuid';
import { prisma } from '../../lib/prisma';
import { cepGeocode, forwardGeocode, structuredGeocode } from '../../utils/geocoding';

// ─── AI Route Planning Types ──────────────────────────────────────────────────

export interface AIRoutePreviewRequestStop {
  clientName: string;
  address: string;
  lat?: number;
  lng?: number;
  priority?: boolean;
  serviceTimeMin?: number;
  notes?: string;
}

export interface AIRoutePreviewRequest {
  vehicleId?: string;
  driverId?: string;
  plannedDate: string; // ISO with time (startTime)
  stops: AIRoutePreviewRequestStop[];
}

export interface AIRoutePreviewStop {
  sequence: number;
  clientName: string;
  address: string;
  lat: number;
  lng: number;
  priority: boolean;
  serviceTimeMin: number;
  plannedArrival: string; // ISO
  distanceFromPrevKm: number | null;
  durationFromPrevMin: number | null;
  googleMapsUrl?: string;
  wazeUrl?: string;
}

export interface AIRoutePreviewResult {
  stops: AIRoutePreviewStop[];
  totalDistanceKm: number;
  totalDurationMin: number;
  routeGeometry: [number, number][];
}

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
  geometry: [number, number][];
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
  geometry?: string; // encoded polyline (when geometries=polyline is requested)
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

/** Decode Google Encoded Polyline format to [lat, lng] pairs. */
function decodePolyline(encoded: string): [number, number][] {
  const result: [number, number][] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;
  while (index < encoded.length) {
    let shift = 0;
    let val = 0;
    let b: number;
    do {
      b = encoded.charCodeAt(index++) - 63;
      val |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    lat += (val & 1) ? ~(val >> 1) : val >> 1;
    shift = 0;
    val = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      val |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    lng += (val & 1) ? ~(val >> 1) : val >> 1;
    result.push([lat / 1e5, lng / 1e5]);
  }
  return result;
}

export class RouteService {
  /**
   * Optimize stop order using OSRM (free, no key needed).
   * Falls back to Google Directions API if GOOGLE_MAPS_API_KEY is set.
   * Returns orderedIds and per-leg distance/duration.
   */
  static async optimizeStops(stops: StopCoords[]): Promise<OptimizeResult> {
    if (stops.length <= 1) {
      return { orderedIds: stops.map((s) => s.id), legs: [], geometry: [] };
    }

    const googleKey = process.env['GOOGLE_MAPS_API_KEY'];

    if (googleKey) {
      return RouteService.optimizeWithGoogle(stops, googleKey);
    }
    return RouteService.optimizeWithOsrm(stops);
  }

  protected static async optimizeWithOsrm(stops: StopCoords[]): Promise<OptimizeResult> {
    try {
      const coords = stops.map((s) => `${s.lng},${s.lat}`).join(';');
      const url = `https://router.project-osrm.org/trip/v1/driving/${coords}?roundtrip=false&source=first&destination=last&steps=false&geometries=polyline`;
      const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
      if (!res.ok) throw new Error('OSRM error');
      const data = await res.json() as OsrmTripResponse;
      if (data.code !== 'Ok' || !data.trips || !data.waypoints) throw new Error('OSRM invalid response');

      // Build ordered IDs from waypoint_index
      // waypoints[i] corresponds to input stop i; waypoint_index is its position in the optimized trip.
      // Sort by trip position (waypoint_index) and use the input index to look up the original stop.
      const waypointOrder = data.waypoints
        .map((wp, inputIdx) => ({ inputIdx, tripPos: wp.waypoint_index }))
        .sort((a, b) => a.tripPos - b.tripPos)
        .map(({ inputIdx }) => stops[inputIdx]?.id)
        .filter((id): id is string => id !== undefined);

      const trip = data.trips[0];
      const legs: OptimizeLeg[] = trip
        ? trip.legs.map((leg) => ({
            distanceKm: Math.round((leg.distance / 1000) * 100) / 100,
            durationMin: Math.round(leg.duration / 60),
          }))
        : [];

      const geometry: [number, number][] = trip?.geometry
        ? decodePolyline(trip.geometry)
        : [];

      return { orderedIds: waypointOrder, legs, geometry };
    } catch {
      // Fallback: return original order with no leg data
      return { orderedIds: stops.map((s) => s.id), legs: [], geometry: [] };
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

      return { orderedIds, legs, geometry: [] };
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

  /**
   * AI-assisted route planning:
   * 1. Geocodes stops missing coordinates
   * 2. Optimizes order via OSRM
   * 3. Pulls priority stops forward (if extra distance < 20%)
   * 4. Calculates chained ETAs
   * 5. Generates navigation URLs
   */
  static async aiPlanRoute(request: AIRoutePreviewRequest): Promise<AIRoutePreviewResult> {
    // ── Step 1: Resolve coordinates for all stops ──────────────────────────────
    interface ResolvedStop {
      clientName: string;
      address: string;
      lat: number;
      lng: number;
      priority: boolean;
      serviceTimeMin: number;
      notes?: string;
    }

    const resolved: ResolvedStop[] = [];
    for (const stop of request.stops) {
      let lat = stop.lat;
      let lng = stop.lng;

      if (lat === undefined || lng === undefined) {
        // Attempt 1: CEP-based (most precise — identifies exact street segment)
        let coords = await cepGeocode(stop.address);

        // Attempt 2: structured Nominatim query (city + state + street)
        if (!coords) {
          coords = await structuredGeocode(stop.address);
        }

        // Attempt 3: full address as free text
        if (!coords) {
          coords = await forwardGeocode(stop.address);
        }

        // Attempt 4: strip prefix before known street indicators (e.g. "Pq, Av." → "Av.")
        if (!coords) {
          const simplified = stop.address.replace(/^[^,]+,\s*(?=(?:Av\.|Rua|R\.|Travessa|Tv\.|Alameda|Al\.|Estrada|Est\.|Rod\.|Rodovia|Praça|Pç\.|Beco|Via\s))/i, '');
          if (simplified !== stop.address) {
            coords = await forwardGeocode(simplified);
          }
        }

        if (coords) {
          lat = coords.lat;
          lng = coords.lng;
        } else {
          throw new Error(`Não foi possível geocodificar o endereço: "${stop.address}"`);
        }
      }

      resolved.push({
        clientName: stop.clientName,
        address: stop.address,
        lat,
        lng,
        priority: stop.priority ?? false,
        serviceTimeMin: stop.serviceTimeMin ?? 10,
        ...(stop.notes !== undefined ? { notes: stop.notes } : {}),
      });
    }

    if (resolved.length === 0) {
      return { stops: [], totalDistanceKm: 0, totalDurationMin: 0, routeGeometry: [] };
    }

    // ── Step 2: Optimize with OSRM ─────────────────────────────────────────────
    const stopCoords: StopCoords[] = resolved.map((s, i) => ({
      id: String(i),
      lat: s.lat,
      lng: s.lng,
    }));

    const optimized = await RouteService.optimizeWithOsrm(stopCoords);

    // Build ordered stops array from OSRM result
    let orderedStops: ResolvedStop[] = optimized.orderedIds
      .map((id) => resolved[Number(id)])
      .filter((s): s is ResolvedStop => s !== undefined);

    // Preserve original if OSRM gave empty/incomplete result
    if (orderedStops.length !== resolved.length) {
      orderedStops = [...resolved];
    }

    let legs: OptimizeLeg[] = optimized.legs;
    let routeGeometry: [number, number][] = optimized.geometry;

    // ── Step 3: Priority pull-forward ──────────────────────────────────────────
    // Helper: Euclidean distance between two stops
    function euclidean(a: ResolvedStop, b: ResolvedStop): number {
      const dLat = b.lat - a.lat;
      const dLng = b.lng - a.lng;
      return Math.sqrt(dLat * dLat + dLng * dLng);
    }

    // Sum all consecutive Euclidean distances for an array of stops
    function totalEuclidean(stops: ResolvedStop[]): number {
      let total = 0;
      for (let i = 0; i < stops.length - 1; i++) {
        total += euclidean(stops[i]!, stops[i + 1]!);
      }
      return total;
    }

    // Track how many priority stops we've already placed at the front
    let priorityFrontCount = 0;

    // Pre-scan: count priority stops already at the front from OSRM result
    while (
      priorityFrontCount < orderedStops.length &&
      orderedStops[priorityFrontCount]?.priority
    ) {
      priorityFrontCount++;
    }

    for (let i = 1; i < orderedStops.length; i++) {
      const stop = orderedStops[i]!;
      if (!stop.priority) continue;

      // This stop is priority and not at front — try to pull it forward
      const targetPos = priorityFrontCount; // insert right after other priority stops

      if (i === targetPos) {
        priorityFrontCount++;
        continue;
      }

      const originalTotal = totalEuclidean(orderedStops);

      // Build candidate order with stop moved to targetPos
      const candidate = [...orderedStops];
      candidate.splice(i, 1);
      candidate.splice(targetPos, 0, stop);

      const newTotal = totalEuclidean(candidate);

      if (originalTotal === 0 || newTotal / originalTotal <= 1.20) {
        orderedStops = candidate;
        priorityFrontCount++;
        // After reorder, restart scan from the new position (i stays, decrement handled by loop)
        i = targetPos; // next iteration will be targetPos + 1
      }
    }

    // After reorder, legs from OSRM are stale — rebuild Euclidean-based legs as approximation
    // (OSRM legs were for original order; recalculate only if reorder happened)
    // We use real OSRM legs if orderedIds match the final order, otherwise fall back to null legs
    // For simplicity: if priority reorder changed the sequence, legs are reset and we use null
    // The ETA calculation uses leg.durationMin, so we preserve OSRM legs only when order matches
    const osrmIds = optimized.orderedIds;
    const finalIds = orderedStops.map((_, idx) => {
      // Map back to original resolved index
      const origIdx = resolved.indexOf(orderedStops[idx]!);
      return String(origIdx);
    });

    const orderChanged = osrmIds.join(',') !== finalIds.join(',');
    if (orderChanged) {
      // Re-run OSRM with the new stop order to get accurate legs and geometry
      try {
        const reoptimized = await RouteService.optimizeWithOsrm(
          orderedStops.map((s, i) => ({ id: String(i), lat: s.lat, lng: s.lng }))
        );
        // We only want the legs/geometry (travel times in sequence), not the reordering
        legs = reoptimized.legs;
        routeGeometry = reoptimized.geometry;
      } catch {
        // Fallback: no leg/geometry data — ETAs will use only serviceTimeMin
        legs = [];
        routeGeometry = [];
      }
    }

    // ── Step 4: Calculate chained ETAs ────────────────────────────────────────
    const startTime = new Date(request.plannedDate);
    const etaTimes: Date[] = [];

    for (let i = 0; i < orderedStops.length; i++) {
      if (i === 0) {
        // First stop: arrival = startTime (no travel before it)
        etaTimes.push(new Date(startTime.getTime()));
      } else {
        // legs[i-1] is the travel from stop i-1 to stop i
        const leg = legs[i - 1];
        const durationMs = (leg?.durationMin ?? 0) * 60000;
        const prevStop = orderedStops[i - 1]!;
        const serviceMs = prevStop.serviceTimeMin * 60000;
        etaTimes.push(new Date(etaTimes[i - 1]!.getTime() + serviceMs + durationMs));
      }
    }

    // ── Step 5: Build result stops with navigation URLs ────────────────────────
    let totalDistanceKm = 0;
    let totalDurationMin = 0;

    const resultStops: AIRoutePreviewStop[] = orderedStops.map((stop, i) => {
      // legs[i-1] is the travel segment arriving at stop i (from stop i-1)
      const leg = i === 0 ? undefined : legs[i - 1];
      const distKm = leg?.distanceKm ?? null;
      const durMin = leg?.durationMin ?? null;

      if (distKm !== null) totalDistanceKm += distKm;
      if (durMin !== null) totalDurationMin += durMin;

      const wazeUrl = RouteService.buildWazeUrl(stop.lat, stop.lng);
      const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${stop.lat},${stop.lng}&travelmode=driving`;

      const result: AIRoutePreviewStop = {
        sequence: i + 1,
        clientName: stop.clientName,
        address: stop.address,
        lat: stop.lat,
        lng: stop.lng,
        priority: stop.priority,
        serviceTimeMin: stop.serviceTimeMin,
        plannedArrival: etaTimes[i]!.toISOString(),
        distanceFromPrevKm: i === 0 ? null : distKm,
        durationFromPrevMin: i === 0 ? null : durMin,
        googleMapsUrl,
        wazeUrl,
      };

      return result;
    });

    // Also add service time of all stops to total duration
    const totalServiceMin = orderedStops.reduce((acc, s) => acc + s.serviceTimeMin, 0);
    totalDurationMin += totalServiceMin;

    return {
      stops: resultStops,
      totalDistanceKm: Math.round(totalDistanceKm * 100) / 100,
      totalDurationMin,
      routeGeometry,
    };
  }
}
