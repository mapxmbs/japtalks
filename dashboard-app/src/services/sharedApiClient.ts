/**
 * Instância global do ApiClient compartilhado para o frontend
 */

import { ApiClient } from '@japhub/shared';

// Função auxiliar para garantir que o baseURL sempre termine com /api
const getApiBaseURL = (): string => {
  const envURL = import.meta.env.VITE_API_BASE_URL;
  
  if (envURL) {
    // Se a variável de ambiente existe, garantir que termine com /api
    return envURL.endsWith('/api') 
      ? envURL 
      : `${envURL.replace(/\/$/, '')}/api`;
  }
  
  // Fallback padrão com /api
  return 'http://localhost:3001/api';
};

// Instância global do ApiClient com configuração específica do dashboard-app
// Timeout aumentado para 5 minutos (300000ms) para suportar importações longas
export const sharedApiClient = new ApiClient({
  baseURL: getApiBaseURL(),
  timeout: 300000, // 5 minutos para importações longas
  retries: 3,
  retryDelay: 1000
});

// Log de configuração para debug
console.log('🔧 [sharedApiClient] Configuração:', {
  baseURL: getApiBaseURL(),
  environment: import.meta.env.MODE,
  viteApiBaseURL: import.meta.env.VITE_API_BASE_URL
});






