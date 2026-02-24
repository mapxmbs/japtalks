/**
 * Instância global do ApiClient compartilhado para o frontend.
 * Timeout de 5 minutos para suportar importações longas.
 */

import { ApiClient } from '@japhub/shared';
import { getApiBaseURL } from '../config/api';

export const sharedApiClient = new ApiClient({
  baseURL: getApiBaseURL(),
  timeout: 300000,
  retries: 3,
  retryDelay: 1000,
});






