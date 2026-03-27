import { isTokenExpired } from './auth';
import { apiUrl, STORAGE_KEYS, redirectTo } from './config';

let refreshing = false;
let refreshPromise: Promise<string> | null = null;

/**
 * Garante que o token de acesso é válido
 * Se expirado, tenta renovar automaticamente usando refresh token
 * @returns Token válido ou null se não conseguir renovar
 */
export const ensureValidToken = async (): Promise<string | null> => {
  const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
  const refreshToken = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
  
  if (!token) {
    return null;
  }
  
  if (!isTokenExpired(token)) {
    return token;
  }
  
  if (!refreshToken) {
    return null;
  }
  
  if (refreshing && refreshPromise) {
    return await refreshPromise;
  }
  
  refreshing = true;
  refreshPromise = refreshAccessToken(refreshToken);
  
  try {
    const newToken = await refreshPromise;
    return newToken;
  } catch (error) {
    return null;
  } finally {
    refreshing = false;
    refreshPromise = null;
  }
};

/**
 * Renova o access token usando refresh token
 * @param refreshToken - Refresh token atual
 * @returns Novo access token
 */
const refreshAccessToken = async (refreshToken: string): Promise<string> => {
  const response = await fetch(apiUrl.auth.refresh(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken })
  });
  
  if (!response.ok) {
    throw new Error(`Failed to refresh token: ${response.status} ${response.statusText}`);
  }
  
  const data = await response.json();
  
  if (!data.success || !data.accessToken) {
    throw new Error('Invalid refresh response');
  }
  
  localStorage.setItem(STORAGE_KEYS.TOKEN, data.accessToken);

  if (data.refreshToken) {
    localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, data.refreshToken);
  }
  
  return data.accessToken;
};

/**
 * Verifica se é necessário renovar o token
 * Útil para verificações periódicas
 */
export const checkTokenExpiration = async (): Promise<void> => {
  const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
  
  if (!token) {
    return;
  }
  
  if (isTokenExpired(token)) {
    await ensureValidToken();
  }
};

/**
 * Inicia verificação periódica de expiração de token
 * Verifica a cada 5 minutos
 */
export const startTokenExpirationCheck = (): void => {
  setInterval(() => {
    checkTokenExpiration().catch(console.error);
  }, 5 * 60 * 1000);
};

/**
 * Configura listener de visibilitychange para renovar token quando a aba volta ao foco.
 * Navegadores throttleiam/suspendem setInterval em abas background, então o token pode
 * expirar enquanto o usuário está em outra aba. Ao voltar, este handler garante que o
 * refresh token é usado antes de qualquer logout.
 *
 * @param onSessionLost - Callback executado quando a sessão não pode ser recuperada
 * @returns Função de cleanup para remover o listener
 */
export const setupVisibilityRefresh = (
  onSessionLost?: () => void
): (() => void) => {
  const handleVisibilityChange = async () => {
    if (document.visibilityState !== 'visible') return;

    const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
    if (!token) return;

    if (isTokenExpired(token)) {
      try {
        const newToken = await ensureValidToken();
        if (!newToken && onSessionLost) {
          onSessionLost();
        }
      } catch {
        if (onSessionLost) {
          onSessionLost();
        }
      }
    }
  };

  document.addEventListener('visibilitychange', handleVisibilityChange);
  return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
};
