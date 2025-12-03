/**
 * Constantes compartilhadas
 */
export const API_ENDPOINTS = {
    // Autenticação
    AUTH: {
        LOGIN: '/api/auth/login',
        LOGOUT: '/api/auth/logout',
        ME: '/api/auth/me',
        REFRESH: '/api/auth/refresh'
    },
    // Formulários
    FORMS: {
        LIST: '/api/forms',
        CREATE: '/api/forms',
        GET: (id) => `/api/forms/${id}`,
        UPDATE: (id) => `/api/forms/${id}`,
        DELETE: (id) => `/api/forms/${id}`,
        PUBLISH: (id) => `/api/forms/${id}/publish`,
        UNPUBLISH: (id) => `/api/forms/${id}/unpublish`
    },
    // Formulários públicos
    PUBLIC_FORMS: {
        LIST: '/api/public/forms',
        GET: (id) => `/api/public/forms/${id}`,
        SUBMIT: (id) => `/api/public/forms/${id}/submit`,
        SECTORS: '/api/public/sectors'
    },
    // Dashboard
    DASHBOARD: {
        STATS: '/api/dashboard/stats',
        ACTIVITY: '/api/dashboard/activity',
        QUICK_ACTIONS: '/api/dashboard/quick-actions',
        SUBMISSIONS: '/api/dashboard/submissions',
        APPROVE: '/api/dashboard/approve',
        REJECT: '/api/dashboard/reject',
        SUBMISSION_DETAILS: (id) => `/api/dashboard/submissions/${id}`,
        SUBMISSION_HISTORY: (id) => `/api/dashboard/submissions/${id}/history`
    },
    // Relatórios
    REPORTS: {
        SUBMISSIONS: '/api/dashboard/reports/submissions',
        CHARTS: '/api/dashboard/reports/charts',
        TIMESERIES: '/api/dashboard/reports/timeseries',
        EXPORT: '/api/dashboard/reports/export'
    },
    // Setores
    SECTORS: {
        LIST: '/api/sectors',
        PUBLIC_LIST: '/api/public/sectors'
    },
    // Health
    HEALTH: '/api/health'
};
export const ERROR_MESSAGES = {
    NETWORK_ERROR: 'Erro de conexão. Verifique sua internet e tente novamente.',
    TIMEOUT_ERROR: 'A operação demorou muito para responder. Tente novamente.',
    UNAUTHORIZED: 'Sessão expirada. Faça login novamente.',
    FORBIDDEN: 'Você não tem permissão para realizar esta ação.',
    NOT_FOUND: 'Recurso não encontrado.',
    VALIDATION_ERROR: 'Dados inválidos. Verifique as informações e tente novamente.',
    SERVER_ERROR: 'Erro interno do servidor. Tente novamente em alguns minutos.',
    UNKNOWN_ERROR: 'Ocorreu um erro inesperado. Tente novamente.'
};
export const LOADING_MESSAGES = {
    LOADING: 'Carregando...',
    SAVING: 'Salvando...',
    DELETING: 'Excluindo...',
    UPLOADING: 'Enviando...',
    PROCESSING: 'Processando...',
    RETRYING: 'Tentando novamente...'
};
export const API_CONFIG = {
    DEFAULT_TIMEOUT: 10000,
    DEFAULT_RETRIES: 3,
    DEFAULT_RETRY_DELAY: 1000,
    MAX_ERROR_LOGS: 100
};
//# sourceMappingURL=constants.js.map