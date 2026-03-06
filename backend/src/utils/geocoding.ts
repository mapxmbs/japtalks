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
