/**
 * Configuração centralizada da URL base da API.
 * Todos os serviços devem importar daqui em vez de duplicar esta lógica.
 */
export const getApiBaseURL = (): string => {
  const envURL = import.meta.env.VITE_API_BASE_URL;

  if (envURL) {
    return envURL.endsWith('/api')
      ? envURL
      : `${envURL.replace(/\/$/, '')}/api`;
  }

  return 'http://localhost:3001/api';
};

export const API_BASE_URL = getApiBaseURL();
