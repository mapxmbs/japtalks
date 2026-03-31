export function formatDateBR(
  raw: string | null | undefined,
  options?: Intl.DateTimeFormatOptions,
): string {
  if (!raw) return '—';
  const d = new Date(raw.length <= 10 ? raw + 'T12:00:00' : raw);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('pt-BR', options);
}
