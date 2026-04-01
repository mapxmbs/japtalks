import { APP_CONFIG } from '@japhub/shared';

/**
 * Em DEV (Vite): retorna undefined para axios usar a mesma origem — `/api` vai ao proxy → localhost:3001.
 * Em build de produção: origem do backend (sem `/api` no final; as rotas já começam com `/api/`).
 */
export function viteApiOriginForAxios(): string | undefined {
  if (import.meta.env.DEV) {
    return undefined;
  }
  let baseURL = import.meta.env.VITE_API_BASE_URL ?? APP_CONFIG.API_BASE_URL;
  if (baseURL?.endsWith('/api')) {
    baseURL = baseURL.slice(0, -4);
  }
  return baseURL || undefined;
}
