/**
 * Tipos de erro padronizados para todas as aplicações
 */
export declare enum ErrorType {
    NETWORK_ERROR = "NETWORK_ERROR",
    TIMEOUT_ERROR = "TIMEOUT_ERROR",
    UNAUTHORIZED = "UNAUTHORIZED",
    FORBIDDEN = "FORBIDDEN",
    NOT_FOUND = "NOT_FOUND",
    VALIDATION_ERROR = "VALIDATION_ERROR",
    SERVER_ERROR = "SERVER_ERROR",
    UNKNOWN_ERROR = "UNKNOWN_ERROR"
}
export interface ApiErrorDetails {
    type: ErrorType;
    message: string;
    userMessage: string;
    statusCode?: number;
    timestamp: string;
    endpoint?: string;
    originalError?: any;
}
export declare class ApiError extends Error {
    readonly type: ErrorType;
    readonly userMessage: string;
    readonly statusCode?: number;
    readonly timestamp: string;
    readonly endpoint?: string;
    readonly originalError?: any;
    constructor(details: ApiErrorDetails);
    toJSON(): {
        type: ErrorType;
        message: string;
        userMessage: string;
        statusCode: number | undefined;
        timestamp: string;
        endpoint: string | undefined;
    };
}
export interface ErrorLog {
    id: string;
    type: ErrorType;
    message: string;
    userMessage: string;
    statusCode?: number;
    endpoint?: string;
    timestamp: string;
    userId?: string;
    userAgent?: string;
    stack?: string;
    originalError?: any;
}
//# sourceMappingURL=ApiError.d.ts.map