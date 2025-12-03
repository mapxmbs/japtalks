/**
 * Tipos de erro padronizados para todas as aplicações
 */

export enum ErrorType {
  NETWORK_ERROR = 'NETWORK_ERROR',
  TIMEOUT_ERROR = 'TIMEOUT_ERROR',
  UNAUTHORIZED = 'UNAUTHORIZED',
  FORBIDDEN = 'FORBIDDEN',
  NOT_FOUND = 'NOT_FOUND',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  SERVER_ERROR = 'SERVER_ERROR',
  UNKNOWN_ERROR = 'UNKNOWN_ERROR'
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

export class ApiError extends Error {
  public readonly type: ErrorType;
  public readonly userMessage: string;
  public readonly statusCode?: number;
  public readonly timestamp: string;
  public readonly endpoint?: string;
  public readonly originalError?: any;

  constructor(details: ApiErrorDetails) {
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
