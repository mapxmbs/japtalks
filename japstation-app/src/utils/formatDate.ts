export function formatDateBR(
  raw: string | Date | null | undefined,
  options?: Intl.DateTimeFormatOptions,
): string {
  if (!raw) return '—';
  const str = typeof raw === 'string' ? raw : raw.toISOString();
  const dateOnly = str.slice(0, 10);
  const d = new Date(dateOnly + 'T12:00:00');
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('pt-BR', options);
}

export function parseDateSafe(raw: string | Date | null | undefined): Date | null {
  if (!raw) return null;
  const str = typeof raw === 'string' ? raw : raw.toISOString();
  const d = new Date(str.slice(0, 10) + 'T12:00:00');
  return isNaN(d.getTime()) ? null : d;
}
