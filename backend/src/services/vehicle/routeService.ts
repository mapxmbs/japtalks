import { v4 as uuidv4 } from 'uuid';
import { prisma } from '../../lib/prisma';
import { cepGeocode, forwardGeocode, structuredGeocode, viaCepGeocode } from '../../utils/geocoding';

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
  originAddress?: string;
  originLat?: number;
  originLng?: number;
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
  legGeometries: [number, number][][];
  origin?: { address: string; lat: number; lng: number };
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

interface GoogleDirectionsLeg {
  distance: { value: number };
  duration: { value: number };
  duration_in_traffic?: { value: number };
}

interface GoogleDirectionsResponse {
  status: string;
  routes: Array<{
    legs: GoogleDirectionsLeg[];
    waypoint_order: number[];
  }>;
}

// ─── Mapbox (driving-traffic) ───────────────────────────────────────────────

interface MapboxOptimizationResponse {
  code: string;
  trips: Array<{
    legs: Array<{
      distance: number; // meters
      duration: number; // seconds
      steps?: Array<{ geometry?: string }>;
    }>;
    geometry: string; // encoded polyline (precision 5 with geometries=polyline)
    distance: number;
    duration: number;
  }>;
  waypoints: Array<{
    waypoint_index: number;
    trips_index: number;
  }>;
}

interface MapboxDirectionsResponse {
  code: string;
  routes: Array<{
    legs: Array<{
      distance: number;
      duration: number;
      steps?: Array<{ geometry?: string }>;
    }>;
    geometry: string;
    distance: number;
    duration: number;
  }>;
}

/** Get Mapbox access token from environment (backend or frontend convention). */
function getMapboxToken(): string | undefined {
  return process.env['MAPBOX_ACCESS_TOKEN'] ?? process.env['VITE_MAPBOX_ACCESS_TOKEN'];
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

/**
 * Nearest-neighbor greedy TSP: returns indices of stops in visit order.
 * Starts from stop 0, always moves to the closest unvisited stop.
 * No external API — always available as fallback.
 */
function nearestNeighborOrder(stops: Array<{ lat: number; lng: number }>): number[] {
  if (stops.length <= 1) return stops.map((_, i) => i);
  const visited = new Array(stops.length).fill(false) as boolean[];
  const order: number[] = [0];
  visited[0] = true;
  for (let step = 1; step < stops.length; step++) {
    const last = order[order.length - 1]!;
    let nearestIdx = -1;
    let nearestDist = Infinity;
    for (let j = 0; j < stops.length; j++) {
      if (visited[j]) continue;
      const dLat = stops[j]!.lat - stops[last]!.lat;
      const dLng = stops[j]!.lng - stops[last]!.lng;
      const dist = Math.sqrt(dLat * dLat + dLng * dLng);
      if (dist < nearestDist) {
        nearestDist = dist;
        nearestIdx = j;
      }
    }
    if (nearestIdx !== -1) {
      visited[nearestIdx] = true;
      order.push(nearestIdx);
    }
  }
  return order;
}

interface OsrmRouteResponse {
  code: string;
  routes?: Array<{
    legs: Array<{
      distance: number;
      duration: number;
      steps?: Array<{ geometry?: string }>;
    }>;
    geometry?: string;
  }>;
}

/**
 * Get route geometry and leg times for a fixed-order list of stops using OSRM /route endpoint.
 * Unlike /trip, /route does NOT reorder stops — it just computes the path.
 * Returns estimated legs (Euclidean × 1.3 at 40 km/h) and empty geometry if OSRM fails.
 */
async function getOsrmRoute(stops: Array<{ lat: number; lng: number }>): Promise<{ legs: OptimizeLeg[]; geometry: [number, number][]; legGeometries: [number, number][][] }> {
  if (stops.length <= 1) return { legs: [], geometry: [], legGeometries: [] };

  // Euclidean-based fallback (degrees → km: 1 degree ≈ 111 km)
  const fallbackLegs: OptimizeLeg[] = [];
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i]!;
    const b = stops[i + 1]!;
    const dLat = (b.lat - a.lat) * 111;
    const dLng = (b.lng - a.lng) * 111 * Math.cos((a.lat * Math.PI) / 180);
    const euclideanKm = Math.sqrt(dLat * dLat + dLng * dLng);
    const distKm = Math.round(euclideanKm * 1.3 * 100) / 100; // road factor 1.3
    const durationMin = Math.round((distKm / 40) * 60); // avg 40 km/h city
    fallbackLegs.push({ distanceKm: distKm, durationMin });
  }

  try {
    const coords = stops.map((s) => `${s.lng},${s.lat}`).join(';');
    const url = `https://router.project-osrm.org/route/v1/driving/${coords}?steps=true&geometries=polyline&overview=full`;
    const res = await fetch(url, { signal: AbortSignal.timeout(12000) });
    if (!res.ok) throw new Error(`OSRM /route HTTP ${res.status}`);
    const data = await res.json() as OsrmRouteResponse;
    if (data.code !== 'Ok' || !data.routes?.[0]) throw new Error('OSRM /route invalid response');

    const route = data.routes[0]!;
    const legs: OptimizeLeg[] = route.legs.map((leg) => ({
      distanceKm: Math.round((leg.distance / 1000) * 100) / 100,
      durationMin: Math.round(leg.duration / 60),
    }));
    const geometry: [number, number][] = route.geometry ? decodePolyline(route.geometry) : [];
    const legGeometries: [number, number][][] = route.legs.map((leg) => {
      const points: [number, number][] = [];
      for (const step of leg.steps ?? []) {
        if (step.geometry) points.push(...decodePolyline(step.geometry));
      }
      return points;
    });
    return { legs, geometry, legGeometries };
  } catch (err) {
    console.error('[getOsrmRoute] OSRM /route failed, using Euclidean fallback:', err);
    return { legs: fallbackLegs, geometry: [], legGeometries: [] };
  }
}

/**
 * Get route geometry and leg times using Mapbox Directions API with driving-traffic profile.
 * Provides traffic-aware durations. Falls back to getOsrmRoute() on failure.
 */
async function getMapboxRoute(stops: Array<{ lat: number; lng: number }>, token: string): Promise<{ legs: OptimizeLeg[]; geometry: [number, number][]; legGeometries: [number, number][][] }> {
  if (stops.length <= 1) return { legs: [], geometry: [], legGeometries: [] };

  const coords = stops.map((s) => `${s.lng},${s.lat}`).join(';');
  const url = `https://api.mapbox.com/directions/v5/mapbox/driving-traffic/${coords}?geometries=polyline&overview=full&steps=true&access_token=${token}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!res.ok) throw new Error(`Mapbox Directions HTTP ${res.status}`);
  const data = await res.json() as MapboxDirectionsResponse;
  if (data.code !== 'Ok' || !data.routes?.[0]) throw new Error('Mapbox Directions invalid response');

  const route = data.routes[0]!;
  const legs: OptimizeLeg[] = route.legs.map((leg) => ({
    distanceKm: Math.round((leg.distance / 1000) * 100) / 100,
    durationMin: Math.round(leg.duration / 60),
  }));
  const geometry: [number, number][] = route.geometry ? decodePolyline(route.geometry) : [];
  const legGeometries: [number, number][][] = route.legs.map((leg) => {
    const points: [number, number][] = [];
    for (const step of leg.steps ?? []) {
      if (step.geometry) points.push(...decodePolyline(step.geometry));
    }
    return points;
  });
  return { legs, geometry, legGeometries };
}

/**
 * Traffic-aware route helper: tries Mapbox driving-traffic first, falls back to OSRM.
 * Drop-in replacement for getOsrmRoute() with traffic awareness.
 */
async function getTrafficAwareRoute(stops: Array<{ lat: number; lng: number }>): Promise<{ legs: OptimizeLeg[]; geometry: [number, number][]; legGeometries: [number, number][][] }> {
  const token = getMapboxToken();
  if (token) {
    try {
      console.log(`[RouteService] getTrafficAwareRoute: using Mapbox driving-traffic (${stops.length} waypoints)`);
      return await getMapboxRoute(stops, token);
    } catch (err) {
      console.warn('[RouteService] Mapbox Directions failed, falling back to OSRM:', err);
    }
  }
  console.log(`[RouteService] getTrafficAwareRoute: using OSRM fallback (${stops.length} waypoints)`);
  return getOsrmRoute(stops);
}

export class RouteService {
  /**
   * Optimize stop order with traffic-aware routing.
   * Fallback chain: Mapbox driving-traffic → Google Directions (traffic) → OSRM → original order.
   */
  static async optimizeStops(stops: StopCoords[]): Promise<OptimizeResult> {
    if (stops.length <= 1) {
      return { orderedIds: stops.map((s) => s.id), legs: [], geometry: [] };
    }

    // Mapbox Optimization API supports up to 12 coordinates on free tier
    const mapboxToken = getMapboxToken();
    if (mapboxToken && stops.length <= 12) {
      try {
        console.log(`[RouteService] optimizeStops: using Mapbox driving-traffic (${stops.length} stops)`);
        return await RouteService.optimizeWithMapbox(stops, mapboxToken);
      } catch (err) {
        console.warn('[RouteService] Mapbox optimization failed, trying next provider:', err);
      }
    }

    const googleKey = process.env['GOOGLE_MAPS_API_KEY'];
    if (googleKey) {
      console.log(`[RouteService] optimizeStops: using Google Directions with traffic (${stops.length} stops)`);
      return RouteService.optimizeWithGoogle(stops, googleKey);
    }

    console.log(`[RouteService] optimizeStops: using OSRM (${stops.length} stops, no traffic)`);
    return RouteService.optimizeWithOsrm(stops);
  }

  private static async optimizeWithMapbox(stops: StopCoords[], token: string): Promise<OptimizeResult> {
    const coords = stops.map((s) => `${s.lng},${s.lat}`).join(';');
    const url = `https://api.mapbox.com/optimized-trips/v1/mapbox/driving-traffic/${coords}?roundtrip=false&source=first&destination=last&geometries=polyline&overview=full&steps=true&access_token=${token}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(12000) });
    if (!res.ok) throw new Error(`Mapbox Optimization HTTP ${res.status}`);
    const data = await res.json() as MapboxOptimizationResponse;
    if (data.code !== 'Ok' || !data.trips?.[0] || !data.waypoints) throw new Error('Mapbox Optimization invalid response');

    // Build ordered IDs from waypoint_index (same pattern as OSRM)
    const waypointOrder = data.waypoints
      .map((wp, inputIdx) => ({ inputIdx, tripPos: wp.waypoint_index }))
      .sort((a, b) => a.tripPos - b.tripPos)
      .map(({ inputIdx }) => stops[inputIdx]?.id)
      .filter((id): id is string => id !== undefined);

    const trip = data.trips[0]!;
    const legs: OptimizeLeg[] = trip.legs.map((leg) => ({
      distanceKm: Math.round((leg.distance / 1000) * 100) / 100,
      durationMin: Math.round(leg.duration / 60),
    }));

    const geometry: [number, number][] = trip.geometry
      ? decodePolyline(trip.geometry)
      : [];

    return { orderedIds: waypointOrder, legs, geometry };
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

      const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${origin}&destination=${destination}${waypoints ? `&waypoints=optimize:true|${waypoints}` : ''}&departure_time=now&traffic_model=best_guess&key=${apiKey}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
      if (!res.ok) throw new Error('Google Directions error');
      const data = await res.json() as GoogleDirectionsResponse;
      if (data.status !== 'OK' || !data.routes[0]) throw new Error('Google Directions no route');

      const route = data.routes[0];
      const waypointOrder: number[] = route.waypoint_order ?? [];

      // Reconstruct full order: first stop + optimized middle + last stop
      const orderedMiddle = waypointOrder.map((i) => stops[i + 1]!.id);
      const orderedIds = [stops[0]!.id, ...orderedMiddle, stops[stops.length - 1]!.id];

      // Prefer duration_in_traffic when available (traffic-aware)
      const legs: OptimizeLeg[] = route.legs.map((leg) => ({
        distanceKm: Math.round((leg.distance.value / 1000) * 100) / 100,
        durationMin: Math.round((leg.duration_in_traffic?.value ?? leg.duration.value) / 60),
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
   * Compute route geometry for a saved route's stops (traffic-aware when Mapbox token available).
   * Used by the GET /routes/:id/geometry endpoint to render colored leg polylines in the detail map.
   */
  static async getRouteGeometry(routeId: string): Promise<{ geometry: [number, number][]; legGeometries: [number, number][][] }> {
    const route = await prisma.route.findUnique({
      where: { id: routeId },
      select: {
        stops: {
          where: { lat: { not: null }, lng: { not: null } },
          orderBy: { sequence: 'asc' },
          select: { lat: true, lng: true },
        },
      },
    });
    if (!route || route.stops.length < 2) return { geometry: [], legGeometries: [] };
    const stops = route.stops.map((s) => ({ lat: Number(s.lat), lng: Number(s.lng) }));
    const result = await getTrafficAwareRoute(stops);
    return { geometry: result.geometry, legGeometries: result.legGeometries };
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
        let coords: { lat: number; lng: number } | null = null;

        // When Google Maps API key is available, use it first (building-level precision)
        if (process.env['GOOGLE_MAPS_API_KEY']) {
          coords = await forwardGeocode(stop.address);
        }

        // Fallback chain: ViaCEP+Nominatim → CEP postalcode → structured → free-text
        if (!coords) coords = await viaCepGeocode(stop.address);
        if (!coords) coords = await cepGeocode(stop.address);
        if (!coords) coords = await structuredGeocode(stop.address);
        if (!coords) coords = await forwardGeocode(stop.address);

        // Last resort: strip leading label prefix (e.g. "Pq, Av." → "Av.")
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
      return { stops: [], totalDistanceKm: 0, totalDurationMin: 0, routeGeometry: [], legGeometries: [] };
    }

    // ── Step 1b: Resolve origin coordinates (if provided) ─────────────────────
    let originCoords: { address: string; lat: number; lng: number } | undefined;
    if (request.originAddress) {
      let oLat = request.originLat;
      let oLng = request.originLng;

      if (oLat === undefined || oLng === undefined) {
        let coords: { lat: number; lng: number } | null = null;
        if (process.env['GOOGLE_MAPS_API_KEY']) {
          coords = await forwardGeocode(request.originAddress);
        }
        if (!coords) coords = await viaCepGeocode(request.originAddress);
        if (!coords) coords = await cepGeocode(request.originAddress);
        if (!coords) coords = await structuredGeocode(request.originAddress);
        if (!coords) coords = await forwardGeocode(request.originAddress);
        if (!coords) {
          const simplified = request.originAddress.replace(/^[^,]+,\s*(?=(?:Av\.|Rua|R\.|Travessa|Tv\.|Alameda|Al\.|Estrada|Est\.|Rod\.|Rodovia|Praça|Pç\.|Beco|Via\s))/i, '');
          if (simplified !== request.originAddress) coords = await forwardGeocode(simplified);
        }
        if (coords) { oLat = coords.lat; oLng = coords.lng; }
      }

      if (oLat !== undefined && oLng !== undefined) {
        originCoords = { address: request.originAddress, lat: oLat, lng: oLng };
      }
    }

    // ── Step 2: Order stops via nearest-neighbor TSP (no external API) ────────
    const nnOrder = nearestNeighborOrder(resolved.map((s) => ({ lat: s.lat, lng: s.lng })));
    let orderedStops: ResolvedStop[] = nnOrder
      .map((idx) => resolved[idx])
      .filter((s): s is ResolvedStop => s !== undefined);

    // Preserve original if algorithm gave incomplete result
    if (orderedStops.length !== resolved.length) {
      orderedStops = [...resolved];
    }

    // legs and geometry filled after Step 3 (post-priority-reorder)
    let legs: OptimizeLeg[] = [];
    let routeGeometry: [number, number][] = [];
    let legGeometries: [number, number][][] = [];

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

    // ── Step 3b: Get route legs + geometry (traffic-aware when Mapbox available) ─
    // Include origin as the first waypoint when available
    const routeWaypoints = originCoords
      ? [originCoords, ...orderedStops.map((s) => ({ lat: s.lat, lng: s.lng }))]
      : orderedStops.map((s) => ({ lat: s.lat, lng: s.lng }));
    const routeResult = await getTrafficAwareRoute(routeWaypoints);
    legs = routeResult.legs;
    routeGeometry = routeResult.geometry;
    legGeometries = routeResult.legGeometries;

    // ── Step 4: Calculate chained ETAs ────────────────────────────────────────
    const startTime = new Date(request.plannedDate);
    const etaTimes: Date[] = [];

    for (let i = 0; i < orderedStops.length; i++) {
      if (originCoords) {
        // With origin: legs[0] = origin→stop[0], legs[i] = stop[i-1]→stop[i]
        const leg = legs[i];
        if (i === 0) {
          const durationMs = (leg?.durationMin ?? 0) * 60000;
          etaTimes.push(new Date(startTime.getTime() + durationMs));
        } else {
          const durationMs = (leg?.durationMin ?? 0) * 60000;
          const prevStop = orderedStops[i - 1]!;
          const serviceMs = prevStop.serviceTimeMin * 60000;
          etaTimes.push(new Date(etaTimes[i - 1]!.getTime() + serviceMs + durationMs));
        }
      } else {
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
    }

    // ── Step 5: Build result stops with navigation URLs ────────────────────────
    let totalDistanceKm = 0;
    let totalDurationMin = 0;

    const resultStops: AIRoutePreviewStop[] = orderedStops.map((stop, i) => {
      // With origin: legs[0]=origin→stop0, legs[i]=stop[i-1]→stop[i]
      // Without origin: legs[i-1]=stop[i-1]→stop[i]
      const legIdx = originCoords ? i : i - 1;
      const leg = i === 0 && !originCoords ? undefined : legs[legIdx];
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
        distanceFromPrevKm: (i === 0 && !originCoords) ? null : distKm,
        durationFromPrevMin: (i === 0 && !originCoords) ? null : durMin,
        googleMapsUrl,
        wazeUrl,
      };

      return result;
    });

    // Also add service time of all stops to total duration
    const totalServiceMin = orderedStops.reduce((acc, s) => acc + s.serviceTimeMin, 0);
    totalDurationMin += totalServiceMin;

    const result: AIRoutePreviewResult = {
      stops: resultStops,
      totalDistanceKm: Math.round(totalDistanceKm * 100) / 100,
      totalDurationMin,
      routeGeometry,
      legGeometries,
    };
    if (originCoords) result.origin = originCoords;
    return result;
  }
}
