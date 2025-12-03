/**
 * Tipos de erro padronizados para todas as aplicações
 */
export var ErrorType;
(function (ErrorType) {
    ErrorType["NETWORK_ERROR"] = "NETWORK_ERROR";
    ErrorType["TIMEOUT_ERROR"] = "TIMEOUT_ERROR";
    ErrorType["UNAUTHORIZED"] = "UNAUTHORIZED";
    ErrorType["FORBIDDEN"] = "FORBIDDEN";
    ErrorType["NOT_FOUND"] = "NOT_FOUND";
    ErrorType["VALIDATION_ERROR"] = "VALIDATION_ERROR";
    ErrorType["SERVER_ERROR"] = "SERVER_ERROR";
    ErrorType["UNKNOWN_ERROR"] = "UNKNOWN_ERROR";
})(ErrorType || (ErrorType = {}));
export class ApiError extends Error {
    constructor(details) {
        super(details.message);
        this.name = 'ApiError';
        this.type = details.type;
        this.userMessage = details.userMessage;
        this.statusCode = details.statusCode;
        this.timestamp = details.timestamp;
        this.endpoint = details.endpoint;
        this.originalError = details.originalError;
    }
    toJSON() {
        return {
            type: this.type,
            message: this.message,
            userMessage: this.userMessage,
            statusCode: this.statusCode,
            timestamp: this.timestamp,
            endpoint: this.endpoint
        };
    }
}
//# sourceMappingURL=ApiError.js.map