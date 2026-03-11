/**
 * Forward geocoding: convert an address string to lat/lng coordinates.
 * Uses Nominatim (free, no API key) by default.
 * If GOOGLE_MAPS_API_KEY is set, uses Google Geocoding API instead.
 * Returns null if address cannot be resolved.
 */
export async function forwardGeocode(address: string): Promise<{ lat: number; lng: number } | null> {
  try {
    const googleKey = process.env['GOOGLE_MAPS_API_KEY'];
    if (googleKey) {
      const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${googleKey}&region=br`;
      const res = await fetch(url);
      if (!res.ok) return null;
      const data = await res.json() as {
        status: string;
        results: Array<{ geometry: { location: { lat: number; lng: number } } }>;
      };
      if (data.status === 'OK' && data.results.length > 0) {
        const loc = data.results[0]?.geometry?.location;
        if (loc) return { lat: loc.lat, lng: loc.lng };
      }
      return null;
    }

    // Fallback: Nominatim
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(address)}&format=json&limit=1&countrycodes=br`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'japfleet/1.0 (fleet management system)' },
    });
    if (!res.ok) return null;
    const data = await res.json() as Array<{ lat: string; lon: string }>;
    if (data.length === 0) return null;
    const first = data[0];
    if (!first) return null;
    return { lat: parseFloat(first.lat), lng: parseFloat(first.lon) };
  } catch {
    return null;
  }
}

/**
 * Structured geocoding for Brazilian addresses using Nominatim's structured query.
 * Parses "Logradouro, 123 - Bairro, Cidade - UF, CEP" and queries by parts.
 * Returns null if format is unrecognized or address cannot be resolved.
 */
export async function structuredGeocode(address: string): Promise<{ lat: number; lng: number } | null> {
  // Extract city and state: "Manaus - AM" or "Manaus, AM"
  const cityStateMatch = address.match(/,\s*([^,\-]+?)\s*[-–]\s*([A-Z]{2})\s*(?:,|$)/);
  if (!cityStateMatch) return null;
  const city = cityStateMatch[1]?.trim();
  const state = cityStateMatch[2]?.trim();
  if (!city || !state) return null;

  // Extract street+number: everything before the first " - " or second comma
  // Strip leading label prefix (e.g. "Pq, ")
  let streetPart = address
    .replace(/^[^,]+,\s*(?=(?:Av\.|Rua|R\.|Travessa|Tv\.|Alameda|Al\.|Estrada|Est\.|Rod\.|Rodovia|Praça|Pç\.|Beco))/i, '')
    .split(/\s*-\s*/)[0]
    ?.split(',').slice(0, 2).join(' ')
    .trim();

  if (!streetPart) return null;

  try {
    const params = new URLSearchParams({
      street: streetPart,
      city,
      state,
      country: 'BR',
      format: 'json',
      limit: '1',
    });
    const url = `https://nominatim.openstreetmap.org/search?${params.toString()}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'japfleet/1.0 (fleet management system)' },
    });
    if (!res.ok) return null;
    const data = await res.json() as Array<{ lat: string; lon: string }>;
    if (data.length === 0) return null;
    const first = data[0];
    if (!first) return null;
    return { lat: parseFloat(first.lat), lng: parseFloat(first.lon) };
  } catch {
    return null;
  }
}

/** Helper: query Nominatim with structured or free-text params. */
async function nominatimQuery(
  query: URLSearchParams | string,
  signal?: AbortSignal,
): Promise<{ lat: number; lng: number } | null> {
  try {
    const qs = typeof query === 'string'
      ? `q=${encodeURIComponent(query)}&format=json&limit=1&countrycodes=br`
      : query.toString();
    const init: RequestInit = { headers: { 'User-Agent': 'japfleet/1.0 (fleet management system)' } };
    if (signal) init.signal = signal;
    const res = await fetch(`https://nominatim.openstreetmap.org/search?${qs}`, init);
    if (!res.ok) return null;
    const data = await res.json() as Array<{ lat: string; lon: string }>;
    if (data.length === 0) return null;
    const first = data[0];
    if (!first) return null;
    return { lat: parseFloat(first.lat), lng: parseFloat(first.lon) };
  } catch {
    return null;
  }
}

/**
 * ViaCEP + Nominatim geocoding — most precise strategy for Brazilian addresses with CEP.
 * Uses the official Brazilian postal database (ViaCEP) to get the canonical street name,
 * then tries 4 Nominatim strategies in cascade (structured/free-text × with/without number).
 * Returns null if no CEP found, ViaCEP fails, or Nominatim cannot resolve.
 */
export async function viaCepGeocode(address: string): Promise<{ lat: number; lng: number } | null> {
  const cepMatch = address.match(/\b(\d{5})-?(\d{3})\b/);
  if (!cepMatch) return null;
  const cep = `${cepMatch[1]}${cepMatch[2]}`;
  try {
    const viaCepRes = await fetch(`https://viacep.com.br/ws/${cep}/json/`, {
      signal: AbortSignal.timeout(5000),
    });
    if (!viaCepRes.ok) return null;
    const viaCepData = await viaCepRes.json() as {
      erro?: boolean;
      logradouro?: string;
      localidade?: string;
      uf?: string;
    };
    if (viaCepData.erro || !viaCepData.logradouro || !viaCepData.localidade || !viaCepData.uf) return null;

    const logradouro = viaCepData.logradouro;
    const city = viaCepData.localidade;
    const state = viaCepData.uf;

    // Extract house number from original address: first number after a comma
    const numberMatch = address.match(/,\s*(\d+)/);
    const number = numberMatch?.[1] ?? '';

    const signal = AbortSignal.timeout(5000);

    // Strategy 1: structured Nominatim WITH house number
    if (number) {
      const coords = await nominatimQuery(new URLSearchParams({
        street: `${logradouro} ${number}`, city, state, country: 'BR', format: 'json', limit: '1',
      }), signal);
      if (coords) return coords;
    }

    // Strategy 2: structured Nominatim WITHOUT house number
    const coords2 = await nominatimQuery(new URLSearchParams({
      street: logradouro, city, state, country: 'BR', format: 'json', limit: '1',
    }), signal);
    if (coords2) return coords2;

    // Strategy 3: free-text Nominatim WITH house number
    if (number) {
      const coords3 = await nominatimQuery(`${logradouro}, ${number}, ${city}, ${state}, Brasil`, signal);
      if (coords3) return coords3;
    }

    // Strategy 4: free-text Nominatim WITHOUT house number
    const coords4 = await nominatimQuery(`${logradouro}, ${city}, ${state}, Brasil`, signal);
    return coords4;
  } catch {
    return null;
  }
}

/**
 * CEP-based geocoding for Brazilian addresses.
 * Extracts the postal code (CEP) from the address string and queries Nominatim by postalcode.
 * CEP identifies a specific street segment — most precise strategy for Brazilian addresses.
 * Returns null if no CEP found or address cannot be resolved.
 */
export async function cepGeocode(address: string): Promise<{ lat: number; lng: number } | null> {
  const cepMatch = address.match(/\b(\d{5})-?(\d{3})\b/);
  if (!cepMatch) return null;
  const cep = `${cepMatch[1]}-${cepMatch[2]}`;
  try {
    const url = `https://nominatim.openstreetmap.org/search?postalcode=${encodeURIComponent(cep)}&countrycodes=BR&format=json&limit=1`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'japfleet/1.0 (fleet management system)' },
    });
    if (!res.ok) return null;
    const data = await res.json() as Array<{ lat: string; lon: string }>;
    if (data.length === 0) return null;
    const first = data[0];
    if (!first) return null;
    return { lat: parseFloat(first.lat), lng: parseFloat(first.lon) };
  } catch {
    return null;
  }
}

/**
 * Reverse geocoding via Nominatim (OpenStreetMap) — free, no API key required.
 * Returns a human-readable address string or null on error.
 */
export async function reverseGeocode(lat: number, lng: number): Promise<string | null> {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'japfleet/1.0 (fleet management system)' },
    });
    if (!res.ok) return null;
    const data = await res.json() as {
      display_name?: string;
      address?: {
        road?: string;
        suburb?: string;
        neighbourhood?: string;
        city?: string;
        town?: string;
        village?: string;
        state?: string;
        postcode?: string;
      };
    };
    const addr = data.address;
    if (addr) {
      const parts = [
        addr.road,
        addr.suburb ?? addr.neighbourhood,
        addr.city ?? addr.town ?? addr.village,
        addr.state,
        addr.postcode,
      ].filter(Boolean);
      if (parts.length > 0) return parts.join(', ');
    }
    return data.display_name ?? null;
  } catch {
    return null;
  }
}
