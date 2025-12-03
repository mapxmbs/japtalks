/**
 * Sistema centralizado de tratamento de erros
 */
import { ApiError, ErrorType, ErrorLog } from '../types/ApiError';
export declare class ErrorHandler {
    private static instance;
    private errorLogs;
    private maxLogs;
    private constructor();
    static getInstance(): ErrorHandler;
    /**
     * Categoriza o tipo de erro baseado no erro original
     */
    private categorizeError;
    /**
     * Gera mensagem amigável para o usuário
     */
    private getUserMessage;
    /**
     * Formata dados para log
     */
    private formatLogData;
    /**
     * Gera ID único para o erro
     */
    private generateErrorId;
    /**
     * Obtém ID do usuário atual (se disponível)
     */
    private getCurrentUserId;
    /**
     * Adiciona erro ao log
     */
    private logError;
    /**
     * Mostra feedback para o usuário
     */
    private showUserFeedback;
    /**
     * Trata erro e retorna ApiError padronizado
     */
    handle(error: any, endpoint?: string): ApiError;
    /**
     * Obtém logs de erro
     */
    getErrorLogs(): ErrorLog[];
    /**
     * Limpa logs de erro
     */
    clearErrorLogs(): void;
    /**
     * Obtém estatísticas de erro
     */
    getErrorStats(): {
        total: number;
        byType: Record<ErrorType, number>;
        recent: ErrorLog[];
    };
}
//# sourceMappingURL=ErrorHandler.d.ts.map