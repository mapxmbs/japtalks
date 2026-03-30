/**
 * Alinhado ao backend: `isJapStationElevatedRole` em `japstationAuth.ts`.
 * Admin ou Head podem excluir projetos e ver listagens completas (API).
 */
export function isJapStationElevatedUser(
  user: { role?: string | null } | null | undefined
): boolean {
  const r = (user?.role ?? '').toLowerCase().trim();
  return r === 'admin' || r === 'head';
}
