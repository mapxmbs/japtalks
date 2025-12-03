/**
 * Sistema centralizado de tratamento de erros
 */
import { ApiError, ErrorType } from '../types/ApiError';
export class ErrorHandler {
    constructor() {
        this.errorLogs = [];
        this.maxLogs = 100;
    }
    static getInstance() {
        if (!ErrorHandler.instance) {
            ErrorHandler.instance = new ErrorHandler();
        }
        return ErrorHandler.instance;
    }
    /**
     * Categoriza o tipo de erro baseado no erro original
     */
    categorizeError(error) {
        if (!error)
            return ErrorType.UNKNOWN_ERROR;
        // Erro de rede
        if (error.name === 'TypeError' && error.message.includes('fetch')) {
            return ErrorType.NETWORK_ERROR;
        }
        // Timeout
        if (error.name === 'AbortError' || error.message.includes('timeout')) {
            return ErrorType.TIMEOUT_ERROR;
        }
        // Erro HTTP
        if (error.status || error.statusCode) {
            const status = error.status || error.statusCode;
            switch (status) {
                case 401:
                    return ErrorType.UNAUTHORIZED;
                case 403:
                    return ErrorType.FORBIDDEN;
                case 404:
                    return ErrorType.NOT_FOUND;
                case 422:
                    return ErrorType.VALIDATION_ERROR;
                case 500:
                case 502:
                case 503:
                case 504:
                    return ErrorType.SERVER_ERROR;
                default:
                    return ErrorType.UNKNOWN_ERROR;
            }
        }
        return ErrorType.UNKNOWN_ERROR;
    }
    /**
     * Gera mensagem amigável para o usuário
     */
    getUserMessage(errorType, originalError) {
        const messages = {
            [ErrorType.NETWORK_ERROR]: 'Erro de conexão. Verifique sua internet e tente novamente.',
            [ErrorType.TIMEOUT_ERROR]: 'A operação demorou muito para responder. Tente novamente.',
            [ErrorType.UNAUTHORIZED]: 'Sessão expirada. Faça login novamente.',
            [ErrorType.FORBIDDEN]: 'Você não tem permissão para realizar esta ação.',
            [ErrorType.NOT_FOUND]: 'Recurso não encontrado.',
            [ErrorType.VALIDATION_ERROR]: 'Dados inválidos. Verifique as informações e tente novamente.',
            [ErrorType.SERVER_ERROR]: 'Erro interno do servidor. Tente novamente em alguns minutos.',
            [ErrorType.UNKNOWN_ERROR]: 'Ocorreu um erro inesperado. Tente novamente.'
        };
        // Se há uma mensagem específica do servidor, use ela
        if (originalError?.response?.data?.message) {
            return originalError.response.data.message;
        }
        if (originalError?.message && originalError.message !== 'Network Error') {
            return originalError.message;
        }
        return messages[errorType];
    }
    /**
     * Formata dados para log
     */
    formatLogData(error, endpoint) {
        const errorType = this.categorizeError(error);
        const userMessage = this.getUserMessage(errorType, error);
        return {
            id: this.generateErrorId(),
            type: errorType,
            message: error.message || 'Erro desconhecido',
            userMessage,
            statusCode: error.status || error.statusCode,
            endpoint,
            timestamp: new Date().toISOString(),
            userId: this.getCurrentUserId(),
            userAgent: navigator.userAgent,
            stack: error.stack,
            originalError: error
        };
    }
    /**
     * Gera ID único para o erro
     */
    generateErrorId() {
        return `error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
    /**
     * Obtém ID do usuário atual (se disponível)
     */
    getCurrentUserId() {
        try {
            const token = localStorage.getItem('japhub_token');
            if (token) {
                const payload = JSON.parse(atob(token.split('.')[1]));
                return payload.id || payload.userId;
            }
        }
        catch {
            // Ignorar erros de parsing do token
        }
        return undefined;
    }
    /**
     * Adiciona erro ao log
     */
    logError(errorLog) {
        this.errorLogs.unshift(errorLog);
        // Manter apenas os últimos N logs
        if (this.errorLogs.length > this.maxLogs) {
            this.errorLogs = this.errorLogs.slice(0, this.maxLogs);
        }
        // Log no console em desenvolvimento
        if (process.env.NODE_ENV === 'development') {
            console.group(`🚨 Erro ${errorLog.type}`);
            console.error('Mensagem:', errorLog.message);
            console.error('Mensagem do usuário:', errorLog.userMessage);
            console.error('Status:', errorLog.statusCode);
            console.error('Endpoint:', errorLog.endpoint);
            console.error('Timestamp:', errorLog.timestamp);
            if (errorLog.originalError) {
                console.error('Erro original:', errorLog.originalError);
            }
            console.groupEnd();
        }
        // Aqui você pode adicionar integração com serviços de monitoramento
        // como Sentry, LogRocket, etc.
    }
    /**
     * Mostra feedback para o usuário
     */
    showUserFeedback(userMessage) {
        // Esta função será implementada pelos componentes específicos
        // que importam o ErrorHandler
        console.warn('Feedback para usuário:', userMessage);
    }
    /**
     * Trata erro e retorna ApiError padronizado
     */
    handle(error, endpoint) {
        const errorLog = this.formatLogData(error, endpoint);
        this.logError(errorLog);
        const apiError = new ApiError({
            type: errorLog.type,
            message: errorLog.message,
            userMessage: errorLog.userMessage,
            statusCode: errorLog.statusCode,
            timestamp: errorLog.timestamp,
            endpoint: errorLog.endpoint,
            originalError: errorLog.originalError
        });
        return apiError;
    }
    /**
     * Obtém logs de erro
     */
    getErrorLogs() {
        return [...this.errorLogs];
    }
    /**
     * Limpa logs de erro
     */
    clearErrorLogs() {
        this.errorLogs = [];
    }
    /**
     * Obtém estatísticas de erro
     */
    getErrorStats() {
        const byType = Object.values(ErrorType).reduce((acc, type) => {
            acc[type] = this.errorLogs.filter(log => log.type === type).length;
            return acc;
        }, {});
        return {
            total: this.errorLogs.length,
            byType,
            recent: this.errorLogs.slice(0, 10)
        };
    }
}
//# sourceMappingURL=ErrorHandler.js.map