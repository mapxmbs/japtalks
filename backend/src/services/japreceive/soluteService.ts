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

/**
 * Mock CobCloud em desenvolvimento:
 * - `SOLUTE_DEV_MOCK=true` força mock;
 * - `SOLUTE_DEV_MOCK=false` desliga mock (útil para ver erro de config sem credenciais);
 * - Sem a variável: em `NODE_ENV=development`, se não houver credenciais completas
 *   (empresa + pelo menos um cliente), usa mock automático (não exige linhas extras no `.env` local).
 */
function isSoluteDevMock(): boolean {
  if (process.env['NODE_ENV'] !== 'development') return false;
  const flag = process.env['SOLUTE_DEV_MOCK']?.trim().toLowerCase();
  if (flag === 'true') return true;
  if (flag === 'false') return false;
  const company = resolveTokenCompany();
  const c = resolveTokenClients();
  const hasFullCredentials = !!(company && (c.japura || c.msm));
  return !hasFullCredentials;
}

/** true quando há empresa + pelo menos um token_client, ou mock de dev ativo. */
export function isSoluteConfigured(): boolean {
  if (isSoluteDevMock()) return true;
  const company = resolveTokenCompany();
  if (!company) return false;
  const c = resolveTokenClients();
  return !!(c.japura || c.msm);
}

export function getSoluteClientsMeta(): Array<{ key: SoluteClientKey; label: string }> {
  if (isSoluteDevMock()) {
    return [
      { key: 'japura', label: 'Japura (dev mock)' },
      { key: 'msm', label: 'MSM (dev mock)' },
    ];
  }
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

function soluteDevMockListPage<T>(
  path: SoluteListPath,
  page: number,
  limit: number,
  clientKey: SoluteClientKey
): { limit: number; page: number; query: T[] } {
  const cap = Math.min(500, Math.max(1, Math.floor(limit)));
  const pg = Math.max(0, Math.floor(page));
  const suffix = clientKey === 'msm' ? 'MSM' : 'Japura';

  if (path === '/cli/titulos/listar') {
    const rows =
      pg === 0
        ? [
            {
              id_titulo: 9001,
              numero_titulo: `DEMO-${suffix}-001`,
              devedor: { razao_social: `Cliente fictício ${suffix}` },
              documento: '12.345.678/0001-90',
              vencimento: '2026-04-15',
              valor: 12500.5,
              status: 'Em aberto',
            },
            {
              id_titulo: 9002,
              numero_titulo: `DEMO-${suffix}-002`,
              devedor: { razao_social: 'Distribuidora Exemplo LTDA' },
              documento: '98.765.432/0001-10',
              vencimento: '2026-03-28',
              valor: 43210,
              status: 'Negociando',
            },
          ]
        : [];
    return { limit: cap, page: pg, query: rows as T[] };
  }

  if (path === '/cli/devedores/listar') {
    const rows =
      pg === 0
        ? [
            {
              id_devedor: 8001,
              razao_social: `Devedor demo ${suffix}`,
              documento: '11.222.333/0001-44',
              processo: '—',
              status_processo: 'Ativo',
            },
          ]
        : [];
    return { limit: cap, page: pg, query: rows as T[] };
  }

  if (path === '/cli/ocorrencias/listar') {
    const rows =
      pg === 0
        ? [
            {
              id_ocorrencia: 7001,
              data_ocorrencia: '2026-03-31',
              hora_ocorrencia: '10:30',
              tabulacao: 'Contato realizado',
              devedor: { razao_social: `Cliente demo ${suffix}` },
              historico: 'Ligação de cobrança — promessa de pagamento até 05/04.',
            },
          ]
        : [];
    return { limit: cap, page: pg, query: rows as T[] };
  }

  /* devolucoes */
  const rows =
    pg === 0
      ? [
          {
            id_devolucao: 6001,
            data_devolucao: '2026-03-20',
            motivo: 'Endereço incorreto (dev mock)',
            devedor: { razao_social: `Empresa demo ${suffix}` },
            titulos: [{ id: 1 }],
          },
        ]
      : [];
  return { limit: cap, page: pg, query: rows as T[] };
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
  if (isSoluteDevMock()) {
    return soluteDevMockListPage<T>(path, page, limit, clientKey);
  }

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
