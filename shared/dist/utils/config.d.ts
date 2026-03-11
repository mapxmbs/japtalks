/**
 * Configuração centralizada para todas as aplicações JAPHub
 * Suporta tanto Vite (import.meta.env) quanto Create React App (process.env)
 */
/**
 * Configuração global da aplicação
 */
export declare const APP_CONFIG: {
    API_BASE_URL: string;
    AUTH_URL: string;
    FRONTEND_URL: string;
    DASHBOARD_URL: string;
    SUBMISSION_URL: string;
    JAPFINANCE_URL: string;
    ENVIRONMENT: "development" | "production";
    IS_PRODUCTION: boolean;
    IS_DEVELOPMENT: boolean;
    API_TIMEOUT: number;
    API_RETRIES: number;
    GOOGLE_CLIENT_ID: string;
    /** V2 é o padrão. Definir VITE_TABLE_V2_ENABLED=false para forçar V1. */
    TABLE_V2_ENABLED: boolean;
};
/**
 * Helpers para redirecionamentos entre aplicações
 * Centraliza toda a lógica de navegação entre apps
 */
export declare const redirectTo: {
    /**
     * Redireciona para a página de login
     */
    login: () => void;
    /**
     * Redireciona para login preservando a URL de destino.
     * Após o login, o auth-app redirecionará de volta para `returnUrl`.
     * @param returnUrl - URL completa para retornar após login
     */
    loginWithRedirect: (returnUrl: string) => void;
    /**
     * Redireciona para o seletor de aplicações
     * @param from - Opcional: nome do app de origem
     */
    apps: (from?: string) => void;
    /**
     * Redireciona para o Frontend Administrativo
     */
    frontend: () => void;
    /**
     * Redireciona para o Dashboard
     */
    dashboard: () => void;
    /**
     * Redireciona para o Submission App
     */
    submission: () => void;
    /**
     * Redireciona para o JAPFinance
     */
    japfinance: () => void;
};
/**
 * Helpers para construir URLs de API
 */
export declare const apiUrl: {
    /**
     * Constrói URL completa para endpoint da API
     */
    build: (endpoint: string) => string;
    /**
     * URLs de autenticação
     */
    auth: {
        login: () => string;
        me: () => string;
        refresh: () => string;
        logout: () => string;
        googleVerify: () => string;
        googleMe: () => string;
        googleRefresh: () => string;
    };
    /**
     * URLs de permissões
     */
    permissions: {
        userApps: (userId: string) => string;
        userForms: (userId: string) => string;
        userDetails: (userId: string) => string;
        batch: () => string;
    };
    /**
     * URLs de formulários
     */
    forms: {
        list: () => string;
        get: (id: string) => string;
        create: () => string;
        update: (id: string) => string;
        delete: (id: string) => string;
        publish: (id: string) => string;
        unpublish: (id: string) => string;
        columns: {
            list: (formId: string) => string;
            get: (formId: string, columnId: string) => string;
            create: (formId: string) => string;
            update: (formId: string, columnId: string) => string;
            delete: (formId: string, columnId: string) => string;
            updateWidth: (formId: string, columnId: string) => string;
        };
    };
    /**
     * URLs de submissões
     */
    submissions: {
        list: () => string;
        get: (id: string) => string;
        create: () => string;
        approve: (id: string) => string;
        reject: (id: string) => string;
    };
    /**
     * URLs de dashboard
     */
    dashboard: {
        stats: () => string;
        submissions: () => string;
        activity: () => string;
    };
    /**
     * URLs de audit log
     */
    audit: {
        log: () => string;
    };
};
/**
 * Constantes de storage
 */
export declare const STORAGE_KEYS: {
    TOKEN: string;
    USER: string;
    REFRESH_TOKEN: string;
};
/**
 * Helper para logout seguro
 */
export declare const logout: () => Promise<void>;
//# sourceMappingURL=config.d.ts.map