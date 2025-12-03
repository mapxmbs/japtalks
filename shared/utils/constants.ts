/**
 * Constantes compartilhadas
 */

export const API_ENDPOINTS = {
  // Autenticação
  AUTH: {
    LOGIN: '/auth/login',
    LOGOUT: '/auth/logout',
    ME: '/auth/me',
    REFRESH: '/auth/refresh'
  },
  
  // Formulários
  FORMS: {
    LIST: '/forms',
    CREATE: '/forms',
    GET: (id: string) => `/forms/${id}`,
    UPDATE: (id: string) => `/forms/${id}`,
    DELETE: (id: string) => `/forms/${id}`,
    PUBLISH: (id: string) => `/forms/${id}/publish`,
    UNPUBLISH: (id: string) => `/forms/${id}/unpublish`
  },
  
  // Formulários públicos
  PUBLIC_FORMS: {
    LIST: '/public/forms',
    GET: (id: string) => `/public/forms/${id}`,
    SUBMIT: (id: string) => `/public/forms/${id}/submit`,
    SECTORS: '/public/sectors'
  },
  
  // Dashboard
  DASHBOARD: {
    STATS: '/dashboard/stats',
    ACTIVITY: '/dashboard/activity',
    QUICK_ACTIONS: '/dashboard/quick-actions',
    SUBMISSIONS: '/dashboard/submissions',
    APPROVE: '/dashboard/approve',
    REJECT: '/dashboard/reject',
    SUBMISSION_DETAILS: (id: string) => `/dashboard/submissions/${id}`,
    SUBMISSION_HISTORY: (id: string) => `/dashboard/submissions/${id}/history`
  },
  
  // Relatórios
  REPORTS: {
    SUBMISSIONS: '/dashboard/reports/submissions',
    CHARTS: '/dashboard/reports/charts',
    TIMESERIES: '/dashboard/reports/timeseries',
    EXPORT: '/dashboard/reports/export'
  },
  
  // Setores
  SECTORS: {
    LIST: '/sectors',
    PUBLIC_LIST: '/public/sectors'
  },
  
  // Health
  HEALTH: '/health'
} as const;

export const ERROR_MESSAGES = {
  NETWORK_ERROR: 'Erro de conexão. Verifique sua internet e tente novamente.',
  TIMEOUT_ERROR: 'A operação demorou muito para responder. Tente novamente.',
  UNAUTHORIZED: 'Sessão expirada. Faça login novamente.',
  FORBIDDEN: 'Você não tem permissão para realizar esta ação.',
  NOT_FOUND: 'Recurso não encontrado.',
  VALIDATION_ERROR: 'Dados inválidos. Verifique as informações e tente novamente.',
  SERVER_ERROR: 'Erro interno do servidor. Tente novamente em alguns minutos.',
  UNKNOWN_ERROR: 'Ocorreu um erro inesperado. Tente novamente.'
} as const;

export const LOADING_MESSAGES = {
  LOADING: 'Carregando...',
  SAVING: 'Salvando...',
  DELETING: 'Excluindo...',
  UPLOADING: 'Enviando...',
  PROCESSING: 'Processando...',
  RETRYING: 'Tentando novamente...'
} as const;

export const API_CONFIG = {
  DEFAULT_TIMEOUT: 10000,
  DEFAULT_RETRIES: 3,
  DEFAULT_RETRY_DELAY: 1000,
  MAX_ERROR_LOGS: 100
} as const;
