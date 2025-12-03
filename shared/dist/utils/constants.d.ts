/**
 * Constantes compartilhadas
 */
export declare const API_ENDPOINTS: {
    readonly AUTH: {
        readonly LOGIN: "/auth/login";
        readonly LOGOUT: "/auth/logout";
        readonly ME: "/auth/me";
        readonly REFRESH: "/auth/refresh";
    };
    readonly FORMS: {
        readonly LIST: "/forms";
        readonly CREATE: "/forms";
        readonly GET: (id: string) => string;
        readonly UPDATE: (id: string) => string;
        readonly DELETE: (id: string) => string;
        readonly PUBLISH: (id: string) => string;
        readonly UNPUBLISH: (id: string) => string;
    };
    readonly PUBLIC_FORMS: {
        readonly LIST: "/public/forms";
        readonly GET: (id: string) => string;
        readonly SUBMIT: (id: string) => string;
        readonly SECTORS: "/public/sectors";
    };
    readonly DASHBOARD: {
        readonly STATS: "/dashboard/stats";
        readonly ACTIVITY: "/dashboard/activity";
        readonly QUICK_ACTIONS: "/dashboard/quick-actions";
        readonly SUBMISSIONS: "/dashboard/submissions";
        readonly APPROVE: "/dashboard/approve";
        readonly REJECT: "/dashboard/reject";
        readonly SUBMISSION_DETAILS: (id: string) => string;
        readonly SUBMISSION_HISTORY: (id: string) => string;
    };
    readonly REPORTS: {
        readonly SUBMISSIONS: "/dashboard/reports/submissions";
        readonly CHARTS: "/dashboard/reports/charts";
        readonly TIMESERIES: "/dashboard/reports/timeseries";
        readonly EXPORT: "/dashboard/reports/export";
    };
    readonly SECTORS: {
        readonly LIST: "/sectors";
        readonly PUBLIC_LIST: "/public/sectors";
    };
    readonly HEALTH: "/health";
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