import { isTokenExpired } from './auth';
import { apiUrl, STORAGE_KEYS } from './config';

let refreshing = false;
let refreshPromise: Promise<string> | null = null;

export const ensureValidToken = async (): Promise<string | null> => {
  const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
  const refreshToken = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);

  if (!token) return null;
  if (!isTokenExpired(token)) return token;
  if (!refreshToken) return null;
  if (refreshing && refreshPromise) return await refreshPromise;

  refreshing = true;
  refreshPromise = refreshAccessToken(refreshToken);

  try {
    return await refreshPromise;
  } catch {
    return null;
  } finally {
    refreshing = false;
    refreshPromise = null;
  }
};

const refreshAccessToken = async (refreshToken: string): Promise<string> => {
  const response = await fetch(apiUrl.auth.refresh(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });

  if (!response.ok) throw new Error(`Refresh failed: ${response.status}`);
  const data = await response.json();
  if (!data.success || !data.accessToken) throw new Error('Invalid refresh response');

  localStorage.setItem(STORAGE_KEYS.TOKEN, data.accessToken);
  if (data.refreshToken) localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, data.refreshToken);
  return data.accessToken;
};

export const setupVisibilityRefresh = (
  onSessionLost?: () => void,
): (() => void) => {
  const handler = async () => {
    if (document.visibilityState !== 'visible') return;
    const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
    if (!token || !isTokenExpired(token)) return;
    try {
      const ok = await ensureValidToken();
      if (!ok) onSessionLost?.();
    } catch {
      onSessionLost?.();
    }
  };
  document.addEventListener('visibilitychange', handler);
  return () => document.removeEventListener('visibilitychange', handler);
};
