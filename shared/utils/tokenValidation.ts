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
  
  console.log('🔍 [ensureValidToken] Verificando tokens:', {
    hasToken: !!token,
    hasRefreshToken: !!refreshToken,
    tokenLength: token?.length,
    refreshTokenLength: refreshToken?.length
  });
  
  if (!token) {
    console.warn('⚠️ [ensureValidToken] Token não encontrado');
    return null;
  }
  
  // Se token ainda válido, retornar
  if (!isTokenExpired(token)) {
    console.log('✅ [ensureValidToken] Token ainda válido');
    return token;
  }
  
  console.log('🔄 [ensureValidToken] Token expirado, tentando renovar...');
  
  if (!refreshToken) {
    console.error('❌ [ensureValidToken] Refresh token não encontrado');
    return null;
  }
  
  // Se já está renovando, aguardar
  if (refreshing && refreshPromise) {
    console.log('⏳ [ensureValidToken] Aguardando renovação em andamento...');
    return await refreshPromise;
  }
  
  // Iniciar renovação
  refreshing = true;
  refreshPromise = refreshAccessToken(refreshToken);
  
  try {
    const newToken = await refreshPromise;
    console.log('✅ [ensureValidToken] Token renovado com sucesso');
    return newToken;
  } catch (error) {
    console.error('❌ [ensureValidToken] Erro ao renovar token:', error);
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
  try {
    console.log('🔄 [refreshAccessToken] Iniciando renovação de token...');
    
    const response = await fetch(apiUrl.auth.refresh(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken })
    });
    
    console.log('📡 [refreshAccessToken] Resposta do servidor:', {
      status: response.status,
      statusText: response.statusText,
      ok: response.ok
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ [refreshAccessToken] Erro na resposta:', errorText);
      throw new Error(`Failed to refresh token: ${response.status} ${response.statusText}`);
    }
    
    const data = await response.json();
    console.log('📊 [refreshAccessToken] Dados recebidos:', {
      success: data.success,
      hasAccessToken: !!data.accessToken,
      accessTokenLength: data.accessToken?.length
    });
    
    if (!data.success || !data.accessToken) {
      console.error('❌ [refreshAccessToken] Resposta inválida:', data);
      throw new Error('Invalid refresh response');
    }
    
    // Atualizar token no localStorage
    localStorage.setItem(STORAGE_KEYS.TOKEN, data.accessToken);
    
    console.log('✅ [refreshAccessToken] Token renovado e salvo no localStorage');
    
    return data.accessToken;
  } catch (error) {
    console.error('❌ [refreshAccessToken] Erro ao renovar token:', error);
    
    // Token inválido, limpar autenticação
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
    localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER);
    
    console.log('🧹 [refreshAccessToken] Tokens limpos do localStorage');
    
    if (typeof window !== 'undefined' && !window.location.pathname.includes('/login')) {
      console.log('🔄 [refreshAccessToken] Redirecionando para login...');
      redirectTo.login();
    }
    
    throw error;
  }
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


