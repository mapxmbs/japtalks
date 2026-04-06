/**
 * Configuração centralizada para todas as aplicações JAPHub
 * Suporta tanto Vite (import.meta.env) quanto Create React App (process.env)
 */

/**
 * Obtém variável de ambiente de forma compatível com Vite e CRA
 */
const getEnvVar = (viteKey: string, craKey: string, fallback: string): string => {
  // Suporte para Vite (import.meta.env)
  if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env[viteKey]) {
    return import.meta.env[viteKey] as string;
  }
  
  // Suporte para Create React App (process.env)
  if (typeof process !== 'undefined' && process.env && process.env[craKey]) {
    return process.env[craKey] as string;
  }
  
  return fallback;
};

// Backend de produção — usado como fallback seguro em domínios públicos
const PROD_BACKEND_API = 'https://japhub-backend-production.up.railway.app/api';

/**
 * Detecta ambiente quando a variável não está definida: assume produção se não
 * for localhost. Isso evita builds de produção caindo em "development".
 */
const detectEnv = (): 'production' | 'development' => {
  const env = getEnvVar('VITE_ENVIRONMENT', 'REACT_APP_ENVIRONMENT', '');
  if (env === 'production' || env === 'development') return env as 'production' | 'development';

  if (typeof window !== 'undefined') {
    const origin = window.location.origin || '';
    const isLocal =
      origin.includes('localhost') ||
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
const getDefaultApiBase = (): string => {
  const envValue = getEnvVar('VITE_API_BASE_URL', 'REACT_APP_API_BASE_URL', '');
  if (envValue) return envValue;

  const isBrowser = typeof window !== 'undefined';
  const origin = isBrowser ? window.location.origin : '';
  const isLocal =
    origin.includes('localhost') ||
    origin.includes('127.0.0.1') ||
    origin.startsWith('http://192.') ||
    origin.startsWith('http://10.') ||
    origin.startsWith('http://172.');

  // Apps Vite locais: mesma origem + /api (proxy no vite.config → backend 3001)
  if (isBrowser && origin) {
    try {
      const url = new URL(origin);
      if (
        url.port === '5175' ||
        url.port === '5176' ||
        url.port === '5177' ||
        url.port === '5178' ||
        url.port === '5179' ||
        url.port === '5180' ||
        url.port === '5181' ||
        url.port === '5173' ||
        url.port === '5174'
      ) {
        return `${origin}/api`;
      }
    } catch (_) {}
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
const getServiceUrl = (
  viteKey: string,
  craKey: string,
  localhostFallback: string,
  prodFallback?: string
): string => {
  const envValue = getEnvVar(viteKey, craKey, '');
  if (envValue) return envValue;

  if (typeof window !== 'undefined') {
    const origin = window.location.origin || '';
    const isLocal =
      origin.includes('localhost') ||
      origin.includes('127.0.0.1') ||
      origin.startsWith('http://192.') ||
      origin.startsWith('http://10.') ||
      origin.startsWith('http://172.');

    if (!isLocal) {
      if (prodFallback) return prodFallback;
      if (origin) return origin;
    }
  }

  return localhostFallback;
};

/** Porta do proxy único (login, /api, /japfinance, …) — ver `proxy-server.js`. */
const LOCAL_GATEWAY_PORT = '5175';

function localGatewayBaseUrl(): string {
  if (typeof window === 'undefined') return `http://127.0.0.1:${LOCAL_GATEWAY_PORT}`;
  try {
    const { protocol, hostname } = new URL(window.location.origin);
    return `${protocol}//${hostname}:${LOCAL_GATEWAY_PORT}`.replace(/\/$/, '');
  } catch {
    return `http://127.0.0.1:${LOCAL_GATEWAY_PORT}`;
  }
}

/**
 * Base URL do auth-app em tempo de execução.
 * No proxy (5175) = mesma origem. Auth direto (5177) = mesma origem.
 * Nos outros apps locais (JAPFinance 5176, etc.) login/apps apontam para o gateway 5175.
 */
export function resolveAuthBaseUrl(): string {
  const env = getEnvVar('VITE_AUTH_URL', 'REACT_APP_AUTH_URL', '');
  if (env) return env.replace(/\/$/, '');
  if (typeof window !== 'undefined') {
    try {
      const port = new URL(window.location.origin).port;
      if (port === LOCAL_GATEWAY_PORT) {
        return `${window.location.protocol}//${window.location.host}`.replace(/\/$/, '');
      }
      if (port === '5177') {
        return `${window.location.protocol}//${window.location.host}`.replace(/\/$/, '');
      }
      const useGateway = ['5173', '5174', '5176', '5178', '5179', '5180', '5181', '3000'].includes(port);
      if (useGateway) {
        return localGatewayBaseUrl();
      }
    } catch (_) {
      /* ignore */
    }
    const origin = window.location.origin || '';
    const isLocal =
      origin.includes('localhost') ||
      origin.includes('127.0.0.1') ||
      origin.startsWith('http://192.') ||
      origin.startsWith('http://10.') ||
      origin.startsWith('http://172.');
    if (!isLocal) return 'https://japhub-authapp.vercel.app';
  }
  return `http://127.0.0.1:${LOCAL_GATEWAY_PORT}`;
}

/**
 * URL do Sistema Admin (CRA em /admin/ atrás do proxy 5175).
 */
export function resolveFrontendAdminUrl(): string {
  const env = getEnvVar('VITE_FRONTEND_URL', 'REACT_APP_FRONTEND_URL', '');
  if (env) return env.replace(/\/$/, '');
  if (typeof window !== 'undefined') {
    try {
      if (new URL(window.location.origin).port === '5175') {
        return `${window.location.origin}/admin/`;
      }
    } catch (_) {
      /* ignore */
    }
  }
  return getServiceUrl(
    'VITE_FRONTEND_URL',
    'REACT_APP_FRONTEND_URL',
    'http://localhost:3000',
    'https://admin.japhub.com.br',
  );
}

/**
 * Pós-login SSO: se `redirect` aponta só para a raiz do gateway (ex.: http://localhost:5175/),
 * reescreve para `/admin/` para o sistema_admin consumir `?auth=` no proxy — sem passar pela rota `/` → auth-app (5177).
 * Com login aberto em 5177, o host do redirect ainda é 5175: por isso tratamos a porta 5175 explicitamente.
 */
export function normalizeUnifiedSsoReturnUrl(targetUrl: string): string {
  try {
    const target = new URL(targetUrl);
    const path = (target.pathname || '/').replace(/\/$/, '') || '/';
    if (path !== '/' && path !== '') return targetUrl;

    if (target.port === '5175') {
      const u = new URL(`${target.origin}/admin/`);
      u.search = target.search;
      u.hash = target.hash;
      return u.toString();
    }

    let authBase: URL;
    try {
      authBase = new URL(resolveAuthBaseUrl());
    } catch {
      return targetUrl;
    }
    if (target.origin !== authBase.origin) return targetUrl;

    const admin = new URL(resolveFrontendAdminUrl());
    admin.search = target.search;
    admin.hash = target.hash;
    return admin.toString();
  } catch {
    return targetUrl;
  }
}

/**
 * Configuração global da aplicação
 */
export const APP_CONFIG = {
  // URLs dos serviços (localhost para desenvolvimento, será sobrescrito em produção)
  API_BASE_URL: getDefaultApiBase(),
  /** Use resolveAuthBaseUrl() em fluxos críticos; getter mantém compatibilidade com código legado. */
  get AUTH_URL() {
    return resolveAuthBaseUrl();
  },
  get FRONTEND_URL() {
    return resolveFrontendAdminUrl();
  },
  DASHBOARD_URL: getServiceUrl(
    'VITE_DASHBOARD_URL',
    'REACT_APP_DASHBOARD_URL',
    'http://127.0.0.1:5175/dashboard',
    'https://dashboard-app-kappa-six.vercel.app'
  ),
  SUBMISSION_URL: getServiceUrl(
    'VITE_SUBMISSION_URL',
    'REACT_APP_SUBMISSION_URL',
    'http://127.0.0.1:5175/submission',
    'https://submission-app-three.vercel.app'
  ),
  JAPFINANCE_URL: getServiceUrl(
    'VITE_JAPFINANCE_URL',
    'REACT_APP_JAPFINANCE_URL',
    'http://127.0.0.1:5175/japfinance/',
    'https://japhub-japfinance.vercel.app',
  ),
  VEHICLE_URL: getServiceUrl(
    'VITE_VEHICLE_URL',
    'REACT_APP_VEHICLE_URL',
    'http://127.0.0.1:5175/japlog/',
    'https://japlog-app.vercel.app',
  ),
  JAPSTATION_URL: getServiceUrl(
    'VITE_JAPSTATION_URL',
    'REACT_APP_JAPSTATION_URL',
    'http://127.0.0.1:5175/japstation',
    'https://japstation-app.vercel.app',
  ),
  JAPDAILY_URL: getServiceUrl(
    'VITE_JAPDAILY_URL',
    'REACT_APP_JAPDAILY_URL',
    'http://127.0.0.1:5175/japdaily/',
    'https://japdaily-app.vercel.app',
  ),
  JAPTALKS_URL: getServiceUrl(
    'VITE_JAPTALKS_URL',
    'REACT_APP_JAPTALKS_URL',
    'http://127.0.0.1:5175/japtalks/',
    'https://japtalks-app.vercel.app',
  ),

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
export type RedirectToLoginOptions = {
  /**
   * Quando true, o auth-app encerra também a sessão do hub (localStorage na origem do login).
   * Use após `clearAuth()` no módulo ou 401, senão o login detecta sessão residual e redireciona para /apps.
   */
  endSession?: boolean;
};

export const redirectTo = {
  /**
   * Redireciona para a página de login
   */
  login: (options?: RedirectToLoginOptions): void => {
    const url = new URL(`${resolveAuthBaseUrl()}/login`);
    if (options?.endSession) {
      url.searchParams.set('logout', '1');
    }
    window.location.href = url.toString();
  },

  /**
   * Redireciona para login preservando a URL de destino.
   * Após o login, o auth-app redirecionará de volta para `returnUrl`.
   * @param returnUrl - URL completa para retornar após login
   */
  loginWithRedirect: (returnUrl: string): void => {
    const url = new URL(`${resolveAuthBaseUrl()}/login`);
    url.searchParams.set('redirect', returnUrl);
    window.location.replace(url.toString());
  },

  /**
   * Redireciona para o seletor de aplicações
   * @param from - Opcional: nome do app de origem
   */
  apps: (from?: string): void => {
    const url = new URL(`${resolveAuthBaseUrl()}/apps`);
    if (from) {
      url.searchParams.set('from', from);
    }
    window.location.href = url.toString();
  },

  /**
   * Redireciona para o Frontend Administrativo
   */
  frontend: (): void => {
    window.location.href = resolveFrontendAdminUrl();
  },

  /**
   * Redireciona para o Dashboard
   */
  dashboard: (): void => {
    window.location.href = APP_CONFIG.DASHBOARD_URL;
  },

  /**
   * Redireciona para o Submission App
   */
  submission: (): void => {
    window.location.href = APP_CONFIG.SUBMISSION_URL;
  },

  /**
   * Redireciona para o JAPFinance
   */
  japfinance: (): void => {
    window.location.href = APP_CONFIG.JAPFINANCE_URL;
  },

  /**
   * Redireciona para o Vehicle App
   */
  vehicle: (): void => {
    window.location.href = APP_CONFIG.VEHICLE_URL;
  },

  /**
   * Redireciona para o JapStation
   */
  japstation: (): void => {
    window.location.href = APP_CONFIG.JAPSTATION_URL;
  },

  japdaily: (): void => {
    window.location.href = APP_CONFIG.JAPDAILY_URL;
  },

  japtalks: (): void => {
    window.location.href = APP_CONFIG.JAPTALKS_URL;
  },
};

/**
 * Helpers para construir URLs de API
 */
export const apiUrl = {
  /**
   * Constrói URL completa para endpoint da API
   */
  build: (endpoint: string): string => {
    const baseUrl = APP_CONFIG.API_BASE_URL.replace(/\/$/, '');
    if (!endpoint || endpoint === '/') return baseUrl;

    let cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    
    // Remover prefixo /api/ se o endpoint começar com ele (baseURL já contém /api)
    // Isso previne duplicação: /api/api/users -> /api/users
    if (cleanEndpoint.startsWith('/api/')) {
      cleanEndpoint = cleanEndpoint.substring(4);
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
    userApps: (userId: string) => apiUrl.build(`/permissions/user/${userId}/apps`),
    userForms: (userId: string) => apiUrl.build(`/permissions/user/${userId}/forms`),
    userDetails: (userId: string) => apiUrl.build(`/permissions/user/${userId}/details`),
    batch: () => apiUrl.build('/permissions/batch'),
  },

  /**
   * URLs de formulários
   */
  forms: {
    list: () => apiUrl.build('/forms'),
    get: (id: string) => apiUrl.build(`/forms/${id}`),
    create: () => apiUrl.build('/forms'),
    update: (id: string) => apiUrl.build(`/forms/${id}`),
    delete: (id: string) => apiUrl.build(`/forms/${id}`),
    publish: (id: string) => apiUrl.build(`/forms/${id}/publish`),
    unpublish: (id: string) => apiUrl.build(`/forms/${id}/unpublish`),
    columns: {
      list: (formId: string) => apiUrl.build(`/forms/${formId}/columns`),
      get: (formId: string, columnId: string) => apiUrl.build(`/forms/${formId}/columns/${columnId}`),
      create: (formId: string) => apiUrl.build(`/forms/${formId}/columns`),
      update: (formId: string, columnId: string) => apiUrl.build(`/forms/${formId}/columns/${columnId}`),
      delete: (formId: string, columnId: string) => apiUrl.build(`/forms/${formId}/columns/${columnId}`),
      updateWidth: (formId: string, columnId: string) => apiUrl.build(`/forms/${formId}/columns/${columnId}/width`),
    },
  },

  /**
   * URLs de submissões
   */
  submissions: {
    list: () => apiUrl.build('/submissions'),
    get: (id: string) => apiUrl.build(`/submissions/${id}`),
    create: () => apiUrl.build('/submissions'),
    approve: (id: string) => apiUrl.build(`/submissions/${id}/approve`),
    reject: (id: string) => apiUrl.build(`/submissions/${id}/reject`),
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

  /**
   * URLs de veículos e manutenções (JapLog / JapFleet)
   */
  vehicles: {
    list: (params?: string) => apiUrl.build('/vehicles' + (params ? `?${params}` : '')),
    stats: () => apiUrl.build('/vehicles/stats'),
    dashboardStats: () => apiUrl.build('/vehicles/stats/dashboard'),
    alerts: () => apiUrl.build('/vehicles/alerts'),
    alertsGenerate: () => apiUrl.build('/vehicles/alerts/generate'),
    alertsResolve: (id: string) => apiUrl.build(`/vehicles/alerts/${id}/resolve`),
    alertsResolveAll: () => apiUrl.build('/vehicles/alerts/resolve-all'),
    alertsDelete: (id: string) => apiUrl.build(`/vehicles/alerts/${id}`),
    pendencyCounts: () => apiUrl.build('/vehicles/pendency-counts'),
    get: (id: string) => apiUrl.build(`/vehicles/${id}`),
    locationLink: (id: string) => apiUrl.build(`/vehicles/${id}/location-link`),
    profilePhoto: (id: string) => apiUrl.build(`/vehicles/${id}/profile-photo`),
    create: () => apiUrl.build('/vehicles'),
    update: (id: string) => apiUrl.build(`/vehicles/${id}`),
    updateMileage: (id: string) => apiUrl.build(`/vehicles/${id}/mileage`),
    delete: (id: string) => apiUrl.build(`/vehicles/${id}`),
    reportsStats: (params?: string) => apiUrl.build('/vehicles/stats/reports' + (params ? `?${params}` : '')),
  },
  maintenances: {
    list: (params?: string) => apiUrl.build('/maintenances' + (params ? `?${params}` : '')),
    stats: (vehicleId?: string) => apiUrl.build('/maintenances/stats' + (vehicleId ? `?vehicleId=${vehicleId}` : '')),
    monthlyTrend: (months?: number) => apiUrl.build('/maintenances/stats/monthly-trend' + (months ? `?months=${months}` : '')),
    history: (vehicleId: string, params?: string) => apiUrl.build(`/maintenances/history/${vehicleId}` + (params ? `?${params}` : '')),
    get: (id: string) => apiUrl.build(`/maintenances/${id}`),
    create: () => apiUrl.build('/maintenances'),
    update: (id: string) => apiUrl.build(`/maintenances/${id}`),
    delete: (id: string) => apiUrl.build(`/maintenances/${id}`),
    approve: (id: string) => apiUrl.build(`/maintenances/${id}/approve`),
    reject: (id: string) => apiUrl.build(`/maintenances/${id}/reject`),
    warranties: {
      list: (maintenanceId: string) => apiUrl.build(`/maintenances/${maintenanceId}/warranties`),
      active: (vehicleId?: string) => apiUrl.build('/maintenances/warranties/active' + (vehicleId ? `?vehicleId=${vehicleId}` : '')),
      create: (maintenanceId: string) => apiUrl.build(`/maintenances/${maintenanceId}/warranties`),
      update: (warrantyId: string) => apiUrl.build(`/maintenances/warranties/${warrantyId}`),
    },
  },
  fuelEntries: {
    list: (params?: string) => apiUrl.build('/fuel-entries' + (params ? `?${params}` : '')),
    stats: (vehicleId?: string) => apiUrl.build('/fuel-entries/stats' + (vehicleId ? `?vehicleId=${vehicleId}` : '')),
    monthlyByVehicle: () => apiUrl.build('/fuel-entries/monthly-by-vehicle'),
    create: () => apiUrl.build('/fuel-entries'),
    delete: (id: string) => apiUrl.build(`/fuel-entries/${id}`),
    veloeConfigured: () => apiUrl.build('/fuel-entries/veloe/configured'),
    veloeSync: () => apiUrl.build('/fuel-entries/veloe/sync'),
    veloeCardsSummary: () => apiUrl.build('/fuel-entries/veloe/cards-summary'),
    veloeImportVehicles: () => apiUrl.build('/fuel-entries/veloe/import-vehicles'),
  },
  vehicleLocations: {
    latest: () => apiUrl.build('/vehicle-locations/latest'),
    list: (vehicleId: string, params?: string) => apiUrl.build(`/vehicle-locations/${vehicleId}` + (params ? `?${params}` : '')),
    create: (vehicleId: string) => apiUrl.build(`/vehicle-locations/${vehicleId}`),
    driver: () => apiUrl.build('/vehicle-locations/driver'),
  },
  preventivePlans: {
    list: (vehicleId?: string) => apiUrl.build('/preventive-plans' + (vehicleId ? `?vehicleId=${vehicleId}` : '')),
    nextDue: (vehicleId?: string) => apiUrl.build('/preventive-plans/next-due' + (vehicleId ? `?vehicleId=${vehicleId}` : '')),
    create: () => apiUrl.build('/preventive-plans'),
    update: (id: string) => apiUrl.build(`/preventive-plans/${id}`),
    delete: (id: string) => apiUrl.build(`/preventive-plans/${id}`),
  },
  preventiveServices: {
    list: () => apiUrl.build('/preventive-services'),
    create: () => apiUrl.build('/preventive-services'),
    delete: (id: string) => apiUrl.build(`/preventive-services/${id}`),
  },
  preventiveRules: {
    list: (activeOnly?: boolean) => apiUrl.build('/preventive-rules' + (activeOnly ? '?activeOnly=true' : '')),
    create: () => apiUrl.build('/preventive-rules'),
    update: (id: string) => apiUrl.build(`/preventive-rules/${id}`),
    delete: (id: string) => apiUrl.build(`/preventive-rules/${id}`),
    apply: (id: string) => apiUrl.build(`/preventive-rules/${id}/apply`),
  },
  vehicleCheckIns: {
    list: (vehicleId: string) => apiUrl.build(`/vehicle-check-ins/${vehicleId}`),
    create: (vehicleId: string) => apiUrl.build(`/vehicle-check-ins/${vehicleId}`),
  },

  checklists: {
    sections: () => apiUrl.build('/checklist/sections'),
    sectionItems: (sectionId: string) => apiUrl.build(`/checklist/sections/${sectionId}/items`),
    item: (itemId: string) => apiUrl.build(`/checklist/items/${itemId}`),
    section: (sectionId: string) => apiUrl.build(`/checklist/sections/${sectionId}`),
    executions: (params?: string) => apiUrl.build('/checklist/executions' + (params ? `?${params}` : '')),
    execution: (id: string) => apiUrl.build(`/checklist/executions/${id}`),
    executionDraft: () => apiUrl.build('/checklist/executions/draft'),
    executionComplete: (id: string) => apiUrl.build(`/checklist/executions/${id}/complete`),
    executionCreateMaintenance: (id: string) => apiUrl.build(`/checklist/executions/${id}/create-maintenance`),
  },

  /**
   * URLs de anexos (files) - manutenções, etc.
   */
  files: {
    upload: () => apiUrl.build('/files/upload'),
    listByMaintenance: (maintenanceId: string) => apiUrl.build(`/files/maintenance/${maintenanceId}`),
    listByVehicle: (vehicleId: string) => apiUrl.build(`/files/vehicle/${vehicleId}`),
    listByFuelEntry: (fuelEntryId: string) => apiUrl.build(`/files/fuel-entry/${fuelEntryId}`),
    download: (id: string) => apiUrl.build(`/files/${id}/download`),
    signedUrl: (id: string) => apiUrl.build(`/files/${id}/signed-url`),
    delete: (id: string) => apiUrl.build(`/files/${id}`),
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
 * Constrói uma URL para outra aplicação JAPHub incluindo credenciais de auth
 * no query param `?auth=` (base64 JSON). Permite SSO entre apps em domínios
 * diferentes que compartilham o mesmo formato de auth via URL.
 */
export const buildAuthenticatedUrl = (targetUrl: string): string => {
  const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
  const user = localStorage.getItem(STORAGE_KEYS.USER);
  const refreshToken = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);

  if (!token || !user) return targetUrl;

  try {
    const payload = JSON.stringify({
      token,
      user,
      ...(refreshToken ? { refreshToken } : {}),
    });
    const encoded = btoa(unescape(encodeURIComponent(payload)));
    const url = new URL(targetUrl);
    url.searchParams.set('auth', encoded);
    return url.toString();
  } catch {
    return targetUrl;
  }
};

/**
 * Helper para logout seguro
 */
export const logout = async (): Promise<void> => {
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
    } catch (error) {
      console.error('Erro ao fazer logout:', error);
    }
  }
  
  // Limpar localStorage
  localStorage.removeItem(STORAGE_KEYS.TOKEN);
  localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
  localStorage.removeItem(STORAGE_KEYS.USER);
  
  // Redirecionar para login (encerra sessão no hub SSO)
  redirectTo.login({ endSession: true });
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
    vehicleUrl: APP_CONFIG.VEHICLE_URL,
    japstationUrl: APP_CONFIG.JAPSTATION_URL,
    japdailyUrl: APP_CONFIG.JAPDAILY_URL,
    japtalksUrl: APP_CONFIG.JAPTALKS_URL,
  });
}


