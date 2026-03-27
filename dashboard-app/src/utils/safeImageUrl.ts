/** URLs permitidas para campo display_image (evita javascript:/data: maliciosos). */
export function isAllowedInstructionImageUrl(url: string): boolean {
  const u = url.trim();
  if (!u) return false;
  const l = u.toLowerCase();
  if (l.startsWith('javascript:') || l.startsWith('vbscript:')) return false;
  if (l.startsWith('data:')) return false;
  return l.startsWith('https://') || l.startsWith('http://') || u.startsWith('/');
}
