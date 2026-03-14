import { APP_CONFIG } from '@japhub/shared';

const buildApiBaseURL = (): string => {
  if (typeof window !== 'undefined' && (window.location.port === '3000' || window.location.port === '3002')) {
    return '/api';
  }
  const normalized = APP_CONFIG.API_BASE_URL.replace(/\/$/, '');
  if (normalized.endsWith('/api')) return normalized;
  return `${normalized}/api`;
};

export const API_BASE_URL = buildApiBaseURL();

// Função auxiliar para garantir que endpoints não comecem com /api/ quando API_BASE_URL já contém /api
export const buildApiUrl = (endpoint: string): string => {
  // Remover barra inicial se existir
  let cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  
  // Remover prefixo /api/ se o endpoint começar com ele (API_BASE_URL já contém /api)
  // Isso previne duplicação: /api/api/users -> /api/users
  if (cleanEndpoint.startsWith('/api/')) {
    cleanEndpoint = cleanEndpoint.substring(4); // Remove '/api'
    // Garantir que ainda comece com /
    if (!cleanEndpoint.startsWith('/')) {
      cleanEndpoint = `/${cleanEndpoint}`;
    }
  }
  
  return `${API_BASE_URL}${cleanEndpoint}`;
};

export const getAuthHeaders = (): Record<string, string> => {
  const token = localStorage.getItem('japhub_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};
