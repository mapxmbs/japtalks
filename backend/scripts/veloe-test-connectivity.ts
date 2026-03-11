/**
 * Script de teste de conectividade com as APIs Veloe/Alelo.
 *
 * Testa login + chamada básica em cada uma das 4 APIs.
 * Uso: npx tsx backend/scripts/veloe-test-connectivity.ts
 */

import 'dotenv/config';
import axios, { AxiosError } from 'axios';
import path from 'path';

// Carrega .env do backend se não estiver já carregado
if (!process.env['VELOE_CLIENT_ID']) {
  require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
}

// ─── Config ────────────────────────────────────────────────────────────────────

const CLIENT_ID     = process.env['VELOE_CLIENT_ID'] ?? '';
const CLIENT_SECRET = process.env['VELOE_CLIENT_SECRET'] ?? '';
const CONTRACT      = process.env['VELOE_CONTRACT_ID'] ?? '';

type ApiType = 'fuel-supply-data' | 'account-transactions' | 'partner-card' | 'vehicle';

const API_CONFIGS: Record<ApiType, { basePath: string; loginPath: string }> = {
  'fuel-supply-data':     { basePath: '/auto/partner/api/fuel-supply-data',      loginPath: '/login' },
  'account-transactions': { basePath: '/auto/partner/api/account-transactions',  loginPath: '/v1/login' },
  'partner-card':         { basePath: '/partner-cards',                          loginPath: '/v1/login' },
  'vehicle':              { basePath: '/auto/partner/api/vehicle',               loginPath: '/login' },
};

const ENV_PREFIXES = ['prd', 'hml'];

// ─── Helpers ───────────────────────────────────────────────────────────────────

function baseUrl(env: string, api: ApiType): string {
  return `https://api.alelo.com.br/alelo/${env}${API_CONFIGS[api].basePath}`;
}

function loginUrl(env: string, api: ApiType): string {
  return `${baseUrl(env, api)}${API_CONFIGS[api].loginPath}`;
}

function fmt(label: string, ok: boolean, detail: string) {
  const icon = ok ? '\x1b[32m✓\x1b[0m' : '\x1b[31m✗\x1b[0m';
  console.log(`  ${icon} ${label}: ${detail}`);
}

function errMsg(err: unknown): string {
  if (err instanceof AxiosError) {
    const status = err.response?.status;
    const data   = err.response?.data;
    const msg    = typeof data === 'object' && data !== null
      ? (data as any).message ?? (data as any).error ?? JSON.stringify(data)
      : String(data ?? err.message);
    return `HTTP ${status ?? '?'} — ${msg}`;
  }
  return (err as Error).message ?? String(err);
}

// ─── Login ─────────────────────────────────────────────────────────────────────

async function tryLogin(env: string, api: ApiType): Promise<{ token: string; env: string } | null> {
  const url = loginUrl(env, api);
  try {
    const headers = api === 'partner-card'
      ? { 'client_id': CLIENT_ID, 'client_secret': CLIENT_SECRET, 'Content-Type': 'application/json' }
      : { 'x-ibm-client-id': CLIENT_ID, 'x-ibm-client-secret': CLIENT_SECRET, 'ClientId': CLIENT_ID, 'Content-Type': 'application/json' };

    const resp = await axios.post(url, {}, {
      headers,
      timeout: 30_000,
    });

    const data  = resp.data?.body ?? resp.data;
    const token = data?.accessToken ?? data?.access_token;

    if (!token) {
      fmt(`Login ${api} (${env})`, false, 'Resposta sem accessToken');
      return null;
    }

    fmt(`Login ${api} (${env})`, true, `Token obtido (${token.substring(0, 20)}...)`);
    return { token, env };
  } catch (err) {
    fmt(`Login ${api} (${env})`, false, errMsg(err));
    return null;
  }
}

async function login(api: ApiType): Promise<{ token: string; env: string } | null> {
  for (const env of ENV_PREFIXES) {
    const result = await tryLogin(env, api);
    if (result) return result;
  }
  return null;
}

// ─── Chamadas de teste ─────────────────────────────────────────────────────────

function authHeaders(token: string, api?: ApiType): Record<string, string> {
  if (api === 'partner-card') {
    return {
      'client_id':     CLIENT_ID,
      'client_secret': CLIENT_SECRET,
      'authorization': `Bearer ${token}`,
      'Content-Type':  'application/json',
      'contract':      CONTRACT,
    };
  }
  return {
    'x-ibm-client-id':     CLIENT_ID,
    'x-ibm-client-secret': CLIENT_SECRET,
    'ClientId':            CLIENT_ID,
    'Authorization':       `Bearer ${token}`,
    'Content-Type':        'application/json',
    'contract':            CONTRACT,
  };
}

async function testVehicle(token: string, env: string) {
  const url = `${baseUrl(env, 'vehicle')}/vehicles`;
  try {
    const resp = await axios.get(url, {
      headers: authHeaders(token),
      params: { pageSize: 2, pageNumber: 0 },
      timeout: 30_000,
    });
    const body = resp.data?.body ?? [];
    fmt('Consulta Veículos', true, `${body.length} veículo(s) retornado(s)`);
    if (body.length > 0) {
      const v = body[0];
      console.log(`    → Placa: ${v.plate}, Modelo: ${v.model}, Status: ${v.status}`);
    }
  } catch (err) {
    fmt('Consulta Veículos', false, errMsg(err));
  }
}

async function testCards(token: string, env: string) {
  const url = `${baseUrl(env, 'account-transactions')}/v1/cards`;
  try {
    const resp = await axios.post(url, { pageSize: 2, pageNumber: 0 }, {
      headers: authHeaders(token),
      timeout: 30_000,
    });
    const body = resp.data?.body ?? [];
    fmt('Consulta Cartões', true, `${body.length} cartão(ões) retornado(s)`);
    if (body.length > 0) {
      const c = body[0];
      const num = String(c.cardNumber ?? '');
      console.log(`    → Cartão: ${num ? '****' + num.slice(-4) : '?'}, Saldo: ${c.balance}, Status: ${c.status}`);
    }
  } catch (err) {
    fmt('Consulta Cartões', false, errMsg(err));
  }
}

async function testFuelHistory(token: string, env: string) {
  const now  = new Date();
  const from = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const fmtDate = (d: Date) => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;

  const url = `${baseUrl(env, 'fuel-supply-data')}/v1/supply-history-anp/contract/${CONTRACT}`;
  try {
    const resp = await axios.post(url, {
      startDate:  fmtDate(from),
      endDate:    fmtDate(now),
      pageSize:   2,
      pageNumber: 0,
    }, {
      headers: authHeaders(token),
      timeout: 30_000,
    });
    const body = resp.data?.body ?? [];
    fmt('Histórico Abastecimento', true, `${body.length} registro(s) retornado(s)`);
    if (body.length > 0) {
      const r = body[0];
      console.log(`    → Placa: ${r.vehiclePlate}, Combustível: ${r.fuelType}, Valor: R$ ${r.stockedValue}`);
    }
  } catch (err) {
    fmt('Histórico Abastecimento', false, errMsg(err));
  }
}

async function testPartnerCard(token: string, env: string) {
  const url = `${baseUrl(env, 'partner-card')}/v1/scheduled-consult-cards`;
  try {
    const resp = await axios.post(url, { pageSize: 1, pageNumber: 0 }, {
      headers: authHeaders(token, 'partner-card'),
      timeout: 30_000,
    });
    const body = resp.data?.body ?? resp.data;
    fmt('Consulta Agendamentos (partner-card)', true, `Resposta OK — ${JSON.stringify(body).substring(0, 100)}`);
  } catch (err) {
    fmt('Consulta Agendamentos (partner-card)', false, errMsg(err));
  }
}

// ─── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  console.log('\n╔══════════════════════════════════════════════════════╗');
  console.log('║      Teste de Conectividade — API Veloe/Alelo       ║');
  console.log('╚══════════════════════════════════════════════════════╝\n');

  if (!CLIENT_ID || !CLIENT_SECRET || !CONTRACT) {
    console.error('\x1b[31m✗ Credenciais não configuradas!\x1b[0m');
    console.error('  Configure no backend/.env:');
    console.error('    VELOE_CLIENT_ID=...');
    console.error('    VELOE_CLIENT_SECRET=...');
    console.error('    VELOE_CONTRACT_ID=...\n');
    process.exit(1);
  }

  console.log(`  Client ID:  ${CLIENT_ID.substring(0, 8)}...`);
  console.log(`  Contrato:   ${CONTRACT}`);
  console.log('');

  // ── 1. Login em cada API ──────────────────────────────────────────────────
  console.log('─── Login ───────────────────────────────────────────');
  const tokens: Partial<Record<ApiType, { token: string; env: string }>> = {};

  const apis: ApiType[] = ['vehicle', 'account-transactions', 'fuel-supply-data', 'partner-card'];
  for (const api of apis) {
    const result = await login(api);
    if (result) tokens[api] = result;
  }

  const loggedIn = Object.keys(tokens).length;
  console.log(`\n  → ${loggedIn}/4 APIs autenticadas\n`);

  if (loggedIn === 0) {
    console.error('\x1b[31mNenhuma API respondeu. Verifique credenciais e URLs.\x1b[0m\n');
    process.exit(1);
  }

  // ── 2. Chamadas de teste ──────────────────────────────────────────────────
  console.log('─── Chamadas de Teste ───────────────────────────────');

  if (tokens['vehicle']) {
    await testVehicle(tokens['vehicle'].token, tokens['vehicle'].env);
  }
  if (tokens['account-transactions']) {
    await testCards(tokens['account-transactions'].token, tokens['account-transactions'].env);
  }
  if (tokens['fuel-supply-data']) {
    await testFuelHistory(tokens['fuel-supply-data'].token, tokens['fuel-supply-data'].env);
  }
  if (tokens['partner-card']) {
    await testPartnerCard(tokens['partner-card'].token, tokens['partner-card'].env);
  }

  console.log('\n─── Fim ─────────────────────────────────────────────\n');
}

main().catch(err => {
  console.error('Erro fatal:', err);
  process.exit(1);
});
