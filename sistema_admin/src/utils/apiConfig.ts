const buildApiBaseURL = (): string => {
  if (process.env.REACT_APP_API_BASE_URL) {
    const normalized = process.env.REACT_APP_API_BASE_URL.replace(/\/$/, '');
    // Garantir que termine com /api, mas não duplicar
    if (normalized.endsWith('/api')) {
      return normalized;
    }
    return `${normalized}/api`;
  }

  return 'http://localhost:3001/api';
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
