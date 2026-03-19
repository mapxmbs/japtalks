import axios from 'axios';
import fs from 'fs';
import path from 'path';
import { logger } from '../../utils/logger';

interface GoToTokenBundle {
  accessToken: string;
  refreshToken?: string;
  expiresAt?: number; // epoch ms
}

let tokenBundle: GoToTokenBundle | null = null;
const TOKEN_FILE =
  process.env['GOTO_TOKEN_FILE'] ??
  path.join(__dirname, '../../../data/goto-tokens.json');

function getClientConfig() {
  const clientId = process.env['GOTO_CLIENT_ID'];
  const clientSecret = process.env['GOTO_CLIENT_SECRET'];
  const redirectUri = process.env['GOTO_REDIRECT_URI'];
  if (!clientId || !clientSecret) {
    throw new Error('GoTo OAuth não configurado (GOTO_CLIENT_ID/GOTO_CLIENT_SECRET ausentes)');
  }
  return { clientId, clientSecret, redirectUri };
}

function persistTokenBundle(bundle: GoToTokenBundle) {
  tokenBundle = bundle;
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

// Carrega tokens salvos (se existirem) assim que o módulo for importado.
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
  });

  const data = res.data as {
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
  };

  const expiresAt = data.expires_in ? Date.now() + data.expires_in * 1000 - 30_000 : undefined;
  persistTokenBundle({
    accessToken: data.access_token,
    ...(data.refresh_token ? { refreshToken: data.refresh_token } : {}),
    ...(expiresAt !== undefined ? { expiresAt } : {}),
  });

  logger.info('[GoTo OAuth] Tokens obtidos com sucesso');
}

export async function refreshAccessToken(): Promise<void> {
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
  });

  const data = res.data as {
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
  };
  const expiresAt = data.expires_in ? Date.now() + data.expires_in * 1000 - 30_000 : undefined;
  persistTokenBundle({
    accessToken: data.access_token,
    refreshToken: data.refresh_token ?? tokenBundle.refreshToken,
    ...(expiresAt !== undefined ? { expiresAt } : {}),
  });
  logger.info('[GoTo OAuth] Access token renovado');
}

export async function getAccessToken(): Promise<string> {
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

