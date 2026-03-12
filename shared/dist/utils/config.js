/**
 * Configuração centralizada para todas as aplicações JAPHub
 * Suporta tanto Vite (import.meta.env) quanto Create React App (process.env)
 */
/**
 * Obtém variável de ambiente de forma compatível com Vite e CRA
 */
const getEnvVar = (viteKey, craKey, fallback) => {
    // Suporte para Vite (import.meta.env)
    if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env[viteKey]) {
        return import.meta.env[viteKey];
    }
    // Suporte para Create React App (process.env)
    if (typeof process !== 'undefined' && process.env && process.env[craKey]) {
        return process.env[craKey];
    }
    return fallback;
};
// Backend de produção — usado como fallback seguro em domínios públicos
const PROD_BACKEND_API = 'https://japhub-backend-production.up.railway.app/api';
/**
 * Detecta ambiente quando a variável não está definida: assume produção se não
 * for localhost. Isso evita builds de produção caindo em "development".
 */
const detectEnv = () => {
    const env = getEnvVar('VITE_ENVIRONMENT', 'REACT_APP_ENVIRONMENT', '');
    if (env === 'production' || env === 'development')
        return env;
    if (typeof window !== 'undefined') {
        const origin = window.location.origin || '';
        const isLocal = origin.includes('localhost') ||
            origin.includes('127.0.0.1') ||
            origin.startsWith('http://192.') ||
            origin.startsWith('http://10.') ||
            origin.startsWith('http://172.');
        return isLocal ? 'development' : 'production';
    }
    return 'development';
};
/**
 * Define um fallback seguro para a API em produção: tenta usar o domínio atual
 * se não estiver em localhost. Evita apontar para http://localhost:3001 em prod
 * quando a env não está configurada no deploy.
 */
const getDefaultApiBase = () => {
    const envValue = getEnvVar('VITE_API_BASE_URL', 'REACT_APP_API_BASE_URL', '');
    if (envValue)
        return envValue;
    const isBrowser = typeof window !== 'undefined';
    const origin = isBrowser ? window.location.origin : '';
    const isLocal = origin.includes('localhost') ||
        origin.includes('127.0.0.1') ||
        origin.startsWith('http://192.') ||
        origin.startsWith('http://10.') ||
        origin.startsWith('http://172.');
    // Quando acessando pelo proxy único (porta 5175), API na mesma origem
    if (isBrowser && origin) {
        try {
            const url = new URL(origin);
            if (url.port === '5175')
                return `${origin}/api`;
        }
        catch (_) { }
    }
    // Se estamos em um domínio público, usar sempre o backend real
    if (isBrowser && origin && !isLocal) {
        return PROD_BACKEND_API;
    }
    // Fallback final para desenvolvimento
    return 'http://localhost:3001/api';
};
/**
 * Obtém URL de serviço com fallback baseado no origin (evita localhost em prod).
 * Permite um fallback explícito de produção para não depender do domínio atual.
 */
const getServiceUrl = (viteKey, craKey, localhostFallback, prodFallback) => {
    const envValue = getEnvVar(viteKey, craKey, '');
    if (envValue)
        return envValue;
    if (typeof window !== 'undefined') {
        const origin = window.location.origin || '';
        try {
            if (new URL(origin).port === '5175')
                return origin;
        }
        catch (_) { }
    }
    if (typeof window !== 'undefined') {
        const origin = window.location.origin || '';
        const isLocal = origin.includes('localhost') ||
            origin.includes('127.0.0.1') ||
            origin.startsWith('http://192.') ||
            origin.startsWith('http://10.') ||
            origin.startsWith('http://172.');
        if (!isLocal) {
            if (prodFallback)
                return prodFallback;
            if (origin)
                return origin;
        }
    }
    return localhostFallback;
};
/**
 * Configuração global da aplicação
 */
export const APP_CONFIG = {
    // URLs dos serviços (localhost para desenvolvimento, será sobrescrito em produção)
    API_BASE_URL: getDefaultApiBase(),
    // Fallback explícito para auth-app em produção, para evitar retornar ao domínio do frontend
    AUTH_URL: getServiceUrl('VITE_AUTH_URL', 'REACT_APP_AUTH_URL', 'http://localhost:5175', 'https://japhub-authapp.vercel.app'),
    FRONTEND_URL: getEnvVar('VITE_FRONTEND_URL', 'REACT_APP_FRONTEND_URL', 'http://localhost:3000'),
    DASHBOARD_URL: getEnvVar('VITE_DASHBOARD_URL', 'REACT_APP_DASHBOARD_URL', 'http://localhost:5173'),
    SUBMISSION_URL: getEnvVar('VITE_SUBMISSION_URL', 'REACT_APP_SUBMISSION_URL', 'http://localhost:5174'),
    JAPFINANCE_URL: getEnvVar('VITE_JAPFINANCE_URL', 'REACT_APP_JAPFINANCE_URL', 'http://localhost:5176'),
    // Ambiente
    ENVIRONMENT: detectEnv(),
    IS_PRODUCTION: detectEnv() === 'production',
    IS_DEVELOPMENT: detectEnv() === 'development',
    // Configurações de API
    API_TIMEOUT: 10000, // 10 segundos
    API_RETRIES: 3,
    // Google OAuth
    GOOGLE_CLIENT_ID: getEnvVar('VITE_GOOGLE_CLIENT_ID', 'REACT_APP_GOOGLE_CLIENT_ID', ''),
    // Feature Flags
    /** V2 é o padrão. Definir VITE_TABLE_V2_ENABLED=false para forçar V1. */
    TABLE_V2_ENABLED: getEnvVar('VITE_TABLE_V2_ENABLED', 'REACT_APP_TABLE_V2_ENABLED', 'true') === 'true',
};
/**
 * Helpers para redirecionamentos entre aplicações
 * Centraliza toda a lógica de navegação entre apps
 */
export const redirectTo = {
    /**
     * Redireciona para a página de login
     */
    login: () => {
        window.location.href = `${APP_CONFIG.AUTH_URL}/login`;
    },
    /**
     * Redireciona para login preservando a URL de destino.
     * Após o login, o auth-app redirecionará de volta para `returnUrl`.
     * @param returnUrl - URL completa para retornar após login
     */
    loginWithRedirect: (returnUrl) => {
        const url = new URL(`${APP_CONFIG.AUTH_URL}/login`);
        url.searchParams.set('redirect', returnUrl);
        window.location.href = url.toString();
    },
    /**
     * Redireciona para o seletor de aplicações
     * @param from - Opcional: nome do app de origem
     */
    apps: (from) => {
        const url = new URL(`${APP_CONFIG.AUTH_URL}/apps`);
        if (from) {
            url.searchParams.set('from', from);
        }
        window.location.href = url.toString();
    },
    /**
     * Redireciona para o Frontend Administrativo
     */
    frontend: () => {
        window.location.href = APP_CONFIG.FRONTEND_URL;
    },
    /**
     * Redireciona para o Dashboard
     */
    dashboard: () => {
        window.location.href = APP_CONFIG.DASHBOARD_URL;
    },
    /**
     * Redireciona para o Submission App
     */
    submission: () => {
        window.location.href = APP_CONFIG.SUBMISSION_URL;
    },
    /**
     * Redireciona para o JAPFinance
     */
    japfinance: () => {
        window.location.href = APP_CONFIG.JAPFINANCE_URL;
    },
};
/**
 * Helpers para construir URLs de API
 */
export const apiUrl = {
    /**
     * Constrói URL completa para endpoint da API
     */
    build: (endpoint) => {
        const baseUrl = APP_CONFIG.API_BASE_URL.replace(/\/$/, '');
        let cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
        // Remover prefixo /api/ se o endpoint começar com ele (baseURL já contém /api)
        // Isso previne duplicação: /api/api/users -> /api/users
        if (cleanEndpoint.startsWith('/api/')) {
            cleanEndpoint = cleanEndpoint.substring(4); // Remove '/api'
            // Garantir que ainda comece com /
            if (!cleanEndpoint.startsWith('/')) {
                cleanEndpoint = `/${cleanEndpoint}`;
            }
        }
        return `${baseUrl}${cleanEndpoint}`;
    },
    /**
     * URLs de autenticação
     */
    auth: {
        login: () => apiUrl.build('/auth/login'),
        me: () => apiUrl.build('/auth/me'),
        refresh: () => apiUrl.build('/auth/refresh'),
        logout: () => apiUrl.build('/auth/logout'),
        googleVerify: () => apiUrl.build('/auth/google/verify'),
        googleMe: () => apiUrl.build('/auth/google/me'),
        googleRefresh: () => apiUrl.build('/auth/google/refresh'),
    },
    /**
     * URLs de permissões
     */
    permissions: {
        userApps: (userId) => apiUrl.build(`/permissions/user/${userId}/apps`),
        userForms: (userId) => apiUrl.build(`/permissions/user/${userId}/forms`),
        userDetails: (userId) => apiUrl.build(`/permissions/user/${userId}/details`),
        batch: () => apiUrl.build('/permissions/batch'),
    },
    /**
     * URLs de formulários
     */
    forms: {
        list: () => apiUrl.build('/forms'),
        get: (id) => apiUrl.build(`/forms/${id}`),
        create: () => apiUrl.build('/forms'),
        update: (id) => apiUrl.build(`/forms/${id}`),
        delete: (id) => apiUrl.build(`/forms/${id}`),
        publish: (id) => apiUrl.build(`/forms/${id}/publish`),
        unpublish: (id) => apiUrl.build(`/forms/${id}/unpublish`),
        columns: {
            list: (formId) => apiUrl.build(`/forms/${formId}/columns`),
            get: (formId, columnId) => apiUrl.build(`/forms/${formId}/columns/${columnId}`),
            create: (formId) => apiUrl.build(`/forms/${formId}/columns`),
            update: (formId, columnId) => apiUrl.build(`/forms/${formId}/columns/${columnId}`),
            delete: (formId, columnId) => apiUrl.build(`/forms/${formId}/columns/${columnId}`),
            updateWidth: (formId, columnId) => apiUrl.build(`/forms/${formId}/columns/${columnId}/width`),
        },
    },
    /**
     * URLs de submissões
     */
    submissions: {
        list: () => apiUrl.build('/submissions'),
        get: (id) => apiUrl.build(`/submissions/${id}`),
        create: () => apiUrl.build('/submissions'),
        approve: (id) => apiUrl.build(`/submissions/${id}/approve`),
        reject: (id) => apiUrl.build(`/submissions/${id}/reject`),
    },
    /**
     * URLs de dashboard
     */
    dashboard: {
        stats: () => apiUrl.build('/dashboard/stats'),
        submissions: () => apiUrl.build('/dashboard/submissions'),
        activity: () => apiUrl.build('/dashboard/activity'),
    },
    /**
     * URLs de audit log
     */
    audit: {
        log: () => apiUrl.build('/audit'),
    },
};
/**
 * Constantes de storage
 */
export const STORAGE_KEYS = {
    TOKEN: 'japhub_token',
    USER: 'japhub_user',
    REFRESH_TOKEN: 'japhub_refresh_token',
};
/**
 * Helper para logout seguro
 */
export const logout = async () => {
    const refreshToken = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
    if (refreshToken) {
        try {
            const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
            await fetch(apiUrl.auth.logout(), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ refreshToken })
            });
        }
        catch (error) {
            console.error('Erro ao fazer logout:', error);
        }
    }
    // Limpar localStorage
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
    localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER);
    // Redirecionar para login
    redirectTo.login();
};
/**
 * Log de configuração (apenas em desenvolvimento)
 */
if (APP_CONFIG.IS_DEVELOPMENT) {
    console.log('🔧 JAPHub Configuration:', {
        environment: APP_CONFIG.ENVIRONMENT,
        apiBaseUrl: APP_CONFIG.API_BASE_URL,
        authUrl: APP_CONFIG.AUTH_URL,
        frontendUrl: APP_CONFIG.FRONTEND_URL,
        dashboardUrl: APP_CONFIG.DASHBOARD_URL,
        submissionUrl: APP_CONFIG.SUBMISSION_URL,
        japfinanceUrl: APP_CONFIG.JAPFINANCE_URL,
    });
}
// Log adicional para debug
console.log('🔧 [APP_CONFIG] Configuração detalhada:', {
    API_BASE_URL: APP_CONFIG.API_BASE_URL,
    ENVIRONMENT: APP_CONFIG.ENVIRONMENT,
    IS_DEVELOPMENT: APP_CONFIG.IS_DEVELOPMENT,
    IS_PRODUCTION: APP_CONFIG.IS_PRODUCTION
});
