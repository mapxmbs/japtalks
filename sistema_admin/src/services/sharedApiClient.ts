/**
 * Instância global do ApiClient compartilhado para o frontend
 */

import { ApiClient } from '@japhub/shared';

// Função auxiliar para garantir que o baseURL sempre termine com /api
const getApiBaseURL = (): string => {
  const envURL = process.env.REACT_APP_API_BASE_URL;
  
  if (envURL) {
    // Se a variável de ambiente existe, garantir que termine com /api
    return envURL.endsWith('/api') 
      ? envURL 
      : `${envURL.replace(/\/$/, '')}/api`;
  }
  
  // Fallback padrão com /api
  return 'http://localhost:3001/api';
};

// Instância global do ApiClient com configuração específica do frontend
export const sharedApiClient = new ApiClient({
  baseURL: getApiBaseURL(),
  timeout: 10000,
  retries: 3,
  retryDelay: 1000
});

// Log da configuração para debug
console.log('🔧 [sharedApiClient] Configuração:', {
  baseURL: getApiBaseURL(),
  environment: process.env.NODE_ENV
});






