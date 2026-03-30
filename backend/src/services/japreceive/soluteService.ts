/**
 * Cliente CobCloud / Solute (API de cobrança terceirizada).
 * Apenas consultas GET; tokens ficam no servidor.
 * @see japfinance-app/src/modules/japreceive/SOLUTE_COBCLOUD_API_COMPLETA.md
 */

const DEFAULT_BASE = 'https://api-v3.cob.cloud';

export type SoluteClientKey = 'japura' | 'msm';

export type SoluteListPath =
  | '/cli/titulos/listar'
  | '/cli/devedores/listar'
  | '/cli/ocorrencias/listar'
  | '/cli/devolucoes/listar'
  | '/cli/prestacoes/listar';

function resolveBaseUrl(): string {
  const u =
    process.env['SOLUTE_BASE_URL']?.trim() ||
    process.env['JAPRECEIVE_SOLUTE_BASE_URL']?.trim() ||
    DEFAULT_BASE;
  return u.replace(/\/$/, '');
}

/** Token da assessoria (6 caracteres no doc). Aceita legado SOLUTE_API_KEY do .env.example. */
export function resolveTokenCompany(): string | null {
  return (
    process.env['SOLUTE_TOKEN_COMPANY']?.trim() ||
    process.env['SOLUTE_API_KEY']?.trim() ||
    null
  );
}

function resolveTokenClients(): Record<SoluteClientKey, string | null> {
  return {
    japura: process.env['SOLUTE_TOKEN_CLIENT_JAPURA']?.trim() || null,
    msm: process.env['SOLUTE_TOKEN_CLIENT_MSM']?.trim() || null,
  };
}

/** true quando há empresa + pelo menos um token_client. */
export function isSoluteConfigured(): boolean {
  const company = resolveTokenCompany();
  if (!company) return false;
  const c = resolveTokenClients();
  return !!(c.japura || c.msm);
}

export function getSoluteClientsMeta(): Array<{ key: SoluteClientKey; label: string }> {
  const c = resolveTokenClients();
  const out: Array<{ key: SoluteClientKey; label: string }> = [];
  if (c.japura) out.push({ key: 'japura', label: 'Japura' });
  if (c.msm) out.push({ key: 'msm', label: 'MSM' });
  return out;
}

export function tokenForClient(key: SoluteClientKey): string {
  const t = resolveTokenClients()[key];
  if (!t) {
    throw new Error(
      key === 'msm'
        ? 'SOLUTE_TOKEN_CLIENT_MSM não configurado'
        : 'SOLUTE_TOKEN_CLIENT_JAPURA não configurado'
    );
  }
  return t;
}

interface SoluteListEnvelope<T> {
  value: { limit: number; page: number; query: T[] };
  status: number;
  message: string;
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * Uma página de listagem na API Solute (paginação 0-based, limit máx 500).
 * Retry com backoff em 429.
 */
export async function fetchSoluteList<T>(
  path: SoluteListPath,
  clientKey: SoluteClientKey,
  page: number,
  limit: number
): Promise<{ limit: number; page: number; query: T[] }> {
  const company = resolveTokenCompany();
  if (!company) {
    throw new Error('SOLUTE_TOKEN_COMPANY (ou SOLUTE_API_KEY legado) não configurado');
  }

  const tokenClient = tokenForClient(clientKey);
  const base = resolveBaseUrl();
  const cap = Math.min(500, Math.max(1, Math.floor(limit)));
  const pg = Math.max(0, Math.floor(page));
  const url = `${base}${path}?page=${pg}&limit=${cap}`;

  const headers: Record<string, string> = {
    token_company: company,
    token_client: tokenClient,
  };

  let attempt = 0;
  const maxAttempts = 5;
  while (attempt < maxAttempts) {
    const res = await fetch(url, { headers });
    if (res.status === 429) {
      const waitMs = 1500 * 2 ** attempt;
      await sleep(waitMs);
      attempt++;
      continue;
    }
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Solute HTTP ${res.status}: ${text.slice(0, 400)}`);
    }
    const body = (await res.json()) as SoluteListEnvelope<T>;
    if (!body?.value || !Array.isArray(body.value.query)) {
      throw new Error('Resposta Solute inválida (sem value.query)');
    }
    return {
      limit: body.value.limit,
      page: body.value.page,
      query: body.value.query,
    };
  }

  throw new Error('Solute: 429 Too Many Requests após várias tentativas');
}
