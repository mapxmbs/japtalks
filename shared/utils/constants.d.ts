/**
 * Constantes compartilhadas
 */
export declare const API_ENDPOINTS: {
    readonly AUTH: {
        readonly LOGIN: "/api/auth/login";
        readonly LOGOUT: "/api/auth/logout";
        readonly ME: "/api/auth/me";
        readonly REFRESH: "/api/auth/refresh";
    };
    readonly FORMS: {
        readonly LIST: "/api/forms";
        readonly CREATE: "/api/forms";
        readonly GET: (id: string) => string;
        readonly UPDATE: (id: string) => string;
        readonly DELETE: (id: string) => string;
        readonly PUBLISH: (id: string) => string;
        readonly UNPUBLISH: (id: string) => string;
    };
    readonly PUBLIC_FORMS: {
        readonly LIST: "/api/public/forms";
        readonly GET: (id: string) => string;
        readonly SUBMIT: (id: string) => string;
        readonly SECTORS: "/api/public/sectors";
    };
    readonly DASHBOARD: {
        readonly STATS: "/api/dashboard/stats";
        readonly ACTIVITY: "/api/dashboard/activity";
        readonly QUICK_ACTIONS: "/api/dashboard/quick-actions";
        readonly SUBMISSIONS: "/api/dashboard/submissions";
        readonly APPROVE: "/api/dashboard/approve";
        readonly REJECT: "/api/dashboard/reject";
        readonly SUBMISSION_DETAILS: (id: string) => string;
        readonly SUBMISSION_HISTORY: (id: string) => string;
    };
    readonly REPORTS: {
        readonly SUBMISSIONS: "/api/dashboard/reports/submissions";
        readonly CHARTS: "/api/dashboard/reports/charts";
        readonly TIMESERIES: "/api/dashboard/reports/timeseries";
        readonly EXPORT: "/api/dashboard/reports/export";
    };
    readonly SECTORS: {
        readonly LIST: "/api/sectors";
        readonly PUBLIC_LIST: "/api/public/sectors";
    };
    readonly HEALTH: "/api/health";
};
export declare const ERROR_MESSAGES: {
    readonly NETWORK_ERROR: "Erro de conexão. Verifique sua internet e tente novamente.";
    readonly TIMEOUT_ERROR: "A operação demorou muito para responder. Tente novamente.";
    readonly UNAUTHORIZED: "Sessão expirada. Faça login novamente.";
    readonly FORBIDDEN: "Você não tem permissão para realizar esta ação.";
    readonly NOT_FOUND: "Recurso não encontrado.";
    readonly VALIDATION_ERROR: "Dados inválidos. Verifique as informações e tente novamente.";
    readonly SERVER_ERROR: "Erro interno do servidor. Tente novamente em alguns minutos.";
    readonly UNKNOWN_ERROR: "Ocorreu um erro inesperado. Tente novamente.";
};
export declare const LOADING_MESSAGES: {
    readonly LOADING: "Carregando...";
    readonly SAVING: "Salvando...";
    readonly DELETING: "Excluindo...";
    readonly UPLOADING: "Enviando...";
    readonly PROCESSING: "Processando...";
    readonly RETRYING: "Tentando novamente...";
};
export declare const API_CONFIG: {
    readonly DEFAULT_TIMEOUT: 10000;
    readonly DEFAULT_RETRIES: 3;
    readonly DEFAULT_RETRY_DELAY: 1000;
    readonly MAX_ERROR_LOGS: 100;
};
//# sourceMappingURL=constants.d.ts.map