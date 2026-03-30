import axios from 'axios';
import fs from 'fs';
import path from 'path';
import { randomBytes } from 'crypto';
import { logger } from '../../utils/logger';
import { prisma } from '../../lib/prisma';

interface GoToTokenBundle {
  accessToken: string;
  refreshToken?: string;
  expiresAt?: number; // epoch ms
}

let tokenBundle: GoToTokenBundle | null = null;
let refreshPromise: Promise<void> | null = null;
let oauthStateCleanupPromise: Promise<void> | null = null;
const TOKEN_FILE =
  process.env['GOTO_TOKEN_FILE'] ??
  path.join(__dirname, '../../../data/goto-tokens.json');

const SYSTEM_SETTING_KEY = 'goto_tokens';
const OAUTH_STATE_KEY_PREFIX = 'goto_oauth_state:';
const OAUTH_STATE_TTL_MS = 10 * 60 * 1000;

function shouldPersistTokenInDisk(): boolean {
  const flag = process.env['GOTO_PERSIST_TOKEN_IN_FILE']?.trim().toLowerCase();
  if (flag === '1' || flag === 'true' || flag === 'yes') return true;
  if (flag === '0' || flag === 'false' || flag === 'no') return false;
  return process.env['NODE_ENV'] !== 'production';
}

async function cleanupExpiredOAuthStatesInDb(): Promise<void> {
  if (oauthStateCleanupPromise) {
    await oauthStateCleanupPromise;
    return;
  }
  oauthStateCleanupPromise = prisma.systemSetting.deleteMany({
    where: {
      key: { startsWith: OAUTH_STATE_KEY_PREFIX },
      value: {
        path: ['expiresAt'],
        lt: Date.now(),
      },
    },
  }).then(() => undefined).catch(() => undefined);
  try {
    await oauthStateCleanupPromise;
  } finally {
    oauthStateCleanupPromise = null;
  }
}

export async function createOAuthState(): Promise<string> {
  const state = randomBytes(24).toString('hex');
  const expiresAt = Date.now() + OAUTH_STATE_TTL_MS;
  await prisma.systemSetting.upsert({
    where: { key: `${OAUTH_STATE_KEY_PREFIX}${state}` },
    create: {
      key: `${OAUTH_STATE_KEY_PREFIX}${state}`,
      value: { expiresAt },
      description: 'OAuth state temporário GoTo',
    },
    update: { value: { expiresAt } },
  });
  void cleanupExpiredOAuthStatesInDb();
  return state;
}

export async function consumeOAuthState(state: string): Promise<boolean> {
  if (!state || state.trim() === '') return false;
  const key = `${OAUTH_STATE_KEY_PREFIX}${state}`;
  const current = await prisma.systemSetting.findUnique({
    where: { key },
    select: { value: true },
  });
  if (!current) return false;

  const value = current.value as Record<string, unknown>;
  const expiresAt = typeof value?.['expiresAt'] === 'number' ? value['expiresAt'] : 0;
  await prisma.systemSetting.deleteMany({ where: { key } });
  return expiresAt > Date.now();
}

function getClientConfig() {
  const clientId = process.env['GOTO_CLIENT_ID'];
  const clientSecret = process.env['GOTO_CLIENT_SECRET'];
  const redirectUri = process.env['GOTO_REDIRECT_URI'];
  if (!clientId || !clientSecret) {
    throw new Error('GoTo OAuth não configurado (GOTO_CLIENT_ID/GOTO_CLIENT_SECRET ausentes)');
  }
  return { clientId, clientSecret, redirectUri };
}

function tokenBundleFromSystemSettingValue(value: unknown): GoToTokenBundle | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  const accessToken = typeof v['accessToken'] === 'string' ? v['accessToken'] : null;
  if (!accessToken) return null;
  const refreshToken = typeof v['refreshToken'] === 'string' ? v['refreshToken'] : undefined;
  const expiresAt =
    typeof v['expiresAt'] === 'number' && Number.isFinite(v['expiresAt'])
      ? v['expiresAt']
      : undefined;
  return {
    accessToken,
    ...(refreshToken ? { refreshToken } : {}),
    ...(expiresAt !== undefined ? { expiresAt } : {}),
  };
}

async function persistTokenBundleToSystemSetting(bundle: GoToTokenBundle): Promise<void> {
  try {
    await prisma.systemSetting.upsert({
      where: { key: SYSTEM_SETTING_KEY },
      update: {
        value: {
          accessToken: bundle.accessToken,
          ...(bundle.refreshToken ? { refreshToken: bundle.refreshToken } : {}),
          ...(bundle.expiresAt !== undefined ? { expiresAt: bundle.expiresAt } : {}),
        },
      },
      create: {
        key: SYSTEM_SETTING_KEY,
        value: {
          accessToken: bundle.accessToken,
          ...(bundle.refreshToken ? { refreshToken: bundle.refreshToken } : {}),
          ...(bundle.expiresAt !== undefined ? { expiresAt: bundle.expiresAt } : {}),
        },
      },
    });
  } catch (e: any) {
    logger.warn('[GoTo OAuth] Falha ao persistir tokens no SystemSetting', { message: e?.message });
  }
}

function persistTokenBundleToDisk(bundle: GoToTokenBundle) {
  tokenBundle = bundle;
  if (!shouldPersistTokenInDisk()) return;
  try {
    const dir = path.dirname(TOKEN_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(
      TOKEN_FILE,
      JSON.stringify(
        {
          accessToken: bundle.accessToken,
          refreshToken: bundle.refreshToken,
          expiresAt: bundle.expiresAt,
        },
        null,
        2,
      ),
      { encoding: 'utf-8' },
    );
  } catch (e: any) {
    logger.warn('[GoTo OAuth] Falha ao persistir tokens em disco', {
      message: e?.message,
      file: TOKEN_FILE,
    });
  }
}

function loadTokenBundleFromDisk() {
  if (!shouldPersistTokenInDisk()) return;
  try {
    if (!fs.existsSync(TOKEN_FILE)) return;
    const raw = fs.readFileSync(TOKEN_FILE, { encoding: 'utf-8' });
    if (!raw) return;
    const parsed = JSON.parse(raw) as Partial<GoToTokenBundle>;
    if (!parsed.accessToken) return;
    tokenBundle = {
      accessToken: parsed.accessToken,
      ...(parsed.refreshToken ? { refreshToken: parsed.refreshToken } : {}),
      ...(parsed.expiresAt ? { expiresAt: parsed.expiresAt } : {}),
    };
    logger.info('[GoTo OAuth] Token bundle carregado do disco', { file: TOKEN_FILE });
  } catch (e: any) {
    logger.warn('[GoTo OAuth] Não foi possível carregar tokens persistidos', {
      message: e?.message,
      file: TOKEN_FILE,
    });
  }
}

async function loadTokenBundleFromSystemSetting(): Promise<void> {
  try {
    const s = await prisma.systemSetting.findUnique({
      where: { key: SYSTEM_SETTING_KEY },
      select: { value: true },
    });
    const fromDb = tokenBundleFromSystemSettingValue(s?.value);
    if (fromDb) {
      tokenBundle = fromDb;
      logger.info('[GoTo OAuth] Token bundle carregado do SystemSetting', { key: SYSTEM_SETTING_KEY });
    }
  } catch (e: any) {
    logger.warn('[GoTo OAuth] Falha ao ler SystemSetting para tokens', { message: e?.message });
  }
}

// Carrega tokens do disco somente quando permitido por ambiente.
loadTokenBundleFromDisk();

export function getCurrentTokenBundle(): GoToTokenBundle | null {
  return tokenBundle;
}

export async function exchangeCodeForTokens(code: string): Promise<void> {
  const { clientId, clientSecret, redirectUri } = getClientConfig();
  const params = new URLSearchParams();
  params.set('grant_type', 'authorization_code');
  params.set('code', code);
  if (redirectUri) params.set('redirect_uri', redirectUri);
  params.set('client_id', clientId);
  params.set('client_secret', clientSecret);

  const res = await axios.post('https://authentication.logmeininc.com/oauth/token', params, {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    timeout: 15_000,
  });

  const data = res.data as {
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
    /** Escopos efetivamente concedidos (GoTo costuma devolver no token response). */
    scope?: string;
  };

  const expiresAt = data.expires_in ? Date.now() + data.expires_in * 1000 - 30_000 : undefined;
  const nextBundle: GoToTokenBundle = {
    accessToken: data.access_token,
    ...(data.refresh_token ? { refreshToken: data.refresh_token } : {}),
    ...(expiresAt !== undefined ? { expiresAt } : {}),
  };

  tokenBundle = nextBundle;
  await persistTokenBundleToSystemSetting(nextBundle);
  // Mantém compatibilidade local: também tenta escrever no arquivo caso exista/esteja configurado.
  persistTokenBundleToDisk(nextBundle);

  const grantedScope = typeof data.scope === 'string' && data.scope.trim() !== '' ? data.scope.trim() : null;
  logger.info('[GoTo OAuth] Tokens obtidos com sucesso', {
    scope: grantedScope ?? '(campo scope ausente na resposta — confira app em developer.goto.com e GOTO_SCOPE)',
  });
  if (grantedScope) {
    if (!grantedScope.includes('call-events')) {
      logger.warn(
        '[GoTo OAuth] Token sem escopo call-events.* — GET report-summaries costuma retornar 403. No client + GOTO_SCOPE: call-events.v1.notifications.manage e call-events.v1.events.read; reautorize.',
      );
    } else if (!grantedScope.includes('events.read')) {
      logger.warn(
        '[GoTo OAuth] Token sem call-events.v1.events.read — algumas contas exigem para Call Events / relatório; inclua no OAuth client e reautorize.',
      );
    }
    if (!grantedScope.includes('cr.v1.read')) {
      logger.warn(
        '[GoTo OAuth] Token sem cr.v1.read — necessário para Call Events Report na documentação GoTo.',
      );
    }
  }
}

export async function refreshAccessToken(): Promise<void> {
  if (refreshPromise) {
    await refreshPromise;
    return;
  }

  refreshPromise = (async () => {
  if (!tokenBundle?.refreshToken) {
    throw new Error('Refresh token GoTo ausente; refaça o fluxo de autorização');
  }
  const { clientId, clientSecret, redirectUri } = getClientConfig();
  const params = new URLSearchParams();
  params.set('grant_type', 'refresh_token');
  params.set('refresh_token', tokenBundle.refreshToken);
  if (redirectUri) params.set('redirect_uri', redirectUri);
  params.set('client_id', clientId);
  params.set('client_secret', clientSecret);

  const res = await axios.post('https://authentication.logmeininc.com/oauth/token', params, {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    timeout: 15_000,
  });

  const data = res.data as {
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
    scope?: string;
  };
  const expiresAt = data.expires_in ? Date.now() + data.expires_in * 1000 - 30_000 : undefined;

  const nextBundle: GoToTokenBundle = {
    accessToken: data.access_token,
    refreshToken: data.refresh_token ?? tokenBundle.refreshToken,
    ...(expiresAt !== undefined ? { expiresAt } : {}),
  };
  tokenBundle = nextBundle;
  await persistTokenBundleToSystemSetting(nextBundle);
  persistTokenBundleToDisk(nextBundle);
  const grantedScope = typeof data.scope === 'string' && data.scope.trim() !== '' ? data.scope.trim() : null;
  logger.info('[GoTo OAuth] Access token renovado', {
    ...(grantedScope ? { scope: grantedScope } : {}),
  });
  })();

  try {
    await refreshPromise;
  } finally {
    refreshPromise = null;
  }
}

export async function getAccessToken(): Promise<string> {
  if (!tokenBundle) {
    // Primeiro tenta pegar do banco (Railway/produção).
    await loadTokenBundleFromSystemSetting();
  }
  if (!tokenBundle) {
    throw new Error('GoTo OAuth ainda não foi inicializado; acesse /api/japreceive/goto/authorize primeiro.');
  }
  if (tokenBundle.expiresAt && tokenBundle.expiresAt <= Date.now()) {
    try {
      await refreshAccessToken();
    } catch (err: any) {
      logger.error('[GoTo OAuth] Falha ao renovar token', { message: err?.message });
      throw err;
    }
  }
  return tokenBundle.accessToken;
}

