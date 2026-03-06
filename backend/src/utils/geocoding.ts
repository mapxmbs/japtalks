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
    const data = await res.json() as { display_name?: string };
    return data.display_name ?? null;
  } catch {
    return null;
  }
}
