/**
 * Correspondência rota ↔ pathname + search (ex.: JAPReceive com ?section=).
 */

export function pathMatchesRoute(pathname: string, search: string, routeTo: string): boolean {
  const qIndex = routeTo.indexOf('?');
  if (qIndex !== -1) {
    const path = routeTo.slice(0, qIndex);
    const query = routeTo.slice(qIndex + 1);
    if (pathname !== path) return false;
    const want = new URLSearchParams(query);
    const have = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
    for (const [k, v] of want.entries()) {
      if (have.get(k) !== v) return false;
    }
    return true;
  }
  return pathname === routeTo || pathname.startsWith(`${routeTo}/`);
}

export function isSidebarRouteActive(
  pathname: string,
  search: string,
  routeTo: string,
  siblingPaths: string[],
): boolean {
  if (!pathMatchesRoute(pathname, search, routeTo)) return false;
  return !siblingPaths.some(
    (other) =>
      other !== routeTo &&
      other.length > routeTo.length &&
      pathMatchesRoute(pathname, search, other),
  );
}
