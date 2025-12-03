/**
 * Cliente HTTP unificado para todas as aplicações
 */
import { ErrorHandler } from './ErrorHandler';
export class ApiClient {
    constructor(config = {}) {
        this.config = {
            baseURL: config.baseURL || 'http://localhost:3001',
            timeout: config.timeout || 10000,
            retries: config.retries || 3,
            retryDelay: config.retryDelay || 1000,
            defaultHeaders: {
                'Content-Type': 'application/json',
                ...config.defaultHeaders
            }
        };
        this.errorHandler = ErrorHandler.getInstance();
    }
    /**
     * Obtém headers de autenticação
     */
    getAuthHeaders() {
        const token = localStorage.getItem('japhub_token');
        if (token) {
            return {
                'Authorization': `Bearer ${token}`
            };
        }
        return {};
    }
    /**
     * Cria URL completa
     */
    buildURL(endpoint) {
        const baseURL = this.config.baseURL.replace(/\/$/, '');
        const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
        return `${baseURL}${cleanEndpoint}`;
    }
    /**
     * Cria configuração de fetch com timeout
     */
    createFetchConfig(config) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);
        const headers = {
            ...this.config.defaultHeaders,
            ...config.headers
        };
        // Só adiciona headers de autenticação se não for especificado para não incluir
        if (!config.skipAuth) {
            Object.assign(headers, this.getAuthHeaders());
        }
        return {
            method: config.method,
            headers,
            body: config.body ? JSON.stringify(config.body) : undefined,
            signal: controller.signal
        };
    }
    /**
     * Processa resposta da API
     */
    async processResponse(response, endpoint) {
        clearTimeout(this.config.timeout);
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            const error = new Error(errorData.message || `HTTP ${response.status}`);
            error.status = response.status;
            error.response = { data: errorData };
            throw error;
        }
        const data = await response.json();
        if (!data.success) {
            const error = new Error(data.error?.message || 'Erro na resposta da API');
            error.status = data.error?.statusCode || 500;
            error.response = { data: data.error };
            throw error;
        }
        return data.data;
    }
    /**
     * Executa requisição com retry automático
     */
    async executeWithRetry(endpoint, config, retryCount = 0) {
        try {
            const url = this.buildURL(endpoint);
            const fetchConfig = this.createFetchConfig(config);
            const response = await fetch(url, fetchConfig);
            return await this.processResponse(response, endpoint);
        }
        catch (error) {
            // Se é erro de rede e ainda temos tentativas, tenta novamente
            if (retryCount < this.config.retries &&
                (error.name === 'TypeError' && error.message.includes('fetch')) ||
                error.message.includes('ERR_INSUFFICIENT_RESOURCES') ||
                error.message.includes('Failed to fetch')) {
                await new Promise(resolve => setTimeout(resolve, this.config.retryDelay));
                return this.executeWithRetry(endpoint, config, retryCount + 1);
            }
            // Se é erro de timeout e ainda temos tentativas, tenta novamente
            if (retryCount < this.config.retries &&
                error.name === 'AbortError') {
                await new Promise(resolve => setTimeout(resolve, this.config.retryDelay));
                return this.executeWithRetry(endpoint, config, retryCount + 1);
            }
            // Se não é um erro de rede/timeout, ou esgotaram as tentativas, trata o erro
            throw this.errorHandler.handle(error, endpoint);
        }
    }
    /**
     * GET request
     */
    async get(endpoint, config = {}) {
        return this.executeWithRetry(endpoint, {
            method: 'GET',
            ...config
        });
    }
    /**
     * POST request
     */
    async post(endpoint, data, config = {}) {
        return this.executeWithRetry(endpoint, {
            method: 'POST',
            body: data,
            ...config
        });
    }
    /**
     * PUT request
     */
    async put(endpoint, data, config = {}) {
        return this.executeWithRetry(endpoint, {
            method: 'PUT',
            body: data,
            ...config
        });
    }
    /**
     * PATCH request
     */
    async patch(endpoint, data, config = {}) {
        return this.executeWithRetry(endpoint, {
            method: 'PATCH',
            body: data,
            ...config
        });
    }
    /**
     * DELETE request
     */
    async delete(endpoint, config = {}) {
        return this.executeWithRetry(endpoint, {
            method: 'DELETE',
            ...config
        });
    }
    /**
     * Upload de arquivo
     */
    async upload(endpoint, file, config = {}) {
        const formData = new FormData();
        formData.append('file', file);
        return this.executeWithRetry(endpoint, {
            method: 'POST',
            body: formData,
            headers: {
                // Remove Content-Type para permitir que o browser defina o boundary
                'Content-Type': undefined,
                ...config.headers
            }
        });
    }
    /**
     * Verifica se o backend está online
     */
    async checkHealth() {
        try {
            await this.get('/api/health');
            return true;
        }
        catch {
            return false;
        }
    }
    /**
     * Atualiza configuração
     */
    updateConfig(newConfig) {
        this.config = { ...this.config, ...newConfig };
    }
    /**
     * Obtém configuração atual
     */
    getConfig() {
        return { ...this.config };
    }
}
//# sourceMappingURL=ApiClient.js.map