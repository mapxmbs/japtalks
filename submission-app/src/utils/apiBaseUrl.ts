/**
 * Base URL da API do submission-app (termina em `/api`, sem barra final duplicada).
 * Evita `.../api/api` quando VITE_API_BASE_URL vem como `http://host/api/`.
 */
export function getSubmissionApiBaseURL(): string {
  const raw = import.meta.env.VITE_API_BASE_URL
  if (raw == null || String(raw).trim() === '') {
    return 'http://localhost:3001/api'
  }
  let base = String(raw).trim().replace(/\/+$/, '')
  if (!base.endsWith('/api')) {
    base = `${base}/api`
  }
  return base
}
